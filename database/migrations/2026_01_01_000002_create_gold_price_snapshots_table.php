<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('gold_price_snapshots', function (Blueprint $table) {
            $table->id();
            $table->string('source', 32)->default('gold_api');
            $table->decimal('price_usd_per_ounce', 18, 8);
            $table->timestampTz('quoted_at');
            $table->timestampTz('created_at')->useCurrent();

            $table->unique(['source', 'quoted_at']);
            $table->index(['quoted_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('gold_price_snapshots');
    }
};
