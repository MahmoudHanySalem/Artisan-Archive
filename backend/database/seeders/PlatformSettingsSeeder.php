<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PlatformSettingsSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            [
                'key'         => 'commission_rate',
                'value'       => json_encode(10),   // 10%
                'description' => 'Platform commission percentage deducted from artist earnings.',
            ],
            [
                'key'         => 'refund_window_days',
                'value'       => json_encode(7),    // 7 days
                'description' => 'Number of days after delivery that a buyer can request a refund.',
            ],
            [
                'key'         => 'min_withdrawal_amount',
                'value'       => json_encode(100),  // 100 EGP
                'description' => 'Minimum withdrawal amount in EGP.',
            ],
        ];

        foreach ($settings as $setting) {
            DB::table('platform_settings')->updateOrInsert(
                ['key' => $setting['key']],
                array_merge($setting, [
                    'created_at' => now(),
                    'updated_at' => now(),
                ])
            );
        }
    }
}
