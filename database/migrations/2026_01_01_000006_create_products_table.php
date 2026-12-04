<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('store_id')->constrained('stores')->cascadeOnDelete();
            $table->foreignUuid('category_id')->nullable()->constrained('product_categories')->nullOnDelete();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->string('purity', 8)->nullable();
            $table->string('origin', 32)->default('unspecified');
            $table->decimal('weight_grams', 10, 4)->nullable();
            $table->string('pricing_mode', 24)->default('fixed');
            $table->decimal('fixed_price_dzd', 14, 2)->nullable();
            $table->decimal('craftsmanship_fee_dzd', 14, 2)->default(0);
            $table->string('status', 24)->default('draft');
            $table->boolean('is_available')->default(true);
            $table->timestampsTz();

            $table->index(['store_id', 'status', 'is_available']);
            $table->index(['category_id', 'status']);
            $table->index(['purity', 'origin']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
