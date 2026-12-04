<?php

namespace App\Http\Controllers\Api;

use App\Enums\PaymentEventSource;
use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Support\SofizPay;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SofizPayWebhookController extends Controller
{
    /**
     * Handle SofizPay webhook with strict RSA signature verification.
     *
     * Visual JSON response:
     * { "received": true, "payment_id": "...", "status": "succeeded" }
     */
    public function handle(Request $request): JsonResponse
    {
        $rawBody = $request->getContent();
        $signature = (string) ($request->header('X-SofizPay-Signature') ?? $request->header('X-Signature') ?? '');

        if (! SofizPay::verifySignature($rawBody, $signature)) {
            return response()->json(['message' => 'Invalid signature.'], 401);
        }

        $payload = $request->json()->all();

        $transactionId = isset($payload['transaction_id']) ? (string) $payload['transaction_id'] : null;
        $cibTransactionId = isset($payload['cib_transaction_id']) ? (string) $payload['cib_transaction_id'] : null;
        $memo = isset($payload['memo']) ? (string) $payload['memo'] : '';

        $payment = null;

        if ($transactionId !== null && $transactionId !== '') {
            $payment = Payment::query()->where('provider_transaction_id', $transactionId)->first();
        }

        if ($payment === null && $cibTransactionId !== null && $cibTransactionId !== '') {
            $payment = Payment::query()->where('cib_transaction_id', $cibTransactionId)->first();
        }

        if ($payment === null && str_starts_with($memo, 'Si3ri:')) {
            $paymentId = substr($memo, 6);
            $payment = Payment::query()->find($paymentId);
        }

        if ($payment === null) {
            return response()->json(['message' => 'Payment not found.'], 404);
        }

        $status = SofizPay::processPaymentUpdate(
            payment: $payment,
            source: PaymentEventSource::Webhook,
            payload: $payload,
        );

        return response()->json([
            'received' => true,
            'payment_id' => $payment->id,
            'status' => $status->value,
        ]);
    }
}
