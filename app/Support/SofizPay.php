<?php

namespace App\Support;

use App\Enums\InvoiceStatus;
use App\Enums\PaymentEventSource;
use App\Enums\PaymentStatus;
use App\Enums\SubscriptionStatus;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\PaymentEvent;
use App\Models\Subscription;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use RuntimeException;

final class SofizPay
{
    /**
     * Initiate a CIB / Edahabiya transaction via SofizPay with redirect=no.
     *
     * @return array{transaction_id: string, cib_transaction_id: string|null, payment_url: string}
     */
    public static function initiate(Invoice $invoice, Payment $payment, string $returnUrl): array
    {
        $baseUrl = rtrim((string) config('si3ri.sofizpay.base_url', 'https://sofizpay.com'), '/');
        $account = (string) config('si3ri.sofizpay.account', '');
        $webhookUrl = (string) (config('si3ri.sofizpay.webhook_url') ?: route('api.webhooks.sofizpay'));

        $response = Http::timeout(15)
            ->acceptJson()
            ->get("{$baseUrl}/make-cib-transaction/", [
                'account' => $account,
                'amount' => GoldMath::normalize((string) $invoice->amount_dzd, 2),
                'full_name' => $invoice->store->name ?? 'Bijouterie Si3ri',
                'phone' => $invoice->store->phone ?? '',
                'email' => $invoice->store->email ?? '',
                'memo' => "Si3ri:{$payment->id}",
                'return_url' => $returnUrl,
                'webhook_url' => $webhookUrl,
                'redirect' => 'no',
            ]);

        if (! $response->successful()) {
            throw new RuntimeException("SofizPay initiation failed with status {$response->status()}.");
        }

        $data = $response->json();

        if (! is_array($data)) {
            throw new RuntimeException('SofizPay returned a non-JSON payload.');
        }

        $paymentUrl = (string) ($data['url'] ?? $data['payment_url'] ?? '');
        $transactionId = (string) ($data['transaction_id'] ?? $data['id'] ?? '');
        $cibTransactionId = isset($data['cib_transaction_id']) ? (string) $data['cib_transaction_id'] : null;

        if ($transactionId === '' || ! self::isAllowedPaymentUrl($paymentUrl)) {
            throw new RuntimeException('SofizPay returned an invalid transaction_id or untrusted payment_url.');
        }

        return [
            'transaction_id' => $transactionId,
            'cib_transaction_id' => $cibTransactionId,
            'payment_url' => $paymentUrl,
        ];
    }

    /**
     * Ensure the redirect payment_url belongs to an approved SofizPay/SATIM HTTPS host.
     */
    public static function isAllowedPaymentUrl(string $url): bool
    {
        $parts = parse_url($url);

        if (! is_array($parts)) {
            return false;
        }

        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        $host = strtolower((string) ($parts['host'] ?? ''));

        if ($scheme !== 'https' || $host === '') {
            return false;
        }

        /** @var list<string> $allowedHosts */
        $allowedHosts = config('si3ri.sofizpay.allowed_hosts', []);

        return in_array($host, $allowedHosts, true);
    }

    /**
     * Verify RSA-SHA256 webhook signature using SOFIZPAY_PUBLIC_KEY.
     */
    public static function verifySignature(string $rawPayload, string $signature): bool
    {
        $publicKey = (string) config('si3ri.sofizpay.public_key', '');

        if ($publicKey === '' || $signature === '') {
            return false;
        }

        $decoded = base64_decode($signature, true);

        if ($decoded === false) {
            return false;
        }

        $key = openssl_pkey_get_public($publicKey);

        if ($key === false) {
            return false;
        }

        return openssl_verify($rawPayload, $decoded, $key, OPENSSL_ALGO_SHA256) === 1;
    }

