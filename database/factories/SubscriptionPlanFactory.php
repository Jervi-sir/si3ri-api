<?php

namespace Database\Factories;

use App\Models\SubscriptionPlan;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<SubscriptionPlan>
 */
class SubscriptionPlanFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = 'Formule '.fake()->unique()->word();

        return [
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(3)),
            'price_dzd' => '4500.00',
            'duration_days' => 30,
            'features' => [
                'Tarifs or achat/vente en temps réel',
                'Calcul automatique depuis XAU/USD',
                'Catalogue bijoux illimité',
            ],
            'is_active' => true,
        ];
    }
}
