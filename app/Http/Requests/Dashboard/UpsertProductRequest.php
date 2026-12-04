<?php

namespace App\Http\Requests\Dashboard;

use App\Enums\GoldOrigin;
use App\Enums\GoldPurity;
use App\Enums\ProductPricingMode;
use App\Enums\ProductStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpsertProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'category_id' => ['nullable', 'uuid', 'exists:product_categories,id'],
            'name' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:4000'],
            'purity' => ['nullable', 'required_if:pricing_mode,weight_based', Rule::enum(GoldPurity::class)],
            'origin' => ['required', Rule::enum(GoldOrigin::class)],
            'weight_grams' => ['nullable', 'required_if:pricing_mode,weight_based', 'numeric', 'min:0.01', 'max:100000'],
            'pricing_mode' => ['required', Rule::enum(ProductPricingMode::class)],
            'fixed_price_dzd' => ['nullable', 'required_if:pricing_mode,fixed', 'numeric', 'min:0', 'max:9999999999'],
            'craftsmanship_fee_dzd' => ['nullable', 'numeric', 'min:0', 'max:999999999'],
            'status' => ['required', Rule::enum(ProductStatus::class)],
            'is_available' => ['sometimes', 'boolean'],
            'is_promoted' => ['sometimes', 'boolean'],
            'media_urls' => ['nullable', 'array', 'max:8'],
            'media_urls.*' => ['string', 'max:2048'],
            'images' => ['nullable', 'array', 'max:6'],
            'images.*' => ['image', 'max:5120'],
        ];
    }
}
