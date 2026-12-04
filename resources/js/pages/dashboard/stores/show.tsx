import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, Coins, CreditCard, Monitor, Package } from 'lucide-react';
import type { FormEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import JewelerLayout from '@/layouts/JewelerLayout';
import { WILAYAS } from '@/lib/wilayas';

interface StoreDetail {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    phone: string | null;
    email: string | null;
    wilaya_code: string;
    address: string | null;
    status: string;
    status_label: string;
    is_published: boolean;
    can_be_published: boolean;
    usd_dzd_rate: string | null;
}

export default function StoreShow({
    store,
    stats,
    active_subscription,
}: {
    store: StoreDetail;
    stats: {
        gold_prices_count: number;
        products_count: number;
        published_products_count: number;
    };
    active_subscription: {
        plan_name: string | null;
        ends_at: string;
    } | null;
}) {
    const { data, setData, put, processing, errors } = useForm({
        name: store.name,
        description: store.description ?? '',
        phone: store.phone ?? '',
        email: store.email ?? '',
        wilaya_code: store.wilaya_code,
        address: store.address ?? '',
        is_published: store.is_published,
    });

    function submit(e: FormEvent) {
        e.preventDefault();
        put(`/dashboard/stores/${store.id}`);
    }

    return (
        <JewelerLayout store={store} title={`Vue d'ensemble - ${store.name}`}>
            <Head title={`${store.name} - Tableau de bord Si3ri`} />

            {/* Quick Action Cards */}
            <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Link
                    href={`/dashboard/stores/${store.id}/gold-prices`}
                    className="group flex flex-col justify-between border border-border bg-card p-5 transition-colors hover:border-primary"
                >
                    <div className="flex items-center justify-between text-xs text-muted-foreground uppercase">
                        <span>Tarifs Or (DZD)</span>
                        <Coins className="size-4 text-primary" />
                    </div>
                    <div className="mt-3 text-2xl font-bold tabular-nums">
                        {stats.gold_prices_count}
                    </div>
                    <div className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary group-hover:underline">
                        Gérer les tarifs
                        <ArrowRight className="size-3" />
                    </div>
                </Link>

                <a
                    href={`/stores/${store.slug}/display`}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex flex-col justify-between border border-border bg-card p-5 transition-colors hover:border-primary"
                >
                    <div className="flex items-center justify-between text-xs text-muted-foreground uppercase">
                        <span>Écran vitrine (TV)</span>
                        <Monitor className="size-4 text-primary" />
                    </div>
                    <div className="mt-3 text-sm font-semibold">
                        Affichage porte / magasin
                    </div>
                    <div className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary group-hover:underline">
                        Ouvrir en plein écran
                        <ArrowRight className="size-3" />
                    </div>
                </a>

                <Link
                    href={`/dashboard/stores/${store.id}/products`}
                    className="group flex flex-col justify-between border border-border bg-card p-5 transition-colors hover:border-primary"
                >
                    <div className="flex items-center justify-between text-xs text-muted-foreground uppercase">
                        <span>Catalogue bijoux</span>
                        <Package className="size-4 text-primary" />
                    </div>
                    <div className="mt-3 text-2xl font-bold tabular-nums">
                        {stats.published_products_count} /{' '}
                        {stats.products_count}
                    </div>
                    <div className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary group-hover:underline">
                        Gérer les bijoux
                        <ArrowRight className="size-3" />
                    </div>
                </Link>

                <Link
                    href={`/dashboard/stores/${store.id}/subscription`}
                    className="group flex flex-col justify-between border border-border bg-card p-5 transition-colors hover:border-primary"
                >
                    <div className="flex items-center justify-between text-xs text-muted-foreground uppercase">
                        <span>Statut &amp; Abonnement</span>
                        <CreditCard className="size-4 text-primary" />
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                        <Badge className="rounded-none">
                            {store.status_label}
                        </Badge>
                        {store.is_published && (
                            <Badge variant="outline" className="rounded-none">
                                Publiée
                            </Badge>
                        )}
                    </div>
                    <div className="mt-2 text-xs text-muted-foreground">
                        {active_subscription
                            ? `${active_subscription.plan_name} · jusqu'au ${new Date(active_subscription.ends_at).toLocaleDateString('fr-FR')}`
                            : 'Voir les abonnements'}
                    </div>
                </Link>
            </div>

            <form
                onSubmit={submit}
                className="flex flex-col gap-5 border border-border bg-card p-6"
            >
                <h2 className="text-base font-bold">
                    Informations de la bijouterie
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="name">Nom</Label>
                        <Input
                            id="name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            className="rounded-none"
                        />
                        {errors.name && (
                            <p className="text-xs text-destructive">
                                {errors.name}
                            </p>
                        )}
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="wilaya_code">Wilaya</Label>
                        <select
                            id="wilaya_code"
                            value={data.wilaya_code}
                            onChange={(e) =>
                                setData('wilaya_code', e.target.value)
                            }
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            {WILAYAS.map((w) => (
                                <option key={w.code} value={w.code}>
                                    {w.code} - {w.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="phone">Téléphone</Label>
                        <Input
                            id="phone"
                            value={data.phone}
                            onChange={(e) => setData('phone', e.target.value)}
                            className="rounded-none"
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="email">Email public</Label>
                        <Input
                            id="email"
                            type="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            className="rounded-none"
                        />
                    </div>
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="address">Adresse</Label>
                    <Input
                        id="address"
                        value={data.address}
                        onChange={(e) => setData('address', e.target.value)}
                        className="rounded-none"
                    />
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                        id="description"
                        value={data.description}
                        onChange={(e) => setData('description', e.target.value)}
                    />
                </div>

                <label className="flex items-center gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={data.is_published}
                        disabled={!store.can_be_published}
                        onChange={(e) =>
                            setData('is_published', e.target.checked)
                        }
                    />
                    <span>
                        Rendre la vitrine visible publiquement
                        {!store.can_be_published &&
                            ' (disponible une fois validée par un administrateur)'}
                    </span>
                </label>

                <div className="flex justify-end">
                    <Button
                        type="submit"
                        disabled={processing}
                        className="rounded-none"
                    >
                        Enregistrer les modifications
                    </Button>
                </div>
            </form>
        </JewelerLayout>
    );
}
