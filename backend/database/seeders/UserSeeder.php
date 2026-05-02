<?php

namespace Database\Seeders;

use Database\Seeders\Helpers\ImageDownloader;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Seeds 10 artists + 9 buyers, plus their:
 *   - artist_profiles  (for the 10 artists)
 *   - avatar files     (downloaded via Pravatar)
 *   - addresses        (2-3 saved addresses per buyer)
 *   - payment_methods  (1-2 saved cards per buyer)
 *   - favorites        (~30 entries — populated AFTER CatalogSeeder via afterCatalog())
 *
 * Caches the inserted user IDs in DB::demo() registry-style helpers so other
 * seeders can reference them by handle (e.g. 'artist:nour') without rerunning queries.
 *
 * NOTE: Wallet rows are NOT created here. They live in TransactionSeeder so
 * wallet seed data sits next to its transactions.
 */
class UserSeeder extends Seeder
{
    public const ARTIST_HANDLES = [
        'nour'    => ['name' => 'Nour El-Masry',    'specialty' => 'jewelry',          'governorate' => 'Cairo'],
        'karim'   => ['name' => 'Karim Salah',      'specialty' => 'pottery',          'governorate' => 'Alexandria'],
        'hana'    => ['name' => 'Hana Mahmoud',     'specialty' => 'textiles',         'governorate' => 'Luxor'],
        'yasmin'  => ['name' => 'Yasmin Adel',      'specialty' => 'leather',          'governorate' => 'Cairo'],
        'omar'    => ['name' => 'Omar Farouk',      'specialty' => 'woodwork',         'governorate' => 'Alexandria'],
        'layla'   => ['name' => 'Layla Hassan',     'specialty' => 'paintings',        'governorate' => 'Giza'],
        'mostafa' => ['name' => 'Mostafa Ibrahim',  'specialty' => 'calligraphy',      'governorate' => 'Mansoura'],
        'dina'    => ['name' => 'Dina Saad',        'specialty' => 'natural_products', 'governorate' => 'Cairo'],
        'tarek'   => ['name' => 'Tarek Mahmoud',    'specialty' => 'paper',            'governorate' => 'Aswan'],
        'reem'    => ['name' => 'Reem Abbas',       'specialty' => 'home_decor',       'governorate' => 'Cairo'],
    ];

    public const BUYER_HANDLES = [
        'ahmed'    => ['name' => 'Ahmed Hassan',     'governorate' => 'Giza'],
        'sara'     => ['name' => 'Sara Youssef',     'governorate' => 'Cairo'],
        'mariam'   => ['name' => 'Mariam Khaled',    'governorate' => 'Alexandria'],
        'khaled'   => ['name' => 'Khaled Mohamed',   'governorate' => 'Cairo'],
        'nada'     => ['name' => 'Nada Ali',         'governorate' => 'Gharbia'],
        'hassan'   => ['name' => 'Hassan Tarek',     'governorate' => 'Cairo'],
        'aya'      => ['name' => 'Aya Mostafa',      'governorate' => 'Mansoura'],
        'youssef'  => ['name' => 'Youssef Adel',     'governorate' => 'Alexandria'],
        'heba'     => ['name' => 'Heba Ibrahim',     'governorate' => 'Giza'],
    ];

    public function run(): void
    {
        $this->command->info('Seeding 10 artists + 9 buyers (with avatars, addresses, payment methods)...');

        $this->seedArtists();
        $this->seedBuyers();
        $this->seedAddresses();
        $this->seedPaymentMethods();

        $this->command->info('  ✓ users + artist_profiles + addresses + payment_methods seeded');
        $this->command->info('  ↳ favorites will be seeded by FavoritesAfterCatalog (called from DatabaseSeeder)');
    }

    // ────────────────────────────────────────────────────────────────────────
    // ARTISTS
    // ────────────────────────────────────────────────────────────────────────

