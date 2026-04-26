<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@artisan.local'],
            [
                'name'              => 'Admin',
                'username'          => 'admin',
                'email'             => 'admin@artisan.local',
                'password'          => Hash::make('Admin@12345'),
                'role'              => 'admin',
                'email_verified_at' => now(),
                'is_active'         => true,
            ]
        );
    }
}
