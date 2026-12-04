import { Head, Link, router } from '@inertiajs/react';
import { Check, CreditCard } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useTranslation } from '@/hooks/use-translation';
import JewelerLayout from '@/layouts/JewelerLayout';
import { formatDzd } from '@/lib/gold-math';

interface Plan {
    id: string;
    name: string;
    price_dzd: string;
    duration_days: number;
    features: string[];
}

interface InvoiceRow {
    id: string;
    plan_name: string | null;
    amount_dzd: string;
    status: string;
    paid_at: string | null;
    created_at: string | null;
    latest_payment_id: string | null;
}

export default function StoreSubscription({
    store,
    active_subscription,
    plans,
    invoices,
}: {
    store: { id: string; name: string; slug: string };
    active_subscription: {
        plan_name: string | null;
        starts_at: string;
        ends_at: string;
    } | null;
    plans: Plan[];
    invoices: InvoiceRow[];
}) {
    const { t, locale } = useTranslation();

    function startCheckout(planId: string) {
        router.post(`/dashboard/stores/${store.id}/subscription/checkout`, {
            plan_id: planId,
        });
    }

    return (
        <JewelerLayout
            store={store}
            title={t('store_subscription.layout_title')}
        >
            <Head
                title={t('store_subscription.head_title', {
                    store: store.name,
                })}
            />

            <div className="mb-8 border border-border bg-card p-6">
                <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    {t('store_subscription.status_label')}
                </div>
                {active_subscription ? (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <div className="text-xl font-bold">
                                {active_subscription.plan_name}
                            </div>
                            <p className="text-sm text-muted-foreground tabular-nums">
                                {t('store_subscription.valid_until', {
                                    date: new Date(
                                        active_subscription.ends_at,
                                    ).toLocaleDateString(
                                        locale === 'ar' ? 'ar-DZ' : 'fr-FR',
                                    ),
                                })}
                            </p>
                        </div>
                        <Badge className="rounded-none bg-[#15803D] text-white">
                            {t('store_subscription.active_badge')}
                        </Badge>
                    </div>
                ) : (
                    <p className="mt-2 text-sm text-muted-foreground">
                        {t('store_subscription.no_subscription')}
                    </p>
                )}
            </div>

            <div className="mb-10 grid gap-6 md:grid-cols-3">
                {plans.map((plan) => (
                    <div
                        key={plan.id}
                        className="flex flex-col justify-between border border-border bg-card p-6"
                    >
                        <div>
                            <h3 className="text-base font-bold">{plan.name}</h3>
                            <div
                                dir="ltr"
                                className="mt-3 w-fit text-2xl font-bold tabular-nums"
                            >
                                {formatDzd(plan.price_dzd)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                                {t('store_subscription.duration_days', {
                                    days: plan.duration_days,
                                })}
                            </div>
                            <ul className="mt-4 flex flex-col gap-2 border-t border-border pt-4 text-xs">
                                {plan.features.map((feat) => (
                                    <li
                                        key={feat}
                                        className="flex items-start gap-1.5"
                                    >
                                        <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                                        <span>{feat}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <Button
                            onClick={() => startCheckout(plan.id)}
                            className="mt-6 w-full rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                        >
                            <CreditCard data-icon="inline-start" />
                            {t('store_subscription.pay_btn')}
                        </Button>
                    </div>
                ))}
            </div>

            <h2 className="mb-4 text-base font-bold">
                {t('store_subscription.invoices_heading')}
            </h2>
            <div className="border border-border bg-card">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>
                                {t('store_subscription.col_date')}
                            </TableHead>
                            <TableHead>
                                {t('store_subscription.col_plan')}
                            </TableHead>
                            <TableHead>
                                {t('store_subscription.col_status')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('store_subscription.col_amount')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('store_subscription.col_tracking')}
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {invoices.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={5}
                                    className="py-8 text-center text-muted-foreground"
                                >
                                    {t('store_subscription.empty_invoices')}
                                </TableCell>
                            </TableRow>
                        ) : (
                            invoices.map((inv) => (
                                <TableRow key={inv.id}>
                                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                                        {inv.created_at
                                            ? new Date(
                                                  inv.created_at,
                                              ).toLocaleDateString(
                                                  locale === 'ar'
                                                      ? 'ar-DZ'
                                                      : 'fr-FR',
                                              )
                                            : '-'}
                                    </TableCell>
                                    <TableCell className="font-medium">
                                        {inv.plan_name ?? '-'}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                inv.status === 'paid'
                                                    ? 'default'
                                                    : 'secondary'
                                            }
                                            className="rounded-none"
                                        >
                                            {inv.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell
                                        dir="ltr"
                                        className="text-end font-bold tabular-nums"
                                    >
                                        {formatDzd(inv.amount_dzd)}
                                    </TableCell>
                                    <TableCell className="text-end">
                                        {inv.latest_payment_id ? (
                                            <Link
                                                href={`/dashboard/stores/${store.id}/payments/${inv.latest_payment_id}`}
                                                className="text-xs font-medium text-primary hover:underline"
                                            >
                                                {t(
                                                    'store_subscription.details_link',
                                                )}
                                            </Link>
                                        ) : (
                                            '-'
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </JewelerLayout>
    );
}
