import { Head, Link, useHttp } from '@inertiajs/react';
import { CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import JewelerLayout from '@/layouts/JewelerLayout';
import { formatDzd } from '@/lib/gold-math';

interface PaymentView {
    id: string;
    status: string;
    amount_dzd: string;
    provider_transaction_id: string | null;
    invoice: {
        id: string | null;
        status: string | null;
        plan_name: string | null;
        paid_at: string | null;
    };
}

export default function PaymentStatusPage({
    store,
    payment: initialPayment,
}: {
    store: { id: string; name: string; slug: string };
    payment: PaymentView | null;
}) {
    const [status, setStatus] = useState(initialPayment?.status ?? 'unknown');
    const { get, processing } = useHttp({});

    function pollStatus() {
        if (!initialPayment) return;
        void get(`/api/payments/${initialPayment.id}/status`, {
            onSuccess: (res) => {
                const payload = res as { payment?: { status: string } };
                if (payload.payment?.status) {
                    setStatus(payload.payment.status);
                }
            },
        });
    }

    useEffect(() => {
        if (!initialPayment) return;
        if (['succeeded', 'failed', 'cancelled'].includes(status)) return;

        const timer = window.setInterval(pollStatus, 4000);
        return () => window.clearInterval(timer);
    }, [status, initialPayment?.id]);

    return (
        <JewelerLayout store={store} title="Statut du paiement SofizPay">
            <Head title="Statut du paiement - Si3ri" />

            <div className="mx-auto max-w-xl border border-border bg-card p-8 text-center">
                {!initialPayment ? (
                    <p className="text-sm text-muted-foreground">
                        Paiement introuvable.
                    </p>
                ) : (
                    <>
                        {status === 'succeeded' ? (
                            <CheckCircle2 className="mx-auto size-12 text-[#15803D]" />
                        ) : status === 'failed' || status === 'cancelled' ? (
                            <XCircle className="mx-auto size-12 text-destructive" />
                        ) : (
                            <Clock className="mx-auto size-12 text-primary" />
                        )}

                        <h2 className="mt-4 text-xl font-bold">
                            {status === 'succeeded'
                                ? 'Paiement confirmé'
                                : status === 'failed'
                                  ? 'Paiement échoué'
                                  : status === 'cancelled'
                                    ? 'Paiement annulé'
                                    : 'Vérification du paiement en cours…'}
                        </h2>

                        <p className="mt-2 text-sm text-muted-foreground">
                            La confirmation est validée uniquement par le
                            serveur SofizPay (webhook signé ou réconciliation).
                        </p>

                        <div className="mt-6 border-y border-border py-4 text-sm">
                            <div className="flex justify-between py-1">
                                <span className="text-muted-foreground">
                                    Formule
                                </span>
                                <span className="font-semibold">
                                    {initialPayment.invoice.plan_name ?? '-'}
                                </span>
                            </div>
                            <div className="flex justify-between py-1">
                                <span className="text-muted-foreground">
                                    Montant
                                </span>
                                <span className="font-bold tabular-nums">
                                    {formatDzd(initialPayment.amount_dzd)}
                                </span>
                            </div>
                            <div className="flex justify-between py-1">
                                <span className="text-muted-foreground">
                                    Statut serveur
                                </span>
                                <span className="font-semibold uppercase">
                                    {status}
                                </span>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-center gap-3">
                            <Button
                                variant="outline"
                                onClick={pollStatus}
                                disabled={processing}
                                className="rounded-none"
                            >
                                <RefreshCw
                                    data-icon="inline-start"
                                    className={processing ? 'animate-spin' : ''}
                                />
                                Vérifier le statut
                            </Button>
                            <Button asChild className="rounded-none">
                                <Link
                                    href={`/dashboard/stores/${store.id}/subscription`}
                                >
                                    Retour aux abonnements
                                </Link>
                            </Button>
                        </div>
                    </>
                )}
            </div>
        </JewelerLayout>
    );
}
