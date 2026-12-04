<?php

namespace App\Models;

use App\Enums\GoldPricingMode;
use App\Enums\PriceChangeSource;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $store_gold_price_id
 * @property int|null $gold_price_snapshot_id
 * @property GoldPricingMode $pricing_mode
 * @property string|null $previous_price_dzd
 * @property string $price_dzd
 * @property string|null $usd_dzd_rate
 * @property string $adjustment_percentage
 * @property string $adjustment_amount_dzd
 * @property string|null $changed_by
 * @property PriceChangeSource $change_source
 * @property Carbon $created_at
 */
#[Fillable([
    'store_gold_price_id',
    'gold_price_snapshot_id',
    'pricing_mode',
    'previous_price_dzd',
    'price_dzd',
    'usd_dzd_rate',
    'adjustment_percentage',
    'adjustment_amount_dzd',
    'changed_by',
    'change_source',
    'created_at',
])]
class StoreGoldPriceHistory extends Model
{
    protected $table = 'store_gold_price_history';

    public $timestamps = false;

    protected function casts(): array
    {
        return [
            'pricing_mode' => GoldPricingMode::class,
            'previous_price_dzd' => 'decimal:2',
            'price_dzd' => 'decimal:2',
            'usd_dzd_rate' => 'decimal:4',
            'adjustment_percentage' => 'decimal:4',
            'adjustment_amount_dzd' => 'decimal:2',
            'change_source' => PriceChangeSource::class,
            'created_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<StoreGoldPrice, $this>
     */
    public function storeGoldPrice(): BelongsTo
    {
        return $this->belongsTo(StoreGoldPrice::class);
    }

    /**
     * @return BelongsTo<GoldPriceSnapshot, $this>
     */
    public function goldPriceSnapshot(): BelongsTo
    {
        return $this->belongsTo(GoldPriceSnapshot::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function changedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
