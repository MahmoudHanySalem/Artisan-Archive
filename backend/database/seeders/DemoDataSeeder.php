<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;

/**
 * Seeds realistic demo data for Release 1 tables:
 *   users, artist_profiles, products, product_images,
 *   wallets, wallet_transactions, orders, order_items,
 *   product_reviews, commission_requests, commission_negotiations,
 *   conversations, messages, app_notifications
 */
class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        // ------------------------------------------------------------------
        // 1. USERS — 3 artists, 2 buyers
        // ------------------------------------------------------------------
        $artists = [];
        $buyers  = [];

        $artistData = [
            [
                'name'       => 'Nour El-Masry',
                'username'   => 'nour_crafts',
                'email'      => 'nour@demo.local',
                'bio'        => 'Handmade jewelry artist from Cairo, specializing in silver and gemstone pieces.',
                'governorate'=> 'Cairo',
            ],
            [
                'name'       => 'Karim Salah',
                'username'   => 'karim_pottery',
                'email'      => 'karim@demo.local',
                'bio'        => 'Pottery and ceramics studio owner in Alexandria. Every piece is unique.',
                'governorate'=> 'Alexandria',
            ],
            [
                'name'       => 'Hana Mahmoud',
                'username'   => 'hana_textiles',
                'email'      => 'hana@demo.local',
                'bio'        => 'Traditional Egyptian textile embroidery and home decor. Based in Luxor.',
                'governorate'=> 'Luxor',
            ],
        ];

        foreach ($artistData as $d) {
            $id = DB::table('users')->insertGetId([
                'name'              => $d['name'],
                'username'          => $d['username'],
                'email'             => $d['email'],
                'password'          => Hash::make('Demo@12345'),
                'role'              => 'artist',
                'bio'               => $d['bio'],
                'governorate'       => $d['governorate'],
                'is_active'         => true,
                'email_verified_at' => now(),
                'created_at'        => now(),
                'updated_at'        => now(),
            ]);
            $artists[] = $id;
        }

        $buyerData = [
            [
                'name'       => 'Ahmed Hassan',
                'username'   => 'ahmed_h',
                'email'      => 'ahmed@demo.local',
                'governorate'=> 'Giza',
            ],
            [
                'name'       => 'Sara Youssef',
                'username'   => 'sara_y',
                'email'      => 'sara@demo.local',
                'governorate'=> 'Cairo',
            ],
        ];

        foreach ($buyerData as $d) {
            $id = DB::table('users')->insertGetId([
                'name'              => $d['name'],
                'username'          => $d['username'],
                'email'             => $d['email'],
                'password'          => Hash::make('Demo@12345'),
                'role'              => 'buyer',
                'governorate'       => $d['governorate'],
                'is_active'         => true,
                'email_verified_at' => now(),
                'created_at'        => now(),
                'updated_at'        => now(),
            ]);
            $buyers[] = $id;
        }

        // ------------------------------------------------------------------
        // 2. ARTIST PROFILES
        // ------------------------------------------------------------------
        $profiles = [
            [
                'user_id'           => $artists[0],
                'specialties'       => json_encode(['jewelry', 'silver', 'gemstones']),
                'craft_description' => 'I create hand-crafted silver jewelry inspired by ancient Egyptian motifs. Each piece is stamped with 925 silver and polished by hand.',
                'commission_status' => 'open',
                'instagram'         => 'nour_crafts',
            ],
            [
                'user_id'           => $artists[1],
                'specialties'       => json_encode(['pottery', 'ceramics', 'home-decor']),
                'craft_description' => 'Wheel-thrown and hand-built pottery using locally sourced clay. I fire in a traditional wood kiln for authentic texture.',
                'commission_status' => 'open',
                'instagram'         => 'karim_pottery',
            ],
            [
                'user_id'           => $artists[2],
                'specialties'       => json_encode(['textiles', 'embroidery', 'tapestry']),
                'craft_description' => 'Nubian-inspired embroidery on natural linen. Patterns passed down through generations, stitched with love.',
                'commission_status' => 'closed',
                'facebook'          => 'hana.mahmoud.textiles',
            ],
        ];

        foreach ($profiles as $p) {
            DB::table('artist_profiles')->insert(array_merge($p, [
                'created_at' => now(),
                'updated_at' => now(),
            ]));
        }

        // ------------------------------------------------------------------
        // 3. CATEGORIES — fetch IDs by slug
        // ------------------------------------------------------------------
        $cats = DB::table('categories')->pluck('id', 'slug');
        $catJewelry   = $cats['handmade-jewelry']    ?? 1;
        $catPottery   = $cats['pottery-ceramics']    ?? 2;
        $catTextile   = $cats['textile-embroidery']  ?? 3;
        $catDecor     = $cats['home-decor']          ?? 4;
        $catPainting  = $cats['paintings-art']       ?? 5;

        // ------------------------------------------------------------------
        // 4. PRODUCTS — 4 per artist = 12 total
        // ------------------------------------------------------------------
        $products = [];

        $productData = [
            // Nour (artist 0) — jewelry
            ['artist_id' => $artists[0], 'category_id' => $catJewelry, 'title' => 'Silver Lotus Necklace',      'description' => 'Handcrafted 925 silver necklace featuring the sacred lotus flower. Adjustable chain 45–55 cm. Comes in a gift box.', 'price' => 650.00,  'shipping_cost' =>  0.00, 'delivery_days' =>  7, 'stock' => 8,  'tags' => ['silver','necklace','lotus','gift']],
            ['artist_id' => $artists[0], 'category_id' => $catJewelry, 'title' => 'Turquoise Stud Earrings',    'description' => 'Sterling silver studs set with natural turquoise. Hypoallergenic posts. Perfect everyday earrings.', 'price' => 320.00,  'shipping_cost' =>  0.00, 'delivery_days' =>  5, 'stock' => 15, 'tags' => ['earrings','turquoise','silver']],
            ['artist_id' => $artists[0], 'category_id' => $catJewelry, 'title' => 'Ankh Charm Bracelet',        'description' => 'Adjustable bracelet with handmade Ankh charm. Oxidised silver finish for an antique look.', 'price' => 480.00,  'shipping_cost' =>  0.00, 'delivery_days' =>  5, 'stock' => 10, 'tags' => ['bracelet','ankh','charm']],
            ['artist_id' => $artists[0], 'category_id' => $catJewelry, 'title' => 'Pharaoh Cartouche Ring',     'description' => 'Custom-engraved cartouche ring. Specify your name in Arabic and it will be hand-engraved.', 'price' => 850.00,  'shipping_cost' =>  0.00, 'delivery_days' => 14, 'stock' => 5,  'tags' => ['ring','cartouche','custom','engraved']],

            // Karim (artist 1) — pottery
            ['artist_id' => $artists[1], 'category_id' => $catPottery, 'title' => 'Hand-Thrown Coffee Mug',     'description' => 'Wheel-thrown stoneware mug, 350 ml. Food-safe glaze in deep ocean blue. Dishwasher safe.', 'price' => 280.00,  'shipping_cost' => 30.00, 'delivery_days' =>  7, 'stock' => 20, 'tags' => ['mug','stoneware','coffee','kitchen']],
            ['artist_id' => $artists[1], 'category_id' => $catPottery, 'title' => 'Terracotta Succulent Pot',   'description' => 'Terracotta pot with hand-painted geometric patterns. 12 cm diameter. Drainage hole included.', 'price' => 180.00,  'shipping_cost' => 25.00, 'delivery_days' =>  5, 'stock' => 30, 'tags' => ['pot','terracotta','plant','geometric']],
            ['artist_id' => $artists[1], 'category_id' => $catDecor,   'title' => 'Ceramic Bowl Set (3 pcs)',   'description' => 'Nested serving bowls in earthy tones. Sizes: 15 cm, 20 cm, 25 cm. Oven and microwave safe.', 'price' => 550.00,  'shipping_cost' => 40.00, 'delivery_days' =>  7, 'stock' => 12, 'tags' => ['bowl','ceramic','kitchen','set']],
            ['artist_id' => $artists[1], 'category_id' => $catPottery, 'title' => 'Rustic Bud Vase',            'description' => 'Small sculptural bud vase with textured exterior. 18 cm tall. Beautiful for single-stem flowers.', 'price' => 220.00,  'shipping_cost' => 25.00, 'delivery_days' =>  5, 'stock' => 25, 'tags' => ['vase','pottery','decor']],

            // Hana (artist 2) — textiles
            ['artist_id' => $artists[2], 'category_id' => $catTextile, 'title' => 'Nubian Embroidered Cushion',  'description' => 'Hand-embroidered cushion cover in vivid Nubian patterns. 45×45 cm. Cover only (insert not included).', 'price' => 390.00,  'shipping_cost' =>  0.00, 'delivery_days' => 10, 'stock' => 18, 'tags' => ['cushion','embroidery','nubian','home']],
            ['artist_id' => $artists[2], 'category_id' => $catTextile, 'title' => 'Linen Table Runner',          'description' => 'Natural linen runner with hand-stitched border in traditional red and black. 150×30 cm.', 'price' => 310.00,  'shipping_cost' =>  0.00, 'delivery_days' =>  7, 'stock' => 22, 'tags' => ['linen','table','embroidery','home']],
            ['artist_id' => $artists[2], 'category_id' => $catDecor,   'title' => 'Wall Tapestry — Desert Sun',  'description' => 'Hand-woven wall tapestry depicting the Egyptian desert at sunrise. 60×90 cm. Includes hanging rod.', 'price' => 980.00,  'shipping_cost' => 50.00, 'delivery_days' => 14, 'stock' => 6,  'tags' => ['tapestry','wall-art','woven','desert']],
            ['artist_id' => $artists[2], 'category_id' => $catTextile, 'title' => 'Traditional Tote Bag',        'description' => 'Hand-embroidered cotton tote. Sturdy and roomy at 40×35 cm. Folk motifs in warm earth tones.', 'price' => 260.00,  'shipping_cost' =>  0.00, 'delivery_days' =>  7, 'stock' => 28, 'tags' => ['bag','tote','embroidery','cotton']],
        ];

        foreach ($productData as $p) {
            $id = DB::table('products')->insertGetId([
                'artist_id'      => $p['artist_id'],
                'category_id'    => $p['category_id'],
                'title'          => $p['title'],
                'description'    => $p['description'],
                'price'          => $p['price'],
                'shipping_cost'  => $p['shipping_cost'],
                'delivery_days'  => $p['delivery_days'],
                'stock'          => $p['stock'],
                'status'         => 'active',
                'tags'           => json_encode($p['tags']),
                'total_reviews'  => 0,
                'average_rating' => 0.00,
                'sales_count'    => 0,
                'created_at'     => now()->subDays(rand(5, 30)),
                'updated_at'     => now(),
            ]);
            $products[] = $id;
        }

        // Product images — use placeholder Unsplash-style URLs as paths
        // In production these would be actual uploaded file paths
        $imagePaths = [
            $products[0]  => 'demo/products/silver-lotus-necklace.jpg',
            $products[1]  => 'demo/products/turquoise-studs.jpg',
            $products[2]  => 'demo/products/ankh-bracelet.jpg',
            $products[3]  => 'demo/products/cartouche-ring.jpg',
            $products[4]  => 'demo/products/coffee-mug.jpg',
            $products[5]  => 'demo/products/succulent-pot.jpg',
            $products[6]  => 'demo/products/ceramic-bowl-set.jpg',
            $products[7]  => 'demo/products/bud-vase.jpg',
            $products[8]  => 'demo/products/nubian-cushion.jpg',
            $products[9]  => 'demo/products/linen-runner.jpg',
            $products[10] => 'demo/products/desert-tapestry.jpg',
            $products[11] => 'demo/products/tote-bag.jpg',
        ];

        foreach ($imagePaths as $productId => $path) {
            DB::table('product_images')->insert([
                'product_id' => $productId,
                'path'       => $path,
                'order'      => 0,
                'is_primary' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // ------------------------------------------------------------------
        // 5. WALLETS for all artists
        // ------------------------------------------------------------------
        $wallets = [];
        $walletBalances = [
            ['available' => 4320.00, 'pending' => 1300.00, 'total' => 6800.00],
            ['available' => 2840.00, 'pending' => 550.00,  'total' => 4200.00],
            ['available' => 1750.00, 'pending' => 980.00,  'total' => 3500.00],
        ];

        foreach ($artists as $i => $artistId) {
            $walletId = DB::table('wallets')->insertGetId([
                'artist_id'         => $artistId,
                'available_balance' => $walletBalances[$i]['available'],
                'pending_balance'   => $walletBalances[$i]['pending'],
                'total_earned'      => $walletBalances[$i]['total'],
                'created_at'        => now(),
                'updated_at'        => now(),
            ]);
            $wallets[] = $walletId;
        }

        // ------------------------------------------------------------------
        // 6. ORDERS — 3 delivered, 1 shipped, 1 placed
        // ------------------------------------------------------------------
        $shippingAddr1 = json_encode([
            'name'        => 'Ahmed Hassan',
            'phone'       => '01012345678',
            'governorate' => 'Giza',
            'city'        => 'Dokki',
            'address'     => '15 Tahrir Square Apt 4',
        ]);
        $shippingAddr2 = json_encode([
            'name'        => 'Sara Youssef',
            'phone'       => '01098765432',
            'governorate' => 'Cairo',
            'city'        => 'Nasr City',
            'address'     => '7 Abbas El-Akkad St',
        ]);

        $orders = [];

        // Order 1 — delivered (Ahmed, products 0 + 4)
        $o1 = DB::table('orders')->insertGetId([
            'buyer_id'        => $buyers[0],
            'order_number'    => 'ORD-2026-0001',
            'status'          => 'delivered',
            'total_egp'       => 930.00,
            'payment_method'  => 'cod',
            'payment_status'  => 'paid',
            'shipping_address'=> $shippingAddr1,
            'delivered_at'    => now()->subDays(10),
            'created_at'      => now()->subDays(20),
            'updated_at'      => now()->subDays(10),
        ]);
        $orders[] = $o1;

        DB::table('order_items')->insert([
            ['order_id' => $o1, 'product_id' => $products[0], 'artist_id' => $artists[0], 'quantity' => 1, 'unit_price_egp' => 650.00, 'subtotal_egp' => 650.00, 'created_at' => now(), 'updated_at' => now()],
            ['order_id' => $o1, 'product_id' => $products[4], 'artist_id' => $artists[1], 'quantity' => 1, 'unit_price_egp' => 280.00, 'subtotal_egp' => 280.00, 'created_at' => now(), 'updated_at' => now()],
        ]);

        // Order 2 — delivered (Sara, products 8 + 9)
        $o2 = DB::table('orders')->insertGetId([
            'buyer_id'        => $buyers[1],
            'order_number'    => 'ORD-2026-0002',
            'status'          => 'delivered',
            'total_egp'       => 700.00,
            'payment_method'  => 'cod',
            'payment_status'  => 'paid',
            'shipping_address'=> $shippingAddr2,
            'delivered_at'    => now()->subDays(5),
            'created_at'      => now()->subDays(15),
            'updated_at'      => now()->subDays(5),
        ]);
        $orders[] = $o2;

        DB::table('order_items')->insert([
            ['order_id' => $o2, 'product_id' => $products[8], 'artist_id' => $artists[2], 'quantity' => 1, 'unit_price_egp' => 390.00, 'subtotal_egp' => 390.00, 'created_at' => now(), 'updated_at' => now()],
            ['order_id' => $o2, 'product_id' => $products[9], 'artist_id' => $artists[2], 'quantity' => 1, 'unit_price_egp' => 310.00, 'subtotal_egp' => 310.00, 'created_at' => now(), 'updated_at' => now()],
        ]);

        // Order 3 — delivered (Ahmed, products 5 + 7)
        $o3 = DB::table('orders')->insertGetId([
            'buyer_id'        => $buyers[0],
            'order_number'    => 'ORD-2026-0003',
            'status'          => 'delivered',
            'total_egp'       => 400.00,
            'payment_method'  => 'cod',
            'payment_status'  => 'paid',
            'shipping_address'=> $shippingAddr1,
            'delivered_at'    => now()->subDays(2),
            'created_at'      => now()->subDays(12),
            'updated_at'      => now()->subDays(2),
        ]);
        $orders[] = $o3;

        DB::table('order_items')->insert([
            ['order_id' => $o3, 'product_id' => $products[5], 'artist_id' => $artists[1], 'quantity' => 1, 'unit_price_egp' => 180.00, 'subtotal_egp' => 180.00, 'created_at' => now(), 'updated_at' => now()],
            ['order_id' => $o3, 'product_id' => $products[7], 'artist_id' => $artists[1], 'quantity' => 1, 'unit_price_egp' => 220.00, 'subtotal_egp' => 220.00, 'created_at' => now(), 'updated_at' => now()],
        ]);

        // Order 4 — shipped (Sara, product 10)
        $o4 = DB::table('orders')->insertGetId([
            'buyer_id'        => $buyers[1],
            'order_number'    => 'ORD-2026-0004',
            'status'          => 'shipped',
            'total_egp'       => 980.00,
            'payment_method'  => 'cod',
            'payment_status'  => 'pending',
            'shipping_address'=> $shippingAddr2,
            'created_at'      => now()->subDays(3),
            'updated_at'      => now()->subDays(1),
        ]);
        $orders[] = $o4;

        DB::table('order_items')->insert([
            ['order_id' => $o4, 'product_id' => $products[10], 'artist_id' => $artists[2], 'quantity' => 1, 'unit_price_egp' => 980.00, 'subtotal_egp' => 980.00, 'created_at' => now(), 'updated_at' => now()],
        ]);

        // Order 5 — placed (Ahmed, products 1 + 2)
        $o5 = DB::table('orders')->insertGetId([
            'buyer_id'        => $buyers[0],
            'order_number'    => 'ORD-2026-0005',
            'status'          => 'placed',
            'total_egp'       => 800.00,
            'payment_method'  => 'cod',
            'payment_status'  => 'pending',
            'shipping_address'=> $shippingAddr1,
            'created_at'      => now()->subHours(6),
            'updated_at'      => now()->subHours(6),
        ]);
        $orders[] = $o5;

        DB::table('order_items')->insert([
            ['order_id' => $o5, 'product_id' => $products[1], 'artist_id' => $artists[0], 'quantity' => 1, 'unit_price_egp' => 320.00, 'subtotal_egp' => 320.00, 'created_at' => now(), 'updated_at' => now()],
            ['order_id' => $o5, 'product_id' => $products[2], 'artist_id' => $artists[0], 'quantity' => 1, 'unit_price_egp' => 480.00, 'subtotal_egp' => 480.00, 'created_at' => now(), 'updated_at' => now()],
        ]);

        // ------------------------------------------------------------------
        // 7. PRODUCT REVIEWS (only on delivered orders, verified purchase)
        // ------------------------------------------------------------------
        $reviewData = [
            // From order 1
            ['product_id' => $products[0], 'buyer_id' => $buyers[0], 'order_id' => $o1, 'rating' => 5, 'comment' => 'Absolutely stunning necklace! The quality is incredible. My wife loved it.'],
            ['product_id' => $products[4], 'buyer_id' => $buyers[0], 'order_id' => $o1, 'rating' => 4, 'comment' => 'Great mug, perfect size and the blue glaze is beautiful. Would order again.'],
            // From order 2
            ['product_id' => $products[8], 'buyer_id' => $buyers[1], 'order_id' => $o2, 'rating' => 5, 'comment' => 'The embroidery is so detailed and the colors are vibrant. Excellent quality!'],
            ['product_id' => $products[9], 'buyer_id' => $buyers[1], 'order_id' => $o2, 'rating' => 4, 'comment' => 'Beautiful table runner. Looks exactly as described. Fast delivery too.'],
            // From order 3
            ['product_id' => $products[5], 'buyer_id' => $buyers[0], 'order_id' => $o3, 'rating' => 5, 'comment' => 'Perfect for my succulents! The geometric pattern is gorgeous.'],
        ];

        foreach ($reviewData as $r) {
            DB::table('product_reviews')->insert(array_merge($r, [
                'created_at' => now()->subDays(rand(1, 8)),
                'updated_at' => now(),
            ]));
        }

        // Update product aggregate ratings
        $ratingUpdates = [
            $products[0] => ['total_reviews' => 1, 'average_rating' => 5.00, 'sales_count' => 1],
            $products[4] => ['total_reviews' => 1, 'average_rating' => 4.00, 'sales_count' => 1],
            $products[8] => ['total_reviews' => 1, 'average_rating' => 5.00, 'sales_count' => 1],
            $products[9] => ['total_reviews' => 1, 'average_rating' => 4.00, 'sales_count' => 1],
            $products[5] => ['total_reviews' => 1, 'average_rating' => 5.00, 'sales_count' => 2],
            $products[7] => ['sales_count' => 1],
            $products[1] => ['sales_count' => 1],
            $products[2] => ['sales_count' => 1],
            $products[10]=> ['sales_count' => 1],
        ];

        foreach ($ratingUpdates as $productId => $data) {
            DB::table('products')->where('id', $productId)->update($data);
        }

        // ------------------------------------------------------------------
        // 8. WALLET TRANSACTIONS
        // ------------------------------------------------------------------
        $txData = [
            // Nour wallet (wallets[0])
            ['wallet_id' => $wallets[0], 'type' => 'hold',   'amount' => 650.00, 'reference_type' => 'App\\Models\\Order', 'reference_id' => $o1, 'description' => 'Payment held for order #ORD-2026-0001'],
            ['wallet_id' => $wallets[0], 'type' => 'release', 'amount' => 650.00, 'reference_type' => 'App\\Models\\Order', 'reference_id' => $o1, 'description' => 'Payment released for order #ORD-2026-0001'],
            ['wallet_id' => $wallets[0], 'type' => 'commission_deduction', 'amount' => 65.00, 'reference_type' => 'App\\Models\\Order', 'reference_id' => $o1, 'description' => 'Platform commission 10% on order #ORD-2026-0001'],
            ['wallet_id' => $wallets[0], 'type' => 'hold',   'amount' => 800.00, 'reference_type' => 'App\\Models\\Order', 'reference_id' => $o5, 'description' => 'Payment held for order #ORD-2026-0005'],
            // Karim wallet (wallets[1])
            ['wallet_id' => $wallets[1], 'type' => 'hold',   'amount' => 280.00, 'reference_type' => 'App\\Models\\Order', 'reference_id' => $o1, 'description' => 'Payment held for order #ORD-2026-0001'],
            ['wallet_id' => $wallets[1], 'type' => 'release', 'amount' => 280.00, 'reference_type' => 'App\\Models\\Order', 'reference_id' => $o1, 'description' => 'Payment released for order #ORD-2026-0001'],
            ['wallet_id' => $wallets[1], 'type' => 'commission_deduction', 'amount' => 28.00, 'reference_type' => 'App\\Models\\Order', 'reference_id' => $o1, 'description' => 'Platform commission 10% on order #ORD-2026-0001'],
            ['wallet_id' => $wallets[1], 'type' => 'release', 'amount' => 400.00, 'reference_type' => 'App\\Models\\Order', 'reference_id' => $o3, 'description' => 'Payment released for order #ORD-2026-0003'],
            // Hana wallet (wallets[2])
            ['wallet_id' => $wallets[2], 'type' => 'release', 'amount' => 700.00, 'reference_type' => 'App\\Models\\Order', 'reference_id' => $o2, 'description' => 'Payment released for order #ORD-2026-0002'],
            ['wallet_id' => $wallets[2], 'type' => 'commission_deduction', 'amount' => 70.00, 'reference_type' => 'App\\Models\\Order', 'reference_id' => $o2, 'description' => 'Platform commission 10% on order #ORD-2026-0002'],
            ['wallet_id' => $wallets[2], 'type' => 'hold',   'amount' => 980.00, 'reference_type' => 'App\\Models\\Order', 'reference_id' => $o4, 'description' => 'Payment held for order #ORD-2026-0004'],
        ];

        foreach ($txData as $tx) {
            DB::table('wallet_transactions')->insert(array_merge($tx, [
                'created_at' => now()->subDays(rand(1, 18)),
                'updated_at' => now(),
            ]));
        }

        // ------------------------------------------------------------------
        // 9. COMMISSION REQUESTS
        // ------------------------------------------------------------------

        // Commission 1 — completed (Ahmed → Nour)
        $comm1 = DB::table('commission_requests')->insertGetId([
            'buyer_id'     => $buyers[0],
            'artist_id'    => $artists[0],
            'title'        => 'Custom Name Necklace for Wedding Gift',
            'description'  => 'I need a custom 925 silver necklace with my mother\'s name "Fatma" in Arabic calligraphy. She loves minimalist jewelry. Would also like a small crescent charm.',
            'budget_min'   => 600.00,
            'budget_max'   => 900.00,
            'agreed_price' => 780.00,
            'deadline'     => now()->subDays(5)->toDateString(),
            'status'       => 'completed',
            'payment_method' => 'cod',
            'revision_count' => 1,
            'delivered_at' => now()->subDays(6),
            'completed_at' => now()->subDays(4),
            'created_at'   => now()->subDays(20),
            'updated_at'   => now()->subDays(4),
        ]);

        $comm1Negotiations = [
            ['commission_id' => $comm1, 'sender_id' => $buyers[0],  'type' => 'message',      'price_offer' => null, 'deadline_offer' => null, 'message' => 'Hi! I need this for my mother\'s birthday next month. Can you do calligraphy?', 'created_at' => now()->subDays(20), 'updated_at' => now()],
            ['commission_id' => $comm1, 'sender_id' => $artists[0], 'type' => 'counter_offer','price_offer' => 780.00, 'deadline_offer' => now()->subDays(5)->toDateString(), 'message' => 'Of course! I specialize in Arabic calligraphy. For the name + crescent charm I would price it at 780 EGP including gift box.', 'created_at' => now()->subDays(19), 'updated_at' => now()],
            ['commission_id' => $comm1, 'sender_id' => $buyers[0],  'type' => 'accept',       'price_offer' => null, 'deadline_offer' => null, 'message' => 'Sounds great, let\'s go with 780 EGP. Looking forward to seeing the design!', 'created_at' => now()->subDays(18), 'updated_at' => now()],
            ['commission_id' => $comm1, 'sender_id' => $artists[0], 'type' => 'message',      'price_offer' => null, 'deadline_offer' => null, 'message' => 'Work is in progress! I\'ll send you a preview photo soon.', 'created_at' => now()->subDays(10), 'updated_at' => now()],
            ['commission_id' => $comm1, 'sender_id' => $buyers[0],  'type' => 'message',      'price_offer' => null, 'deadline_offer' => null, 'message' => 'The preview looks beautiful! One small change — can we make the crescent slightly bigger?', 'created_at' => now()->subDays(8), 'updated_at' => now()],
            ['commission_id' => $comm1, 'sender_id' => $artists[0], 'type' => 'message',      'price_offer' => null, 'deadline_offer' => null, 'message' => 'Updated! The revised version is ready. Shipping it today.', 'created_at' => now()->subDays(6), 'updated_at' => now()],
        ];
        DB::table('commission_negotiations')->insert($comm1Negotiations);

        // Commission 2 — pending (Sara → Karim)
        $comm2 = DB::table('commission_requests')->insertGetId([
            'buyer_id'    => $buyers[1],
            'artist_id'   => $artists[1],
            'title'       => 'Custom Ceramic Dinner Set for 4',
            'description' => 'Looking for a custom hand-made ceramic dinner set for 4 people — plates, bowls, and mugs. Prefer earthy tones with a simple geometric pattern. For a house warming gift.',
            'budget_min'  => 1500.00,
            'budget_max'  => 2500.00,
            'deadline'    => now()->addDays(30)->toDateString(),
            'status'      => 'pending',
            'revision_count' => 0,
            'created_at'  => now()->subHours(12),
            'updated_at'  => now()->subHours(12),
        ]);

        DB::table('commission_negotiations')->insert([
            ['commission_id' => $comm2, 'sender_id' => $buyers[1], 'type' => 'message', 'message' => 'Hi Karim! I saw your bowl set and loved the quality. Can you do a full dinner set? I need it within a month.', 'price_offer' => null, 'created_at' => now()->subHours(12), 'updated_at' => now()],
        ]);

        // ------------------------------------------------------------------
        // 10. CONVERSATIONS + MESSAGES
        // ------------------------------------------------------------------

        // Conversation tied to commission 1
        $conv1 = DB::table('conversations')->insertGetId([
            'type'         => 'commission',
            'reference_id' => $comm1,
            'buyer_id'     => $buyers[0],
            'artist_id'    => $artists[0],
            'created_at'   => now()->subDays(20),
            'updated_at'   => now()->subDays(6),
        ]);

        DB::table('messages')->insert([
            ['conversation_id' => $conv1, 'sender_id' => $buyers[0],  'body' => 'Hi Nour! Just confirmed the order. Excited to see how it turns out 😊', 'read_at' => now()->subDays(19), 'created_at' => now()->subDays(19), 'updated_at' => now()],
            ['conversation_id' => $conv1, 'sender_id' => $artists[0], 'body' => 'Thank you Ahmed! I\'ll start working on the design sketch today and share it with you.', 'read_at' => now()->subDays(18), 'created_at' => now()->subDays(18), 'updated_at' => now()],
            ['conversation_id' => $conv1, 'sender_id' => $artists[0], 'body' => 'Here is a rough sketch of the calligraphy layout. Let me know if you want any adjustments!', 'read_at' => now()->subDays(10), 'created_at' => now()->subDays(10), 'updated_at' => now()],
            ['conversation_id' => $conv1, 'sender_id' => $buyers[0],  'body' => 'This looks amazing! Yes please make the crescent slightly larger as mentioned.', 'read_at' => now()->subDays(8), 'created_at' => now()->subDays(8), 'updated_at' => now()],
            ['conversation_id' => $conv1, 'sender_id' => $artists[0], 'body' => 'Done! Packaged and shipped. Tracking number: EG123456789. Should arrive in 2-3 days.', 'read_at' => now()->subDays(6), 'created_at' => now()->subDays(6), 'updated_at' => now()],
        ]);

        // Conversation tied to commission 2 (just started)
        $conv2 = DB::table('conversations')->insertGetId([
            'type'         => 'commission',
            'reference_id' => $comm2,
            'buyer_id'     => $buyers[1],
            'artist_id'    => $artists[1],
            'created_at'   => now()->subHours(12),
            'updated_at'   => now()->subHours(12),
        ]);

        DB::table('messages')->insert([
            ['conversation_id' => $conv2, 'sender_id' => $buyers[1], 'body' => 'Hi Karim! I submitted a commission request for a dinner set. Looking forward to your quote!', 'read_at' => null, 'created_at' => now()->subHours(12), 'updated_at' => now()],
        ]);

        // ------------------------------------------------------------------
        // 11. ARTIST SERVICES — 2 per artist = 6 total
        // ------------------------------------------------------------------
        $services = [];

        $serviceData = [
            // Nour (jewelry)
            [
                'artist_id'     => $artists[0],
                'category_id'   => $catJewelry,
                'title'         => 'Custom Silver Necklace',
                'description'   => 'I will handcraft a personalized silver necklace for you. Provide the name, symbol, or motif you want and I\'ll engrave it. Includes a gift box.',
                'price_min'     => 500.00,
                'price_max'     => 1500.00,
                'delivery_days' => 14,
                'revision_limit'=> 2,
                'tags'          => json_encode(['silver', 'necklace', 'custom', 'engraved']),
                'status'        => 'active',
                'total_orders'  => 5,
            ],
            [
                'artist_id'     => $artists[0],
                'category_id'   => $catJewelry,
                'title'         => 'Gemstone Ring Design',
                'description'   => 'Custom gemstone ring crafted in 925 silver or gold-plated silver. Choose your stone and I will set it by hand. Perfect for gifting.',
                'price_min'     => 800.00,
                'price_max'     => 2000.00,
                'delivery_days' => 21,
                'revision_limit'=> 1,
                'tags'          => json_encode(['ring', 'gemstone', 'custom', 'silver']),
                'status'        => 'active',
                'total_orders'  => 3,
            ],
            // Karim (pottery)
            [
                'artist_id'     => $artists[1],
                'category_id'   => $catPottery,
                'title'         => 'Custom Ceramic Vase',
                'description'   => 'A wheel-thrown ceramic vase designed to your specifications. Choose height, glaze color, and pattern. Signed and kiln-fired.',
                'price_min'     => 300.00,
                'price_max'     => 800.00,
                'delivery_days' => 10,
                'revision_limit'=> 1,
                'tags'          => json_encode(['vase', 'ceramic', 'custom', 'pottery']),
                'status'        => 'active',
                'total_orders'  => 8,
            ],
            [
                'artist_id'     => $artists[1],
                'category_id'   => $catPottery,
                'title'         => 'Personalized Mug Set',
                'description'   => 'Set of 2 hand-thrown mugs with your initials or a short message. Food-safe glaze, dishwasher safe. Great as a couple\'s gift.',
                'price_min'     => 200.00,
                'price_max'     => 400.00,
                'delivery_days' => 7,
                'revision_limit'=> 1,
                'tags'          => json_encode(['mug', 'set', 'personalized', 'gift']),
                'status'        => 'active',
                'total_orders'  => 12,
            ],
            // Hana (textiles) — note: commission status closed but services still browsable
            [
                'artist_id'     => $artists[2],
                'category_id'   => $catTextile,
                'title'         => 'Embroidered Cushion Cover',
                'description'   => 'Hand-embroidered cushion cover (45×45 cm) with a custom Nubian pattern in your chosen color palette. Traditional cross-stitch technique.',
                'price_min'     => 250.00,
                'price_max'     => 600.00,
                'delivery_days' => 14,
                'revision_limit'=> 2,
                'tags'          => json_encode(['cushion', 'embroidery', 'nubian', 'custom']),
                'status'        => 'active',
                'total_orders'  => 6,
            ],
            [
                'artist_id'     => $artists[2],
                'category_id'   => $catTextile,
                'title'         => 'Custom Table Runner',
                'description'   => 'Natural linen table runner (150×30 cm) with hand-stitched borders in your chosen motif and thread colors. Machine washable.',
                'price_min'     => 400.00,
                'price_max'     => 900.00,
                'delivery_days' => 21,
                'revision_limit'=> 1,
                'tags'          => json_encode(['table-runner', 'linen', 'embroidery', 'home']),
                'status'        => 'paused',
                'total_orders'  => 4,
            ],
        ];

        foreach ($serviceData as $s) {
            $id = DB::table('artist_services')->insertGetId(array_merge($s, [
                'images'     => json_encode([]),
                'created_at' => now()->subDays(rand(5, 30)),
                'updated_at' => now(),
            ]));
            $services[] = $id;
        }

        // Link commission 2 (Sara→Karim) to the "Custom Ceramic Vase" service
        DB::table('commission_requests')
            ->where('id', $comm2)
            ->update(['service_id' => $services[2]]);

        // ------------------------------------------------------------------
        // 12. APP NOTIFICATIONS
        // ------------------------------------------------------------------
        $notifications = [
            // For Nour (artists[0])
            ['user_id' => $artists[0], 'type' => 'new_order',       'data' => json_encode(['order_number' => 'ORD-2026-0001', 'total' => 650.00, 'buyer' => 'Ahmed Hassan']),    'read_at' => now()->subDays(19)],
            ['user_id' => $artists[0], 'type' => 'new_commission',   'data' => json_encode(['commission_id' => $comm1, 'title' => 'Custom Name Necklace for Wedding Gift', 'buyer' => 'Ahmed Hassan']), 'read_at' => now()->subDays(19)],
            ['user_id' => $artists[0], 'type' => 'new_order',       'data' => json_encode(['order_number' => 'ORD-2026-0005', 'total' => 800.00, 'buyer' => 'Ahmed Hassan']),    'read_at' => null],
            // For Karim (artists[1])
            ['user_id' => $artists[1], 'type' => 'new_order',       'data' => json_encode(['order_number' => 'ORD-2026-0001', 'total' => 280.00, 'buyer' => 'Ahmed Hassan']),    'read_at' => now()->subDays(19)],
            ['user_id' => $artists[1], 'type' => 'new_commission',   'data' => json_encode(['commission_id' => $comm2, 'title' => 'Custom Ceramic Dinner Set for 4', 'buyer' => 'Sara Youssef']),     'read_at' => null],
            // For Hana (artists[2])
            ['user_id' => $artists[2], 'type' => 'new_order',       'data' => json_encode(['order_number' => 'ORD-2026-0002', 'total' => 700.00, 'buyer' => 'Sara Youssef']),    'read_at' => now()->subDays(14)],
            ['user_id' => $artists[2], 'type' => 'new_order',       'data' => json_encode(['order_number' => 'ORD-2026-0004', 'total' => 980.00, 'buyer' => 'Sara Youssef']),    'read_at' => null],
            // For Ahmed (buyers[0])
            ['user_id' => $buyers[0],  'type' => 'order_shipped',   'data' => json_encode(['order_number' => 'ORD-2026-0003', 'artist' => 'Karim Salah']),                        'read_at' => now()->subDays(11)],
            ['user_id' => $buyers[0],  'type' => 'order_delivered', 'data' => json_encode(['order_number' => 'ORD-2026-0001', 'total' => 930.00]),                                'read_at' => now()->subDays(9)],
            ['user_id' => $buyers[0],  'type' => 'commission_completed', 'data' => json_encode(['commission_id' => $comm1, 'title' => 'Custom Name Necklace for Wedding Gift']),  'read_at' => now()->subDays(4)],
            // For Sara (buyers[1])
            ['user_id' => $buyers[1],  'type' => 'order_shipped',   'data' => json_encode(['order_number' => 'ORD-2026-0004', 'artist' => 'Hana Mahmoud']),                       'read_at' => null],
            ['user_id' => $buyers[1],  'type' => 'order_delivered', 'data' => json_encode(['order_number' => 'ORD-2026-0002', 'total' => 700.00]),                                'read_at' => now()->subDays(4)],
        ];

        foreach ($notifications as $n) {
            DB::table('app_notifications')->insert(array_merge($n, [
                'created_at' => now()->subDays(rand(0, 15)),
                'updated_at' => now(),
            ]));
        }

        $this->command->info('✓ Demo data seeded: 3 artists, 2 buyers, 12 products, 6 services, 5 orders, 5 reviews, 2 commissions, 2 conversations, 12 notifications');
    }
}
