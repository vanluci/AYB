<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Ensure we do not exceed 30 total users (including any existing / admin user)
        $target = 30;
        $current = User::count();
        if ($current >= $target) {
            return; // Already have 30 or more users
        }
        $remaining = $target - $current;
        User::factory()->count($remaining)->create();
    }
}
