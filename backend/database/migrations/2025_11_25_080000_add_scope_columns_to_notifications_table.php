<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('notifications', function (Blueprint $table) {
            $table->string('group_key', 64)->nullable()->after('id')->index();
            $table->string('recipient_scope')->nullable()->after('target');
            $table->string('recipient_label')->nullable()->after('recipient_scope');
            $table->string('batch_year')->nullable()->after('recipient_label');
            $table->string('program')->nullable()->after('batch_year');
            $table->string('section')->nullable()->after('program');
            $table->unsignedInteger('recipient_count')->nullable()->after('section');
        });

        DB::statement("update notifications set group_key = id where group_key is null");
    }

    public function down(): void
    {
        Schema::table('notifications', function (Blueprint $table) {
            $table->dropColumn([
                'group_key',
                'recipient_scope',
                'recipient_label',
                'batch_year',
                'program',
                'section',
                'recipient_count',
            ]);
        });
    }
};
