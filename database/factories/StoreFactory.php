<?php

namespace Database\Factories;

use App\Enums\StoreStatus;
use App\Models\Store;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Store>
 */
class StoreFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = 'Bijouterie '.fake()->unique()->company();

        return [
            'owner_id' => User::factory(),
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(4)),
            'description' => fake()->sentence(12),
            'logo_url' => null,
            'cover_url' => null,
            'phone' => '+2135'.fake()->numerify('########'),
            'email' => fake()->companyEmail(),
            'wilaya_code' => fake()->randomElement(['16', '31', '25', '19', '09', '15', '06', '23']),
            'commune_code' => null,
            'address' => fake()->streetAddress(),
            'latitude' => null,
            'longitude' => null,
            'usd_dzd_rate' => '245.0000',
            'status' => StoreStatus::Active,
            'verified_at' => now(),
            'is_published' => true,
        ];
    }

    public function pending(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => StoreStatus::Pending,
            'verified_at' => null,
            'is_published' => false,
        ]);
    }

    public function suspended(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => StoreStatus::Suspended,
            'is_published' => false,
        ]);
    }
}
