<?php

namespace App\Http\Controllers\Api\V1;

use App\Mail\OrderPlacedMail;
use App\Models\Cart;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\User;
use App\Services\NotificationService;
use App\Services\WalletService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class OrderController extends ApiController
{
    public function __construct(
        private WalletService $walletService,
        private NotificationService $notificationService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = $user->isArtist()
            ? Order::whereHas('items', fn ($q) => $q->where('artist_id', $user->id))
            : Order::where('buyer_id', $user->id);

        $orders = $query->with(['items.product', 'buyer'])
            ->orderByDesc('created_at')
            ->paginate(10);

        return $this->paginated($orders);
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        $this->authorizeOrderAccess($request, $order);
        $order->load(['items.product.images', 'items.artist', 'buyer', 'refundRequest']);
        return $this->success($this->orderResource($order));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'payment_method'           => ['required', Rule::in(['stripe', 'paypal', 'cod'])],
            'stripe_payment_intent_id' => ['required_if:payment_method,stripe', 'nullable', 'string'],
            'paypal_order_id'          => ['required_if:payment_method,paypal', 'nullable', 'string'],
            'shipping_address'         => ['required', 'array'],
            'shipping_address.name'    => ['required', 'string'],
            'shipping_address.phone'   => ['required', 'string'],
            'shipping_address.governorate' => ['required', 'string'],
            'shipping_address.city'    => ['required', 'string'],
            'shipping_address.address' => ['required', 'string'],
            'notes'                    => ['nullable', 'string', 'max:500'],
        ]);

        $cart = Cart::where('buyer_id', $request->user()->id)
            ->with('items.product')
            ->first();

        if (! $cart || $cart->items->isEmpty()) {
            return $this->error('Your cart is empty.', 422);
        }

        // Validate stock availability
        foreach ($cart->items as $item) {
            if (! $item->product->isAvailable() || $item->product->stock < $item->quantity) {
                return $this->error("'{$item->product->title}' is not available in the requested quantity.", 422);
            }
        }

        $order = DB::transaction(function () use ($data, $cart, $request) {
            $total = $cart->items->sum(fn ($i) => $i->product->price * $i->quantity);

            $order = Order::create([
                'buyer_id'                 => $request->user()->id,
                'status'                   => 'placed',
                'total_egp'                => $total,
                'payment_method'           => $data['payment_method'],
                'payment_status'           => $data['payment_method'] === 'cod' ? 'pending' : 'paid',
                'stripe_payment_intent_id' => $data['stripe_payment_intent_id'] ?? null,
                'paypal_order_id'          => $data['paypal_order_id'] ?? null,
                'shipping_address'         => $data['shipping_address'],
                'notes'                    => $data['notes'] ?? null,
            ]);

            foreach ($cart->items as $item) {
                OrderItem::create([
                    'order_id'      => $order->id,
                    'product_id'    => $item->product_id,
                    'artist_id'     => $item->product->artist_id,
                    'quantity'      => $item->quantity,
                    'unit_price_egp'=> $item->product->price,
                    'subtotal_egp'  => round($item->product->price * $item->quantity, 2),
                ]);

                // Deduct stock
                $item->product->decrement('stock', $item->quantity);
                if ($item->product->stock <= 0) {
                    $item->product->update(['status' => 'out_of_stock']);
                }

                // Hold payment in artist wallet (escrow)
                if ($data['payment_method'] !== 'cod') {
                    $artistWallet = \App\Models\Wallet::firstOrCreate(
                        ['artist_id' => $item->product->artist_id],
                        ['available_balance' => 0, 'pending_balance' => 0, 'total_earned' => 0]
                    );
                    $this->walletService->hold(
                        $artistWallet,
                        round($item->product->price * $item->quantity, 2),
                        Order::class,
                        $order->id,
                        "Payment held for order #{$order->order_number}"
                    );
                }
            }

            // Clear cart
            $cart->items()->delete();

            return $order;
        });

        $order->load(['items.product', 'buyer']);

        // Notify buyer (in-app + email)
        $this->notificationService->sendWithEmail(
            $request->user(),
            'order_placed',
            [
                'title'        => 'Order Placed',
                'body'         => "Your order #{$order->order_number} has been placed successfully.",
                'order_id'     => $order->id,
                'order_number' => $order->order_number,
                'total_egp'    => $order->total_egp,
                'payment_method' => $order->payment_method,
            ],
            OrderPlacedMail::class,
        );

        // Notify each artist who has items in this order
        $artistIds = $order->items->pluck('artist_id')->unique();
        foreach ($artistIds as $artistId) {
            $artist = User::find($artistId);
            if ($artist) {
                $this->notificationService->send($artist, 'new_order', [
                    'title'        => 'New Order Received',
                    'body'         => "You received a new order #{$order->order_number}.",
                    'order_id'     => $order->id,
                    'order_number' => $order->order_number,
                ]);
            }
        }

        return $this->created($this->orderResource($order), 'Order placed.');
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'status' => ['required', Rule::in(['confirmed', 'shipped', 'delivered', 'cancelled'])],
        ]);

        $newStatus = $data['status'];

        // Permission checks
        if ($newStatus === 'delivered' && ! $user->isBuyer()) {
            return $this->forbidden('Only buyers can confirm delivery.');
        }
        if (in_array($newStatus, ['confirmed', 'shipped']) && ! ($user->isArtist() || $user->isAdmin())) {
            return $this->forbidden('Only artists or admins can update shipping status.');
        }

        $order->update([
            'status'       => $newStatus,
            'delivered_at' => $newStatus === 'delivered' ? now() : $order->delivered_at,
        ]);

        // On delivery: release escrow to artists
        if ($newStatus === 'delivered') {
            foreach ($order->items as $item) {
                $artistWallet = \App\Models\Wallet::where('artist_id', $item->artist_id)->first();
                if ($artistWallet) {
                    $this->walletService->release(
                        $artistWallet,
                        $item->subtotal_egp,
                        Order::class,
                        $order->id,
                        "Payment released for order #{$order->order_number}"
                    );
                }
            }
        }

        // Notify buyer of status change
        $buyer = User::find($order->buyer_id);
        if ($buyer) {
            $this->notificationService->send($buyer, 'order_status_updated', [
                'title'        => 'Order Updated',
                'body'         => "Your order #{$order->order_number} is now {$newStatus}.",
                'order_id'     => $order->id,
                'order_number' => $order->order_number,
                'status'       => $newStatus,
            ]);
        }

        return $this->success($this->orderResource($order->fresh(['items.product'])), 'Order status updated.');
    }

    public function confirmDelivery(Request $request, Order $order): JsonResponse
    {
        $user = $request->user();

        if ($order->buyer_id !== $user->id) {
            return $this->forbidden('Only the buyer can confirm delivery.');
        }

        if ($order->status !== 'shipped') {
            return $this->error('Order must be in shipped status to confirm delivery.', 422);
        }

        $order->update(['status' => 'delivered', 'delivered_at' => now()]);

        foreach ($order->items as $item) {
            $artistWallet = \App\Models\Wallet::where('artist_id', $item->artist_id)->first();
            if ($artistWallet) {
                $this->walletService->release(
                    $artistWallet,
                    $item->subtotal_egp,
                    Order::class,
                    $order->id,
                    "Payment released for order #{$order->order_number}"
                );
            }

            // Notify artist that payment was released
            $artist = User::find($item->artist_id);
            if ($artist) {
                $this->notificationService->send($artist, 'payment_received', [
                    'title'        => 'Payment Released',
                    'body'         => "Payment for order #{$order->order_number} has been released to your wallet.",
                    'order_id'     => $order->id,
                    'order_number' => $order->order_number,
                    'amount'       => $item->subtotal_egp,
                ]);
            }
        }

        return $this->success($this->orderResource($order->fresh(['items.product'])), 'Delivery confirmed.');
    }

    public function cancel(Request $request, Order $order): JsonResponse
    {
        $user = $request->user();

        if ($order->buyer_id !== $user->id && ! $user->isAdmin()) {
            return $this->forbidden('Only the buyer or an admin can cancel this order.');
        }

        if (! in_array($order->status, ['placed', 'confirmed'])) {
            return $this->error('Order can only be cancelled while it is placed or confirmed.', 422);
        }

        DB::transaction(function () use ($order) {
            $order->update(['status' => 'cancelled']);

            // Restore stock for each item
            foreach ($order->items as $item) {
                $item->product->increment('stock', $item->quantity);
                if ($item->product->status === 'out_of_stock') {
                    $item->product->update(['status' => 'active']);
                }

                // Reverse any wallet holds
                if ($order->payment_method !== 'cod') {
                    $artistWallet = \App\Models\Wallet::where('artist_id', $item->artist_id)->first();
                    if ($artistWallet) {
                        $held = $item->subtotal_egp;
                        $artistWallet->decrement('pending_balance', $held);

                        \App\Models\WalletTransaction::create([
                            'wallet_id'      => $artistWallet->id,
                            'type'           => 'refund',
                            'amount'         => $held,
                            'reference_type' => Order::class,
                            'reference_id'   => $order->id,
                            'description'    => "Hold reversed — order #{$order->order_number} cancelled",
                        ]);
                    }
                }
            }
        });

        return $this->success($this->orderResource($order->fresh(['items.product'])), 'Order cancelled.');
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private function authorizeOrderAccess(Request $request, Order $order): void
    {
        $user = $request->user();
        $isArtistInOrder = $order->items()->where('artist_id', $user->id)->exists();

        if (! $user->isAdmin() && $order->buyer_id !== $user->id && ! $isArtistInOrder) {
            abort(403, 'Access denied.');
        }
    }

    public static function orderResource(Order $order): array
    {
        return [
            'id'             => $order->id,
            'order_number'   => $order->order_number,
            'status'         => $order->status,
            'payment_method' => $order->payment_method,
            'payment_status' => $order->payment_status,
            'total_egp'      => $order->total_egp,
            'shipping_address' => $order->shipping_address,
            'notes'          => $order->notes,
            'delivered_at'   => $order->delivered_at,
            'created_at'     => $order->created_at,
            'items'          => $order->relationLoaded('items')
                ? $order->items->map(fn ($i) => [
                    'id'             => $i->id,
                    'quantity'       => $i->quantity,
                    'unit_price_egp' => $i->unit_price_egp,
                    'subtotal_egp'   => $i->subtotal_egp,
                    'product'        => $i->product ? [
                        'id'    => $i->product->id,
                        'title' => $i->product->title,
                        'image' => $i->product->images->first()?->url ?? null,
                    ] : null,
                ])
                : [],
            'can_request_refund' => $order->canRequestRefund(
                (int) \Illuminate\Support\Facades\DB::table('platform_settings')
                    ->where('key', 'refund_window_days')
                    ->value('value') ?? 7
            ),
            'refund_request' => $order->relationLoaded('refundRequest') && $order->refundRequest
                ? ['id' => $order->refundRequest->id, 'status' => $order->refundRequest->status]
                : null,
        ];
    }
}
