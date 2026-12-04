<?php

namespace Database\Factories;

use App\Enums\PaymentStatus;
use App\Models\Invoice;
use App\Models\Payment;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Payment>
 */
class PaymentFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'invoice_id' => Invoice::factory(),
            'provider' => 'sofizpay',
            'environment' => 'sandbox',
            'status' => PaymentStatus::Pending,
            'amount_dzd' => '4500.00',
            'provider_transaction_id' => 'SP-'.Str::upper(Str::random(10)),
            'cib_transaction_id' => 'CIB-'.Str::upper(Str::random(10)),
            'payment_url' => 'https://sofizpay.com/pay/'.Str::random(12),
        ];
    }
}
