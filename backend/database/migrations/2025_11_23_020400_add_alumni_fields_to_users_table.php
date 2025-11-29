<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'profile_photo_path'))
                $table->string('profile_photo_path')->nullable()->after('school');
            if (!Schema::hasColumn('users', 'address'))
                $table->text('address')->nullable()->after('profile_photo_path');
            if (!Schema::hasColumn('users', 'phone'))
                $table->string('phone')->nullable()->after('address');
            if (!Schema::hasColumn('users', 'gender'))
                $table->string('gender', 10)->nullable()->after('phone');
            if (!Schema::hasColumn('users', 'batch_year'))
                $table->unsignedSmallInteger('batch_year')->nullable()->after('gender');
            if (!Schema::hasColumn('users', 'employment_status'))
                $table->enum('employment_status', ['employed', 'unemployed'])->nullable()->after('batch_year');
            if (!Schema::hasColumn('users', 'diploma_image_path'))
                $table->string('diploma_image_path')->nullable()->after('employment_status');
            if (!Schema::hasColumn('users', 'college_id'))
                $table->foreignId('college_id')->nullable()->constrained()->nullOnDelete()->after('diploma_image_path');
            if (!Schema::hasColumn('users', 'program_id'))
                $table->foreignId('program_id')->nullable()->constrained()->nullOnDelete()->after('college_id');
            if (!Schema::hasColumn('users', 'section_id'))
                $table->foreignId('section_id')->nullable()->constrained()->nullOnDelete()->after('program_id');
        });
    }
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            foreach (['section_id', 'program_id', 'college_id', 'diploma_image_path', 'employment_status', 'batch_year', 'gender', 'phone', 'address', 'profile_photo_path'] as $col) {
                if (Schema::hasColumn('users', $col)) {
                    if (in_array($col, ['section_id', 'program_id', 'college_id'])) {
                        $table->dropForeign(['college_id']);
                        $table->dropForeign(['program_id']);
                        $table->dropForeign(['section_id']);
                    }
                    $table->dropColumn($col);
                }
            }
        });
    }
};
