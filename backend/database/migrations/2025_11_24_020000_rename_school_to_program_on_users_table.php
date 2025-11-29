<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        if (Schema::hasColumn('users', 'school') && !Schema::hasColumn('users', 'program')) {
            DB::statement('ALTER TABLE users CHANGE school program VARCHAR(255) NULL');
        } elseif (Schema::hasColumn('users', 'course') && !Schema::hasColumn('users', 'program')) {
            DB::statement('ALTER TABLE users CHANGE course program VARCHAR(255) NULL');
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'program') && !Schema::hasColumn('users', 'school')) {
            DB::statement('ALTER TABLE users CHANGE program school VARCHAR(255) NULL');
        }
    }
};
