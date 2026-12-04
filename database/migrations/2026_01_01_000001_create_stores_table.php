<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stores', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('owner_id')->constrained('users')->cascadeOnDelete();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->string('logo_url')->nullable();
            $table->string('cover_url')->nullable();
            $table->string('phone', 32)->nullable();
            $table->string('email')->nullable();
            $table->string('wilaya_code', 4);
            $table->string('commune_code', 16)->nullable();
            $table->string('address')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->decimal('usd_dzd_rate', 12, 4)->nullable();
            $table->string('status', 32)->default('pending');
            $table->timestampTz('verified_at')->nullable();
            $table->boolean('is_published')->default(false);
            $table->timestampsTz();

            $table->index(['status', 'is_published', 'wilaya_code']);
            $table->index('owner_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stores');
    }
};
