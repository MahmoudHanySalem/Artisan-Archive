<?php

namespace App\Http\Controllers\Api\V1;

use App\Mail\RefundDecisionMail;
use App\Models\Order;
use App\Models\RefundRequest;
use App\Models\User;
use App\Services\NotificationService;
use App\Services\WalletService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RefundController extends ApiController
{
    public function __construct(
        private WalletService $walletService,
        private NotificationService $notificationService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = $user->isAdmin()
            ? RefundRequest::query()
            : RefundRequest::where('buyer_id', $user->id);

        $refunds = $query->with(['buyer', 'order', 'commission'])
            ->orderByDesc('created_at')
            ->paginate(10);

        return $this->paginated($refunds);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'order_id'        => ['required_without:commission_id', 'nullable', 'exists:orders,id'],
            'commission_id'   => ['required_without:order_id', 'nullable', 'exists:commission_requests,id'],
            'reason_category' => ['required', Rule::in(['item_not_as_described', 'not_delivered', 'quality_issue', 'wrong_item', 'other'])],
            'description'     => ['required', 'string', 'max:2000'],
        ]);

        $user = $request->user();

        // Validate order ownership and refund eligibility
        if (! empty($data['order_id'])) {
            $order = Order::findOrFail($data['order_id']);

            if ($order->buyer_id !== $user->id) {
                return $this->forbidden('This is not your order.');
            }

            $refundWindowDays = (int) json_decode(
                \Illuminate\Support\Facades\DB::table('platform_settings')
                    ->where('key', 'refund_window_days')
                    ->value('value') ?? '7',
                true
            );

            if (! $order->canRequestRefund($refundWindowDays)) {
                return $this->error('This order is not eligible for a refund.', 422);
            }

            $order->update(['status' => 'refund_requested']);
        }

        $refund = RefundRequest::create([
            'buyer_id'        => $user->id,
            'order_id'        => $data['order_id'] ?? null,
            'commission_id'   => $data['commission_id'] ?? null,
            'reason_category' => $data['reason_category'],
            'description'     => $data['description'],
            'status'          => 'open',
        ]);

        return $this->created([
            'id'     => $refund->id,
            'status' => $refund->status,
        ], 'Refund request submitted. Admin will review.');
    }

    public function show(Request $request, RefundRequest $refund): JsonResponse
    {
        $user = $request->user();
        if (! $user->isAdmin() && $refund->buyer_id !== $user->id) {
            return $this->forbidden();
        }

        $refund->load(['buyer', 'order', 'commission']);
        return $this->success($this->refundResource($refund));
    }

    public function adminRespond(Request $request, RefundRequest $refund): JsonResponse
    {
        $data = $request->validate([
            'status'     => ['required', Rule::in(['approved', 'rejected'])],
            'admin_note' => ['nullable', 'string', 'max:1000'],
        ]);

        if (! in_array($refund->status, ['open', 'admin_review'])) {
            return $this->error('This refund has already been resolved.', 422);
        }

        if ($data['status'] === 'approved') {
            $this->processApprovedRefund($refund);
        } else {
            // Release held funds to artist
            if ($refund->order) {
                foreach ($refund->order->items as $item) {
                    $artistWallet = \App\Models\Wallet::where('artist_id', $item->artist_id)->first();
                    if ($artistWallet) {
                        $this->walletService->release(
                            $artistWallet,
                            $item->subtotal_egp,
                            Order::class,
                            $refund->order->id,
                            "Refund rejected — funds released to artist"
                        );
                    }
                }
                $refund->order->update(['status' => 'delivered']);
            }
        }

        $refund->update([
            'status'      => $data['status'],
            'admin_note'  => $data['admin_note'] ?? null,
            'resolved_at' => now(),
        ]);

        // Notify buyer via in-app + email
        $buyer = User::find($refund->buyer_id);
        if ($buyer) {
            $this->notificationService->sendWithEmail(
                $buyer,
                'refund_update',
                [
                    'title'      => 'Refund ' . ucfirst($data['status']),
                    'body'       => "Your refund request has been {$data['status']}.",
                    'refund_id'  => $refund->id,
                    'status'     => $data['status'],
                    'admin_note' => $data['admin_note'] ?? null,
                ],
                RefundDecisionMail::class,
            );
        }

        return $this->success($this->refundResource($refund->fresh()), 'Refund processed.');
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private function processApprovedRefund(RefundRequest $refund): void
    {
        if ($refund->order) {
            // Reverse wallet holds for all artists in this order
            foreach ($refund->order->load('items')->items as $item) {
                $artistWallet = \App\Models\Wallet::where('artist_id', $item->artist_id)->first();
                if ($artistWallet) {
                    $this->walletService->reverseHold(
                        $artistWallet,
                        $item->subtotal_egp,
                        Order::class,
                        $refund->order->id,
                        "Refund approved for order #{$refund->order->order_number}"
                    );
                }
            }
            $refund->order->update(['status' => 'refunded', 'payment_status' => 'refunded']);
        }

        if ($refund->commission) {
            $commission = $refund->commission;
            if ($commission->agreed_price) {
                $artistWallet = \App\Models\Wallet::where('artist_id', $commission->artist_id)->first();
                if ($artistWallet) {
                    $this->walletService->reverseHold(
                        $artistWallet,
                        $commission->agreed_price,
                        \App\Models\CommissionRequest::class,
                        $commission->id,
                        "Refund approved for commission #{$commission->id}"
                    );
                }
            }
        }
    }

    private function refundResource(RefundRequest $refund): array
    {
        return [
            'id'              => $refund->id,
            'reason_category' => $refund->reason_category,
            'description'     => $refund->description,
            'status'          => $refund->status,
            'admin_note'      => $refund->admin_note,
            'resolved_at'     => $refund->resolved_at,
            'created_at'      => $refund->created_at,
            'order'           => $refund->relationLoaded('order') && $refund->order
                ? ['id' => $refund->order->id, 'order_number' => $refund->order->order_number, 'total_egp' => $refund->order->total_egp]
                : null,
        ];
    }
}