    private function seedArtists(): void
    {
        $bios = [
            'nour'    => 'Handmade jewelry artist from Cairo, specializing in 925 silver and gemstone pieces inspired by Pharaonic motifs.',
            'karim'   => 'Pottery and ceramics studio owner in Alexandria. Wheel-thrown stoneware, wood-fired in a small home kiln.',
            'hana'    => 'Traditional Egyptian textile embroidery and Nubian-inspired home decor. Based in Luxor.',
            'yasmin'  => 'Leather craftswoman in Cairo. Wallets, journals, and bags hand-stitched in vegetable-tanned leather.',
            'omar'    => 'Woodworker in Alexandria. Reclaimed wood furniture, cutting boards, and home accessories.',
            'layla'   => 'Mixed-media painter from Giza. Watercolor cityscapes and acrylic abstracts inspired by Egyptian landscapes.',
            'mostafa' => 'Master calligrapher in Mansoura. Custom Arabic script in classical Thuluth, Diwani, and modern styles.',
            'dina'    => 'Natural cosmetics maker in Cairo. Cold-process soaps, beeswax candles, and essential-oil blends.',
            'tarek'   => 'Paper-craft artist in Aswan. Origami sculptures, bookbinding, and handmade greeting cards.',
            'reem'    => 'Home-decor designer in Cairo. Macramé wall hangings, dream catchers, and woven baskets.',
        ];

        $specialtiesMap = [
            'jewelry'          => ['jewelry', 'silver', 'gemstones'],
            'pottery'          => ['pottery', 'ceramics', 'home-decor'],
            'textiles'         => ['textiles', 'embroidery', 'tapestry'],
            'leather'          => ['leather', 'accessories', 'journals'],
            'woodwork'         => ['woodwork', 'furniture', 'home-decor'],
            'paintings'        => ['painting', 'watercolor', 'mixed-media'],
            'calligraphy'      => ['calligraphy', 'arabic-script', 'art'],
            'natural_products' => ['soaps', 'candles', 'essential-oils'],
            'paper'            => ['paper-crafts', 'origami', 'cards'],
            'home_decor'       => ['home-decor', 'macrame', 'wall-art'],
        ];

        $bankInfo = [
            'nour'    => ['bank_name' => 'CIB',        'account_holder_name' => 'Nour El-Masry',    'account_number' => '100012345678'],
            'karim'   => ['bank_name' => 'NBE',        'account_holder_name' => 'Karim Salah',      'account_number' => '200023456789'],
            'hana'    => ['bank_name' => 'Banque Misr','account_holder_name' => 'Hana Mahmoud',     'account_number' => '300034567890'],
            'yasmin'  => ['bank_name' => 'CIB',        'account_holder_name' => 'Yasmin Adel',      'account_number' => '100045678901'],
            'omar'    => ['bank_name' => 'AAIB',       'account_holder_name' => 'Omar Farouk',      'account_number' => '400056789012'],
            'layla'   => ['bank_name' => 'CIB',        'account_holder_name' => 'Layla Hassan',     'account_number' => '100067890123'],
            'mostafa' => ['bank_name' => 'NBE',        'account_holder_name' => 'Mostafa Ibrahim',  'account_number' => '200078901234'],
            'dina'    => ['bank_name' => 'Banque Misr','account_holder_name' => 'Dina Saad',        'account_number' => '300089012345'],
            'tarek'   => ['bank_name' => 'CIB',        'account_holder_name' => 'Tarek Mahmoud',    'account_number' => '100090123456'],
            'reem'    => ['bank_name' => 'NBE',        'account_holder_name' => 'Reem Abbas',       'account_number' => '200001234567'],
        ];

        foreach (self::ARTIST_HANDLES as $handle => $meta) {
            $email   = "{$handle}@demo.local";
            $username = "{$handle}_crafts";
            $avatar  = ImageDownloader::avatar($email, "artist-{$handle}.jpg");

            $userId = DB::table('users')->insertGetId([
                'name'              => $meta['name'],
                'username'          => $username,
                'email'             => $email,
                'password'          => Hash::make('Demo@12345'),
                'role'              => 'artist',
                'avatar'            => $avatar,
                'bio'               => $bios[$handle] ?? null,
                'governorate'       => $meta['governorate'],
                'phone'             => $this->fakePhone(),
                'is_active'         => true,
                'email_verified_at' => now()->subDays(rand(30, 200)),
                'created_at'        => now()->subDays(rand(60, 365)),
                'updated_at'        => now(),
            ]);

            DB::table('artist_profiles')->insert([
                'user_id'             => $userId,
                'display_name'        => $meta['name'],
                'specialties'         => json_encode($specialtiesMap[$meta['specialty']] ?? [$meta['specialty']]),
                'craft_description'   => $bios[$handle] ?? '',
                'commission_status'   => $handle === 'hana' ? 'closed' : 'open',
                'instagram'           => "{$handle}_crafts",
                'facebook'            => null,
                'website'             => null,
                'total_reviews'       => 0,
                'average_rating'      => 0.00,
                'bank_name'           => $bankInfo[$handle]['bank_name'],
                'account_number'      => $bankInfo[$handle]['account_number'],
                'account_holder_name' => $bankInfo[$handle]['account_holder_name'],
                'created_at'          => now()->subDays(rand(60, 365)),
                'updated_at'          => now(),
            ]);
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // BUYERS
    // ────────────────────────────────────────────────────────────────────────

    private function seedBuyers(): void
    {
        foreach (self::BUYER_HANDLES as $handle => $meta) {
            $email = "{$handle}@demo.local";
            $avatar = ImageDownloader::avatar($email, "buyer-{$handle}.jpg");

            DB::table('users')->insert([
                'name'              => $meta['name'],
                'username'          => "{$handle}_buyer",
                'email'             => $email,
                'password'          => Hash::make('Demo@12345'),
                'role'              => 'buyer',
                'avatar'            => $avatar,
                'bio'               => null,
                'governorate'       => $meta['governorate'],
                'phone'             => $this->fakePhone(),
                'is_active'         => true,
                'email_verified_at' => now()->subDays(rand(30, 200)),
                'created_at'        => now()->subDays(rand(30, 200)),
                'updated_at'        => now(),
            ]);
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // ADDRESSES — 2-3 per buyer
    // ────────────────────────────────────────────────────────────────────────

    private function seedAddresses(): void
    {
        $addressBank = [
            'Cairo'      => [['Nasr City', '7 Abbas El-Akkad St'], ['Heliopolis', '12 Othman Ibn Affan St'], ['Maadi', '24 Road 9, Apt 5'], ['Zamalek', '5 Ismail Mohamed St']],
            'Giza'       => [['Dokki', '15 Tahrir Square Apt 4'], ['Mohandessin', '38 Shehab St'], ['6th of October', '102 Central Axis']],
            'Alexandria' => [['Smouha', '14 Ibrahim El-Lekani St'], ['Sidi Gaber', '88 Abu Quir Rd'], ['Stanley', '6 El-Geish Rd']],
            'Mansoura'   => [['Mansoura Center', '22 Gomhoreya St']],
            'Gharbia'    => [['Tanta', '9 El-Galaa St']],
        ];

        $buyerIds = $this->getBuyerIds();
        $i = 0;

        foreach (self::BUYER_HANDLES as $handle => $meta) {
            $userId   = $buyerIds[$handle];
            $gov      = $meta['governorate'];
            $bank     = $addressBank[$gov] ?? [['City', 'Default street']];
            $count    = min(rand(2, 3), count($bank));

            for ($j = 0; $j < $count; $j++) {
                [$city, $street] = $bank[$j];

                DB::table('addresses')->insert([
                    'user_id'        => $userId,
                    'label'          => $j === 0 ? 'Home' : ($j === 1 ? 'Work' : 'Other'),
                    'recipient_name' => $meta['name'],
                    'line1'          => $street,
                    'city'           => $city,
                    'governorate'    => $gov,
                    'phone'          => $this->fakePhone(),
                    'is_default'     => $j === 0,
                    'created_at'     => now()->subDays(rand(20, 150)),
                    'updated_at'     => now(),
                ]);
                $i++;
            }
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // SAVED PAYMENT METHODS — 1-2 per buyer
    // ────────────────────────────────────────────────────────────────────────

    private function seedPaymentMethods(): void
    {
        $brands = ['visa', 'mastercard'];
        $buyerIds = $this->getBuyerIds();

        foreach (self::BUYER_HANDLES as $handle => $meta) {
            $userId = $buyerIds[$handle];
            $count  = rand(1, 2);

            for ($j = 0; $j < $count; $j++) {
                DB::table('payment_methods')->insert([
                    'user_id'     => $userId,
                    'type'        => 'card',
                    'brand'       => $brands[$j % 2],
                    'last4'       => str_pad((string) rand(0, 9999), 4, '0', STR_PAD_LEFT),
                    'exp_month'   => rand(1, 12),
                    'exp_year'    => (int) date('Y') + rand(1, 4),
                    'holder_name' => $meta['name'],
                    'is_default'  => $j === 0,
                    'created_at'  => now()->subDays(rand(10, 100)),
                    'updated_at'  => now(),
                ]);
            }
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // ID lookups (used by dependent seeders)
    // ────────────────────────────────────────────────────────────────────────

    public static function getArtistIds(): array
    {
        $ids = [];
        foreach (array_keys(self::ARTIST_HANDLES) as $handle) {
            $ids[$handle] = DB::table('users')->where('email', "{$handle}@demo.local")->value('id');
        }
        return $ids;
    }

    public static function getBuyerIds(): array
    {
        $ids = [];
        foreach (array_keys(self::BUYER_HANDLES) as $handle) {
            $ids[$handle] = DB::table('users')->where('email', "{$handle}@demo.local")->value('id');
        }
        return $ids;
    }

    private function fakePhone(): string
    {
        $prefixes = ['010', '011', '012', '015'];
        return $prefixes[array_rand($prefixes)] . str_pad((string) rand(0, 99999999), 8, '0', STR_PAD_LEFT);
    }
}
