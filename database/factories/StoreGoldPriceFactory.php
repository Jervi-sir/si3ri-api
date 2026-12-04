<?php

namespace Database\Factories;

use App\Enums\GoldDirection;
use App\Enums\GoldOrigin;
use App\Enums\GoldPricingMode;
use App\Enums\GoldPurity;
use App\Models\Store;
use App\Models\StoreGoldPrice;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<StoreGoldPrice>
 */
class StoreGoldPriceFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'store_id' => Store::factory(),
            'purity' => GoldPurity::K18,
            'origin' => GoldOrigin::Algerian,
            'direction' => GoldDirection::Sell,
            'pricing_mode' => GoldPricingMode::Fixed,
            'fixed_price_dzd' => '16500.00',
            'adjustment_percentage' => '0.0000',
            'adjustment_amount_dzd' => '0.00',
            'current_price_dzd' => '16500.00',
            'is_published' => true,
        ];
    }

    public function automatic(string $adjustmentPct = '0.0000', string $adjustmentAmount = '0.00'): static
    {
        return $this->state(fn (array $attributes) => [
            'pricing_mode' => GoldPricingMode::Automatic,
            'fixed_price_dzd' => null,
            'adjustment_percentage' => $adjustmentPct,
            'adjustment_amount_dzd' => $adjustmentAmount,
        ]);
    }
}
