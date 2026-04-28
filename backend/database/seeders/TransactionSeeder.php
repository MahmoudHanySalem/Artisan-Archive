<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Seeds the transactional layer of the demo:
 *   - 10 artist wallets
 *   - 28 orders with order_items (mixed lifecycle states)
 *   - 30 product reviews on delivered orders
 *   - 80+ wallet transactions consistent with order/refund history
 *   - 3 buyer carts populated with items
 *   - ~30 favorites (products + services) across buyers
 *
 * Depends on: UserSeeder, CatalogSeeder, CategorySeeder, PlatformSettingsSeeder.
 */
class TransactionSeeder extends Seeder
{
    private const COMMISSION_RATE = 0.10;

    public function run(): void
    {
        $this->command->info('Seeding wallets, orders, reviews, carts, favorites...');

        $artists  = UserSeeder::getArtistIds();
        $buyers   = UserSeeder::getBuyerIds();
        $products = $this->productMap();
        $services = $this->serviceMap();

        $wallets   = $this->seedWallets($artists);
        $orderRefs = $this->seedOrders($buyers, $artists, $products, $wallets);
        $this->seedReviews($orderRefs, $buyers, $products);
        $this->backfillReviews($buyers, $artists, $products, $wallets);
        $this->updateProductAggregates();
        $this->finalizeWalletBalances($wallets);
        $this->seedCarts($buyers, $products);
        $this->seedFavorites($buyers, $products, $services);

        $this->command->info('  ✓ wallets, orders, reviews, carts, favorites seeded');
    }

    // ────────────────────────────────────────────────────────────────────────
    // PRODUCT / SERVICE LOOKUP
    // ────────────────────────────────────────────────────────────────────────

    /** Map "artist_handle:0..4" -> product_id, indexed by creation order */
    private function productMap(): array
    {
        $artists = UserSeeder::getArtistIds();
        $map = [];
        foreach ($artists as $handle => $artistId) {
            $rows = DB::table('products')->where('artist_id', $artistId)->orderBy('id')->pluck('id')->toArray();
            foreach ($rows as $idx => $productId) {
                $map["{$handle}:{$idx}"] = $productId;
            }
        }
        return $map;
    }

    private function serviceMap(): array
    {
        $artists = UserSeeder::getArtistIds();
        $map = [];
        foreach ($artists as $handle => $artistId) {
            $rows = DB::table('artist_services')->where('artist_id', $artistId)->orderBy('id')->pluck('id')->toArray();
            foreach ($rows as $idx => $serviceId) {
                $map["{$handle}:{$idx}"] = $serviceId;
            }
        }
        return $map;
    }

    // ────────────────────────────────────────────────────────────────────────
    // WALLETS — empty rows; balances written at the end after all transactions.
    // ────────────────────────────────────────────────────────────────────────

    private function seedWallets(array $artists): array
    {
        $wallets = [];
        foreach ($artists as $handle => $artistId) {
            $wallets[$handle] = DB::table('wallets')->insertGetId([
                'artist_id'         => $artistId,
                'available_balance' => 0,
                'pending_balance'   => 0,
                'total_earned'      => 0,
                'created_at'        => now()->subDays(rand(60, 200)),
                'updated_at'        => now(),
            ]);
        }
        return $wallets;
    }

    // ────────────────────────────────────────────────────────────────────────
    // ORDERS — 28 orders across lifecycle states.
    //
    // Each entry = [
    //    'buyer'        => 'ahmed',
    //    'days_ago'     => 25,                 // when placed
    //    'status'       => 'delivered',
    //    'payment'      => 'cod'|'stripe'|'paypal',
    //    'items'        => [['nour:0', 1], ['karim:0', 2]],   // [product_handle, qty]
    //    'shipping'     => 'home'|'work',
    // ]
    // ────────────────────────────────────────────────────────────────────────

