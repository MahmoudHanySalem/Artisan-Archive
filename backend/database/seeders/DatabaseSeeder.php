<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/**
 * Demo data orchestration.
 *
 * Run order matters — each seeder depends on rows created by the ones above it.
 *
 *   1. PlatformSettingsSeeder  — commission_rate, refund_window_days, min_withdrawal_amount
 *   2. CategorySeeder          — 10 bilingual product categories
 *   3. ShippingRateSeeder      — 27 Egyptian governorates
 *   4. AdminUserSeeder         — admin@artisan.local
 *   5. UserSeeder              — 10 artists + 9 buyers (with avatars + addresses + payment methods)
 *   6. CatalogSeeder           — 50 products + 22 services (downloads ~150 images)
 *   7. TransactionSeeder       — wallets + 28 orders + reviews + carts + favorites
 *   8. CommissionSeeder        — 10 commissions + negotiations + chat messages + attachments
 *   9. DisputeSeeder           — 5 refund_requests + 6 withdrawal_requests
 *  10. NotificationSeeder      — ~50 in-app notifications across all users
 *
 * Use: php artisan migrate:fresh --seed
 *
 * Internet is required during step 6 (and partially step 8) to download images.
 * If a download fails the helper logs a warning and continues; the seeder never
 * aborts on image errors.
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            PlatformSettingsSeeder::class,
            CategorySeeder::class,
            ShippingRateSeeder::class,
            AdminUserSeeder::class,
            UserSeeder::class,
            CatalogSeeder::class,
            TransactionSeeder::class,
            CommissionSeeder::class,
            DisputeSeeder::class,
            NotificationSeeder::class,
            PostsSeeder::class,
        ]);
    }
}
