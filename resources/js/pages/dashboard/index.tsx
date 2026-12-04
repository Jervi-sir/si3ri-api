import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, MapPin, Plus, Store as StoreIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import JewelerLayout from '@/layouts/JewelerLayout';
import { formatUsd } from '@/lib/gold-math';
import { WILAYAS } from '@/lib/wilayas';

interface StoreRow {
    id: string;
    name: string;
    slug: string;
    wilaya_code: string;
    wilaya_name: string | null;
    status: string;
    status_label: string;
    is_published: boolean;
    gold_prices_count: number;
    products_count: number;
    active_subscription: {
        plan_name: string | null;
        ends_at: string;
    } | null;
}

export default function DashboardIndex({
    stores,
    latest_spot,
}: {
    stores: StoreRow[];
    latest_spot: { price_usd_per_ounce: string; quoted_at: string } | null;
}) {
    const [showCreate, setShowCreate] = useState(stores.length === 0);
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        wilaya_code: '16',
        phone: '',
        email: '',
        address: '',
        description: '',
    });

    function submit(e: FormEvent) {
        e.preventDefault();
        post('/dashboard/stores', {
            onSuccess: () => {
                reset();
                setShowCreate(false);
            },
        });
    }

    return (
        <JewelerLayout title="Mes bijouteries">
            <Head title="Espace Bijoutier - Si3ri" />

            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-border bg-card p-5">
                <div>
                    <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        Cours spot international XAU/USD
                    </div>
                    <div className="mt-1 text-2xl font-bold tabular-nums">
                        {latest_spot
                            ? `${formatUsd(latest_spot.price_usd_per_ounce)} / oz`
                            : '-'}
                    </div>
                </div>
                <Button
                    onClick={() => setShowCreate((v) => !v)}
                    className="rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                >
                    <Plus data-icon="inline-start" />
                    Nouvelle bijouterie
                </Button>
            </div>

            {showCreate && (
                <form
                    onSubmit={submit}
                    className="mb-8 flex flex-col gap-4 border border-border bg-card p-6"
                >
                    <h2 className="text-base font-bold">
                        Créer une nouvelle bijouterie
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="store_name">
                                Nom de la bijouterie *
                            </Label>
                            <Input
                                id="store_name"
                                value={data.name}
                                onChange={(e) =>
                                    setData('name', e.target.value)
                                }
                                placeholder="Ex : Maison Benali Joaillerie"
                                className="rounded-none"
                                required
                            />
                            {errors.name && (
                                <p className="text-xs text-destructive">
                                    {errors.name}
                                </p>
                            )}
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="wilaya_code">Wilaya *</Label>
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
                                onChange={(e) =>
                                    setData('phone', e.target.value)
                                }
                                placeholder="+213 550 00 00 00"
                                className="rounded-none"
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="address">Adresse</Label>
                            <Input
                                id="address"
                                value={data.address}
                                onChange={(e) =>
                                    setData('address', e.target.value)
                                }
                                placeholder="Rue, quartier…"
                                className="rounded-none"
                            />
                        </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="description">Présentation</Label>
                        <Textarea
                            id="description"
                            value={data.description}
                            onChange={(e) =>
                                setData('description', e.target.value)
                            }
                            placeholder="Décrivez vos spécialités (or 18k italien, algérien, parures…)"
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setShowCreate(false)}
                            className="rounded-none"
                        >
                            Annuler
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="rounded-none"
                        >
                            Créer la bijouterie
                        </Button>
                    </div>
                </form>
            )}

            {stores.length === 0 ? (
                <div className="border border-border bg-card p-12 text-center">
                    <StoreIcon className="mx-auto size-10 text-muted-foreground/40" />
                    <h3 className="mt-3 text-base font-semibold">
                        Aucune bijouterie enregistrée
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Créez votre première bijouterie ci-dessus pour publier
                        vos tarifs et votre catalogue.
                    </p>
                </div>
            ) : (
                <div className="grid gap-6 md:grid-cols-2">
                    {stores.map((store) => (
                        <div
                            key={store.id}
                            className="flex flex-col justify-between border border-border bg-card p-6"
                        >
                            <div>
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <h2 className="text-lg font-bold">
                                            {store.name}
                                        </h2>
                                        <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                            <MapPin className="size-3.5" />
                                            {store.wilaya_code} -{' '}
                                            {store.wilaya_name}
                                        </div>
                                    </div>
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
                                </div>

                                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 text-xs">
                                    <div>
                                        <span className="text-muted-foreground">
                                            Tarifs or
                                        </span>
                                        <div className="mt-0.5 text-base font-bold tabular-nums">
                                            {store.gold_prices_count}
                                        </div>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">
                                            Bijoux
                                        </span>
                                        <div className="mt-0.5 text-base font-bold tabular-nums">
                                            {store.products_count}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                                <span className="text-xs text-muted-foreground">
                                    {store.active_subscription
                                        ? `Abonnement : ${store.active_subscription.plan_name}`
                                        : 'Aucun abonnement actif'}
                                </span>
                                <Button
                                    size="sm"
                                    asChild
                                    className="rounded-none"
                                >
                                    <Link
                                        href={`/dashboard/stores/${store.id}`}
                                    >
                                        Gérer
                                        <ArrowRight data-icon="inline-end" />
                                    </Link>
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </JewelerLayout>
    );
}
