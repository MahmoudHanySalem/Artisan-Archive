<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Wallet\AdminRespondWithdrawalRequest;
use App\Http\Requests\Wallet\RequestWithdrawalRequest;
use App\Mail\WithdrawalProcessedMail;
use App\Models\User;
use App\Models\Wallet;
use App\Models\WithdrawalRequest;
use App\Services\NotificationService;
use App\Services\WalletService;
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

        return $this->paginated($transactions);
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
