<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('sections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('program_id')->constrained()->onDelete('cascade');
            $table->string('name');
            $table->unsignedSmallInteger('batch_year');
            $table->timestamps();
            $table->unique(['program_id', 'name', 'batch_year']);
        });
    }
    public function down(): void
    {
        Schema::dropIfExists('sections');
    }
};
