<?php

namespace Database\Factories;

use App\Enums\GoldOrigin;
use App\Enums\GoldPurity;
use App\Enums\ProductPricingMode;
use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\Store;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->randomElement(['Bague', 'Collier', 'Bracelet', 'Parure', 'Boucles d\'oreilles']).' '.fake()->word();

        return [
            'store_id' => Store::factory(),
            'category_id' => ProductCategory::factory(),
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(5)),
            'description' => fake()->sentence(16),
            'purity' => GoldPurity::K18,
            'origin' => GoldOrigin::Italian,
            'weight_grams' => '6.5000',
            'pricing_mode' => ProductPricingMode::Fixed,
            'fixed_price_dzd' => '125000.00',
            'craftsmanship_fee_dzd' => '0.00',
            'status' => ProductStatus::Published,
            'is_available' => true,
        ];
    }

    public function weightBased(string $weight = '5.0000', string $craftsmanshipFee = '8000.00'): static
    {
        return $this->state(fn (array $attributes) => [
            'pricing_mode' => ProductPricingMode::WeightBased,
            'fixed_price_dzd' => null,
            'weight_grams' => $weight,
            'craftsmanship_fee_dzd' => $craftsmanshipFee,
        ]);
    }
}
