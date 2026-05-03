<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            PlatformSettingsSeeder::class,
            CategorySeeder::class,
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