    private function seedOrders(array $buyers, array $artists, array $products, array $wallets): array
    {
        $orderRefs = [];   // returned: list of [order_id, buyer_handle, items[]]
        $orderNum  = 1;
        $txQueue   = []; // collected wallet transactions to batch-insert

        $catalog = $this->orderCatalog();

        foreach ($catalog as $o) {
            $buyerId   = $buyers[$o['buyer']];
            $createdAt = now()->subDays($o['days_ago']);
            $deliveredAt = null;

            // Compute totals
            $itemRows = [];
            $subtotal = 0;
            foreach ($o['items'] as [$prodHandle, $qty]) {
                $productId = $products[$prodHandle];
                $product   = DB::table('products')->where('id', $productId)->first();
                $unit      = (float) $product->price;
                $sub       = round($unit * $qty, 2);
                $subtotal += $sub;
                $itemRows[] = [
                    'product_id'      => $productId,
                    'artist_id'       => $product->artist_id,
                    'quantity'        => $qty,
                    'unit_price_egp'  => $unit,
                    'subtotal_egp'    => $sub,
                ];
            }
            $shippingCost = 30 + rand(0, 5) * 5; // 30..55
            $total = round($subtotal + $shippingCost, 2);

            if ($o['status'] === 'delivered' || $o['status'] === 'refund_requested' || $o['status'] === 'refunded') {
                $deliveredAt = now()->subDays(max(0, $o['days_ago'] - rand(5, 12)));
            }

            $payStatus = match (true) {
                $o['payment'] === 'cod' && in_array($o['status'], ['placed', 'confirmed', 'shipped'], true) => 'pending',
                $o['payment'] === 'cod' && $o['status'] === 'delivered' => 'paid',
                $o['payment'] === 'cod' && $o['status'] === 'cancelled' => 'pending',
                $o['status'] === 'cancelled' => 'failed',
                $o['status'] === 'refunded'  => 'refunded',
                default => 'paid',
            };

            $shippingAddr = $this->shippingAddrFor($o['buyer'], $o['shipping']);

            $orderId = DB::table('orders')->insertGetId([
                'buyer_id'                 => $buyerId,
                'order_number'             => sprintf('ORD-2026-%04d', $orderNum++),
                'status'                   => $o['status'],
                'total_egp'                => $total,
                'shipping_cost_egp'        => $shippingCost,
                'payment_method'           => $o['payment'],
                'payment_status'           => $payStatus,
                'stripe_payment_intent_id' => $o['payment'] === 'stripe' && $payStatus === 'paid' ? 'pi_' . bin2hex(random_bytes(8)) : null,
                'paypal_order_id'          => $o['payment'] === 'paypal' && $payStatus === 'paid' ? strtoupper(bin2hex(random_bytes(8))) : null,
                'shipping_address'         => json_encode($shippingAddr),
                'notes'                    => $o['notes'] ?? null,
                'delivered_at'             => $deliveredAt,
                'created_at'               => $createdAt,
                'updated_at'               => now(),
            ]);

            // Insert items
            $itemTimestamps = ['created_at' => $createdAt, 'updated_at' => now()];
            foreach ($itemRows as $row) {
                DB::table('order_items')->insert(array_merge($row, ['order_id' => $orderId], $itemTimestamps));
            }

            // Wallet transactions per artist for paid orders
            if ($payStatus === 'paid' || ($payStatus === 'pending' && $o['payment'] === 'cod' && in_array($o['status'], ['confirmed', 'shipped'], true))) {
                $perArtist = [];
                foreach ($itemRows as $row) {
                    $perArtist[$row['artist_id']] = ($perArtist[$row['artist_id']] ?? 0) + $row['subtotal_egp'];
                }

                foreach ($perArtist as $artistId => $amount) {
                    $walletHandle = array_search($artistId, $artists, true);
                    $walletId     = $wallets[$walletHandle];

                    // hold (always when there's any flow of money)
                    $txQueue[] = [
                        'wallet_id' => $walletId, 'type' => 'hold', 'amount' => $amount,
                        'reference_type' => 'App\\Models\\Order', 'reference_id' => $orderId,
                        'description' => "Payment held for order #ORD-2026-" . sprintf('%04d', $orderNum - 1),
                        'created_at' => $createdAt, 'updated_at' => now(),
                    ];

                    // release + commission only if delivered
                    if ($o['status'] === 'delivered') {
                        $commission = round($amount * self::COMMISSION_RATE, 2);
                        $net        = round($amount - $commission, 2);

                        $txQueue[] = [
                            'wallet_id' => $walletId, 'type' => 'release', 'amount' => $net,
                            'reference_type' => 'App\\Models\\Order', 'reference_id' => $orderId,
                            'description' => "Payment released for order (after {$commission} EGP fee)",
                            'created_at' => $deliveredAt ?? $createdAt, 'updated_at' => now(),
                        ];

                        $txQueue[] = [
                            'wallet_id' => $walletId, 'type' => 'commission_deduction', 'amount' => $commission,
                            'reference_type' => 'App\\Models\\Order', 'reference_id' => $orderId,
                            'description' => "Platform commission ({$commission} EGP)",
                            'created_at' => $deliveredAt ?? $createdAt, 'updated_at' => now(),
                        ];
                    }
                }
            }

            $orderRefs[] = [
                'id'       => $orderId,
                'buyer'    => $o['buyer'],
                'status'   => $o['status'],
                'items'    => $o['items'],
                'created_at' => $createdAt,
            ];
        }

        // Batch-insert all collected wallet transactions
        if (! empty($txQueue)) {
            foreach (array_chunk($txQueue, 50) as $chunk) {
                DB::table('wallet_transactions')->insert($chunk);
            }
        }

        return $orderRefs;
    }

