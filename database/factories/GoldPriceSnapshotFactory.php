<?php

namespace Database\Factories;

use App\Models\GoldPriceSnapshot;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<GoldPriceSnapshot>
 */
class GoldPriceSnapshotFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'source' => 'gold_api',
            'price_usd_per_ounce' => '2650.50000000',
            'quoted_at' => now(),
            'created_at' => now(),
        ];
    }
}
