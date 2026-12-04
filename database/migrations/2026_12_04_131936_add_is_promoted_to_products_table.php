<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->boolean('is_promoted')->default(false)->after('is_available');
            $table->index(['store_id', 'is_promoted']);
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->dropIndex(['store_id', 'is_promoted']);
            $table->dropColumn('is_promoted');
        });
    }
};
