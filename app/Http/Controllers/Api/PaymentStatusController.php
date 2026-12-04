<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class PaymentStatusController extends Controller
{
    /**
     * Poll backend-verified payment status (used by React useHttp on /payments/return).
     *
     * Visual JSON response:
     * {
     *   "payment": { "id": "...", "status": "succeeded", "amount_dzd": "4500.00", "updated_at": "..." },
     *   "invoice": { "id": "...", "status": "paid", "paid_at": "..." }
     * }
     */
    public function show(Request $request, Payment $payment): JsonResponse
    {
        $payment->load('invoice.store');

        abort_if($payment->invoice?->store === null, 404);
        Gate::authorize('manage', $payment->invoice->store);

        return response()->json([
            'payment' => [
                'id' => $payment->id,
                'status' => $payment->status->value,
                'amount_dzd' => (string) $payment->amount_dzd,
                'updated_at' => $payment->updated_at?->toIso8601String(),
            ],
            'invoice' => [
                'id' => $payment->invoice->id,
                'status' => $payment->invoice->status->value,
                'paid_at' => $payment->invoice->paid_at?->toIso8601String(),
            ],
        ]);
    }
}
