import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Calculator,
    CheckCircle2,
    LineChart,
    MapPin,
    ShieldCheck,
    Store,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import PublicLayout from '@/layouts/PublicLayout';
import {
    formatDzd,
    formatUsd,
    ORIGIN_LABELS,
    PURITY_LABELS,
    type GoldPurity,
} from '@/lib/gold-math';

interface HomeProps {
    market: {
        price_usd_per_ounce: string;
        quoted_at: string;
        is_stale: boolean;
        usd_per_gram: Record<string, string>;
    } | null;
    featured_prices: Array<{
        id: string;
        purity: string;
        origin: string;
        direction: string;
        current_price_dzd: string;
        updated_at: string | null;
        store: {
            name: string;
            slug: string;
            wilaya_code: string;
            wilaya_name: string | null;
        };
    }>;
    featured_products: Array<{
        id: string;
        name: string;
        slug: string;
        category_name: string | null;
        purity: string | null;
        origin: string;
        weight_grams: string | null;
        computed_price_dzd: string | null;
        image_url: string | null;
        store: {
            name: string;
            slug: string;
            wilaya_name: string | null;
        };
    }>;
    stats: {
        stores_count: number;
        products_count: number;
    };
}

export default function Home({
    market,
    featured_prices,
    featured_products,
    stats,
}: HomeProps) {
    return (
        <PublicLayout>
            <Head title="Si3ri - Cours de l'or en Algérie & Comparateur de Bijoutiers" />

            {/* Editorial Marketing Hero */}
            <section className="border-b border-border bg-card">
                <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
                    <div className="flex flex-col justify-center gap-6 lg:col-span-7">
                        <div className="inline-flex w-fit items-center gap-2 border border-border bg-background px-3 py-1 text-xs font-medium tracking-wider uppercase">
                            <span className="size-1.5 bg-primary" />
                            Marché de l&apos;or en Algérie
                        </div>

                        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                            Le cours exact de l&apos;or et les tarifs des
                            bijoutiers algériens, en temps réel.
                        </h1>

                        <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                            Suivez le cours international XAU/USD au gramme par
                            carat, comparez les prix d&apos;achat et de vente en
                            DZD par wilaya et découvrez des bijoux certifiés
                            chez des bijoutiers vérifiés.
                        </p>

                        <div className="flex flex-wrap items-center gap-3 pt-2">
                            <Button
                                size="lg"
                                asChild
                                className="rounded-none bg-foreground px-6 text-background hover:bg-foreground/90"
                            >
                                <Link href="/gold/prices">
                                    Comparer les prix en Algérie
                                    <ArrowRight data-icon="inline-end" />
                                </Link>
                            </Button>
                            <Button
                                size="lg"
                                variant="outline"
                                asChild
                                className="rounded-none px-6"
                            >
                                <Link href="/gold/calculator">
                                    <Calculator data-icon="inline-start" />
                                    Calculer la valeur
                                </Link>
                            </Button>
                        </div>

                        <div className="mt-4 grid max-w-md grid-cols-3 border-t border-border pt-6">
                            <div>
                                <div className="text-2xl font-bold tabular-nums">
                                    58
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    Wilayas couvertes
                                </div>
                            </div>
                            <div>
                                <div className="text-2xl font-bold tabular-nums">
                                    {stats.stores_count}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    Bijoutiers vérifiés
                                </div>
                            </div>
                            <div>
                                <div className="text-2xl font-bold tabular-nums">
                                    {stats.products_count}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    Bijoux publiés
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Live Spot Summary Card */}
                    <div className="flex flex-col justify-center lg:col-span-5">
                        <Card className="rounded-none border-border bg-background shadow-none">
                            <CardHeader className="border-b border-border pb-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                        Cours Spot International
                                    </span>
                                    <Badge
                                        variant="outline"
                                        className="rounded-none border-primary text-primary"
                                    >
                                        XAU / USD
                                    </Badge>
                                </div>
                                <CardTitle className="mt-2 text-3xl font-bold tabular-nums sm:text-4xl">
                                    {market
                                        ? formatUsd(market.price_usd_per_ounce)
                                        : '-'}
                                    <span className="ml-2 text-sm font-normal text-muted-foreground">
                                        / once troy
                                    </span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-0">
                                <div className="divide-y divide-border">
                                    {(
                                        [
                                            '24k',
                                            '21k',
                                            '18k',
                                            '14k',
                                        ] as GoldPurity[]
                                    ).map((purity) => (
                                        <div
                                            key={purity}
                                            className="flex items-center justify-between px-6 py-3 text-sm"
                                        >
                                            <span className="font-medium">
                                                {PURITY_LABELS[purity]}
                                            </span>
                                            <span className="font-semibold tabular-nums">
                                                {market?.usd_per_gram?.[purity]
                                                    ? `${formatUsd(market.usd_per_gram[purity], 2)} / g`
                                                    : '-'}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex items-center justify-between border-t border-border bg-card px-6 py-3">
                                    <Link
                                        href="/gold"
                                        className="text-xs font-semibold tracking-wider text-primary uppercase hover:underline"
                                    >
                                        Tous les carats (24k–9k)
                                    </Link>
                                    <Link
                                        href="/gold/history"
                                        className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                                    >
                                        <LineChart className="size-3.5" />
                                        Historique
                                    </Link>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </section>

            {/* Comparator Preview */}
            <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                            Comparateur local DZD
                        </span>
                        <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                            Meilleurs tarifs vente publiés en Algérie
                        </h2>
                    </div>
                    <Button variant="outline" asChild className="rounded-none">
                        <Link href="/gold/prices">
                            Voir tout le comparateur
                            <ArrowRight data-icon="inline-end" />
                        </Link>
                    </Button>
                </div>

                <div className="border border-border bg-card">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Bijouterie</TableHead>
                                <TableHead>Wilaya</TableHead>
                                <TableHead>Carat</TableHead>
                                <TableHead>Origine</TableHead>
                                <TableHead className="text-right">
                                    Prix / gramme
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {featured_prices.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={5}
                                        className="py-10 text-center text-muted-foreground"
                                    >
                                        Aucun tarif publié pour le moment.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                featured_prices.map((row) => (
                                    <TableRow key={row.id}>
                                        <TableCell className="font-medium">
                                            <Link
                                                href={`/stores/${row.store.slug}`}
                                                className="inline-flex items-center gap-1.5 hover:text-primary"
                                            >
                                                <ShieldCheck className="size-4 text-primary" />
                                                {row.store.name}
                                            </Link>
                                        </TableCell>
                                        <TableCell>
                                            <span className="inline-flex items-center gap-1 text-muted-foreground">
                                                <MapPin className="size-3.5" />
                                                {row.store.wilaya_code} -{' '}
                                                {row.store.wilaya_name}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant="secondary"
                                                className="rounded-none uppercase"
                                            >
                                                {row.purity}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            {ORIGIN_LABELS[row.origin] ??
                                                row.origin}
                                        </TableCell>
                                        <TableCell className="text-right font-bold tabular-nums">
                                            {formatDzd(row.current_price_dzd)}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </section>

            {/* Featured Jewelry Marketplace */}
            <section className="border-t border-border bg-card py-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                                Marketplace Joaillerie
                            </span>
                            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                                Sélection de bijoux disponibles
                            </h2>
                        </div>
                        <Button
                            variant="outline"
                            asChild
                            className="rounded-none"
                        >
                            <Link href="/marketplace">
                                Explorer le catalogue
                                <ArrowRight data-icon="inline-end" />
                            </Link>
                        </Button>
                    </div>

                    {featured_products.length === 0 ? (
                        <div className="border border-border bg-background p-12 text-center text-sm text-muted-foreground">
                            Les premiers bijoux de nos partenaires arrivent
                            bientôt.
                        </div>
                    ) : (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {featured_products.map((product) => (
                                <Link
                                    key={product.id}
                                    href={`/marketplace/${product.slug}`}
                                    className="group flex flex-col border border-border bg-background transition-colors hover:border-foreground"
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
                                                        'Joaillerie'}
                                                </span>
                                                <span className="uppercase">
                                                    {product.purity ?? ''}
                                                </span>
                                            </div>
                                            <h3 className="mt-1 font-semibold group-hover:text-primary">
                                                {product.name}
                                            </h3>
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
                </div>
            </section>

            {/* Jeweler CTA Band */}
            <section className="border-t border-border bg-[#18181B] text-[#FAF9F6]">
                <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 py-16 sm:px-6 lg:flex-row lg:items-center lg:px-8">
                    <div className="max-w-2xl">
                        <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                            Pour les professionnels de la bijouterie
                        </span>
                        <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                            Automatisez vos tarifs d&apos;or et publiez votre
                            vitrine sur Si3ri.
                        </h2>
                        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#FAF9F6]/80">
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2 className="size-4 text-primary" />
                                Taux USD/DZD 100% confidentiel
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2 className="size-4 text-primary" />
                                Recalcul automatique XAU/USD
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2 className="size-4 text-primary" />
                                Paiement CIB &amp; Edahabiya (SofizPay)
                            </span>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Button
                            size="lg"
                            asChild
                            className="rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                        >
                            <Link href="/register">Créer mon compte</Link>
                        </Button>
                        <Button
                            size="lg"
                            variant="outline"
                            asChild
                            className="rounded-none border-[#FAF9F6]/30 bg-transparent text-[#FAF9F6] hover:bg-[#FAF9F6]/10 hover:text-[#FAF9F6]"
                        >
                            <Link href="/pricing">Voir les abonnements</Link>
                        </Button>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
