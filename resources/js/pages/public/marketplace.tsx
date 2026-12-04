import { Head, Link, router } from '@inertiajs/react';
import { Search, Store } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PublicLayout from '@/layouts/PublicLayout';
import {
    formatDzd,
    ORIGIN_LABELS,
    PURITY_LABELS,
    type GoldPurity,
} from '@/lib/gold-math';
import { WILAYAS } from '@/lib/wilayas';

interface ProductCard {
    id: string;
    name: string;
    slug: string;
    category_name: string | null;
    purity: string | null;
    origin: string;
    weight_grams: string | null;
    pricing_mode: string;
    computed_price_dzd: string | null;
    image_url: string | null;
    store: {
        name: string;
        slug: string;
        wilaya_name: string | null;
    };
}

export default function Marketplace({
    products,
    categories,
    filters,
}: {
    products: ProductCard[];
    categories: Array<{ id: string; name_fr: string; slug: string }>;
    filters: {
        wilaya_code: string;
        category: string;
        purity: string;
        origin: string;
        q: string;
    };
}) {
    const [q, setQ] = useState(filters.q);
    const [wilaya, setWilaya] = useState(filters.wilaya_code);
    const [category, setCategory] = useState(filters.category);
    const [purity, setPurity] = useState(filters.purity);

    function applyFilters(e: FormEvent) {
        e.preventDefault();
        router.get(
            '/marketplace',
            {
                q: q || undefined,
                wilaya_code: wilaya || undefined,
                category: category || undefined,
                purity: purity || undefined,
            },
            { preserveState: true },
        );
    }

    return (
        <PublicLayout>
            <Head title="Marketplace Bijoux en Algérie - Si3ri" />

            <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 border-b border-border pb-6">
                    <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                        Catalogue Joaillerie
                    </span>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight">
                        Marketplace des bijoutiers vérifiés
                    </h1>
                </div>

                <form
                    onSubmit={applyFilters}
                    className="mb-8 grid gap-3 border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5"
                >
                    <Input
                        placeholder="Rechercher un bijou…"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        className="rounded-none"
                    />
                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="h-9 border border-input bg-card px-3 text-sm"
                    >
                        <option value="">Toutes catégories</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.slug}>
                                {c.name_fr}
                            </option>
                        ))}
                    </select>
                    <select
                        value={wilaya}
                        onChange={(e) => setWilaya(e.target.value)}
                        className="h-9 border border-input bg-card px-3 text-sm"
                    >
                        <option value="">Toutes wilayas</option>
                        {WILAYAS.map((w) => (
                            <option key={w.code} value={w.code}>
                                {w.code} - {w.name}
                            </option>
                        ))}
                    </select>
                    <select
                        value={purity}
                        onChange={(e) => setPurity(e.target.value)}
                        className="h-9 border border-input bg-card px-3 text-sm"
                    >
                        <option value="">Tous carats</option>
                        {(Object.keys(PURITY_LABELS) as GoldPurity[]).map(
                            (p) => (
                                <option key={p} value={p}>
                                    {PURITY_LABELS[p]}
                                </option>
                            ),
                        )}
                    </select>
                    <Button type="submit" className="rounded-none">
                        <Search data-icon="inline-start" />
                        Filtrer
                    </Button>
                </form>

                {products.length === 0 ? (
                    <div className="border border-border bg-card p-12 text-center text-sm text-muted-foreground">
                        Aucun bijou ne correspond à votre recherche.
                    </div>
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {products.map((product) => (
                            <Link
                                key={product.id}
                                href={`/marketplace/${product.slug}`}
                                className="group flex flex-col border border-border bg-card transition-colors hover:border-foreground"
                            >
                                <div className="flex aspect-[4/3] items-center justify-center border-b border-border bg-secondary/50">
                                    {product.image_url ? (
                                        <img
                                            src={product.image_url}
                                            alt={product.name}
                                            className="size-full object-cover"
                                        />
                                    ) : (
                                        <Store className="size-10 text-muted-foreground/40" />
                                    )}
                                </div>
                                <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                                    <div>
                                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                                            <span>
                                                {product.category_name ??
                                                    'Bijou'}
                                            </span>
                                            <Badge
                                                variant="secondary"
                                                className="rounded-none uppercase"
                                            >
                                                {product.purity ?? 'Or'}{' '}
                                                {ORIGIN_LABELS[
                                                    product.origin
                                                ] ?? ''}
                                            </Badge>
                                        </div>
                                        <h2 className="mt-2 font-semibold group-hover:text-primary">
                                            {product.name}
                                        </h2>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            {product.store.name} ·{' '}
                                            {product.store.wilaya_name}
                                        </p>
                                    </div>
                                    <div className="flex items-baseline justify-between border-t border-border pt-3">
                                        <span className="text-base font-bold tabular-nums">
                                            {formatDzd(
                                                product.computed_price_dzd,
                                            )}
                                        </span>
                                        {product.weight_grams && (
                                            <span className="text-xs text-muted-foreground tabular-nums">
                                                {Number(
                                                    product.weight_grams,
                                                ).toFixed(2)}{' '}
                                                g
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </section>
        </PublicLayout>
    );
}
