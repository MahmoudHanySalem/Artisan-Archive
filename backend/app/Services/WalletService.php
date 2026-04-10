<?php

namespace App\Services;

use App\Models\Wallet;
use App\Models\WalletTransaction;
use Illuminate\Support\Facades\DB;

class WalletService
{
    /**
     * Hold an amount in pending_balance (escrow on payment).
     */
    public function hold(Wallet $wallet, float $amount, string $refType, int $refId, string $desc = ''): void
    {
        DB::transaction(function () use ($wallet, $amount, $refType, $refId, $desc) {
            $wallet->increment('pending_balance', $amount);
            $wallet->increment('total_earned', $amount);
            $wallet->transactions()->create([
                'type'           => 'hold',
                'amount'         => $amount,
                'reference_type' => $refType,
                'reference_id'   => $refId,
                'description'    => $desc,
            ]);
        });
    }

    /**
     * Release pending to available (minus platform commission) on delivery confirmation.
     */
    public function release(Wallet $wallet, float $grossAmount, string $refType, int $refId, string $desc = ''): void
    {
        $commissionRate = (float) (json_decode(
            DB::table('platform_settings')->where('key', 'commission_rate')->value('value'),
            true
        ) ?? 10);

        $commission = round($grossAmount * ($commissionRate / 100), 2);
        $net        = round($grossAmount - $commission, 2);

        DB::transaction(function () use ($wallet, $grossAmount, $net, $commission, $refType, $refId, $desc) {
            // Move from pending to available (net amount)
            $wallet->decrement('pending_balance', $grossAmount);
            $wallet->increment('available_balance', $net);

            // Also reduce total_earned by commission (net kept)
            $wallet->decrement('total_earned', $commission);

            $wallet->transactions()->create([
                'type'           => 'release',
                'amount'         => $net,
                'reference_type' => $refType,
                'reference_id'   => $refId,
                'description'    => $desc . " (after {$commission} EGP platform fee)",
            ]);

            $wallet->transactions()->create([
                'type'           => 'commission_deduction',
                'amount'         => $commission,
                'reference_type' => $refType,
                'reference_id'   => $refId,
                'description'    => "Platform commission ({$commission} EGP)",
            ]);
        });
    }

    /**
     * Reverse a held amount back to buyer (on refund approval).
     */
    public function reverseHold(Wallet $wallet, float $amount, string $refType, int $refId, string $desc = ''): void
    {
        DB::transaction(function () use ($wallet, $amount, $refType, $refId, $desc) {
            $pendingDecrement = min($wallet->pending_balance, $amount);
            $availableDecrement = $amount - $pendingDecrement;

            if ($pendingDecrement > 0) {
                $wallet->decrement('pending_balance', $pendingDecrement);
            }
            if ($availableDecrement > 0) {
                $wallet->decrement('available_balance', $availableDecrement);
            }
            $wallet->decrement('total_earned', $amount);

            $wallet->transactions()->create([
                'type'           => 'refund',
                'amount'         => $amount,
                'reference_type' => $refType,
                'reference_id'   => $refId,
                'description'    => $desc,
            ]);
        });
    }

    /**
     * Debit available balance for approved withdrawal.
     */
    public function debit(Wallet $wallet, float $amount, string $desc = ''): void
    {
        if ($wallet->available_balance < $amount) {
            throw new \RuntimeException('Insufficient available balance.');
        }

        DB::transaction(function () use ($wallet, $amount, $desc) {
            $wallet->decrement('available_balance', $amount);
            $wallet->transactions()->create([
                'type'        => 'debit',
                'amount'      => $amount,
                'description' => $desc,
            ]);
        });
    }
}
