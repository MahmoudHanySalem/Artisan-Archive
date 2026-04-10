<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['ar' => 'مجوهرات يدوية',       'en' => 'Handmade Jewelry',    'slug' => 'handmade-jewelry',    'icon' => '💍'],
            ['ar' => 'فخار وسيراميك',        'en' => 'Pottery & Ceramics',  'slug' => 'pottery-ceramics',    'icon' => '🏺'],
            ['ar' => 'نسيج وتطريز',          'en' => 'Textile & Embroidery','slug' => 'textile-embroidery',  'icon' => '🧵'],
            ['ar' => 'ديكور منزلي',          'en' => 'Home Decor',          'slug' => 'home-decor',          'icon' => '🏡'],
            ['ar' => 'لوحات وفن بصري',       'en' => 'Paintings & Art',     'slug' => 'paintings-art',       'icon' => '🎨'],
            ['ar' => 'إكسسوارات جلدية',      'en' => 'Leather Accessories', 'slug' => 'leather-accessories', 'icon' => '👜'],
            ['ar' => 'هدايا وتذكارات',       'en' => 'Gifts & Souvenirs',   'slug' => 'gifts-souvenirs',     'icon' => '🎁'],
            ['ar' => 'منتجات طبيعية',        'en' => 'Natural Products',    'slug' => 'natural-products',    'icon' => '🌿'],
            ['ar' => 'أعمال خشبية',          'en' => 'Woodwork',            'slug' => 'woodwork',            'icon' => '🪵'],
            ['ar' => 'أخرى',                 'en' => 'Other',               'slug' => 'other',               'icon' => '📦'],
        ];

        foreach ($categories as $i => $cat) {
            DB::table('categories')->updateOrInsert(
                ['slug' => $cat['slug']],
                [
                    'name'       => json_encode(['ar' => $cat['ar'], 'en' => $cat['en']]),
                    'slug'       => $cat['slug'],
                    'icon'       => $cat['icon'],
                    'is_active'  => true,
                    'sort_order' => $i + 1,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
        }
    }
}
