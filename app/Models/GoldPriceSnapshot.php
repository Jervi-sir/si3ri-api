<?php

namespace App\Models;

use Database\Factories\GoldPriceSnapshotFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $source
 * @property string $price_usd_per_ounce
 * @property Carbon $quoted_at
 * @property Carbon $created_at
 */
#[Fillable(['source', 'price_usd_per_ounce', 'quoted_at', 'created_at'])]
class GoldPriceSnapshot extends Model
{
    /** @use HasFactory<GoldPriceSnapshotFactory> */
    use HasFactory;

    public $timestamps = false;

    protected function casts(): array
    {
        return [
            'price_usd_per_ounce' => 'decimal:8',
            'quoted_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    public static function latestSnapshot(): ?self
    {
        return self::query()->orderByDesc('quoted_at')->first();
    }
}
