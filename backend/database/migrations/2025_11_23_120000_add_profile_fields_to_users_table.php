<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'company'))
                $table->string('company')->nullable()->after('employment_status');
            if (!Schema::hasColumn('users', 'position'))
                $table->string('position')->nullable()->after('company');
            if (!Schema::hasColumn('users', 'college'))
                $table->string('college')->nullable()->after('section_id');
            if (!Schema::hasColumn('users', 'section'))
                $table->string('section')->nullable()->after('college');
            if (!Schema::hasColumn('users', 'awards'))
                $table->json('awards')->nullable()->after('section');
            if (!Schema::hasColumn('users', 'certifications'))
                $table->json('certifications')->nullable()->after('awards');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            foreach (['certifications', 'awards', 'section', 'college', 'position', 'company'] as $col) {
                if (Schema::hasColumn('users', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
