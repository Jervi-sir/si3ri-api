<?php

namespace App\Jobs;

use App\Enums\PaymentEventSource;
use App\Enums\PaymentStatus;
use App\Models\Payment;
use App\Support\SofizPay;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class ReconcilePendingPayments implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    public int $tries = 2;

    public function handle(): void
    {
        Payment::query()
            ->whereIn('status', [PaymentStatus::Pending, PaymentStatus::Processing])
            ->where('created_at', '<=', now()->subMinutes(2))
            ->chunkById(50, function ($payments): void {
                foreach ($payments as $payment) {
                    $statusPayload = SofizPay::fetchTransactionStatus($payment);

                    if ($statusPayload !== null) {
                        SofizPay::processPaymentUpdate(
                            payment: $payment,
                            source: PaymentEventSource::Reconciliation,
                            payload: $statusPayload,
                        );
                    }
                }
            });
    }
}
