<?php

namespace Database\Seeders;

use Database\Seeders\Helpers\ImageDownloader;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Seeds 10 commission requests covering every lifecycle state, plus:
 *   - commission_negotiations  (3-7 turns each)
 *   - conversations + messages (the chat thread for each)
 *   - message_attachments      (a few image attachments)
 *
 * Status distribution:
 *   pending(2) · negotiating(1) · in_progress(2) · delivered(1)
 *   completed(2) · revision_requested(1) · disputed(1)
 *
 * After completed/in_progress commissions are inserted, this seeder also
 * appends matching wallet transactions (hold + release + commission_deduction).
 */
class CommissionSeeder extends Seeder
{
    private const COMMISSION_RATE = 0.10;

    public function run(): void
    {
        $this->command->info('Seeding 10 commissions, conversations, messages, attachments...');

        $artists  = UserSeeder::getArtistIds();
        $buyers   = UserSeeder::getBuyerIds();
        $services = $this->serviceMapByArtist();
        $wallets  = DB::table('wallets')->pluck('id', 'artist_id')->toArray();

        foreach ($this->commissionCatalog() as $c) {
            $this->seedOne($c, $artists, $buyers, $services, $wallets);
        }

        $this->command->info('  ✓ commissions + chat seeded');
    }

    private function serviceMapByArtist(): array
    {
        $services = [];
        foreach (DB::table('artist_services')->orderBy('artist_id')->orderBy('id')->get() as $row) {
            $services[$row->artist_id][] = $row->id;
        }
        return $services;
    }

