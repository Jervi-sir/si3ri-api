import { Head, Link, useHttp } from '@inertiajs/react';
import { CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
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
    const { t } = useTranslation();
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
        <JewelerLayout
            store={store}
            title={t('store_payment_status.layout_title')}
        >
            <Head title={t('store_payment_status.head_title')} />

            <div className="mx-auto max-w-xl border border-border bg-card p-8 text-center">
                {!initialPayment ? (
                    <p className="text-sm text-muted-foreground">
                        {t('store_payment_status.not_found')}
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
                                ? t('store_payment_status.status_succeeded')
                                : status === 'failed'
                                  ? t('store_payment_status.status_failed')
                                  : status === 'cancelled'
                                    ? t('store_payment_status.status_cancelled')
                                    : t('store_payment_status.status_pending')}
                        </h2>

                        <p className="mt-2 text-sm text-muted-foreground">
                            {t('store_payment_status.webhook_note')}
                        </p>

                        <div className="mt-6 border-y border-border py-4 text-sm">
                            <div className="flex justify-between py-1">
                                <span className="text-muted-foreground">
                                    {t('store_payment_status.plan_label')}
                                </span>
                                <span className="font-semibold">
                                    {initialPayment.invoice.plan_name ?? '-'}
                                </span>
                            </div>
                            <div className="flex justify-between py-1">
                                <span className="text-muted-foreground">
                                    {t('store_payment_status.amount_label')}
                                </span>
                                <span
                                    dir="ltr"
                                    className="font-bold tabular-nums"
                                >
                                    {formatDzd(initialPayment.amount_dzd)}
                                </span>
                            </div>
                            <div className="flex justify-between py-1">
                                <span className="text-muted-foreground">
                                    {t(
                                        'store_payment_status.server_status_label',
                                    )}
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
                                {t('store_payment_status.check_status_btn')}
                            </Button>
                            <Button asChild className="rounded-none">
                                <Link
                                    href={`/dashboard/stores/${store.id}/subscription`}
                                >
                                    {t(
                                        'store_payment_status.back_to_subscriptions',
                                    )}
                                </Link>
                            </Button>
                        </div>
                    </>
                )}
            </div>
        </JewelerLayout>
    );
}
