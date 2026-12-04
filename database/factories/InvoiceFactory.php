<?php

namespace Database\Factories;

use App\Enums\InvoiceStatus;
use App\Models\Invoice;
use App\Models\Store;
use App\Models\SubscriptionPlan;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Invoice>
 */
class InvoiceFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'store_id' => Store::factory(),
            'subscription_id' => null,
            'plan_id' => SubscriptionPlan::factory(),
            'amount_dzd' => '4500.00',
            'status' => InvoiceStatus::Pending,
            'due_at' => now()->addDay(),
            'paid_at' => null,
        ];
    }
}