    private function seedOne(array $c, array $artists, array $buyers, array $services, array $wallets): void
    {
        $buyerId  = $buyers[$c['buyer']];
        $artistId = $artists[$c['artist']];
        $serviceId = $services[$artistId][$c['service_idx'] ?? 0] ?? null;

        $createdAt = now()->subDays($c['days_ago']);

        $deliveredAt = in_array($c['status'], ['delivered', 'revision_requested', 'completed', 'disputed'], true)
            ? $createdAt->copy()->addDays(rand(7, 15)) : null;
        $completedAt = $c['status'] === 'completed'
            ? $deliveredAt?->copy()->addDays(rand(1, 4)) : null;

        $commId = DB::table('commission_requests')->insertGetId([
            'buyer_id'                 => $buyerId,
            'artist_id'                => $artistId,
            'service_id'               => $serviceId,
            'title'                    => $c['title'],
            'description'              => $c['description'],
            'ref_images'               => json_encode($c['ref_images'] ?? []),
            'budget_min'               => $c['budget_min'] ?? null,
            'budget_max'               => $c['budget_max'] ?? null,
            'agreed_price'             => $c['agreed_price'] ?? null,
            'deadline'                 => $c['deadline'] ?? now()->addDays(30)->toDateString(),
            'status'                   => $c['status'],
            'payment_method'           => $c['payment'] ?? null,
            'stripe_payment_intent_id' => null,
            'paypal_order_id'          => null,
            'revision_count'           => $c['revision_count'] ?? 0,
            'delivered_at'             => $deliveredAt,
            'completed_at'             => $completedAt,
            'created_at'               => $createdAt,
            'updated_at'               => now(),
        ]);

        // negotiations
        $negCreated = $createdAt->copy();
        foreach ($c['negotiations'] as $n) {
            $negCreated = $negCreated->copy()->addHours(rand(2, 36));
            DB::table('commission_negotiations')->insert([
                'commission_id'   => $commId,
                'sender_id'       => $n['from'] === 'buyer' ? $buyerId : $artistId,
                'type'            => $n['type'],
                'price_offer'     => $n['price'] ?? null,
                'deadline_offer'  => $n['deadline'] ?? null,
                'message'         => $n['message'],
                'created_at'      => $negCreated,
                'updated_at'      => now(),
            ]);
        }

        // conversation + chat messages
        $convId = DB::table('conversations')->insertGetId([
            'type'         => 'commission',
            'reference_id' => $commId,
            'buyer_id'     => $buyerId,
            'artist_id'    => $artistId,
            'created_at'   => $createdAt,
            'updated_at'   => now(),
        ]);

        $msgCreated = $createdAt->copy();
        foreach ($c['messages'] as $m) {
            $msgCreated = $msgCreated->copy()->addHours(rand(1, 18));
            $messageId = DB::table('messages')->insertGetId([
                'conversation_id' => $convId,
                'sender_id'       => $m['from'] === 'buyer' ? $buyerId : $artistId,
                'body'            => $m['body'],
                'read_at'         => $m['unread'] ?? false ? null : $msgCreated->copy()->addMinutes(rand(2, 60)),
                'created_at'      => $msgCreated,
                'updated_at'      => now(),
            ]);

            if (! empty($m['attachment'])) {
                $path = ImageDownloader::picsum('chat-attachments', "comm-{$commId}-msg-{$messageId}.jpg", "chat-{$commId}-{$messageId}", 800, 600);
                if ($path !== null) {
                    DB::table('message_attachments')->insert([
                        'message_id'    => $messageId,
                        'path'          => $path,
                        'type'          => 'image',
                        'original_name' => $m['attachment'],
                        'created_at'    => $msgCreated,
                        'updated_at'    => now(),
                    ]);
                }
            }
        }

        // wallet movement for paid commissions
        if (! empty($c['agreed_price']) && in_array($c['status'], ['in_progress', 'delivered', 'revision_requested', 'completed', 'disputed'], true)) {
            $walletId = $wallets[$artistId] ?? null;
            if ($walletId) {
                $price = (float) $c['agreed_price'];
                DB::table('wallet_transactions')->insert([
                    'wallet_id'      => $walletId,
                    'type'           => 'hold',
                    'amount'         => $price,
                    'reference_type' => 'App\\Models\\CommissionRequest',
                    'reference_id'   => $commId,
                    'description'    => "Payment held for commission «{$c['title']}»",
                    'created_at'     => $createdAt->copy()->addDays(2),
                    'updated_at'     => now(),
                ]);

                if ($c['status'] === 'completed') {
                    $commission = round($price * self::COMMISSION_RATE, 2);
                    $net        = round($price - $commission, 2);

                    DB::table('wallet_transactions')->insert([
                        'wallet_id'      => $walletId,
                        'type'           => 'release',
                        'amount'         => $net,
                        'reference_type' => 'App\\Models\\CommissionRequest',
                        'reference_id'   => $commId,
                        'description'    => "Commission released (after {$commission} EGP fee)",
                        'created_at'     => $completedAt,
                        'updated_at'     => now(),
                    ]);
                    DB::table('wallet_transactions')->insert([
                        'wallet_id'      => $walletId,
                        'type'           => 'commission_deduction',
                        'amount'         => $commission,
                        'reference_type' => 'App\\Models\\CommissionRequest',
                        'reference_id'   => $commId,
                        'description'    => "Platform commission ({$commission} EGP)",
                        'created_at'     => $completedAt,
                        'updated_at'     => now(),
                    ]);
                }
            }
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // CATALOG — 10 commissions covering every lifecycle state
    // ────────────────────────────────────────────────────────────────────────

    private function commissionCatalog(): array
    {
        return [
            // 1 — completed (Ahmed → Nour)
            [
                'buyer' => 'ahmed', 'artist' => 'nour', 'service_idx' => 0,
                'days_ago' => 35, 'status' => 'completed',
                'title' => 'Custom Name Necklace for Wedding Gift',
                'description' => "I need a custom 925 silver necklace with my mother's name «Fatma» in Arabic calligraphy. She loves minimalist jewelry. Would also like a small crescent charm.",
                'budget_min' => 600, 'budget_max' => 900, 'agreed_price' => 780,
                'payment' => 'stripe', 'revision_count' => 1,
                'deadline' => now()->subDays(15)->toDateString(),
                'negotiations' => [
                    ['from' => 'buyer',  'type' => 'message',       'message' => "Hi Nour! I need this for my mother's birthday next month. Can you do calligraphy?"],
                    ['from' => 'artist', 'type' => 'counter_offer', 'price' => 780, 'deadline' => now()->subDays(15)->toDateString(), 'message' => 'Of course! For the name + crescent charm I would price it at 780 EGP including gift box.'],
                    ['from' => 'buyer',  'type' => 'accept',        'message' => "Sounds great, let's go with 780 EGP."],
                ],
                'messages' => [
                    ['from' => 'buyer',  'body' => 'Just confirmed the order. Excited to see how it turns out 😊'],
                    ['from' => 'artist', 'body' => "Thank you Ahmed! I'll start working on the design sketch today."],
                    ['from' => 'artist', 'body' => 'Here is a rough sketch of the calligraphy layout.', 'attachment' => 'sketch-v1.jpg'],
                    ['from' => 'buyer',  'body' => 'This looks amazing! Can we make the crescent slightly larger?'],
                    ['from' => 'artist', 'body' => 'Done! The revised version is ready. Shipping it today.', 'attachment' => 'finished-piece.jpg'],
                    ['from' => 'buyer',  'body' => 'Got it! Absolutely beautiful. Thank you so much 🌹'],
                ],
            ],

            // 2 — completed (Sara → Layla, painting commission)
            [
                'buyer' => 'sara', 'artist' => 'layla', 'service_idx' => 0,
                'days_ago' => 45, 'status' => 'completed',
                'title' => 'Custom Watercolor Portrait of My Family',
                'description' => 'Watercolor portrait of my husband and our two children from this photo. A4 size, soft palette.',
                'budget_min' => 700, 'budget_max' => 1200, 'agreed_price' => 1100,
                'payment' => 'paypal', 'revision_count' => 0,
                'deadline' => now()->subDays(20)->toDateString(),
                'negotiations' => [
                    ['from' => 'buyer',  'type' => 'message', 'message' => "Hi Layla, I love your style! Can you do a portrait of 4 people?"],
                    ['from' => 'artist', 'type' => 'counter_offer', 'price' => 1100, 'deadline' => now()->subDays(20)->toDateString(), 'message' => 'Yes! For 4 figures in watercolor, A4 size, my price is 1100 EGP.'],
                    ['from' => 'buyer',  'type' => 'accept', 'message' => 'Accepted!'],
                ],
                'messages' => [
                    ['from' => 'artist', 'body' => 'Sketch done! Let me know what you think.', 'attachment' => 'pencil-sketch.jpg'],
                    ['from' => 'buyer',  'body' => 'Looks perfect, please proceed with paint.'],
                    ['from' => 'artist', 'body' => 'Final piece ready 🎨', 'attachment' => 'final-portrait.jpg'],
                    ['from' => 'buyer',  'body' => "I love it! Already framed and on the wall. Thank you!"],
                ],
            ],

            // 3 — pending (Sara → Karim, just submitted)
            [
                'buyer' => 'sara', 'artist' => 'karim', 'service_idx' => 2,
                'days_ago' => 1, 'status' => 'pending',
                'title' => 'Custom Ceramic Dinner Set for 4',
                'description' => 'Looking for a custom hand-made ceramic dinner set for 4 people — plates, bowls, mugs. Earthy tones with simple geometric pattern. House warming gift.',
                'budget_min' => 1500, 'budget_max' => 2500,
                'deadline' => now()->addDays(30)->toDateString(),
                'negotiations' => [
                    ['from' => 'buyer', 'type' => 'message', 'message' => 'Hi Karim! I saw your bowl set and loved the quality. Can you do a full dinner set?'],
                ],
                'messages' => [
                    ['from' => 'buyer', 'body' => 'Hi Karim! Just submitted a commission request. Looking forward to your quote!', 'unread' => true],
                ],
            ],

            // 4 — pending (Mariam → Yasmin)
            [
                'buyer' => 'mariam', 'artist' => 'yasmin', 'service_idx' => 0,
                'days_ago' => 2, 'status' => 'pending',
                'title' => 'Custom Leather Wallet for Husband',
                'description' => "Looking for a bifold wallet in dark brown leather with my husband's initials «AHM» tooled in the corner.",
                'budget_min' => 400, 'budget_max' => 700,
                'deadline' => now()->addDays(20)->toDateString(),
                'negotiations' => [
                    ['from' => 'buyer', 'type' => 'message', 'message' => 'Hi! Can you do a custom wallet with initials by next Friday?'],
                ],
                'messages' => [
                    ['from' => 'buyer', 'body' => 'Sent the request — looking forward to your reply!', 'unread' => true],
                ],
            ],

            // 5 — negotiating (Khaled → Omar, woodwork)
            [
                'buyer' => 'khaled', 'artist' => 'omar', 'service_idx' => 0,
                'days_ago' => 4, 'status' => 'negotiating',
                'title' => 'Custom Olive-Wood Cutting Board with Handle',
                'description' => 'Want a custom cutting board (40×28 cm) with a leather handle and engraved family name on the handle.',
                'budget_min' => 500, 'budget_max' => 800,
                'deadline' => now()->addDays(15)->toDateString(),
                'negotiations' => [
                    ['from' => 'buyer',  'type' => 'message',       'message' => 'Hi Omar! Can you make this with the handle and name?'],
                    ['from' => 'artist', 'type' => 'counter_offer', 'price' => 850, 'deadline' => now()->addDays(15)->toDateString(), 'message' => 'Yes — with leather handle + engraving the price would be 850 EGP. A bit above your max budget.'],
                    ['from' => 'buyer',  'type' => 'counter_offer', 'price' => 750, 'message' => 'Could we do 750 if I skip the leather handle?'],
                ],
                'messages' => [
                    ['from' => 'artist', 'body' => "Sure, I'll get back with a sketch tomorrow. Thanks for your patience.", 'unread' => true],
                ],
            ],

            // 6 — in_progress (Hassan → Mostafa, calligraphy)
            [
                'buyer' => 'hassan', 'artist' => 'mostafa', 'service_idx' => 0,
                'days_ago' => 14, 'status' => 'in_progress',
                'title' => 'Wedding Vows in Diwani Calligraphy',
                'description' => 'Hand-written wedding vows on archival paper. ~150 words. Diwani script. A3 size.',
                'budget_min' => 1000, 'budget_max' => 1800, 'agreed_price' => 1500,
                'payment' => 'stripe', 'revision_count' => 0,
                'deadline' => now()->addDays(10)->toDateString(),
                'negotiations' => [
                    ['from' => 'buyer',  'type' => 'message', 'message' => "Hi Mostafa, I'd love calligraphy of my wedding vows."],
                    ['from' => 'artist', 'type' => 'counter_offer', 'price' => 1500, 'deadline' => now()->addDays(10)->toDateString(), 'message' => 'Happy to take this on. 1500 EGP for A3 Diwani with one revision.'],
                    ['from' => 'buyer',  'type' => 'accept', 'message' => 'Confirmed.'],
                ],
                'messages' => [
                    ['from' => 'artist', 'body' => 'Started the layout sketch. Will share the first draft next week.'],
                    ['from' => 'buyer',  'body' => 'No rush! Take your time.'],
                ],
            ],

            // 7 — in_progress (Aya → Reem, macramé)
            [
                'buyer' => 'aya', 'artist' => 'reem', 'service_idx' => 0,
                'days_ago' => 9, 'status' => 'in_progress',
                'title' => 'Large Macramé Wall Hanging — Bedroom',
                'description' => 'Large macramé wall hanging (1.2m wide × 1.5m tall) in cream and dusty pink for our bedroom wall.',
                'budget_min' => 800, 'budget_max' => 1500, 'agreed_price' => 1200,
                'payment' => 'stripe', 'revision_count' => 0,
                'deadline' => now()->addDays(7)->toDateString(),
                'negotiations' => [
                    ['from' => 'buyer',  'type' => 'message', 'message' => 'Hi Reem! Need a custom hanging in cream + pink.'],
                    ['from' => 'artist', 'type' => 'counter_offer', 'price' => 1200, 'deadline' => now()->addDays(7)->toDateString(), 'message' => 'Sure, that size with the dyed cord — 1200 EGP.'],
                    ['from' => 'buyer',  'type' => 'accept', 'message' => 'Sounds good!'],
                ],
                'messages' => [
                    ['from' => 'artist', 'body' => 'Started knotting today. Will send a progress photo soon.'],
                    ['from' => 'buyer',  'body' => 'Excited to see it!'],
                    ['from' => 'artist', 'body' => "Halfway done. Here's a peek 👀", 'attachment' => 'wip-macrame.jpg'],
                ],
            ],

            // 8 — delivered (Heba → Tarek)
            [
                'buyer' => 'heba', 'artist' => 'tarek', 'service_idx' => 0,
                'days_ago' => 18, 'status' => 'delivered',
                'title' => 'Origami Decor for Engagement Party',
                'description' => '300 origami cranes in ivory, pink, and gold for an engagement party. Need them in 10 days.',
                'budget_min' => 600, 'budget_max' => 1200, 'agreed_price' => 950,
                'payment' => 'cod', 'revision_count' => 0,
                'deadline' => now()->subDays(2)->toDateString(),
                'negotiations' => [
                    ['from' => 'buyer',  'type' => 'message', 'message' => 'Need 300 cranes by next week!'],
                    ['from' => 'artist', 'type' => 'counter_offer', 'price' => 950, 'deadline' => now()->subDays(2)->toDateString(), 'message' => '300 cranes in your colors: 950 EGP. Doable in 8 days.'],
                    ['from' => 'buyer',  'type' => 'accept', 'message' => 'Booked!'],
                ],
                'messages' => [
                    ['from' => 'artist', 'body' => 'Folded ~100 today, on track 🎌'],
                    ['from' => 'artist', 'body' => 'Done! Shipping today.', 'attachment' => 'cranes-bundle.jpg'],
                    ['from' => 'buyer',  'body' => 'Just delivered — they look beautiful! Will mark received once I arrange them.', 'unread' => true],
                ],
            ],

            // 9 — revision_requested (Youssef → Dina)
            [
                'buyer' => 'youssef', 'artist' => 'dina', 'service_idx' => 0,
                'days_ago' => 25, 'status' => 'revision_requested',
                'title' => 'Custom Wedding Soap Favors — 60 pieces',
                'description' => '60 mini soaps with sticker labels for our wedding favors. Lavender scent, white packaging.',
                'budget_min' => 800, 'budget_max' => 1500, 'agreed_price' => 1300,
                'payment' => 'paypal', 'revision_count' => 1,
                'deadline' => now()->subDays(5)->toDateString(),
                'negotiations' => [
                    ['from' => 'buyer',  'type' => 'message', 'message' => 'Hi Dina, can you do 60 wedding favor soaps?'],
                    ['from' => 'artist', 'type' => 'counter_offer', 'price' => 1300, 'deadline' => now()->subDays(5)->toDateString(), 'message' => 'Absolutely. 60 mini soaps + custom labels = 1300 EGP.'],
                    ['from' => 'buyer',  'type' => 'accept', 'message' => 'Booked!'],
                ],
                'messages' => [
                    ['from' => 'artist', 'body' => "Here's a sample for approval before I make all 60.", 'attachment' => 'soap-sample.jpg'],
                    ['from' => 'buyer',  'body' => 'Love it but the label font is too thin — can you make it bolder?'],
                ],
            ],

            // 10 — disputed (Nada → Hana, but Hana is 'closed' — older request)
            [
                'buyer' => 'nada', 'artist' => 'hana', 'service_idx' => 0,
                'days_ago' => 40, 'status' => 'disputed',
                'title' => 'Custom Embroidered Tapestry for Living Room',
                'description' => 'Large tapestry (1m × 1.4m) with custom Nubian motif in burgundy and gold for my living room.',
                'budget_min' => 1200, 'budget_max' => 2500, 'agreed_price' => 2200,
                'payment' => 'stripe', 'revision_count' => 2,
                'deadline' => now()->subDays(10)->toDateString(),
                'negotiations' => [
                    ['from' => 'buyer',  'type' => 'message', 'message' => 'Hi Hana, need a custom tapestry for my living room.'],
                    ['from' => 'artist', 'type' => 'counter_offer', 'price' => 2200, 'deadline' => now()->subDays(10)->toDateString(), 'message' => 'Yes — that size and color combo, 2200 EGP, 30 days.'],
                    ['from' => 'buyer',  'type' => 'accept', 'message' => 'Booked.'],
                ],
                'messages' => [
                    ['from' => 'artist', 'body' => 'WIP photo at the loom.', 'attachment' => 'loom-progress.jpg'],
                    ['from' => 'buyer',  'body' => 'It looks much darker than what we discussed. The gold is missing.'],
                    ['from' => 'artist', 'body' => "It's the lighting in the photo — the gold thread is there. Will send a daylight photo."],
                    ['from' => 'buyer',  'body' => 'Received the finished piece — the gold is barely visible. This is not what I paid for. Opening a dispute.', 'unread' => true],
                ],
            ],
        ];
    }
}
