<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Seeds ~50 in-app notifications across all users.
 *
 * Notification types are derived from real platform events:
 *   new_order, new_message, new_commission, commission_counter_offer,
 *   commission_accepted, commission_completed, payment_received,
 *   order_shipped, order_delivered, refund_decision, withdrawal_decision.
 *
 * Mix of read and unread notifications per user so the bell badge has
 * realistic numbers in screenshots.
 */
class NotificationSeeder extends Seeder
{
    public function run(): void
    {
        $this->command->info('Seeding ~50 app notifications...');

        $artists = UserSeeder::getArtistIds();
        $buyers  = UserSeeder::getBuyerIds();

        $notes = [];

        // ─── Notifications for ARTISTS ─────────────────────────────────────
        // - new orders
        foreach (DB::table('orders')->whereIn('status', ['placed', 'confirmed', 'shipped', 'delivered'])->orderBy('id')->limit(15)->get() as $o) {
            // pick the first order_item's artist as recipient
            $item = DB::table('order_items')->where('order_id', $o->id)->first();
            if (! $item) continue;

            $notes[] = [
                'user_id'    => $item->artist_id,
                'type'       => 'new_order',
                'data'       => json_encode([
                    'order_number' => $o->order_number,
                    'total'        => (float) $o->total_egp,
                    'buyer_id'     => $o->buyer_id,
                ]),
                'read_at'    => $o->status === 'placed' ? null : $o->created_at,
                'created_at' => $o->created_at,
                'updated_at' => now(),
            ];
        }

        // - new commissions
        foreach (DB::table('commission_requests')->orderBy('id')->get() as $c) {
            $notes[] = [
                'user_id'    => $c->artist_id,
                'type'       => 'new_commission',
                'data'       => json_encode([
                    'commission_id' => $c->id,
                    'title'         => $c->title,
                    'buyer_id'      => $c->buyer_id,
                    'budget_min'    => (float) ($c->budget_min ?? 0),
                    'budget_max'    => (float) ($c->budget_max ?? 0),
                ]),
                'read_at'    => $c->status === 'pending' ? null : $c->created_at,
                'created_at' => $c->created_at,
                'updated_at' => now(),
            ];
        }

        // - withdrawals decision (artist sees admin's decision)
        foreach (DB::table('withdrawal_requests')->whereIn('status', ['approved', 'rejected'])->get() as $w) {
            $artistId = DB::table('wallets')->where('id', $w->wallet_id)->value('artist_id');
            if (! $artistId) continue;
            $notes[] = [
                'user_id'    => $artistId,
                'type'       => 'withdrawal_decision',
                'data'       => json_encode([
                    'withdrawal_id' => $w->id,
                    'status'        => $w->status,
                    'amount'        => (float) $w->amount,
                    'note'          => $w->admin_note,
                ]),
                'read_at'    => rand(0, 1) ? $w->processed_at : null,
                'created_at' => $w->processed_at ?? $w->created_at,
                'updated_at' => now(),
            ];
        }

        // - payment_received per delivered order (artist side)
        foreach (DB::table('orders')->where('status', 'delivered')->get() as $o) {
            $items = DB::table('order_items')->where('order_id', $o->id)->get();
            foreach ($items as $item) {
                $notes[] = [
                    'user_id'    => $item->artist_id,
                    'type'       => 'payment_received',
                    'data'       => json_encode([
                        'order_number' => $o->order_number,
                        'amount'       => (float) $item->subtotal_egp,
                    ]),
                    'read_at'    => $o->delivered_at,
                    'created_at' => $o->delivered_at ?? $o->created_at,
                    'updated_at' => now(),
                ];
            }
        }

        // ─── Notifications for BUYERS ──────────────────────────────────────
        // - order_shipped / order_delivered
        foreach (DB::table('orders')->whereIn('status', ['shipped', 'delivered', 'refund_requested', 'refunded'])->get() as $o) {
            if ($o->status === 'shipped') {
                $notes[] = [
                    'user_id'    => $o->buyer_id,
                    'type'       => 'order_shipped',
                    'data'       => json_encode(['order_number' => $o->order_number]),
                    'read_at'    => null,
                    'created_at' => $o->updated_at,
                    'updated_at' => now(),
                ];
            }
            if ($o->status === 'delivered' || $o->status === 'refund_requested' || $o->status === 'refunded') {
                $notes[] = [
                    'user_id'    => $o->buyer_id,
                    'type'       => 'order_delivered',
                    'data'       => json_encode([
                        'order_number' => $o->order_number,
                        'total'        => (float) $o->total_egp,
                    ]),
                    'read_at'    => $o->delivered_at,
                    'created_at' => $o->delivered_at ?? $o->updated_at,
                    'updated_at' => now(),
                ];
            }
        }

        // - refund_decision
        foreach (DB::table('refund_requests')->whereIn('status', ['approved', 'rejected'])->get() as $r) {
            $notes[] = [
                'user_id'    => $r->buyer_id,
                'type'       => 'refund_decision',
                'data'       => json_encode([
                    'refund_id'    => $r->id,
                    'status'       => $r->status,
                    'admin_note'   => $r->admin_note,
                ]),
                'read_at'    => rand(0, 1) ? $r->resolved_at : null,
                'created_at' => $r->resolved_at ?? $r->updated_at,
                'updated_at' => now(),
            ];
        }

        // - commission_counter_offer / commission_completed for buyers
        foreach (DB::table('commission_requests')->get() as $c) {
            if (in_array($c->status, ['negotiating', 'accepted', 'in_progress', 'delivered', 'completed'], true)) {
                $notes[] = [
                    'user_id'    => $c->buyer_id,
                    'type'       => $c->status === 'completed' ? 'commission_completed' : 'commission_counter_offer',
                    'data'       => json_encode([
                        'commission_id' => $c->id,
                        'title'         => $c->title,
                        'agreed_price'  => $c->agreed_price ? (float) $c->agreed_price : null,
                    ]),
                    'read_at'    => $c->status === 'completed' ? $c->completed_at : null,
                    'created_at' => $c->updated_at,
                    'updated_at' => now(),
                ];
            }
        }

        // - new_message: most-recent unread message in each conversation pings the other side
        foreach (DB::table('conversations')->get() as $conv) {
            $lastMsg = DB::table('messages')->where('conversation_id', $conv->id)->orderBy('id', 'desc')->first();
            if ($lastMsg && $lastMsg->read_at === null) {
                $recipient = $lastMsg->sender_id === $conv->buyer_id ? $conv->artist_id : $conv->buyer_id;
                $notes[] = [
                    'user_id'    => $recipient,
                    'type'       => 'new_message',
                    'data'       => json_encode([
                        'conversation_id' => $conv->id,
                        'preview'         => mb_substr((string) $lastMsg->body, 0, 60),
                    ]),
                    'read_at'    => null,
                    'created_at' => $lastMsg->created_at,
                    'updated_at' => now(),
                ];
            }
        }

        // Batch insert
        foreach (array_chunk($notes, 50) as $chunk) {
            DB::table('app_notifications')->insert($chunk);
        }

        $count = count($notes);
        $this->command->info("  ✓ {$count} notifications seeded");
    }
}
