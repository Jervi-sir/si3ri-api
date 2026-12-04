import { Head, router, useForm } from '@inertiajs/react';
import { History, RefreshCw } from 'lucide-react';
import type { FormEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import JewelerLayout from '@/layouts/JewelerLayout';
import { formatDzd, formatUsd } from '@/lib/gold-math';

interface AdminProps {
    stats: {
        users_count: number;
        stores_count: number;
        pending_stores_count: number;
        products_count: number;
        snapshots_count: number;
    };
    latest_snapshot: {
        price_usd_per_ounce: string;
        quoted_at: string;
    } | null;
    stores: Array<{
        id: string;
        name: string;
        owner_name: string | null;
        wilaya_name: string | null;
        status: string;
        status_label: string;
        is_published: boolean;
    }>;
    payments: Array<{
        id: string;
        store_name: string | null;
        plan_name: string | null;
        amount_dzd: string;
        status: string;
        provider_transaction_id: string | null;
    }>;
}

export default function AdminConsole({
    stats,
    latest_snapshot,
    stores,
    payments,
}: AdminProps) {
    const categoryForm = useForm({ name_fr: '', name_ar: '' });

    function submitCategory(e: FormEvent) {
        e.preventDefault();
        categoryForm.post('/admin/categories', {
            onSuccess: () => categoryForm.reset(),
        });
    }

    return (
        <JewelerLayout title="Console d'administration Si3ri">
            <Head title="Administration - Si3ri" />

            {/* Stats & Market Monitor */}
            <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="border border-border bg-card p-5">
                    <div className="text-xs text-muted-foreground uppercase">
                        Boutiques en attente
                    </div>
                    <div className="mt-1 text-2xl font-bold text-primary tabular-nums">
                        {stats.pending_stores_count}
                    </div>
                </div>
                <div className="border border-border bg-card p-5">
                    <div className="text-xs text-muted-foreground uppercase">
                        Total boutiques
                    </div>
                    <div className="mt-1 text-2xl font-bold tabular-nums">
                        {stats.stores_count}
                    </div>
                </div>
                <div className="border border-border bg-card p-5">
                    <div className="text-xs text-muted-foreground uppercase">
                        Utilisateurs
                    </div>
                    <div className="mt-1 text-2xl font-bold tabular-nums">
                        {stats.users_count}
                    </div>
                </div>
                <div className="flex flex-col justify-between border border-border bg-card p-5">
                    <div>
                        <div className="text-xs text-muted-foreground uppercase">
                            Dernier XAU/USD
                        </div>
                        <div className="mt-1 text-xl font-bold tabular-nums">
                            {latest_snapshot
                                ? formatUsd(latest_snapshot.price_usd_per_ounce)
                                : '-'}
                        </div>
                    </div>
                    <div className="mt-3 flex flex-col gap-2">
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => router.post('/admin/gold/sync')}
                            className="rounded-none"
                        >
                            <RefreshCw data-icon="inline-start" />
                            Synchroniser maintenant
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                                router.post('/admin/gold/history/import', {
                                    days: 90,
                                    group_by: 'day',
                                    aggregation: 'max',
                                })
                            }
                            className="rounded-none"
                        >
                            <History data-icon="inline-start" />
                            Importer historique (90j)
                        </Button>
                    </div>
                </div>
            </div>

            {/* Store Verification Queue */}
            <h2 className="mb-3 text-base font-bold">
                Vérification &amp; modération des bijouteries
            </h2>
            <div className="mb-10 border border-border bg-card">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Bijouterie</TableHead>
                            <TableHead>Propriétaire</TableHead>
                            <TableHead>Wilaya</TableHead>
                            <TableHead>Statut</TableHead>
                            <TableHead className="text-right">
                                Actions
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {stores.map((store) => (
                            <TableRow key={store.id}>
                                <TableCell className="font-semibold">
                                    {store.name}
                                </TableCell>
                                <TableCell className="text-muted-foreground">
                                    {store.owner_name ?? '-'}
                                </TableCell>
                                <TableCell>
                                    {store.wilaya_name ?? '-'}
                                </TableCell>
                                <TableCell>
                                    <Badge
                                        variant={
                                            store.status === 'active'
                                                ? 'default'
                                                : 'secondary'
                                        }
                                        className="rounded-none"
                                    >
                                        {store.status_label}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="inline-flex gap-1.5">
                                        {store.status !== 'active' && (
                                            <Button
                                                size="sm"
                                                onClick={() =>
                                                    router.put(
                                                        `/admin/stores/${store.id}/status`,
                                                        { status: 'active' },
                                                    )
                                                }
                                                className="rounded-none bg-[#15803D] text-white hover:bg-[#15803D]/90"
                                            >
                                                Approuver
                                            </Button>
                                        )}
                                        {store.status !== 'suspended' && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    router.put(
                                                        `/admin/stores/${store.id}/status`,
                                                        { status: 'suspended' },
                                                    )
                                                }
                                                className="rounded-none"
                                            >
                                                Suspendre
                                            </Button>
                                        )}
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            {/* Payments & Reconciliation */}
            <h2 className="mb-3 text-base font-bold">
                Paiements SofizPay &amp; réconciliation
            </h2>
            <div className="mb-10 border border-border bg-card">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Boutique</TableHead>
                            <TableHead>Formule</TableHead>
                            <TableHead>Transaction</TableHead>
                            <TableHead>Statut</TableHead>
                            <TableHead className="text-right">
                                Montant
                            </TableHead>
                            <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {payments.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={6}
                                    className="py-8 text-center text-muted-foreground"
                                >
                                    Aucun paiement enregistré.
                                </TableCell>
                            </TableRow>
                        ) : (
                            payments.map((payment) => (
                                <TableRow key={payment.id}>
                                    <TableCell className="font-medium">
                                        {payment.store_name ?? '-'}
                                    </TableCell>
                                    <TableCell>
                                        {payment.plan_name ?? '-'}
                                    </TableCell>
                                    <TableCell className="font-mono text-xs">
                                        {payment.provider_transaction_id ?? '-'}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant="secondary"
                                            className="rounded-none uppercase"
                                        >
                                            {payment.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right font-bold tabular-nums">
                                        {formatDzd(payment.amount_dzd)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                router.post(
                                                    `/admin/payments/${payment.id}/reconcile`,
                                                )
                                            }
                                            className="rounded-none"
                                        >
                                            Réconcilier
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Quick Category Add */}
            <form
                onSubmit={submitCategory}
                className="flex flex-wrap items-end gap-3 border border-border bg-card p-5"
            >
                <div className="flex flex-1 flex-col gap-1">
                    <label className="text-xs font-medium text-muted-foreground">
                        Nouvelle catégorie (FR)
                    </label>
                    <Input
                        value={categoryForm.data.name_fr}
                        onChange={(e) =>
                            categoryForm.setData('name_fr', e.target.value)
                        }
                        placeholder="Ex : Pendentifs"
                        className="rounded-none"
                        required
                    />
                </div>
                <div className="flex flex-1 flex-col gap-1">
                    <label className="text-xs font-medium text-muted-foreground">
                        Nom arabe (optionnel)
                    </label>
                    <Input
                        value={categoryForm.data.name_ar}
                        onChange={(e) =>
                            categoryForm.setData('name_ar', e.target.value)
                        }
                        placeholder="قلادات"
                        className="rounded-none"
                    />
                </div>
                <Button
                    type="submit"
                    disabled={categoryForm.processing}
                    className="rounded-none"
                >
                    Ajouter catégorie
                </Button>
            </form>
        </JewelerLayout>
    );
}
