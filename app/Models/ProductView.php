<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $product_id
 * @property string $visitor_hash
 * @property string|null $ip_address
 * @property string|null $user_agent
 * @property Carbon $viewed_at
 */
#[Fillable(['product_id', 'visitor_hash', 'ip_address', 'user_agent', 'viewed_at'])]
class ProductView extends Model
{
    public $timestamps = false;

    protected function casts(): array
    {
        return [
            'viewed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
