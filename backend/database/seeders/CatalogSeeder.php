<?php

namespace Database\Seeders;

use Database\Seeders\Helpers\ImageDownloader;
use Illuminate\Database\Seeder;
use Illuminate\Database\Seeder as BaseSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Seeds 50 products (5 per artist) + 22 services (~2 per artist) with real downloaded images.
 *
 * Each product gets 1-3 product_images (first is primary).
 * Each service gets 1-2 cover images stored in artist_services.images JSON.
 *
 * Image source: ImageDownloader::picsum() (deterministic per slug).
 */
class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        $this->command->info('Seeding 50 products + 22 services with downloaded images... (this may take 1-2 min)');

        $artists  = UserSeeder::getArtistIds();
        $cats     = $this->categorySlugMap();

        $this->seedProducts($artists, $cats);
        $this->seedServices($artists, $cats);

        $this->command->info('  ✓ catalog seeded');
    }

    private function categorySlugMap(): array
    {
        return DB::table('categories')->pluck('id', 'slug')->toArray();
    }

    // ────────────────────────────────────────────────────────────────────────
    // PRODUCTS — 5 per artist = 50
    // ────────────────────────────────────────────────────────────────────────

    private function seedProducts(array $artists, array $cats): void
    {
        $productData = $this->productCatalog($artists, $cats);

        foreach ($productData as $p) {
            $productId = DB::table('products')->insertGetId([
                'artist_id'      => $p['artist_id'],
                'category_id'    => $p['category_id'],
                'title'          => $p['title'],
                'description'    => $p['description'],
                'price'          => $p['price'],
                'shipping_cost'  => $p['shipping_cost'],
                'delivery_days'  => $p['delivery_days'],
                'stock'          => $p['stock'],
                'status'         => $p['status'],
                'tags'           => json_encode($p['tags']),
                'total_reviews'  => 0,
                'average_rating' => 0.00,
                'sales_count'    => 0,
                'created_at'     => now()->subDays(rand(7, 180)),
                'updated_at'     => now(),
            ]);

            // 1 primary image + 0-2 extras
            $extraCount = rand(0, 2);
            $totalImages = 1 + $extraCount;

            for ($i = 0; $i < $totalImages; $i++) {
                $slug = Str::slug($p['title']) . "-{$i}";
                $path = ImageDownloader::picsum('products', "{$slug}.jpg", "{$p['seed']}-{$i}", 800, 800);

                if ($path === null) {
                    continue; // download failed; skip this image
                }

                DB::table('product_images')->insert([
                    'product_id' => $productId,
                    'path'       => $path,
                    'order'      => $i,
                    'is_primary' => $i === 0,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // SERVICES — 2-3 per artist = 22
    // ────────────────────────────────────────────────────────────────────────

    private function seedServices(array $artists, array $cats): void
    {
        $serviceData = $this->serviceCatalog($artists, $cats);

        foreach ($serviceData as $s) {
            // 1-2 cover images
            $imageCount = rand(1, 2);
            $images = [];
            for ($i = 0; $i < $imageCount; $i++) {
                $slug = Str::slug($s['title']) . "-{$i}";
                $path = ImageDownloader::picsum('services', "{$slug}.jpg", "{$s['seed']}-{$i}", 800, 600);
                if ($path !== null) {
                    $images[] = $path;
                }
            }

            DB::table('artist_services')->insert([
                'artist_id'      => $s['artist_id'],
                'category_id'    => $s['category_id'],
                'title'          => $s['title'],
                'description'    => $s['description'],
                'price_min'      => $s['price_min'],
                'price_max'      => $s['price_max'],
                'delivery_days'  => $s['delivery_days'],
                'revision_limit' => $s['revision_limit'],
                'tags'           => json_encode($s['tags']),
                'images'         => json_encode($images),
                'status'         => $s['status'] ?? 'active',
                'total_orders'   => $s['total_orders'] ?? rand(0, 12),
                'created_at'     => now()->subDays(rand(20, 180)),
                'updated_at'     => now(),
            ]);
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // CATALOG DATA
    // ────────────────────────────────────────────────────────────────────────

    private function productCatalog(array $a, array $c): array
    {
        // 5 products per artist, 10 artists, varied prices/stock/statuses.
        return [
            // 1. NOUR — Jewelry (handle: 'nour')
            ['artist_id' => $a['nour'], 'category_id' => $c['handmade-jewelry'], 'title' => 'Silver Lotus Necklace',     'description' => 'Handcrafted 925 silver necklace featuring the sacred lotus flower. Adjustable chain 45-55 cm. Comes in a gift box.',  'price' =>  650, 'shipping_cost' =>  0, 'delivery_days' =>  7, 'stock' => 8,  'status' => 'active', 'tags' => ['silver','necklace','lotus','gift'], 'seed' => 'jewelry-lotus'],
            ['artist_id' => $a['nour'], 'category_id' => $c['handmade-jewelry'], 'title' => 'Turquoise Stud Earrings',   'description' => 'Sterling silver studs set with natural turquoise. Hypoallergenic posts. Perfect everyday earrings.',                  'price' =>  320, 'shipping_cost' =>  0, 'delivery_days' =>  5, 'stock' => 15, 'status' => 'active', 'tags' => ['earrings','turquoise','silver'], 'seed' => 'jewelry-turquoise'],
            ['artist_id' => $a['nour'], 'category_id' => $c['handmade-jewelry'], 'title' => 'Ankh Charm Bracelet',       'description' => 'Adjustable bracelet with handmade Ankh charm. Oxidised silver finish for an antique look.',                            'price' =>  480, 'shipping_cost' =>  0, 'delivery_days' =>  5, 'stock' => 10, 'status' => 'active', 'tags' => ['bracelet','ankh','charm'], 'seed' => 'jewelry-ankh'],
            ['artist_id' => $a['nour'], 'category_id' => $c['handmade-jewelry'], 'title' => 'Pharaoh Cartouche Ring',    'description' => 'Custom-engraved cartouche ring. Specify your name in Arabic and it will be hand-engraved.',                          'price' =>  850, 'shipping_cost' =>  0, 'delivery_days' => 14, 'stock' => 5,  'status' => 'active', 'tags' => ['ring','cartouche','custom','engraved'], 'seed' => 'jewelry-cartouche'],
            ['artist_id' => $a['nour'], 'category_id' => $c['handmade-jewelry'], 'title' => 'Scarab Pendant Set',        'description' => 'Matching scarab pendant + earrings set. Antique brass with lapis lazuli inlay. Comes in a velvet pouch.',             'price' => 1280, 'shipping_cost' => 30, 'delivery_days' =>  7, 'stock' => 6,  'status' => 'active', 'tags' => ['set','scarab','brass','lapis'], 'seed' => 'jewelry-scarab'],

            // 2. KARIM — Pottery
            ['artist_id' => $a['karim'], 'category_id' => $c['pottery-ceramics'], 'title' => 'Hand-Thrown Coffee Mug',     'description' => 'Wheel-thrown stoneware mug, 350 ml. Food-safe glaze in deep ocean blue. Dishwasher safe.',                            'price' => 280, 'shipping_cost' => 30, 'delivery_days' =>  7, 'stock' => 20, 'status' => 'active', 'tags' => ['mug','stoneware','coffee','kitchen'], 'seed' => 'pottery-mug'],
            ['artist_id' => $a['karim'], 'category_id' => $c['pottery-ceramics'], 'title' => 'Terracotta Succulent Pot',   'description' => 'Terracotta pot with hand-painted geometric patterns. 12 cm diameter. Drainage hole included.',                       'price' => 180, 'shipping_cost' => 25, 'delivery_days' =>  5, 'stock' => 30, 'status' => 'active', 'tags' => ['pot','terracotta','plant','geometric'], 'seed' => 'pottery-pot'],
            ['artist_id' => $a['karim'], 'category_id' => $c['home-decor'],       'title' => 'Ceramic Bowl Set (3 pcs)',   'description' => 'Nested serving bowls in earthy tones. Sizes: 15 / 20 / 25 cm. Oven and microwave safe.',                              'price' => 550, 'shipping_cost' => 40, 'delivery_days' =>  7, 'stock' => 12, 'status' => 'active', 'tags' => ['bowl','ceramic','kitchen','set'], 'seed' => 'pottery-bowls'],
            ['artist_id' => $a['karim'], 'category_id' => $c['pottery-ceramics'], 'title' => 'Rustic Bud Vase',            'description' => 'Small sculptural bud vase with textured exterior. 18 cm tall. Beautiful for single-stem flowers.',                   'price' => 220, 'shipping_cost' => 25, 'delivery_days' =>  5, 'stock' => 25, 'status' => 'active', 'tags' => ['vase','pottery','decor'], 'seed' => 'pottery-vase'],
            ['artist_id' => $a['karim'], 'category_id' => $c['pottery-ceramics'], 'title' => 'Stoneware Dinner Plate Set', 'description' => 'Four matching dinner plates with rustic glaze. 26 cm diameter. Lead-free and dishwasher safe.',                       'price' => 720, 'shipping_cost' => 50, 'delivery_days' => 10, 'stock' => 0,  'status' => 'out_of_stock','tags' => ['plates','dinner','set','stoneware'], 'seed' => 'pottery-plates'],

            // 3. HANA — Textiles
            ['artist_id' => $a['hana'], 'category_id' => $c['textile-embroidery'], 'title' => 'Nubian Embroidered Cushion', 'description' => 'Hand-embroidered cushion cover in vivid Nubian patterns. 45×45 cm. Cover only (insert not included).',              'price' => 390, 'shipping_cost' =>  0, 'delivery_days' => 10, 'stock' => 18, 'status' => 'active', 'tags' => ['cushion','embroidery','nubian','home'], 'seed' => 'textile-cushion'],
            ['artist_id' => $a['hana'], 'category_id' => $c['textile-embroidery'], 'title' => 'Linen Table Runner',         'description' => 'Natural linen runner with hand-stitched border in traditional red and black. 150×30 cm.',                              'price' => 310, 'shipping_cost' =>  0, 'delivery_days' =>  7, 'stock' => 22, 'status' => 'active', 'tags' => ['linen','table','embroidery','home'], 'seed' => 'textile-runner'],
            ['artist_id' => $a['hana'], 'category_id' => $c['home-decor'],         'title' => 'Wall Tapestry — Desert Sun', 'description' => 'Hand-woven wall tapestry depicting the Egyptian desert at sunrise. 60×90 cm. Includes hanging rod.',                  'price' => 980, 'shipping_cost' => 50, 'delivery_days' => 14, 'stock' => 6,  'status' => 'active', 'tags' => ['tapestry','wall-art','woven','desert'], 'seed' => 'textile-tapestry'],
            ['artist_id' => $a['hana'], 'category_id' => $c['textile-embroidery'], 'title' => 'Traditional Tote Bag',       'description' => 'Hand-embroidered cotton tote. Sturdy and roomy at 40×35 cm. Folk motifs in warm earth tones.',                       'price' => 260, 'shipping_cost' =>  0, 'delivery_days' =>  7, 'stock' => 28, 'status' => 'active', 'tags' => ['bag','tote','embroidery','cotton'], 'seed' => 'textile-tote'],
            ['artist_id' => $a['hana'], 'category_id' => $c['textile-embroidery'], 'title' => 'Embroidered Silk Scarf',     'description' => 'Light silk scarf with hand-stitched paisley border. 180×45 cm. Drapes beautifully for any season.',                   'price' => 540, 'shipping_cost' =>  0, 'delivery_days' => 10, 'stock' => 14, 'status' => 'active', 'tags' => ['scarf','silk','embroidery'], 'seed' => 'textile-scarf'],

            // 4. YASMIN — Leather
            ['artist_id' => $a['yasmin'], 'category_id' => $c['leather-accessories'], 'title' => 'Bifold Leather Wallet',      'description' => 'Vegetable-tanned leather bifold wallet. 8 card slots, 2 cash compartments. Develops a beautiful patina over time.', 'price' => 420, 'shipping_cost' => 25, 'delivery_days' =>  5, 'stock' => 24, 'status' => 'active', 'tags' => ['wallet','leather','men','gift'], 'seed' => 'leather-wallet'],
            ['artist_id' => $a['yasmin'], 'category_id' => $c['leather-accessories'], 'title' => 'Hand-Stitched Belt',         'description' => 'Full-grain leather belt, brass buckle. Sizes 32-42 inches. Hand-stitched with waxed thread for lifetime durability.', 'price' => 380, 'shipping_cost' => 25, 'delivery_days' =>  5, 'stock' => 18, 'status' => 'active', 'tags' => ['belt','leather','accessory'], 'seed' => 'leather-belt'],
            ['artist_id' => $a['yasmin'], 'category_id' => $c['leather-accessories'], 'title' => 'Leather Journal Cover A5',   'description' => 'Refillable A5 journal with hand-tooled leather cover. Includes 200-page lined notebook insert.',                     'price' => 540, 'shipping_cost' => 30, 'delivery_days' =>  7, 'stock' => 12, 'status' => 'active', 'tags' => ['journal','leather','stationery'], 'seed' => 'leather-journal'],
            ['artist_id' => $a['yasmin'], 'category_id' => $c['leather-accessories'], 'title' => 'Leather Crossbody Bag',      'description' => 'Compact crossbody in tan leather. Adjustable strap, magnetic closure. 22×16 cm internal.',                            'price' => 980, 'shipping_cost' => 40, 'delivery_days' => 10, 'stock' => 9,  'status' => 'active', 'tags' => ['bag','crossbody','leather','women'], 'seed' => 'leather-bag'],
            ['artist_id' => $a['yasmin'], 'category_id' => $c['leather-accessories'], 'title' => 'Hand-Tooled Keychain',       'description' => 'Small leather keychain with custom-tooled initials. Ships within 5 days. Choose from 6 stamp colors.',                'price' =>  90, 'shipping_cost' => 15, 'delivery_days' =>  5, 'stock' => 50, 'status' => 'active', 'tags' => ['keychain','leather','custom','small-gift'], 'seed' => 'leather-keychain'],

            // 5. OMAR — Woodwork
            ['artist_id' => $a['omar'], 'category_id' => $c['woodwork'],   'title' => 'Olive Wood Cutting Board',   'description' => 'Hand-finished olive-wood cutting board. 35×25×2 cm. Each piece is unique due to natural grain. Food-safe oil finish.', 'price' => 480, 'shipping_cost' => 35, 'delivery_days' =>  7, 'stock' => 16, 'status' => 'active', 'tags' => ['cutting-board','olive','kitchen','wood'], 'seed' => 'wood-board'],
            ['artist_id' => $a['omar'], 'category_id' => $c['woodwork'],   'title' => 'Walnut Jewelry Box',         'description' => 'Walnut jewelry box with brass hinges and velvet-lined interior. 25×18×8 cm. Perfect bridal gift.',                    'price' => 920, 'shipping_cost' => 50, 'delivery_days' => 14, 'stock' => 6,  'status' => 'active', 'tags' => ['jewelry-box','walnut','wood','gift'], 'seed' => 'wood-box'],
            ['artist_id' => $a['omar'], 'category_id' => $c['home-decor'], 'title' => 'Reclaimed-Wood Wall Clock',  'description' => 'Wall clock made from reclaimed Egyptian wood. 40 cm diameter. Silent quartz movement. Battery included.',              'price' => 720, 'shipping_cost' => 60, 'delivery_days' => 10, 'stock' => 8,  'status' => 'active', 'tags' => ['clock','wood','reclaimed','wall-art'], 'seed' => 'wood-clock'],
            ['artist_id' => $a['omar'], 'category_id' => $c['woodwork'],   'title' => 'Cedar Coaster Set (6 pcs)',  'description' => 'Six laser-engraved cedar coasters in a matching wooden holder. Geometric pattern. Protects surfaces from heat and rings.','price' => 220, 'shipping_cost' => 25, 'delivery_days' =>  5, 'stock' => 32, 'status' => 'active', 'tags' => ['coaster','set','cedar','geometric'], 'seed' => 'wood-coaster'],
            ['artist_id' => $a['omar'], 'category_id' => $c['woodwork'],   'title' => 'Carved Wooden Sculpture',    'description' => 'Hand-carved abstract wooden sculpture. 30 cm tall. Solid mahogany, hand-finished with natural beeswax.',              'price' => 1850,'shipping_cost' => 80, 'delivery_days' => 21, 'stock' => 3,  'status' => 'active', 'tags' => ['sculpture','wood','art','mahogany'], 'seed' => 'wood-sculpture'],

            // 6. LAYLA — Paintings
            ['artist_id' => $a['layla'], 'category_id' => $c['paintings-art'], 'title' => 'Cairo Skyline Watercolor',   'description' => 'Original watercolor of the Cairo skyline at sunset. 40×30 cm, archival paper. Signed and dated. Frame not included.',  'price' =>  750, 'shipping_cost' => 40, 'delivery_days' =>  7, 'stock' => 1,  'status' => 'active', 'tags' => ['watercolor','painting','cairo','original'], 'seed' => 'paint-cairo'],
            ['artist_id' => $a['layla'], 'category_id' => $c['paintings-art'], 'title' => 'Acrylic Abstract Canvas',    'description' => 'Vibrant abstract acrylic on canvas. 60×80 cm, ready to hang. Earthy palette inspired by Egyptian deserts.',           'price' => 1400, 'shipping_cost' => 60, 'delivery_days' => 10, 'stock' => 2,  'status' => 'active', 'tags' => ['acrylic','abstract','canvas','art'], 'seed' => 'paint-abstract'],
            ['artist_id' => $a['layla'], 'category_id' => $c['paintings-art'], 'title' => 'Watercolor Print Set',       'description' => 'Set of 3 high-quality giclée prints of original watercolors. A4 size. Suitable for framing.',                          'price' =>  340, 'shipping_cost' => 25, 'delivery_days' =>  5, 'stock' => 24, 'status' => 'active', 'tags' => ['print','set','watercolor','wall-art'], 'seed' => 'paint-print'],
            ['artist_id' => $a['layla'], 'category_id' => $c['paintings-art'], 'title' => 'Pen-and-Ink Sketch',         'description' => 'Original pen-and-ink architectural sketch of an Alexandria mosque. 30×40 cm. Signed.',                                 'price' =>  420, 'shipping_cost' => 35, 'delivery_days' =>  7, 'stock' => 1,  'status' => 'active', 'tags' => ['sketch','ink','architectural','original'], 'seed' => 'paint-sketch'],
            ['artist_id' => $a['layla'], 'category_id' => $c['paintings-art'], 'title' => 'Mixed-Media Canvas — Nile',  'description' => 'Mixed-media canvas combining acrylic, oil pastel, and gold leaf. The Nile theme. 50×70 cm.',                            'price' => 1980, 'shipping_cost' => 70, 'delivery_days' => 14, 'stock' => 1,  'status' => 'active', 'tags' => ['mixed-media','original','nile'], 'seed' => 'paint-nile'],

            // 7. MOSTAFA — Calligraphy
            ['artist_id' => $a['mostafa'], 'category_id' => $c['paintings-art'], 'title' => 'Custom Arabic Name Frame',   'description' => 'Hand-written Arabic calligraphy of any name in Diwani style. Framed 20×30 cm. Choice of black or gold ink.',         'price' =>  580, 'shipping_cost' => 35, 'delivery_days' => 10, 'stock' => 8,  'status' => 'active', 'tags' => ['calligraphy','custom','arabic','frame'], 'seed' => 'callig-name'],
            ['artist_id' => $a['mostafa'], 'category_id' => $c['paintings-art'], 'title' => 'Quranic Verse Wall Art',     'description' => 'Large hand-rendered Quranic verse on canvas. 50×70 cm. Choose verse and style. Comes ready to hang.',                'price' => 1450, 'shipping_cost' => 60, 'delivery_days' => 14, 'stock' => 4,  'status' => 'active', 'tags' => ['quran','calligraphy','wall-art'], 'seed' => 'callig-quran'],
            ['artist_id' => $a['mostafa'], 'category_id' => $c['gifts-souvenirs'],'title' => 'Calligraphy Bookmark Set',  'description' => 'Set of 5 hand-written calligraphy bookmarks on premium card stock. Tasseled. Ships in a kraft envelope.',             'price' =>  140, 'shipping_cost' => 15, 'delivery_days' =>  5, 'stock' => 30, 'status' => 'active', 'tags' => ['bookmark','set','calligraphy','small-gift'], 'seed' => 'callig-bookmark'],
            ['artist_id' => $a['mostafa'], 'category_id' => $c['paintings-art'], 'title' => 'Thuluth Script Print',       'description' => 'Limited-edition giclée print of original Thuluth calligraphy. Signed and numbered, edition of 50. A3 size.',          'price' =>  390, 'shipping_cost' => 30, 'delivery_days' =>  7, 'stock' => 18, 'status' => 'active', 'tags' => ['print','thuluth','calligraphy'], 'seed' => 'callig-thuluth'],
            ['artist_id' => $a['mostafa'], 'category_id' => $c['gifts-souvenirs'],'title' => 'Wedding Vows Calligraphy',  'description' => 'Custom hand-written wedding vows on archival paper. 30×40 cm. Includes consultation on text and layout.',             'price' => 1100, 'shipping_cost' => 40, 'delivery_days' => 21, 'stock' => 5,  'status' => 'active', 'tags' => ['wedding','calligraphy','custom','gift'], 'seed' => 'callig-wedding'],

            // 8. DINA — Natural Products
            ['artist_id' => $a['dina'], 'category_id' => $c['natural-products'], 'title' => 'Olive Oil Soap Bar Set',     'description' => 'Cold-process soap made with Egyptian olive oil. Set of 3 bars (lavender, rose, sandalwood). 100 g each.',             'price' => 180, 'shipping_cost' => 20, 'delivery_days' =>  5, 'stock' => 40, 'status' => 'active', 'tags' => ['soap','olive-oil','natural','set'], 'seed' => 'natural-soap'],
            ['artist_id' => $a['dina'], 'category_id' => $c['natural-products'], 'title' => 'Beeswax Candle Trio',        'description' => 'Three pure beeswax candles in glass jars. 8 oz each. Burns clean for 30+ hours. Honey scent.',                       'price' => 320, 'shipping_cost' => 25, 'delivery_days' =>  5, 'stock' => 22, 'status' => 'active', 'tags' => ['candle','beeswax','natural','set'], 'seed' => 'natural-candle'],
            ['artist_id' => $a['dina'], 'category_id' => $c['natural-products'], 'title' => 'Essential Oil Roll-On Set',  'description' => 'Set of 5 essential oil roll-ons (lavender, peppermint, eucalyptus, rose, citrus). 10 ml each.',                       'price' => 280, 'shipping_cost' => 20, 'delivery_days' =>  5, 'stock' => 28, 'status' => 'active', 'tags' => ['essential-oil','aromatherapy','set'], 'seed' => 'natural-oils'],
            ['artist_id' => $a['dina'], 'category_id' => $c['natural-products'], 'title' => 'Natural Lip Balm Trio',      'description' => 'Beeswax-based lip balm in three flavors: vanilla, mint, and pomegranate. 0.5 oz each.',                                'price' =>  90, 'shipping_cost' => 15, 'delivery_days' =>  5, 'stock' => 60, 'status' => 'active', 'tags' => ['lip-balm','natural','small-gift'], 'seed' => 'natural-balm'],
            ['artist_id' => $a['dina'], 'category_id' => $c['natural-products'], 'title' => 'Coffee Body Scrub',          'description' => 'Exfoliating coffee body scrub with coconut oil and brown sugar. 200 g. Gentle and energizing.',                       'price' => 140, 'shipping_cost' => 20, 'delivery_days' =>  5, 'stock' => 30, 'status' => 'active', 'tags' => ['scrub','coffee','natural'], 'seed' => 'natural-scrub'],

            // 9. TAREK — Paper crafts
            ['artist_id' => $a['tarek'], 'category_id' => $c['gifts-souvenirs'], 'title' => 'Origami Crane Wedding Decor', 'description' => 'Bundle of 100 hand-folded origami cranes in mixed colors. Perfect for weddings, garlands, or party decor.',         'price' => 280, 'shipping_cost' => 30, 'delivery_days' => 10, 'stock' => 12, 'status' => 'active', 'tags' => ['origami','wedding','decor'], 'seed' => 'paper-crane'],
            ['artist_id' => $a['tarek'], 'category_id' => $c['gifts-souvenirs'], 'title' => 'Handmade Greeting Card Pack', 'description' => 'Set of 10 hand-cut greeting cards with envelopes. Mixed designs (birthday, thank-you, blank).',                    'price' => 120, 'shipping_cost' => 15, 'delivery_days' =>  5, 'stock' => 35, 'status' => 'active', 'tags' => ['cards','greeting','set'], 'seed' => 'paper-cards'],
            ['artist_id' => $a['tarek'], 'category_id' => $c['gifts-souvenirs'], 'title' => 'Hand-Bound Travel Journal',   'description' => 'Hand-bound A5 journal with kraft paper cover and 100 unlined recycled-paper pages. Coptic-stitched spine.',          'price' => 220, 'shipping_cost' => 20, 'delivery_days' =>  7, 'stock' => 18, 'status' => 'active', 'tags' => ['journal','handmade','travel'], 'seed' => 'paper-journal'],
            ['artist_id' => $a['tarek'], 'category_id' => $c['gifts-souvenirs'], 'title' => 'Decorative Bookmark Set',     'description' => 'Set of 8 decorative paper bookmarks with watercolor and ink designs. Includes silk tassels.',                          'price' =>  80, 'shipping_cost' => 12, 'delivery_days' =>  5, 'stock' => 50, 'status' => 'active', 'tags' => ['bookmark','set','small-gift'], 'seed' => 'paper-bookmark'],
            ['artist_id' => $a['tarek'], 'category_id' => $c['paintings-art'],   'title' => 'Paper Art Wall Frame',        'description' => 'Multi-layered paper-cut artwork mounted in a 30×40 cm shadow box. Egyptian skyline silhouette.',                      'price' => 480, 'shipping_cost' => 35, 'delivery_days' => 10, 'stock' => 5,  'status' => 'active', 'tags' => ['paper-cut','wall-art','frame'], 'seed' => 'paper-frame'],

            // 10. REEM — Home Decor
            ['artist_id' => $a['reem'], 'category_id' => $c['home-decor'], 'title' => 'Macramé Wall Hanging',     'description' => 'Hand-knotted macramé wall hanging in natural cotton cord. 60×80 cm. Includes wooden dowel and hanging rope.',         'price' => 480, 'shipping_cost' => 40, 'delivery_days' => 10, 'stock' => 10, 'status' => 'active', 'tags' => ['macrame','wall-hanging','boho','home'], 'seed' => 'decor-macrame'],
            ['artist_id' => $a['reem'], 'category_id' => $c['home-decor'], 'title' => 'Woven Lampshade',          'description' => 'Hand-woven lampshade in natural reed. Fits standard bulb fitting. 30 cm diameter, 25 cm tall.',                          'price' => 380, 'shipping_cost' => 50, 'delivery_days' => 14, 'stock' => 7,  'status' => 'active', 'tags' => ['lampshade','woven','reed','home'], 'seed' => 'decor-lamp'],
            ['artist_id' => $a['reem'], 'category_id' => $c['home-decor'], 'title' => 'Boho Dream Catcher',       'description' => 'Large dream catcher with feathers and natural beads. 40 cm diameter. Great as a wall accent or bedroom decor.',         'price' => 220, 'shipping_cost' => 35, 'delivery_days' =>  7, 'stock' => 15, 'status' => 'active', 'tags' => ['dream-catcher','boho','wall-art'], 'seed' => 'decor-dream'],
            ['artist_id' => $a['reem'], 'category_id' => $c['home-decor'], 'title' => 'Reclaimed Mirror Frame',   'description' => 'Round mirror set in a hand-finished reclaimed-wood frame. 50 cm diameter.',                                              'price' => 720, 'shipping_cost' => 60, 'delivery_days' => 14, 'stock' => 4,  'status' => 'active', 'tags' => ['mirror','frame','reclaimed','wall'], 'seed' => 'decor-mirror'],
            ['artist_id' => $a['reem'], 'category_id' => $c['home-decor'], 'title' => 'Woven Hanging Planter',    'description' => 'Macramé hanging planter to fit a 15 cm pot (pot not included). 90 cm drop. Perfect for trailing greenery.',           'price' => 180, 'shipping_cost' => 25, 'delivery_days' =>  7, 'stock' => 22, 'status' => 'active', 'tags' => ['planter','hanging','macrame'], 'seed' => 'decor-planter'],
        ];
    }

    private function serviceCatalog(array $a, array $c): array
    {
        return [
            // Nour — jewelry
            ['artist_id' => $a['nour'], 'category_id' => $c['handmade-jewelry'], 'title' => 'Custom Silver Necklace',    'description' => "I will handcraft a personalized silver necklace for you. Provide the name, symbol, or motif you want and I'll engrave it. Includes a gift box.", 'price_min' =>  500, 'price_max' => 1500, 'delivery_days' => 14, 'revision_limit' => 2, 'tags' => ['silver','necklace','custom','engraved'], 'seed' => 'svc-jewelry-1', 'total_orders' => 5],
            ['artist_id' => $a['nour'], 'category_id' => $c['handmade-jewelry'], 'title' => 'Gemstone Ring Design',      'description' => 'Custom gemstone ring crafted in 925 silver or gold-plated silver. Choose your stone and I will set it by hand. Perfect for gifting.',           'price_min' =>  800, 'price_max' => 2000, 'delivery_days' => 21, 'revision_limit' => 1, 'tags' => ['ring','gemstone','custom','silver'], 'seed' => 'svc-jewelry-2', 'total_orders' => 3],

            // Karim — pottery
            ['artist_id' => $a['karim'], 'category_id' => $c['pottery-ceramics'], 'title' => 'Custom Ceramic Vase',  'description' => 'A wheel-thrown ceramic vase designed to your specifications. Choose height, glaze color, and pattern. Signed and kiln-fired.', 'price_min' => 300, 'price_max' =>  800, 'delivery_days' => 10, 'revision_limit' => 1, 'tags' => ['vase','ceramic','custom','pottery'], 'seed' => 'svc-pottery-1', 'total_orders' => 8],
            ['artist_id' => $a['karim'], 'category_id' => $c['pottery-ceramics'], 'title' => 'Personalized Mug Set', 'description' => "Set of 2 hand-thrown mugs with your initials or a short message. Food-safe glaze, dishwasher safe. Great as a couple's gift.",   'price_min' => 200, 'price_max' =>  400, 'delivery_days' =>  7, 'revision_limit' => 1, 'tags' => ['mug','set','personalized','gift'],   'seed' => 'svc-pottery-2', 'total_orders' => 12],
            ['artist_id' => $a['karim'], 'category_id' => $c['home-decor'],       'title' => 'Custom Dinner Set',    'description' => 'Full ceramic dinner set for 4 (plates, bowls, mugs). Choose color palette and pattern. Hand-thrown and wood-fired.',           'price_min' => 1500,'price_max' => 3000, 'delivery_days' => 30, 'revision_limit' => 2, 'tags' => ['dinner','set','custom','ceramic'],  'seed' => 'svc-pottery-3', 'total_orders' => 2],

            // Hana — textiles
            ['artist_id' => $a['hana'], 'category_id' => $c['textile-embroidery'], 'title' => 'Embroidered Cushion Cover', 'description' => 'Hand-embroidered cushion cover (45×45 cm) with a custom Nubian pattern in your chosen color palette. Traditional cross-stitch.', 'price_min' => 250, 'price_max' => 600, 'delivery_days' => 14, 'revision_limit' => 2, 'tags' => ['cushion','embroidery','nubian','custom'], 'seed' => 'svc-textile-1', 'total_orders' => 6],
            ['artist_id' => $a['hana'], 'category_id' => $c['textile-embroidery'], 'title' => 'Custom Table Runner',       'description' => 'Natural linen table runner (150×30 cm) with hand-stitched borders in your chosen motif and thread colors. Machine washable.',     'price_min' => 400, 'price_max' => 900, 'delivery_days' => 21, 'revision_limit' => 1, 'tags' => ['table-runner','linen','embroidery','home'], 'seed' => 'svc-textile-2', 'total_orders' => 4, 'status' => 'paused'],

            // Yasmin — leather
            ['artist_id' => $a['yasmin'], 'category_id' => $c['leather-accessories'], 'title' => 'Custom Leather Wallet',     'description' => 'Personalised leather wallet with hand-embossed initials. Choice of leather color and stitching thread.',                       'price_min' => 350, 'price_max' =>  700, 'delivery_days' => 10, 'revision_limit' => 1, 'tags' => ['wallet','leather','custom','engraved'], 'seed' => 'svc-leather-1', 'total_orders' => 7],
            ['artist_id' => $a['yasmin'], 'category_id' => $c['leather-accessories'], 'title' => 'Personalized Journal Cover','description' => 'Refillable journal with custom-tooled leather cover. Includes 200 lined pages. Initials, names, or a small motif tooled by hand.','price_min' => 450, 'price_max' =>  900, 'delivery_days' => 14, 'revision_limit' => 1, 'tags' => ['journal','leather','custom'], 'seed' => 'svc-leather-2', 'total_orders' => 4],

            // Omar — woodwork
            ['artist_id' => $a['omar'], 'category_id' => $c['woodwork'], 'title' => 'Custom Wooden Cutting Board', 'description' => 'Hand-finished cutting board in your choice of wood (olive, walnut, or beech). Custom size, optional engraving on the handle.', 'price_min' => 350, 'price_max' =>  900, 'delivery_days' => 10, 'revision_limit' => 1, 'tags' => ['cutting-board','wood','custom','kitchen'], 'seed' => 'svc-wood-1', 'total_orders' => 6],
            ['artist_id' => $a['omar'], 'category_id' => $c['woodwork'], 'title' => 'Custom Wood Sculpture',       'description' => 'A unique sculpture carved to your specifications. Provide an idea or sketch and I will translate it into wood.',                'price_min' => 1500,'price_max' => 4000, 'delivery_days' => 30, 'revision_limit' => 2, 'tags' => ['sculpture','custom','wood','art'], 'seed' => 'svc-wood-2', 'total_orders' => 1],

            // Layla — paintings
            ['artist_id' => $a['layla'], 'category_id' => $c['paintings-art'], 'title' => 'Custom Watercolor Portrait', 'description' => 'Watercolor portrait from your photo. A4 or A3 size. Signed and shipped framed-ready.',                                       'price_min' =>  600, 'price_max' => 1500, 'delivery_days' => 14, 'revision_limit' => 2, 'tags' => ['watercolor','portrait','custom','painting'], 'seed' => 'svc-paint-1', 'total_orders' => 9],
            ['artist_id' => $a['layla'], 'category_id' => $c['paintings-art'], 'title' => 'Custom Acrylic Canvas',      'description' => 'Custom acrylic painting on stretched canvas. Up to 80×100 cm. Discuss subject and palette before I begin.',                  'price_min' => 1200, 'price_max' => 3500, 'delivery_days' => 21, 'revision_limit' => 1, 'tags' => ['acrylic','custom','canvas'], 'seed' => 'svc-paint-2', 'total_orders' => 4],

            // Mostafa — calligraphy
            ['artist_id' => $a['mostafa'], 'category_id' => $c['paintings-art'],   'title' => 'Custom Arabic Calligraphy',  'description' => 'Hand-written Arabic calligraphy of any text in classical Thuluth or Diwani. Sizes A4 to A2. Framed on request.',           'price_min' =>  450, 'price_max' => 1500, 'delivery_days' => 14, 'revision_limit' => 2, 'tags' => ['calligraphy','custom','arabic'], 'seed' => 'svc-callig-1', 'total_orders' => 11],
            ['artist_id' => $a['mostafa'], 'category_id' => $c['gifts-souvenirs'], 'title' => 'Wedding Vows Calligraphy',   'description' => 'Custom hand-written wedding vows on archival paper. Includes design consultation and one revision.',                       'price_min' => 1000, 'price_max' => 2500, 'delivery_days' => 21, 'revision_limit' => 1, 'tags' => ['wedding','calligraphy','custom'],  'seed' => 'svc-callig-2', 'total_orders' => 3],

            // Dina — natural products
            ['artist_id' => $a['dina'], 'category_id' => $c['natural-products'], 'title' => 'Custom Wedding Soap Favors', 'description' => 'Custom-shaped, custom-scented soap favors for weddings or events. Minimum order 30 pieces.',                                'price_min' => 600, 'price_max' => 1800, 'delivery_days' => 14, 'revision_limit' => 1, 'tags' => ['soap','wedding','favors','custom'], 'seed' => 'svc-natural-1', 'total_orders' => 5],
            ['artist_id' => $a['dina'], 'category_id' => $c['natural-products'], 'title' => 'Custom Scent Candle',       'description' => 'Personalised scented candle in your choice of essential-oil blend and jar size. Hand-poured beeswax.',                       'price_min' => 180, 'price_max' =>  450, 'delivery_days' =>  7, 'revision_limit' => 1, 'tags' => ['candle','custom','beeswax'],         'seed' => 'svc-natural-2', 'total_orders' => 8],

            // Tarek — paper
            ['artist_id' => $a['tarek'], 'category_id' => $c['gifts-souvenirs'], 'title' => 'Custom Origami Wedding Decor', 'description' => 'Custom-color origami decorations for weddings or events. Bundles, garlands, or table centerpieces.',                       'price_min' => 400, 'price_max' => 1500, 'delivery_days' => 21, 'revision_limit' => 1, 'tags' => ['origami','wedding','custom'], 'seed' => 'svc-paper-1', 'total_orders' => 4],
            ['artist_id' => $a['tarek'], 'category_id' => $c['gifts-souvenirs'], 'title' => 'Custom Hand-Bound Journal',    'description' => 'Hand-bound journal in your choice of cover material, paper type, page count, and stitching color.',                          'price_min' => 250, 'price_max' =>  600, 'delivery_days' => 10, 'revision_limit' => 1, 'tags' => ['journal','custom','handmade'], 'seed' => 'svc-paper-2', 'total_orders' => 6],

            // Reem — home decor
            ['artist_id' => $a['reem'], 'category_id' => $c['home-decor'], 'title' => 'Custom Macramé Wall Hanging', 'description' => 'Hand-knotted macramé wall hanging in your choice of size, color, and pattern. Made from natural cotton cord.',               'price_min' => 400, 'price_max' => 1200, 'delivery_days' => 14, 'revision_limit' => 1, 'tags' => ['macrame','custom','wall-hanging'], 'seed' => 'svc-decor-1', 'total_orders' => 7],
            ['artist_id' => $a['reem'], 'category_id' => $c['home-decor'], 'title' => 'Custom Dream Catcher',        'description' => 'Custom dream catcher in your choice of color, size, and feather/bead style.',                                                  'price_min' => 200, 'price_max' =>  500, 'delivery_days' => 10, 'revision_limit' => 1, 'tags' => ['dream-catcher','boho','custom'],   'seed' => 'svc-decor-2', 'total_orders' => 4],
        ];
    }
}