    // ────────────────────────────────────────────────────────────────────────
    // PRODUCT REVIEWS — only on delivered orders (verified-purchase rule)
    // ────────────────────────────────────────────────────────────────────────

    private function seedReviews(array $orderRefs, array $buyers, array $products): void
    {
        $reviewBank = [
            5 => [
                'Absolutely stunning! Quality is incredible, exceeded my expectations.',
                'Beautiful piece, exactly as described. Will order again.',
                'The artist was very responsive. Item arrived perfectly packaged.',
                'Hand-crafted quality you can feel. Worth every pound.',
                'My new favorite item. So unique and well-made.',
                'Got it as a gift and it was a huge hit. Thank you!',
                'Excellent craftsmanship. Highly recommend this artist.',
            ],
            4 => [
                'Great product, looks just like the photos. Shipping was fast.',
                'Really happy with this purchase. Solid quality.',
                'Nice piece, would buy from this artist again.',
                'Good value for the price. Ships well-packaged.',
                'Liked it a lot. Slightly different shade than expected but still beautiful.',
            ],
            3 => [
                'It is okay. Not bad but not amazing either.',
                "Decent quality but the description was a bit misleading.",
                'Took longer to arrive than promised. Quality is fine.',
            ],
            2 => [
                'Unfortunately the item had a small crack. Artist offered a partial refund.',
            ],
        ];

        foreach ($orderRefs as $ref) {
            if ($ref['status'] !== 'delivered') {
                continue;
            }
            // ~70% chance the buyer leaves a review per item
            foreach ($ref['items'] as [$prodHandle, $qty]) {
                if (rand(0, 100) > 70) {
                    continue;
                }
                $rating = $this->weightedRating();
                $bucket = $reviewBank[$rating] ?? $reviewBank[5];
                $comment = $bucket[array_rand($bucket)];

                DB::table('product_reviews')->insert([
                    'product_id' => $products[$prodHandle],
                    'buyer_id'   => $buyers[$ref['buyer']],
                    'order_id'   => $ref['id'],
                    'rating'     => $rating,
                    'comment'    => $comment,
                    'created_at' => $ref['created_at']->copy()->addDays(rand(7, 14)),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    private function weightedRating(): int
    {
        // Weighted: most reviews 4-5, occasional 3, rare 2
        $r = rand(1, 100);
        if ($r <= 55) return 5;
        if ($r <= 85) return 4;
        if ($r <= 95) return 3;
        return 2;
    }

    // ────────────────────────────────────────────────────────────────────────
    // REVIEW BACKFILL
    //
    // Ensures every product has at least 3 reviews by creating small "review-only"
    // delivered orders (1 item each). Without this, ~33 of the 50 products would
    // never appear in any narrative order and would render as "No reviews yet".
    //
    // Each backfill order is a normal `delivered` order with matching wallet
    // hold + release + commission_deduction transactions, so wallet balances
    // remain consistent.
    // ────────────────────────────────────────────────────────────────────────

    private function backfillReviews(array $buyers, array $artists, array $products, array $wallets): void
    {
        $reviewBank = [
            5 => [
                'Stunning quality, exactly what I hoped for. Will buy again!',
                'Amazing piece. Packaging was beautiful too — felt like opening a gift.',
                'Beyond my expectations. The artist clearly puts love into every item.',
                'Perfect in every way. Got many compliments already!',
                'I keep coming back to this artist — never disappoints.',
                'Worth every pound. The craftsmanship is top tier.',
                'My favorite recent purchase. Beautiful detail.',
                'Honestly five-star treatment from order to delivery.',
                'Looks even better in person than in the photos.',
                'Wonderful artist, super communicative. Highly recommend.',
            ],
            4 => [
                'Beautiful piece, just as described. Shipping took a couple of days extra.',
                'Really happy with this — minor finishing details could be neater but overall great.',
                'Solid quality. Would order again from this artist.',
                'Looks lovely. Color is slightly different from photos but still beautiful.',
                'Good value, fast shipping, well-packaged.',
                'Like it a lot. Small price tag for handmade quality.',
                'Pleased with the purchase, will definitely browse the shop again.',
            ],
            3 => [
                "It's nice but the size felt a bit smaller than I expected.",
                'Decent quality. Took longer to arrive than promised.',
                'Liked it overall but the finish could be a bit smoother.',
                'Good craftsmanship, slightly different shade than the listing photos.',
            ],
            2 => [
                'Item arrived a bit damaged. Artist offered a partial refund which I appreciated.',
                'Did not match the listing photos as closely as I hoped.',
            ],
        ];

        $productIdToArtistId = DB::table('products')->pluck('artist_id', 'id')->toArray();
        $productIdToPrice    = DB::table('products')->pluck('price', 'id')->toArray();
        $productIdToTitle    = DB::table('products')->pluck('title', 'id')->toArray();

        $artistIdToHandle = array_flip($artists);
        $buyerList        = array_values($buyers);

        $orderNumStart = (int) (DB::table('orders')->max('id') ?? 0) + 1;
        $orderNum      = $orderNumStart;

        $orderRows           = [];
        $orderItemRowsByOrd  = [];
        $reviewRows          = [];
        $walletTxRows        = [];

        foreach (array_keys($productIdToArtistId) as $productId) {
            $existing = DB::table('product_reviews')->where('product_id', $productId)->count();
            $needed   = max(0, rand(3, 6) - $existing);
            if ($needed === 0) {
                continue;
            }

            $artistId = $productIdToArtistId[$productId];
            $price    = (float) $productIdToPrice[$productId];
            $walletId = $wallets[$artistIdToHandle[$artistId] ?? null] ?? null;

            // Pick distinct buyers for the reviews
            shuffle($buyerList);
            $picked = array_slice($buyerList, 0, $needed);

            foreach ($picked as $buyerId) {
                $createdAt   = now()->subDays(rand(40, 365));
                $deliveredAt = $createdAt->copy()->addDays(rand(3, 14));

                $orderId = DB::table('orders')->insertGetId([
                    'buyer_id'          => $buyerId,
                    'order_number'      => sprintf('ORD-2026-%04d', $orderNum++),
                    'status'            => 'delivered',
                    'total_egp'         => $price + 30,
                    'shipping_cost_egp' => 30,
                    'payment_method'    => rand(0, 1) ? 'cod' : 'stripe',
                    'payment_status'    => 'paid',
                    'shipping_address'  => json_encode([
                        'name'        => 'Demo Buyer',
                        'phone'       => '01' . rand(0, 5) . str_pad((string) rand(0, 99999999), 8, '0', STR_PAD_LEFT),
                        'governorate' => 'Cairo',
                        'city'        => 'Demo City',
                        'address'     => 'Apt 1, Building 1',
                    ]),
                    'delivered_at'      => $deliveredAt,
                    'created_at'        => $createdAt,
                    'updated_at'        => now(),
                ]);

                DB::table('order_items')->insert([
                    'order_id'       => $orderId,
                    'product_id'     => $productId,
                    'artist_id'      => $artistId,
                    'quantity'       => 1,
                    'unit_price_egp' => $price,
                    'subtotal_egp'   => $price,
                    'created_at'     => $createdAt,
                    'updated_at'     => now(),
                ]);

                // Wallet flow: hold + release + commission_deduction
                if ($walletId) {
                    $commission = round($price * self::COMMISSION_RATE, 2);
                    $net        = round($price - $commission, 2);

                    $walletTxRows[] = [
                        'wallet_id' => $walletId, 'type' => 'hold', 'amount' => $price,
                        'reference_type' => 'App\\Models\\Order', 'reference_id' => $orderId,
                        'description' => "Payment held for order (review backfill)",
                        'created_at' => $createdAt, 'updated_at' => now(),
                    ];
                    $walletTxRows[] = [
                        'wallet_id' => $walletId, 'type' => 'release', 'amount' => $net,
                        'reference_type' => 'App\\Models\\Order', 'reference_id' => $orderId,
                        'description' => "Payment released (after {$commission} EGP fee)",
                        'created_at' => $deliveredAt, 'updated_at' => now(),
                    ];
                    $walletTxRows[] = [
                        'wallet_id' => $walletId, 'type' => 'commission_deduction', 'amount' => $commission,
                        'reference_type' => 'App\\Models\\Order', 'reference_id' => $orderId,
                        'description' => "Platform commission ({$commission} EGP)",
                        'created_at' => $deliveredAt, 'updated_at' => now(),
                    ];
                }

                // Review (always — that's the whole point of the backfill)
                $rating  = $this->weightedRating();
                $bucket  = $reviewBank[$rating] ?? $reviewBank[5];
                $comment = $bucket[array_rand($bucket)];

                $reviewRows[] = [
                    'product_id' => $productId,
                    'buyer_id'   => $buyerId,
                    'order_id'   => $orderId,
                    'rating'     => $rating,
                    'comment'    => $comment,
                    'created_at' => $deliveredAt->copy()->addDays(rand(2, 14)),
                    'updated_at' => now(),
                ];
            }
        }

        // Batch insert reviews + wallet txs
        if (! empty($reviewRows)) {
            foreach (array_chunk($reviewRows, 100) as $chunk) {
                DB::table('product_reviews')->insert($chunk);
            }
        }
        if (! empty($walletTxRows)) {
            foreach (array_chunk($walletTxRows, 100) as $chunk) {
                DB::table('wallet_transactions')->insert($chunk);
            }
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // PRODUCT AGGREGATES — recompute total_reviews + average_rating + sales_count
    // ────────────────────────────────────────────────────────────────────────

    private function updateProductAggregates(): void
    {
        $stats = DB::table('product_reviews')
            ->selectRaw('product_id, COUNT(*) as n, AVG(rating) as avg')
            ->groupBy('product_id')
            ->get();

        foreach ($stats as $row) {
            DB::table('products')->where('id', $row->product_id)->update([
                'total_reviews'  => (int) $row->n,
                'average_rating' => round((float) $row->avg, 2),
            ]);
        }

        $sales = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->whereIn('orders.status', ['confirmed', 'shipped', 'delivered'])
            ->selectRaw('order_items.product_id, SUM(order_items.quantity) as sold')
            ->groupBy('order_items.product_id')
            ->get();

        foreach ($sales as $row) {
            DB::table('products')->where('id', $row->product_id)->update([
                'sales_count' => (int) $row->sold,
            ]);
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // WALLET BALANCES — derived from transactions
    // ────────────────────────────────────────────────────────────────────────

    private function finalizeWalletBalances(array $wallets): void
    {
        foreach ($wallets as $walletId) {
            $txs = DB::table('wallet_transactions')->where('wallet_id', $walletId)->get();

            $available = 0.0;
            $pending   = 0.0;
            $earned    = 0.0;

            foreach ($txs as $tx) {
                $amt = (float) $tx->amount;
                switch ($tx->type) {
                    case 'hold':
                        $pending += $amt;
                        $earned  += $amt;
                        break;
                    case 'release':
                        $pending -= $amt;          // amount stored in release is the NET (after fee)
                        // we need to subtract the gross from pending; gross = net + commission
                        // since we recorded the commission as a separate row, fetch and adjust:
                        break;
                    case 'commission_deduction':
                        $pending -= $amt;          // bring pending down by the fee portion
                        $earned  -= $amt;          // commission was earned then taken back
                        $available += 0;           // commission goes to platform, not artist
                        break;
                    case 'debit':
                        $available -= $amt;
                        break;
                    case 'refund':
                        $pending -= min($pending, $amt);
                        $available -= max(0, $amt - min($pending, $amt));
                        $earned -= $amt;
                        break;
                }
            }

            // Second pass: add release amounts to available (release stores net)
            foreach ($txs as $tx) {
                if ($tx->type === 'release') {
                    $available += (float) $tx->amount;
                }
            }

            DB::table('wallets')->where('id', $walletId)->update([
                'available_balance' => round(max(0, $available), 2),
                'pending_balance'   => round(max(0, $pending),   2),
                'total_earned'      => round(max(0, $earned),    2),
                'updated_at'        => now(),
            ]);
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // CARTS — populate 3 buyers' carts
    // ────────────────────────────────────────────────────────────────────────

    private function seedCarts(array $buyers, array $products): void
    {
        $cartContents = [
            'sara'  => [['nour:1', 1], ['karim:0', 2], ['hana:0', 1]],
            'mariam'=> [['yasmin:0', 1], ['dina:0', 2]],
            'aya'   => [['layla:2', 1], ['mostafa:0', 1], ['reem:0', 1], ['tarek:1', 2]],
        ];

        foreach ($cartContents as $buyerHandle => $items) {
            $cartId = DB::table('carts')->insertGetId([
                'buyer_id'   => $buyers[$buyerHandle],
                'created_at' => now()->subDays(rand(1, 7)),
                'updated_at' => now(),
            ]);

            foreach ($items as [$handle, $qty]) {
                DB::table('cart_items')->insert([
                    'cart_id'    => $cartId,
                    'product_id' => $products[$handle],
                    'quantity'   => $qty,
                    'created_at' => now()->subDays(rand(0, 5)),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // FAVORITES — every buyer favorites a few products + 1-2 services
    // ────────────────────────────────────────────────────────────────────────

    private function seedFavorites(array $buyers, array $products, array $services): void
    {
        $productKeys = array_keys($products);
        $serviceKeys = array_keys($services);

        foreach ($buyers as $handle => $userId) {
            // Favorite 2-5 products
            $picks = array_rand($productKeys, min(rand(2, 5), count($productKeys)));
            $picks = is_array($picks) ? $picks : [$picks];
            foreach ($picks as $idx) {
                DB::table('favorites')->insertOrIgnore([
                    'user_id'          => $userId,
                    'favoritable_type' => 'App\\Models\\Product',
                    'favoritable_id'   => $products[$productKeys[$idx]],
                    'created_at'       => now()->subDays(rand(1, 60)),
                    'updated_at'       => now(),
                ]);
            }

            // Favorite 1-2 services
            $picks = array_rand($serviceKeys, min(rand(1, 2), count($serviceKeys)));
            $picks = is_array($picks) ? $picks : [$picks];
            foreach ($picks as $idx) {
                DB::table('favorites')->insertOrIgnore([
                    'user_id'          => $userId,
                    'favoritable_type' => 'App\\Models\\ArtistService',
                    'favoritable_id'   => $services[$serviceKeys[$idx]],
                    'created_at'       => now()->subDays(rand(1, 60)),
                    'updated_at'       => now(),
                ]);
            }
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // SHIPPING ADDR HELPER
    // ────────────────────────────────────────────────────────────────────────

    private function shippingAddrFor(string $buyerHandle, string $which): array
    {
        $meta = UserSeeder::BUYER_HANDLES[$buyerHandle];
        return [
            'name'        => $meta['name'],
            'phone'       => '01' . rand(0, 5) . str_pad((string) rand(0, 99999999), 8, '0', STR_PAD_LEFT),
            'governorate' => $meta['governorate'],
            'city'        => $which === 'work' ? 'Office Park' : 'Residential Area',
            'address'     => $which === 'work' ? 'Office Tower, Floor 4' : 'Apartment 12, Building 5',
        ];
    }

    // ────────────────────────────────────────────────────────────────────────
    // ORDER CATALOG (28 entries across all lifecycle states)
    // ────────────────────────────────────────────────────────────────────────

    private function orderCatalog(): array
    {
        return [
            // ─ delivered (11) ─
            ['buyer' => 'ahmed',  'days_ago' => 30, 'status' => 'delivered', 'payment' => 'cod',    'shipping' => 'home', 'items' => [['nour:0', 1], ['karim:0', 1]]],
            ['buyer' => 'sara',   'days_ago' => 28, 'status' => 'delivered', 'payment' => 'stripe', 'shipping' => 'home', 'items' => [['hana:0', 1], ['hana:1', 1]]],
            ['buyer' => 'ahmed',  'days_ago' => 22, 'status' => 'delivered', 'payment' => 'cod',    'shipping' => 'home', 'items' => [['karim:1', 1], ['karim:3', 1]]],
            ['buyer' => 'mariam', 'days_ago' => 25, 'status' => 'delivered', 'payment' => 'stripe', 'shipping' => 'home', 'items' => [['yasmin:0', 1]]],
            ['buyer' => 'khaled', 'days_ago' => 19, 'status' => 'delivered', 'payment' => 'cod',    'shipping' => 'work', 'items' => [['layla:2', 1], ['layla:0', 1]]],
            ['buyer' => 'nada',   'days_ago' => 16, 'status' => 'delivered', 'payment' => 'paypal', 'shipping' => 'home', 'items' => [['dina:0', 2], ['dina:3', 1]]],
            ['buyer' => 'hassan', 'days_ago' => 18, 'status' => 'delivered', 'payment' => 'cod',    'shipping' => 'home', 'items' => [['omar:0', 1], ['omar:3', 1]]],
            ['buyer' => 'aya',    'days_ago' => 14, 'status' => 'delivered', 'payment' => 'stripe', 'shipping' => 'home', 'items' => [['mostafa:2', 2]]],
            ['buyer' => 'youssef','days_ago' => 12, 'status' => 'delivered', 'payment' => 'cod',    'shipping' => 'home', 'items' => [['reem:0', 1]]],
            ['buyer' => 'heba',   'days_ago' => 10, 'status' => 'delivered', 'payment' => 'stripe', 'shipping' => 'work', 'items' => [['tarek:1', 1], ['mostafa:2', 1]]],
            ['buyer' => 'sara',   'days_ago' => 8,  'status' => 'delivered', 'payment' => 'cod',    'shipping' => 'home', 'items' => [['nour:2', 1]]],

            // ─ shipped (4) ─
            ['buyer' => 'ahmed',  'days_ago' => 5,  'status' => 'shipped',   'payment' => 'cod',    'shipping' => 'home', 'items' => [['hana:2', 1]]],
            ['buyer' => 'mariam', 'days_ago' => 4,  'status' => 'shipped',   'payment' => 'stripe', 'shipping' => 'home', 'items' => [['yasmin:3', 1]]],
            ['buyer' => 'nada',   'days_ago' => 3,  'status' => 'shipped',   'payment' => 'paypal', 'shipping' => 'home', 'items' => [['layla:1', 1]]],
            ['buyer' => 'aya',    'days_ago' => 6,  'status' => 'shipped',   'payment' => 'cod',    'shipping' => 'home', 'items' => [['reem:2', 1], ['reem:4', 2]]],

            // ─ confirmed (3) ─
            ['buyer' => 'khaled', 'days_ago' => 2,  'status' => 'confirmed', 'payment' => 'stripe', 'shipping' => 'work', 'items' => [['omar:1', 1]]],
            ['buyer' => 'hassan', 'days_ago' => 2,  'status' => 'confirmed', 'payment' => 'paypal', 'shipping' => 'home', 'items' => [['mostafa:0', 1], ['mostafa:1', 1]]],
            ['buyer' => 'youssef','days_ago' => 1,  'status' => 'confirmed', 'payment' => 'stripe', 'shipping' => 'home', 'items' => [['dina:1', 1]]],

            // ─ placed (4) ─
            ['buyer' => 'ahmed',  'days_ago' => 1,  'status' => 'placed',    'payment' => 'cod',    'shipping' => 'home', 'items' => [['nour:1', 1], ['nour:2', 1]]],
            ['buyer' => 'sara',   'days_ago' => 1,  'status' => 'placed',    'payment' => 'cod',    'shipping' => 'home', 'items' => [['karim:1', 1]]],
            ['buyer' => 'heba',   'days_ago' => 0,  'status' => 'placed',    'payment' => 'stripe', 'shipping' => 'home', 'items' => [['tarek:0', 1]]],
            ['buyer' => 'aya',    'days_ago' => 0,  'status' => 'placed',    'payment' => 'cod',    'shipping' => 'home', 'items' => [['layla:0', 1]]],

            // ─ cancelled (3) ─
            ['buyer' => 'mariam', 'days_ago' => 11, 'status' => 'cancelled', 'payment' => 'cod',    'shipping' => 'home', 'items' => [['nour:0', 1]],         'notes' => 'Buyer cancelled before shipment'],
            ['buyer' => 'nada',   'days_ago' => 9,  'status' => 'cancelled', 'payment' => 'stripe', 'shipping' => 'home', 'items' => [['hana:3', 1]],         'notes' => 'Card declined'],
            ['buyer' => 'khaled', 'days_ago' => 6,  'status' => 'cancelled', 'payment' => 'cod',    'shipping' => 'work', 'items' => [['omar:2', 1]],         'notes' => 'Out of stock at fulfilment'],

            // ─ refund_requested (2) ─
            ['buyer' => 'ahmed',  'days_ago' => 9,  'status' => 'refund_requested', 'payment' => 'stripe', 'shipping' => 'home', 'items' => [['yasmin:2', 1]], 'notes' => 'Item arrived with damaged stitching'],
            ['buyer' => 'sara',   'days_ago' => 13, 'status' => 'refund_requested', 'payment' => 'cod',    'shipping' => 'home', 'items' => [['reem:3', 1]],   'notes' => 'Wrong color shipped'],

            // ─ refunded (1) ─
            ['buyer' => 'hassan', 'days_ago' => 24, 'status' => 'refunded',  'payment' => 'paypal', 'shipping' => 'home', 'items' => [['tarek:4', 1]],          'notes' => 'Refund processed'],
        ];
    }
}
