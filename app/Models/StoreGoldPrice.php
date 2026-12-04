<?php

namespace App\Models;

use App\Enums\GoldDirection;
use App\Enums\GoldOrigin;
use App\Enums\GoldPricingMode;
use App\Enums\GoldPurity;
use Database\Factories\StoreGoldPriceFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $store_id
 * @property GoldPurity $purity
 * @property GoldOrigin $origin
 * @property GoldDirection $direction
 * @property GoldPricingMode $pricing_mode
 * @property string|null $fixed_price_dzd
 * @property string $adjustment_percentage
 * @property string $adjustment_amount_dzd
 * @property string|null $current_price_dzd
 * @property bool $is_published
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'store_id',
    'purity',
    'origin',
    'direction',
    'pricing_mode',
    'fixed_price_dzd',
    'adjustment_percentage',
    'adjustment_amount_dzd',
    'current_price_dzd',
    'is_published',
])]
class StoreGoldPrice extends Model
{
    /** @use HasFactory<StoreGoldPriceFactory> */
    use HasFactory, HasUuids;

    protected function casts(): array
    {
        return [
            'purity' => GoldPurity::class,
            'origin' => GoldOrigin::class,
            'direction' => GoldDirection::class,
            'pricing_mode' => GoldPricingMode::class,
            'fixed_price_dzd' => 'decimal:2',
            'adjustment_percentage' => 'decimal:4',
            'adjustment_amount_dzd' => 'decimal:2',
            'current_price_dzd' => 'decimal:2',
            'is_published' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Store, $this>
     */
    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    /**
     * @return HasMany<StoreGoldPriceHistory, $this>
     */
    public function history(): HasMany
    {
        return $this->hasMany(StoreGoldPriceHistory::class);
    }
}
