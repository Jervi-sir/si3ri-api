<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_views', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('visitor_hash', 64);
            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent', 512)->nullable();
            $table->timestampTz('viewed_at')->useCurrent();

            $table->index(['product_id', 'viewed_at']);
            $table->index(['product_id', 'visitor_hash', 'viewed_at'], 'product_views_dedup_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_views');
    }
};
