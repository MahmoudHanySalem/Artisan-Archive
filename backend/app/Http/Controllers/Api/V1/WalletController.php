<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Wallet\AdminRespondWithdrawalRequest;
use App\Http\Requests\Wallet\RequestWithdrawalRequest;
use App\Mail\WithdrawalProcessedMail;
use App\Models\CommissionRequest;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use App\Models\Wallet;
use App\Models\WalletTransaction;
use App\Models\WithdrawalRequest;
use App\Services\NotificationService;
use App\Services\WalletService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WalletController extends ApiController
{
    public function __construct(
        private WalletService $walletService,
        private NotificationService $notificationService,
    ) {}

    public function show(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user->isArtist()) {
            return $this->forbidden('Only artists have a wallet.');
        }

        $wallet = Wallet::firstOrCreate(
            ['artist_id' => $user->id],
            ['available_balance' => 0, 'pending_balance' => 0, 'total_earned' => 0]
        );

        return $this->success([
            'available_balance' => $wallet->available_balance,
            'pending_balance'   => $wallet->pending_balance,
            'total_earned'      => $wallet->total_earned,
        ]);
    }

    public function transactions(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user->isArtist()) {
            return $this->forbidden('Only artists have a wallet.');
        }

        $wallet = Wallet::where('artist_id', $user->id)->firstOrFail();

        $transactions = $wallet->transactions()->orderByDesc('created_at')->paginate(20);
        $transactions->getCollection()->transform(fn ($tx) => $this->transactionResource($tx));

        return $this->paginated($transactions);
    }

    public function overview(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user->isArtist()) {
            return $this->forbidden('Only artists have a wallet.');
        }

        $wallet = Wallet::firstOrCreate(
            ['artist_id' => $user->id],
            ['available_balance' => 0, 'pending_balance' => 0, 'total_earned' => 0]
        );

        // Revenue growth (last 6 months of credit + release transactions)
        $start = CarbonImmutable::now()->startOfMonth()->subMonths(5);
        $rows = WalletTransaction::where('wallet_id', $wallet->id)
            ->whereIn('type', ['credit', 'release'])
            ->where('created_at', '>=', $start)
            ->get()
            ->groupBy(fn ($tx) => $tx->created_at->format('Y-m'));

        $revenueGrowth = [];
        for ($i = 0; $i < 6; $i++) {
            $month = $start->addMonths($i);
            $key   = $month->format('Y-m');
            $amount = isset($rows[$key])
                ? (float) $rows[$key]->sum(fn ($tx) => (float) $tx->amount)
                : 0.0;
            $revenueGrowth[] = [
                'key'       => $key,
                'month'     => strtoupper($month->format('M')),
                'amount'    => round($amount, 2),
            ];
        }

        // vs-last-month percentage
        $lastIdx   = count($revenueGrowth) - 1;
        $thisMonth = $revenueGrowth[$lastIdx]['amount'] ?? 0;
        $prevMonth = $revenueGrowth[$lastIdx - 1]['amount'] ?? 0;
        $growthPct = $prevMonth > 0
            ? (int) round((($thisMonth - $prevMonth) / $prevMonth) * 100)
            : ($thisMonth > 0 ? 100 : 0);

        // Best selling category
        $bestCategory = null;
        $bestCategoryQuery = OrderItem::where('order_items.artist_id', $user->id)
            ->join('products', 'order_items.product_id', '=', 'products.id')
            ->join('categories', 'products.category_id', '=', 'categories.id')
            ->selectRaw('categories.id, categories.name, SUM(order_items.quantity) as units')
            ->groupBy('categories.id', 'categories.name')
            ->orderByDesc('units')
            ->first();

        if ($bestCategoryQuery) {
            $rawName = $bestCategoryQuery->name;
            $decoded = is_string($rawName) ? json_decode($rawName, true) : $rawName;
            $bestCategory = [
                'id'    => $bestCategoryQuery->id,
                'name'  => $decoded,
                'units' => (int) $bestCategoryQuery->units,
            ];
        }

        // New customers this week (unique buyers with orders for this artist in last 7 days)
        $newCustomersWeek = OrderItem::where('order_items.artist_id', $user->id)
            ->where('order_items.created_at', '>=', now()->subDays(7))
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->distinct('orders.buyer_id')
            ->count('orders.buyer_id');

        // Profile views (30d) — field not tracked yet, derive soft estimate
        $profileViews30d = Order::whereHas('items', fn ($q) => $q->where('artist_id', $user->id))
            ->where('created_at', '>=', now()->subDays(30))
            ->count() * 50;

        return $this->success([
            'revenue_growth'      => $revenueGrowth,
            'growth_pct'          => $growthPct,
            'best_selling_category' => $bestCategory,
            'new_customers_week'  => $newCustomersWeek,
            'profile_views_30d'   => $profileViews30d,
        ]);
    }

    private function transactionResource(WalletTransaction $tx): array
    {
        $meta = [
            'artpiece_title'  => null,
            'order_number'    => null,
            'commission_title'=> null,
            'detail_label'    => null,
        ];

        if ($tx->reference_type && $tx->reference_id) {
            if ($tx->reference_type === Order::class) {
                $order = Order::with(['items.product:id,title'])
                    ->select(['id', 'order_number'])
                    ->find($tx->reference_id);
                if ($order) {
                    $meta['order_number']   = $order->order_number;
                    $meta['artpiece_title'] = $order->items->first()?->product?->title;
                    $meta['detail_label']   = 'direct_purchase';
                }
            } elseif ($tx->reference_type === CommissionRequest::class) {
                $commission = CommissionRequest::select(['id', 'title'])
                    ->find($tx->reference_id);
                if ($commission) {
                    $meta['commission_title'] = $commission->title;
                    $meta['artpiece_title']   = $commission->title;
                    $meta['detail_label']     = 'commission_deposit';
                }
            } elseif ($tx->reference_type === Product::class) {
                $product = Product::select(['id', 'title'])->find($tx->reference_id);
                if ($product) {
                    $meta['artpiece_title'] = $product->title;
                    $meta['detail_label']   = 'direct_purchase';
                }
            }
        }

        return [
            'id'          => $tx->id,
            'type'        => $tx->type,
            'amount'      => (float) $tx->amount,
            'description' => $tx->description,
            'created_at'  => $tx->created_at,
            'meta'        => $meta,
        ];
    }

    public function requestWithdrawal(RequestWithdrawalRequest $request): JsonResponse
    {
        $user = $request->user();
        $wallet = Wallet::where('artist_id', $user->id)->firstOrFail();
        $data = $request->validated();

        if ($wallet->available_balance < $data['amount']) {
            return $this->error('Insufficient available balance.', 422);
        }

        // Check for pending withdrawal
        if ($wallet->withdrawalRequests()->where('status', 'pending')->exists()) {
            return $this->error('You already have a pending withdrawal request.', 422);
        }

        $withdrawal = $wallet->withdrawalRequests()->create([
            'amount'              => $data['amount'],
            'status'              => 'pending',
            'bank_name'           => $data['bank_name'],
            'account_number'      => $data['account_number'],
            'account_holder_name' => $data['account_holder_name'],
        ]);

        return $this->created([
            'id'     => $withdrawal->id,
            'amount' => $withdrawal->amount,
            'status' => $withdrawal->status,
        ], 'Withdrawal request submitted.');
    }

    public function adminRespondWithdrawal(AdminRespondWithdrawalRequest $request, WithdrawalRequest $withdrawal): JsonResponse
    {
        $data = $request->validated();

        if ($withdrawal->status !== 'pending') {
            return $this->error('This withdrawal has already been processed.', 422);
        }

        if ($data['status'] === 'approved') {
            $this->walletService->debit(
                $withdrawal->wallet,
                $withdrawal->amount,
                "Withdrawal #{$withdrawal->id} processed"
            );
        }

        $withdrawal->update([
            'status'       => $data['status'],
            'admin_note'   => $data['admin_note'] ?? null,
            'processed_at' => now(),
        ]);

        // Notify artist via in-app + email
        $artist = User::find($withdrawal->wallet->artist_id);
        if ($artist) {
            $this->notificationService->sendWithEmail(
                $artist,
                'withdrawal_processed',
                [
                    'title'      => 'Withdrawal ' . ucfirst($data['status']),
                    'body'       => "Your withdrawal request for {$withdrawal->amount} EGP has been {$data['status']}.",
                    'amount'     => $withdrawal->amount,
                    'status'     => $data['status'],
                    'admin_note' => $data['admin_note'] ?? null,
                ],
                WithdrawalProcessedMail::class,
            );
        }

        return $this->success([
            'id'     => $withdrawal->id,
            'status' => $withdrawal->status,
        ], 'Withdrawal request processed.');
    }
}
