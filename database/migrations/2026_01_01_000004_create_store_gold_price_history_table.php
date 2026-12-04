<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('store_gold_price_history', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('store_gold_price_id')->constrained('store_gold_prices')->cascadeOnDelete();
            $table->foreignId('gold_price_snapshot_id')->nullable()->constrained('gold_price_snapshots')->nullOnDelete();
            $table->string('pricing_mode', 16);
            $table->decimal('previous_price_dzd', 14, 2)->nullable();
            $table->decimal('price_dzd', 14, 2);
            $table->decimal('usd_dzd_rate', 12, 4)->nullable();
            $table->decimal('adjustment_percentage', 10, 4)->default(0);
            $table->decimal('adjustment_amount_dzd', 14, 2)->default(0);
            $table->foreignUuid('changed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('change_source', 32);
            $table->timestampTz('created_at')->useCurrent();

            $table->index(['store_gold_price_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_gold_price_history');
    }
};
