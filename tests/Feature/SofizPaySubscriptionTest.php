<?php

use App\Enums\InvoiceStatus;
use App\Enums\PaymentStatus;
use App\Enums\SubscriptionStatus;
use App\Jobs\ExpireOverdueSubscriptions;
use App\Jobs\ReconcilePendingPayments;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Store;
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

it('initiates SofizPay checkout using server-side plan price and rejects untrusted payment hosts', function () {
    $owner = User::factory()->create();
    $store = Store::factory()->create(['owner_id' => $owner->id]);
    $plan = SubscriptionPlan::factory()->create(['price_dzd' => '4500.00', 'duration_days' => 30]);

    Http::fake([
        'sofizpay.com/make-cib-transaction/*' => Http::sequence()
            ->push([
                'transaction_id' => 'SP-999',
                'cib_transaction_id' => 'CIB-999',
                'url' => 'https://cib.satim.dz/pay/abc123',
            ], 200)
            ->push([
                'transaction_id' => 'SP-EVIL',
                'url' => 'https://evil-phishing.example.com/pay',
            ], 200),
    ]);

    $response = $this->actingAs($owner)->postJson(
        route('dashboard.stores.subscription.checkout', $store),
        [
            'plan_id' => $plan->id,
            'amount' => '1.00', // must be ignored
        ],
    );

    $response->assertCreated()
        ->assertJsonPath('payment_url', 'https://cib.satim.dz/pay/abc123');

    $payment = Payment::query()->first();
    expect($payment->amount_dzd)->toBe('4500.00');
    expect($payment->status)->toBe(PaymentStatus::Pending);

    // Second response returns untrusted host -> must be rejected with 502
    $this->actingAs($owner)->postJson(
        route('dashboard.stores.subscription.checkout', $store),
        ['plan_id' => $plan->id],
    )->assertStatus(502);
});

it('verifies RSA webhook signature and idempotently fulfills and extends subscriptions', function () {
    $keyPair = openssl_pkey_new([
        'private_key_bits' => 2048,
        'private_key_type' => OPENSSL_KEYTYPE_RSA,
    ]);
    expect($keyPair)->not->toBeFalse();

    openssl_pkey_export($keyPair, $privateKeyPem);
    $details = openssl_pkey_get_details($keyPair);
    $publicKeyPem = $details['key'];

    Config::set('si3ri.sofizpay.public_key', $publicKeyPem);

    $store = Store::factory()->create();
    $plan = SubscriptionPlan::factory()->create(['price_dzd' => '4500.00', 'duration_days' => 30]);
    $invoice = Invoice::factory()->create([
        'store_id' => $store->id,
        'plan_id' => $plan->id,
        'amount_dzd' => '4500.00',
    ]);
    $payment = Payment::factory()->create([
        'invoice_id' => $invoice->id,
        'amount_dzd' => '4500.00',
        'provider_transaction_id' => 'SP-RSA-1',
        'status' => PaymentStatus::Pending,
    ]);

    $payloadJson = json_encode([
        'transaction_id' => 'SP-RSA-1',
        'orderStatus' => 2,
        'amount' => 450000, // centimes
    ], JSON_THROW_ON_ERROR);

    // Invalid signature must fail
    $this->call('POST', '/api/webhooks/sofizpay', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_X_SOFIZPAY_SIGNATURE' => base64_encode('bad-signature'),
    ], $payloadJson)->assertUnauthorized();

    // Valid RSA signature
    openssl_sign($payloadJson, $rawSignature, $privateKeyPem, OPENSSL_ALGO_SHA256);
    $validSignature = base64_encode($rawSignature);

    $this->call('POST', '/api/webhooks/sofizpay', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_X_SOFIZPAY_SIGNATURE' => $validSignature,
    ], $payloadJson)->assertOk()->assertJsonPath('status', 'succeeded');

    expect($payment->fresh()->status)->toBe(PaymentStatus::Succeeded);
    expect($invoice->fresh()->status)->toBe(InvoiceStatus::Paid);
    expect(Subscription::query()->where('store_id', $store->id)->count())->toBe(1);

    $firstEndsAt = Subscription::query()->where('store_id', $store->id)->first()->ends_at;

    // Duplicate webhook must be idempotent (ends_at must NOT be extended twice)
    $this->call('POST', '/api/webhooks/sofizpay', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_X_SOFIZPAY_SIGNATURE' => $validSignature,
    ], $payloadJson)->assertOk();

    expect(Subscription::query()->where('store_id', $store->id)->first()->ends_at->equalTo($firstEndsAt))->toBeTrue();
});

it('reconciles pending payments and expires overdue subscriptions', function () {
    $store = Store::factory()->create();
    $plan = SubscriptionPlan::factory()->create(['price_dzd' => '4500.00', 'duration_days' => 30]);
    $invoice = Invoice::factory()->create([
        'store_id' => $store->id,
        'plan_id' => $plan->id,
        'amount_dzd' => '4500.00',
    ]);
    $payment = Payment::factory()->create([
        'invoice_id' => $invoice->id,
        'amount_dzd' => '4500.00',
        'provider_transaction_id' => 'SP-REC-1',
        'status' => PaymentStatus::Pending,
        'created_at' => now()->subMinutes(10),
    ]);

    Http::fake([
        'sofizpay.com/cib-transaction-status/*' => Http::response([
            'orderStatus' => 2,
            'amount' => 450000,
        ], 200),
    ]);

    (new ReconcilePendingPayments)->handle();
    expect($payment->fresh()->status)->toBe(PaymentStatus::Succeeded);

    $overdue = Subscription::factory()->create([
        'store_id' => $store->id,
        'plan_id' => $plan->id,
        'status' => SubscriptionStatus::Active,
        'starts_at' => now()->subDays(40),
        'ends_at' => now()->subDay(),
    ]);

    (new ExpireOverdueSubscriptions)->handle();
    expect($overdue->fresh()->status)->toBe(SubscriptionStatus::Expired);
});