    /**
     * Fetch transaction status from SofizPay for background reconciliation.
     *
     * @return array<string, mixed>|null
     */
    public static function fetchTransactionStatus(Payment $payment): ?array
    {
        if (! $payment->provider_transaction_id && ! $payment->cib_transaction_id) {
            return null;
        }

        $baseUrl = rtrim((string) config('si3ri.sofizpay.base_url', 'https://sofizpay.com'), '/');

        $response = Http::timeout(15)
            ->acceptJson()
            ->get("{$baseUrl}/cib-transaction-status/", [
                'transaction_id' => $payment->provider_transaction_id,
                'cib_transaction_id' => $payment->cib_transaction_id,
            ]);

        if (! $response->successful()) {
            return null;
        }

        $data = $response->json();

        return is_array($data) ? $data : null;
    }

    /**
     * Idempotently record a payment event and fulfill or fail the payment + subscription.
     *
     * @param  array<string, mixed>  $payload
     */
    public static function processPaymentUpdate(
        Payment $payment,
        PaymentEventSource $source,
        array $payload,
    ): PaymentStatus {
        return DB::transaction(function () use ($payment, $source, $payload): PaymentStatus {
            /** @var Payment $lockedPayment */
            $lockedPayment = Payment::query()->whereKey($payment->id)->lockForUpdate()->firstOrFail();
            /** @var Invoice $invoice */
            $invoice = Invoice::query()->with(['plan', 'store'])->whereKey($lockedPayment->invoice_id)->lockForUpdate()->firstOrFail();

            PaymentEvent::query()->create([
                'payment_id' => $lockedPayment->id,
                'source' => $source,
                'payload' => $payload,
                'created_at' => now(),
            ]);

            if ($lockedPayment->status === PaymentStatus::Succeeded) {
                return PaymentStatus::Succeeded;
            }

            $orderStatus = isset($payload['orderStatus']) ? (int) $payload['orderStatus'] : null;
            $rawStatus = strtolower((string) ($payload['status'] ?? ''));

            $isPaid = $orderStatus === 2 || $rawStatus === 'succeeded' || $rawStatus === 'paid';

            if ($isPaid) {
                // Verify amount in centimes if provided by SATIM/SofizPay
                if (isset($payload['amount']) && is_numeric((string) $payload['amount'])) {
                    $expectedDzd = GoldMath::normalize((string) $invoice->amount_dzd, 2);
                    $receivedFromCentimes = GoldMath::centimesToDzd((string) $payload['amount']);
                    $receivedDirect = GoldMath::normalize((string) $payload['amount'], 2);

                    if ($receivedFromCentimes !== $expectedDzd && $receivedDirect !== $expectedDzd) {
                        $lockedPayment->update(['status' => PaymentStatus::Failed]);

                        return PaymentStatus::Failed;
                    }
                }

                $lockedPayment->update(['status' => PaymentStatus::Succeeded]);

                $plan = $invoice->plan;
                $durationDays = $plan->duration_days ?? 30;

                $activeSub = Subscription::query()
                    ->where('store_id', $invoice->store_id)
                    ->where('status', SubscriptionStatus::Active)
                    ->where('ends_at', '>', now())
                    ->lockForUpdate()
                    ->latest('ends_at')
                    ->first();

                if ($activeSub !== null) {
                    $activeSub->update([
                        'plan_id' => $invoice->plan_id,
                        'ends_at' => $activeSub->ends_at->copy()->addDays($durationDays),
                    ]);
                    $subscription = $activeSub;
                } else {
                    $subscription = Subscription::query()->create([
                        'store_id' => $invoice->store_id,
                        'plan_id' => $invoice->plan_id,
                        'status' => SubscriptionStatus::Active,
                        'starts_at' => now(),
                        'ends_at' => now()->addDays($durationDays),
                    ]);
                }

                $invoice->update([
                    'subscription_id' => $subscription->id,
                    'status' => InvoiceStatus::Paid,
                    'paid_at' => now(),
                ]);

                return PaymentStatus::Succeeded;
            }

            if (in_array($rawStatus, ['failed', 'declined', 'rejected'], true) || $orderStatus === 6) {
                $lockedPayment->update(['status' => PaymentStatus::Failed]);

                return PaymentStatus::Failed;
            }

            if (in_array($rawStatus, ['cancelled', 'canceled'], true) || $orderStatus === 3) {
                $lockedPayment->update(['status' => PaymentStatus::Cancelled]);

                return PaymentStatus::Cancelled;
            }

            return $lockedPayment->status;
        });
    }
}
