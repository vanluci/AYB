<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Add target column if missing (legacy migration retained for history).
     */
    public function up(): void
    {
        if (!Schema::hasColumn('notifications', 'target')) {
            Schema::table('notifications', function (Blueprint $table) {
                $table->string('target')->nullable()->after('type');
            });
        }
    }

    /**
     * Remove target column if present.
     */
    public function down(): void
    {
        if (Schema::hasColumn('notifications', 'target')) {
            Schema::table('notifications', function (Blueprint $table) {
                $table->dropColumn('target');
            });
        }
    }
};
