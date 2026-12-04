<?php

namespace Database\Factories;

use App\Models\ProductCategory;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ProductCategory>
 */
class ProductCategoryFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->unique()->word().' '.fake()->word();

        return [
            'parent_id' => null,
            'name_fr' => ucfirst($name),
            'name_ar' => null,
            'name_en' => ucfirst($name),
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(3)),
            'sort_order' => 0,
            'is_active' => true,
        ];
    }
}
