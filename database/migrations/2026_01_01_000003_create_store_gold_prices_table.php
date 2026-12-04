<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('store_gold_prices', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('store_id')->constrained('stores')->cascadeOnDelete();
            $table->string('purity', 8);
            $table->string('origin', 32);
            $table->string('direction', 16);
            $table->string('pricing_mode', 16)->default('fixed');
            $table->decimal('fixed_price_dzd', 14, 2)->nullable();
            $table->decimal('adjustment_percentage', 10, 4)->default(0);
            $table->decimal('adjustment_amount_dzd', 14, 2)->default(0);
            $table->decimal('current_price_dzd', 14, 2)->nullable();
            $table->boolean('is_published')->default(true);
            $table->timestampsTz();

            $table->unique(['store_id', 'purity', 'origin', 'direction'], 'store_gold_prices_unique_tuple');
            $table->index(['purity', 'origin', 'direction', 'is_published'], 'store_gold_prices_lookup_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_gold_prices');
    }
};
