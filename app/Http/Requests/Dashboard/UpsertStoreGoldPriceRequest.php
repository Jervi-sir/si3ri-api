<?php

namespace App\Http\Requests\Dashboard;

use App\Enums\GoldDirection;
use App\Enums\GoldOrigin;
use App\Enums\GoldPricingMode;
use App\Enums\GoldPurity;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpsertStoreGoldPriceRequest extends FormRequest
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
            'purity' => ['required', Rule::enum(GoldPurity::class)],
            'origin' => ['required', Rule::enum(GoldOrigin::class)],
            'direction' => ['required', Rule::enum(GoldDirection::class)],
            'pricing_mode' => ['required', Rule::enum(GoldPricingMode::class)],
            'fixed_price_dzd' => ['nullable', 'required_if:pricing_mode,fixed', 'numeric', 'min:0', 'max:999999999'],
            'adjustment_percentage' => ['nullable', 'numeric', 'min:-90', 'max:500'],
            'adjustment_amount_dzd' => ['nullable', 'numeric', 'min:-500000', 'max:500000'],
            'is_published' => ['sometimes', 'boolean'],
        ];
    }
}
