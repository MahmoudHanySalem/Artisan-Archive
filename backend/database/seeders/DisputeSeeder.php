<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Seeds:
 *   - 5 refund_requests (open/admin_review/approved/rejected) tied to existing orders/commissions
 *   - 6 withdrawal_requests (pending/approved/rejected) tied to artist wallets
 *
 * Depends on TransactionSeeder (orders + wallets) and CommissionSeeder (commissions).
 */
class DisputeSeeder extends Seeder
{
    public function run(): void
    {
        $this->command->info('Seeding refund + withdrawal requests...');
        $this->seedRefunds();
        $this->seedWithdrawals();
        $this->command->info('  ✓ disputes seeded');
    }

    // ────────────────────────────────────────────────────────────────────────
    // REFUNDS
    // ────────────────────────────────────────────────────────────────────────

    private function seedRefunds(): void
    {
        // Refund 1 — open: tied to the 'refund_requested' order from TransactionSeeder (Ahmed/leather wallet)
        $refundOrder1 = DB::table('orders')->where('status', 'refund_requested')->orderBy('id')->first();
        if ($refundOrder1) {
            DB::table('refund_requests')->insert([
                'buyer_id'        => $refundOrder1->buyer_id,
                'order_id'        => $refundOrder1->id,
                'commission_id'   => null,
                'reason_category' => 'quality_issue',
                'description'     => 'The wallet arrived with damaged stitching on the inside. The leather is also slightly different shade than the listing photo.',
                'status'          => 'open',
                'admin_note'      => null,
                'resolved_at'     => null,
                'created_at'      => now()->subDays(2),
                'updated_at'      => now()->subDays(2),
            ]);
        }

        // Refund 2 — admin_review: tied to second refund_requested order
        $refundOrder2 = DB::table('orders')->where('status', 'refund_requested')->orderBy('id')->skip(1)->first();
        if ($refundOrder2) {
            DB::table('refund_requests')->insert([
                'buyer_id'        => $refundOrder2->buyer_id,
                'order_id'        => $refundOrder2->id,
                'commission_id'   => null,
                'reason_category' => 'wrong_item',
                'description'     => 'I ordered the cream/pink mirror frame but received a dark walnut one. Photos attached via chat.',
                'status'          => 'admin_review',
                'admin_note'      => 'Reviewing chat photos with artist.',
                'resolved_at'     => null,
                'created_at'      => now()->subDays(5),
                'updated_at'      => now()->subDays(1),
            ]);
        }

        // Refund 3 — approved: tied to the 'refunded' order
        $refundedOrder = DB::table('orders')->where('status', 'refunded')->orderBy('id')->first();
        if ($refundedOrder) {
            DB::table('refund_requests')->insert([
                'buyer_id'        => $refundedOrder->buyer_id,
                'order_id'        => $refundedOrder->id,
                'commission_id'   => null,
                'reason_category' => 'item_not_as_described',
                'description'     => 'The paper-cut frame had visible glue marks not shown in listing photos. Item is unusable as a gift.',
                'status'          => 'approved',
                'admin_note'      => 'Photos confirm defect. Refund approved in full.',
                'resolved_at'     => now()->subDays(2),
                'created_at'      => now()->subDays(8),
                'updated_at'      => now()->subDays(2),
            ]);
        }

        // Refund 4 — rejected: tied to a delivered order, refund denied
        $deliveredOrder = DB::table('orders')->where('status', 'delivered')->orderBy('id', 'desc')->skip(2)->first();
        if ($deliveredOrder) {
            DB::table('refund_requests')->insert([
                'buyer_id'        => $deliveredOrder->buyer_id,
                'order_id'        => $deliveredOrder->id,
                'commission_id'   => null,
                'reason_category' => 'other',
                'description'     => 'I changed my mind and would like to return for a refund.',
                'status'          => 'rejected',
                'admin_note'      => 'Refund window allows quality / mismatch claims only, not buyer remorse. Request denied per platform policy.',
                'resolved_at'     => now()->subDays(1),
                'created_at'      => now()->subDays(3),
                'updated_at'      => now()->subDays(1),
            ]);
        }

        // Refund 5 — open: tied to the disputed commission
        $disputedComm = DB::table('commission_requests')->where('status', 'disputed')->orderBy('id')->first();
        if ($disputedComm) {
            DB::table('refund_requests')->insert([
                'buyer_id'        => $disputedComm->buyer_id,
                'order_id'        => null,
                'commission_id'   => $disputedComm->id,
                'reason_category' => 'item_not_as_described',
                'description'     => 'Tapestry was advertised with prominent gold thread but the delivered piece has barely-visible gold. This is significantly different from the agreed design.',
                'status'          => 'open',
                'admin_note'      => null,
                'resolved_at'     => null,
                'created_at'      => now()->subDays(1),
                'updated_at'      => now()->subDays(1),
            ]);
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // WITHDRAWALS
    // ────────────────────────────────────────────────────────────────────────

    private function seedWithdrawals(): void
    {
        $artists = UserSeeder::getArtistIds();
        $wallets = DB::table('wallets')->pluck('id', 'artist_id')->toArray();

        $rows = [
            // 1. Nour — pending (most recent request)
            ['handle' => 'nour',    'amount' => 1500, 'status' => 'pending',  'days_ago' => 1, 'admin_note' => null,                                          'processed_at' => null],
            // 2. Karim — approved (recently processed)
            ['handle' => 'karim',   'amount' => 2000, 'status' => 'approved', 'days_ago' => 7, 'admin_note' => 'Transferred to NBE account ending in 6789.',  'processed_at' => now()->subDays(5)],
            // 3. Hana — rejected (insufficient bank info)
            ['handle' => 'hana',    'amount' => 1200, 'status' => 'rejected', 'days_ago' => 14,'admin_note' => 'Account holder name on the wallet does not match the bank record. Please update profile and re-submit.', 'processed_at' => now()->subDays(13)],
            // 4. Yasmin — approved
            ['handle' => 'yasmin',  'amount' => 800,  'status' => 'approved', 'days_ago' => 30,'admin_note' => 'Transferred to CIB account ending in 8901.',  'processed_at' => now()->subDays(28)],
            // 5. Layla — pending (newer)
            ['handle' => 'layla',   'amount' => 2500, 'status' => 'pending',  'days_ago' => 3, 'admin_note' => null,                                          'processed_at' => null],
            // 6. Mostafa — approved
            ['handle' => 'mostafa', 'amount' => 1000, 'status' => 'approved', 'days_ago' => 21,'admin_note' => 'Transferred to NBE account ending in 1234.',  'processed_at' => now()->subDays(19)],
        ];

        $bankInfo = [
            'nour'    => ['bank_name' => 'CIB',         'account_number' => '100012345678', 'account_holder_name' => 'Nour El-Masry'],
            'karim'   => ['bank_name' => 'NBE',         'account_number' => '200023456789', 'account_holder_name' => 'Karim Salah'],
            'hana'    => ['bank_name' => 'Banque Misr', 'account_number' => '300034567890', 'account_holder_name' => 'Hana M.'],
            'yasmin'  => ['bank_name' => 'CIB',         'account_number' => '100045678901', 'account_holder_name' => 'Yasmin Adel'],
            'layla'   => ['bank_name' => 'CIB',         'account_number' => '100067890123', 'account_holder_name' => 'Layla Hassan'],
            'mostafa' => ['bank_name' => 'NBE',         'account_number' => '200078901234', 'account_holder_name' => 'Mostafa Ibrahim'],
        ];

        foreach ($rows as $r) {
            $artistId = $artists[$r['handle']];
            $walletId = $wallets[$artistId] ?? null;
            if (! $walletId) continue;

            $bank = $bankInfo[$r['handle']];

            $wid = DB::table('withdrawal_requests')->insertGetId([
                'wallet_id'           => $walletId,
                'amount'              => $r['amount'],
                'status'              => $r['status'],
                'bank_name'           => $bank['bank_name'],
                'account_number'      => $bank['account_number'],
                'account_holder_name' => $bank['account_holder_name'],
                'admin_note'          => $r['admin_note'],
                'processed_at'        => $r['processed_at'],
                'created_at'          => now()->subDays($r['days_ago']),
                'updated_at'          => now(),
            ]);

            // For approved withdrawals, post a matching debit transaction
            if ($r['status'] === 'approved') {
                DB::table('wallet_transactions')->insert([
                    'wallet_id'      => $walletId,
                    'type'           => 'debit',
                    'amount'         => $r['amount'],
                    'reference_type' => 'App\\Models\\WithdrawalRequest',
                    'reference_id'   => $wid,
                    'description'    => "Withdrawal #{$wid} approved → " . $bank['bank_name'],
                    'created_at'     => $r['processed_at'],
                    'updated_at'     => now(),
                ]);

                // Reduce available_balance accordingly
                DB::table('wallets')->where('id', $walletId)->update([
                    'available_balance' => DB::raw("GREATEST(0, available_balance - {$r['amount']})"),
                    'updated_at'        => now(),
                ]);
            }
        }
    }
}
