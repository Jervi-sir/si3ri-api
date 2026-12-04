<?php

namespace App\Models;

use App\Enums\StoreStatus;
use App\Enums\SubscriptionStatus;
use Database\Factories\StoreFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $owner_id
 * @property string $name
 * @property string $slug
 * @property string|null $description
 * @property string|null $logo_url
 * @property string|null $cover_url
 * @property string|null $phone
 * @property string|null $email
 * @property string $wilaya_code
 * @property string|null $commune_code
 * @property string|null $address
 * @property string|null $latitude
 * @property string|null $longitude
 * @property string|null $usd_dzd_rate
 * @property StoreStatus $status
 * @property Carbon|null $verified_at
 * @property bool $is_published
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'owner_id',
    'name',
    'slug',
    'description',
    'logo_url',
    'cover_url',
    'phone',
    'email',
    'wilaya_code',
    'commune_code',
    'address',
    'latitude',
    'longitude',
    'usd_dzd_rate',
    'status',
    'verified_at',
    'is_published',
])]
#[Hidden(['usd_dzd_rate'])]
class Store extends Model
{
    /** @use HasFactory<StoreFactory> */
    use HasFactory, HasUuids;

    protected function casts(): array
    {
        return [
            'status' => StoreStatus::class,
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
            'usd_dzd_rate' => 'decimal:4',
            'verified_at' => 'datetime',
            'is_published' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    /**
     * @return HasMany<StoreGoldPrice, $this>
     */
    public function goldPrices(): HasMany
    {
        return $this->hasMany(StoreGoldPrice::class);
    }

    /**
     * @return HasMany<Product, $this>
     */
    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }

    /**
     * @return HasMany<Subscription, $this>
     */
    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    /**
     * @return HasOne<Subscription, $this>
     */
    public function activeSubscription(): HasOne
    {
        return $this->hasOne(Subscription::class)
            ->where('status', SubscriptionStatus::Active)
            ->where('ends_at', '>', now())
            ->latest('ends_at');
    }

    /**
     * @return HasMany<Invoice, $this>
     */
    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    /**
     * @param  Builder<Store>  $query
     * @return Builder<Store>
     */
    public function scopePubliclyVisible(Builder $query): Builder
    {
        return $query
            ->where('status', StoreStatus::Active)
            ->where('is_published', true);
    }

    public function canBePublished(): bool
    {
        return $this->status === StoreStatus::Active;
    }
}
