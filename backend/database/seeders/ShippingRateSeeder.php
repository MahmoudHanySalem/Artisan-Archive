<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ShippingRateSeeder extends Seeder
{
    public function run(): void
    {
        $rates = [
            // Greater Cairo (cheapest / fastest — most artists are here)
            ['governorate' => 'Cairo',          'governorate_ar' => 'القاهرة',          'cost' => 30,  'delivery_days_min' => 1, 'delivery_days_max' => 2],
            ['governorate' => 'Giza',            'governorate_ar' => 'الجيزة',           'cost' => 30,  'delivery_days_min' => 1, 'delivery_days_max' => 2],
            ['governorate' => 'Qalyubia',        'governorate_ar' => 'القليوبية',         'cost' => 35,  'delivery_days_min' => 1, 'delivery_days_max' => 2],

            // Alexandria metro
            ['governorate' => 'Alexandria',      'governorate_ar' => 'الإسكندرية',        'cost' => 45,  'delivery_days_min' => 2, 'delivery_days_max' => 3],
            ['governorate' => 'Beheira',         'governorate_ar' => 'البحيرة',           'cost' => 50,  'delivery_days_min' => 2, 'delivery_days_max' => 3],

            // Nile Delta
            ['governorate' => 'Gharbia',         'governorate_ar' => 'الغربية',           'cost' => 45,  'delivery_days_min' => 2, 'delivery_days_max' => 3],
            ['governorate' => 'Monufia',         'governorate_ar' => 'المنوفية',          'cost' => 40,  'delivery_days_min' => 2, 'delivery_days_max' => 3],
            ['governorate' => 'Kafr El Sheikh',  'governorate_ar' => 'كفر الشيخ',         'cost' => 50,  'delivery_days_min' => 2, 'delivery_days_max' => 3],
            ['governorate' => 'Dakahlia',        'governorate_ar' => 'الدقهلية',          'cost' => 50,  'delivery_days_min' => 2, 'delivery_days_max' => 3],
            ['governorate' => 'Damietta',        'governorate_ar' => 'دمياط',             'cost' => 50,  'delivery_days_min' => 2, 'delivery_days_max' => 3],
            ['governorate' => 'Sharqia',         'governorate_ar' => 'الشرقية',           'cost' => 45,  'delivery_days_min' => 2, 'delivery_days_max' => 3],

            // Canal Zone
            ['governorate' => 'Ismailia',        'governorate_ar' => 'الإسماعيلية',       'cost' => 50,  'delivery_days_min' => 2, 'delivery_days_max' => 3],
            ['governorate' => 'Port Said',       'governorate_ar' => 'بورسعيد',           'cost' => 55,  'delivery_days_min' => 2, 'delivery_days_max' => 3],
            ['governorate' => 'Suez',            'governorate_ar' => 'السويس',            'cost' => 50,  'delivery_days_min' => 2, 'delivery_days_max' => 3],

            // Upper Egypt north
            ['governorate' => 'Fayyum',          'governorate_ar' => 'الفيوم',            'cost' => 45,  'delivery_days_min' => 2, 'delivery_days_max' => 3],
            ['governorate' => 'Beni Suef',       'governorate_ar' => 'بني سويف',          'cost' => 50,  'delivery_days_min' => 3, 'delivery_days_max' => 4],
            ['governorate' => 'Minya',           'governorate_ar' => 'المنيا',            'cost' => 55,  'delivery_days_min' => 3, 'delivery_days_max' => 4],
            ['governorate' => 'Asyut',           'governorate_ar' => 'أسيوط',             'cost' => 60,  'delivery_days_min' => 3, 'delivery_days_max' => 4],

            // Upper Egypt south
            ['governorate' => 'Sohag',           'governorate_ar' => 'سوهاج',             'cost' => 65,  'delivery_days_min' => 4, 'delivery_days_max' => 5],
            ['governorate' => 'Qena',            'governorate_ar' => 'قنا',               'cost' => 70,  'delivery_days_min' => 4, 'delivery_days_max' => 5],
            ['governorate' => 'Luxor',           'governorate_ar' => 'الأقصر',            'cost' => 70,  'delivery_days_min' => 4, 'delivery_days_max' => 5],
            ['governorate' => 'Aswan',           'governorate_ar' => 'أسوان',             'cost' => 75,  'delivery_days_min' => 5, 'delivery_days_max' => 6],

            // Remote / frontier
            ['governorate' => 'Matrouh',         'governorate_ar' => 'مطروح',             'cost' => 75,  'delivery_days_min' => 5, 'delivery_days_max' => 6],
            ['governorate' => 'North Sinai',     'governorate_ar' => 'شمال سيناء',        'cost' => 70,  'delivery_days_min' => 4, 'delivery_days_max' => 5],
            ['governorate' => 'South Sinai',     'governorate_ar' => 'جنوب سيناء',        'cost' => 80,  'delivery_days_min' => 5, 'delivery_days_max' => 7],
            ['governorate' => 'Red Sea',         'governorate_ar' => 'البحر الأحمر',      'cost' => 80,  'delivery_days_min' => 5, 'delivery_days_max' => 7],
            ['governorate' => 'New Valley',      'governorate_ar' => 'الوادي الجديد',     'cost' => 90,  'delivery_days_min' => 6, 'delivery_days_max' => 8],
        ];

        $now = now();
        foreach ($rates as &$row) {
            $row['is_available'] = true;
            $row['created_at']   = $now;
            $row['updated_at']   = $now;
        }

        DB::table('shipping_rates')->insert($rates);
    }
}
