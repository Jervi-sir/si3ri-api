<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\InvoiceStatus;
use App\Enums\PaymentStatus;
use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Store;
use App\Models\SubscriptionPlan;
use App\Support\SofizPay;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class StoreSubscriptionController extends Controller
{
    /**
     * Store subscription overview, plans, and invoices.
     *
     * Visual JSON / Inertia props shape:
     * {
     *   "store": { "id": "...", "name": "...", "slug": "..." },
     *   "active_subscription": { "id": "...", "plan_name": "...", "starts_at": "...", "ends_at": "..." } | null,
     *   "plans": [ { "id": "...", "name": "...", "slug": "...", "price_dzd": "4500.00", "duration_days": 30, "features": [...] } ],
     *   "invoices": [ { "id": "...", "plan_name": "...", "amount_dzd": "4500.00", "status": "paid", "paid_at": "...", "latest_payment_id": "..." } ]
     * }
     */
    public function index(Request $request, Store $store): Response|JsonResponse
    {
        Gate::authorize('manage', $store);

        $store->load(['activeSubscription.plan']);

        $plans = SubscriptionPlan::query()
            ->where('is_active', true)
            ->orderBy('price_dzd')
            ->get()
            ->map(fn (SubscriptionPlan $plan): array => [
                'id' => $plan->id,
                'name' => $plan->name,
                'slug' => $plan->slug,
                'price_dzd' => (string) $plan->price_dzd,
                'duration_days' => $plan->duration_days,
                'features' => $plan->features ?? [],
            ])
            ->values()
            ->all();

        $invoices = $store->invoices()
            ->with(['plan:id,name', 'payments' => fn ($q) => $q->latest()->limit(1)])
            ->latest()
            ->limit(50)
            ->get()
            ->map(fn (Invoice $invoice): array => [
                'id' => $invoice->id,
                'plan_name' => $invoice->plan?->name,
                'amount_dzd' => (string) $invoice->amount_dzd,
                'status' => $invoice->status->value,
                'due_at' => $invoice->due_at?->toIso8601String(),
                'paid_at' => $invoice->paid_at?->toIso8601String(),
                'created_at' => $invoice->created_at?->toIso8601String(),
                'latest_payment_id' => $invoice->payments->first()?->id,
                'latest_payment_status' => $invoice->payments->first()?->status->value,
            ])
            ->values()
            ->all();

        $payload = [
            'store' => [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
            ],
            'active_subscription' => $store->activeSubscription ? [
                'id' => $store->activeSubscription->id,
                'plan_id' => $store->activeSubscription->plan_id,
                'plan_name' => $store->activeSubscription->plan?->name,
                'starts_at' => $store->activeSubscription->starts_at->toIso8601String(),
                'ends_at' => $store->activeSubscription->ends_at->toIso8601String(),
            ] : null,
            'plans' => $plans,
            'invoices' => $invoices,
        ];

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json($payload);
        }

        return Inertia::render('dashboard/stores/subscription', $payload);
    }

    /**
     * Initiate a SofizPay CIB/Edahabiya checkout for a plan.
     * Never accepts amount, account, or webhook_url from the client.
     */
    public function checkout(Request $request, Store $store): HttpResponse
    {
        Gate::authorize('manage', $store);

        $validated = $request->validate([
            'plan_id' => ['required', 'uuid', 'exists:subscription_plans,id'],
        ]);

        $plan = SubscriptionPlan::query()
            ->where('id', $validated['plan_id'])
            ->where('is_active', true)
            ->firstOrFail();

        $invoice = Invoice::query()->create([
            'store_id' => $store->id,
            'plan_id' => $plan->id,
            'amount_dzd' => $plan->price_dzd,
            'status' => InvoiceStatus::Pending,
            'due_at' => now()->addDay(),
        ]);

        $payment = Payment::query()->create([
            'invoice_id' => $invoice->id,
            'provider' => 'sofizpay',
            'environment' => (string) config('si3ri.sofizpay.environment', 'sandbox'),
            'status' => PaymentStatus::Initiating,
            'amount_dzd' => $invoice->amount_dzd,
        ]);

        $returnUrl = route('dashboard.stores.payments.return', [
            'store' => $store->id,
            'payment' => $payment->id,
        ]);

        try {
            $result = SofizPay::initiate($invoice, $payment, $returnUrl);

            $payment->update([
                'status' => PaymentStatus::Pending,
                'provider_transaction_id' => $result['transaction_id'],
                'cib_transaction_id' => $result['cib_transaction_id'],
                'payment_url' => $result['payment_url'],
            ]);
        } catch (RuntimeException $e) {
            $payment->update(['status' => PaymentStatus::Failed]);

            if ($request->wantsJson() && ! $request->header('X-Inertia')) {
                return response()->json(['message' => $e->getMessage()], 502);
            }

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Impossible d\'initier le paiement SofizPay pour le moment.',
            ]);

            return to_route('dashboard.stores.subscription.index', $store);
        }

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json([
                'payment_id' => $payment->id,
                'invoice_id' => $invoice->id,
                'payment_url' => $payment->payment_url,
            ], 201);
        }

        return Inertia::location((string) $payment->payment_url);
    }

    /**
     * Return URL from SofizPay - NEVER infers payment success from query parameters.
     */
    public function paymentReturn(Request $request, Store $store): Response
    {
        Gate::authorize('manage', $store);

        $paymentId = $request->string('payment')->toString();
        $payment = $paymentId !== ''
            ? Payment::query()
                ->whereKey($paymentId)
                ->whereHas('invoice', fn ($q) => $q->where('store_id', $store->id))
                ->with('invoice.plan')
                ->first()
            : null;

        return Inertia::render('dashboard/stores/payment-status', [
            'store' => [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
            ],
            'payment' => $payment ? $this->formatPayment($payment) : null,
        ]);
    }

    /**
     * Show payment details and live backend-verified status.
     */
    public function showPayment(Request $request, Store $store, Payment $payment): Response|JsonResponse
    {
        Gate::authorize('manage', $store);

        $payment->load('invoice.plan');
        abort_unless($payment->invoice?->store_id === $store->id, 404);

        $payload = [
            'store' => [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
            ],
            'payment' => $this->formatPayment($payment),
        ];

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json($payload);
        }

        return Inertia::render('dashboard/stores/payment-status', $payload);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatPayment(Payment $payment): array
    {
        return [
            'id' => $payment->id,
            'status' => $payment->status->value,
            'amount_dzd' => (string) $payment->amount_dzd,
            'provider' => $payment->provider,
            'provider_transaction_id' => $payment->provider_transaction_id,
            'cib_transaction_id' => $payment->cib_transaction_id,
            'payment_url' => $payment->payment_url,
            'updated_at' => $payment->updated_at?->toIso8601String(),
            'invoice' => [
                'id' => $payment->invoice?->id,
                'status' => $payment->invoice?->status->value,
                'plan_name' => $payment->invoice?->plan?->name,
                'paid_at' => $payment->invoice?->paid_at?->toIso8601String(),
            ],
        ];
    }
}
