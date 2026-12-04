import { Head, Link, router } from '@inertiajs/react';
import { MapPin, ShieldCheck } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { WILAYAS } from '@/lib/wilayas';

interface StoreCard {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    wilaya_code: string;
    wilaya_name: string | null;
    address: string | null;
    phone: string | null;
    gold_prices_count: number;
    products_count: number;
}

export default function StoresDirectory({
    stores,
    filters,
}: {
    stores: StoreCard[];
    filters: { wilaya_code: string };
}) {
    return (
        <PublicLayout>
            <Head title="Bijoutiers vérifiés en Algérie - Si3ri" />

            <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
                    <div>
                        <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                            Annuaire vérifié
                        </span>
                        <h1 className="mt-1 text-3xl font-bold tracking-tight">
                            Bijoutiers partenaires en Algérie
                        </h1>
                    </div>
                    <select
                        value={filters.wilaya_code}
                        onChange={(e) =>
                            router.get(
                                '/stores',
                                { wilaya_code: e.target.value || undefined },
                                { preserveState: true },
                            )
                        }
                        className="h-9 border border-input bg-card px-3 text-sm"
                    >
                        <option value="">Toutes les wilayas</option>
                        {WILAYAS.map((w) => (
                            <option key={w.code} value={w.code}>
                                {w.code} - {w.name}
                            </option>
                        ))}
                    </select>
                </div>

                {stores.length === 0 ? (
                    <div className="border border-border bg-card p-12 text-center text-sm text-muted-foreground">
                        Aucun bijoutier vérifié trouvé dans cette wilaya.
                    </div>
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {stores.map((store) => (
                            <Link
                                key={store.id}
                                href={`/stores/${store.slug}`}
                                className="flex flex-col justify-between border border-border bg-card p-6 transition-colors hover:border-foreground"
                            >
                                <div>
                                    <div className="flex items-center gap-2 font-semibold">
                                        <ShieldCheck className="size-4 shrink-0 text-primary" />
                                        <span className="truncate">
                                            {store.name}
                                        </span>
                                    </div>
                                    <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                        <MapPin className="size-3.5" />
                                        {store.wilaya_code} -{' '}
                                        {store.wilaya_name}
                                    </div>
                                    {store.description && (
                                        <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
                                            {store.description}
                                        </p>
                                    )}
                                </div>
                                <div className="mt-5 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground tabular-nums">
                                    <span>
                                        {store.gold_prices_count} tarifs or
                                    </span>
                                    <span>
                                        {store.products_count} bijoux publiés
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </section>
        </PublicLayout>
    );
}
