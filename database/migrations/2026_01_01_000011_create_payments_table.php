<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('invoice_id')->constrained('invoices')->cascadeOnDelete();
            $table->string('provider', 32)->default('sofizpay');
            $table->string('environment', 24)->default('sandbox');
            $table->string('status', 24)->default('initiating');
            $table->decimal('amount_dzd', 14, 2);
            $table->string('provider_transaction_id')->nullable()->index();
            $table->string('cib_transaction_id')->nullable()->index();
            $table->text('payment_url')->nullable();
            $table->timestampsTz();

            $table->index(['status', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
