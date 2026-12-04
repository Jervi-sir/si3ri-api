<?php

namespace App\Models;

use App\Enums\PaymentEventSource;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $payment_id
 * @property PaymentEventSource $source
 * @property array<string, mixed> $payload
 * @property Carbon $created_at
 */
#[Fillable(['payment_id', 'source', 'payload', 'created_at'])]
class PaymentEvent extends Model
{
    public $timestamps = false;

    protected function casts(): array
    {
        return [
            'source' => PaymentEventSource::class,
            'payload' => 'array',
            'created_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Payment, $this>
     */
    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }
}
