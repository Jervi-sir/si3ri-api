<?php

namespace App\Models;

use App\Enums\GoldDirection;
use App\Enums\GoldOrigin;
use App\Enums\GoldPurity;
use App\Enums\ProductPricingMode;
use App\Enums\ProductStatus;
use App\Support\GoldMath;
use Database\Factories\ProductFactory;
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
 * @property string|null $category_id
 * @property string $name
 * @property string $slug
 * @property string|null $description
 * @property GoldPurity|null $purity
 * @property GoldOrigin $origin
 * @property string|null $weight_grams
 * @property ProductPricingMode $pricing_mode
 * @property string|null $fixed_price_dzd
 * @property string $craftsmanship_fee_dzd
 * @property ProductStatus $status
 * @property bool $is_available
 * @property bool $is_promoted
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'store_id',
    'category_id',
    'name',
    'slug',
    'description',
    'purity',
    'origin',
    'weight_grams',
    'pricing_mode',
    'fixed_price_dzd',
    'craftsmanship_fee_dzd',
    'status',
    'is_available',
    'is_promoted',
])]
class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory, HasUuids;

    protected function casts(): array
    {
        return [
            'purity' => GoldPurity::class,
            'origin' => GoldOrigin::class,
            'weight_grams' => 'decimal:4',
            'pricing_mode' => ProductPricingMode::class,
            'fixed_price_dzd' => 'decimal:2',
            'craftsmanship_fee_dzd' => 'decimal:2',
            'status' => ProductStatus::class,
            'is_available' => 'boolean',
            'is_promoted' => 'boolean',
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
     * @return BelongsTo<ProductCategory, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(ProductCategory::class, 'category_id');
    }

    /**
     * @return HasMany<ProductMedia, $this>
     */
    public function media(): HasMany
    {
        return $this->hasMany(ProductMedia::class)->orderBy('sort_order');
    }

    /**
     * @return HasMany<ProductView, $this>
     */
    public function views(): HasMany
    {
        return $this->hasMany(ProductView::class);
    }

    /**
     * Compute the effective product price in DZD using exact decimal math.
     */
    public function computedPriceDzd(): ?string
    {
        if ($this->pricing_mode === ProductPricingMode::Fixed) {
            return $this->fixed_price_dzd !== null ? GoldMath::normalize((string) $this->fixed_price_dzd, 2) : null;
        }

        if ($this->weight_grams === null || $this->purity === null) {
            return null;
        }

        $storePrices = $this->relationLoaded('store') && $this->store?->relationLoaded('goldPrices')
            ? $this->store->goldPrices
            : StoreGoldPrice::query()
                ->where('store_id', $this->store_id)
                ->where('direction', GoldDirection::Sell)
                ->where('purity', $this->purity)
                ->get();

        $matchingPrice = $storePrices
            ->first(fn (StoreGoldPrice $price): bool => $price->direction === GoldDirection::Sell
                && $price->purity === $this->purity
                && $price->origin === $this->origin
                && $price->current_price_dzd !== null)
            ?? $storePrices->first(fn (StoreGoldPrice $price): bool => $price->direction === GoldDirection::Sell
                && $price->purity === $this->purity
                && $price->current_price_dzd !== null);

        if ($matchingPrice === null || $matchingPrice->current_price_dzd === null) {
            return null;
        }

        return GoldMath::weightBasedProductPriceDzd(
            (string) $this->weight_grams,
            (string) $matchingPrice->current_price_dzd,
            (string) ($this->craftsmanship_fee_dzd ?? '0'),
        );
    }
}
