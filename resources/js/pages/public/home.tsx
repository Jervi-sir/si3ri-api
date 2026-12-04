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
import { useTranslation } from '@/hooks/use-translation';
import type { TranslationKey } from '@/i18n';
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
    const { t } = useTranslation();

    const originLabel = (origin: string): string => {
        if (
            origin === 'algerian' ||
            origin === 'italian' ||
            origin === 'turkish' ||
            origin === 'imported'
        ) {
            return t(`gold.origin_${origin}` as TranslationKey);
        }
        return ORIGIN_LABELS[origin] ?? origin;
    };

    const purityLabel = (purity: GoldPurity): string => {
        return (
            t(`gold.karat_${purity}` as TranslationKey) || PURITY_LABELS[purity]
        );
    };

    return (
        <PublicLayout>
            <Head title={t('home.meta_title')} />

            {/* Editorial Marketing Hero */}
            <section className="border-b border-border bg-card">
                <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
                    <div className="flex flex-col justify-center gap-6 lg:col-span-7">
                        <div className="inline-flex w-fit items-center gap-2 border border-border bg-background px-3 py-1 text-xs font-medium tracking-wider uppercase">
                            <span className="size-1.5 bg-primary" />
                            {t('home.hero_badge')}
                        </div>

                        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                            {t('home.hero_title')}
                        </h1>

                        <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                            {t('home.hero_subtitle')}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 pt-2">
                            <Button
                                size="lg"
                                asChild
                                className="rounded-none bg-foreground px-6 text-background hover:bg-foreground/90"
                            >
                                <Link href="/gold/prices">
                                    {t('home.cta_compare')}
                                    <ArrowRight
                                        data-icon="inline-end"
                                        className="rtl:rotate-180"
                                    />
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
                                    {t('home.cta_calculate')}
                                </Link>
                            </Button>
                        </div>

                        <div className="mt-4 grid max-w-md grid-cols-3 border-t border-border pt-6">
                            <div>
                                <div className="text-2xl font-bold tabular-nums">
                                    58
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    {t('home.stat_wilayas')}
                                </div>
                            </div>
                            <div>
                                <div className="text-2xl font-bold tabular-nums">
                                    {stats.stores_count}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    {t('home.stat_stores')}
                                </div>
                            </div>
                            <div>
                                <div className="text-2xl font-bold tabular-nums">
                                    {stats.products_count}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    {t('home.stat_products')}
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
                                        {t('home.spot_label')}
                                    </span>
                                    <Badge
                                        variant="outline"
                                        className="rounded-none border-primary text-primary"
                                    >
                                        XAU / USD
                                    </Badge>
                                </div>
                                <CardTitle className="mt-2 text-3xl font-bold tabular-nums sm:text-4xl">
                                    <span dir="ltr">
                                        {market
                                            ? formatUsd(
                                                  market.price_usd_per_ounce,
                                              )
                                            : '-'}
                                    </span>
                                    <span className="ms-2 text-sm font-normal text-muted-foreground">
                                        {t('home.per_troy_ounce')}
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
                                                {purityLabel(purity)}
                                            </span>
                                            <span
                                                dir="ltr"
                                                className="font-semibold tabular-nums"
                                            >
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
                                        {t('home.all_karats')}
                                    </Link>
                                    <Link
                                        href="/gold/history"
                                        className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                                    >
                                        <LineChart className="size-3.5" />
                                        {t('home.history')}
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
                            {t('home.comparator_eyebrow')}
                        </span>
                        <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                            {t('home.comparator_title')}
                        </h2>
                    </div>
                    <Button variant="outline" asChild className="rounded-none">
                        <Link href="/gold/prices">
                            {t('home.comparator_cta')}
                            <ArrowRight
                                data-icon="inline-end"
                                className="rtl:rotate-180"
                            />
                        </Link>
                    </Button>
                </div>

                <div className="border border-border bg-card">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('home.col_store')}</TableHead>
                                <TableHead>{t('home.col_wilaya')}</TableHead>
                                <TableHead>{t('home.col_karat')}</TableHead>
                                <TableHead>{t('home.col_origin')}</TableHead>
                                <TableHead className="text-end">
                                    {t('home.col_price_gram')}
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
                                        {t('home.no_prices')}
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
                                            {originLabel(row.origin)}
                                        </TableCell>
                                        <TableCell
                                            dir="ltr"
                                            className="text-end font-bold tabular-nums"
                                        >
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
                                {t('home.marketplace_eyebrow')}
                            </span>
                            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                                {t('home.marketplace_title')}
                            </h2>
                        </div>
                        <Button
                            variant="outline"
                            asChild
                            className="rounded-none"
                        >
                            <Link href="/marketplace">
                                {t('home.marketplace_cta')}
                                <ArrowRight
                                    data-icon="inline-end"
                                    className="rtl:rotate-180"
                                />
                            </Link>
                        </Button>
                    </div>

                    {featured_products.length === 0 ? (
                        <div className="border border-border bg-background p-12 text-center text-sm text-muted-foreground">
                            {t('home.no_products')}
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
                                                        t(
                                                            'home.default_category',
                                                        )}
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
                                            <span
                                                dir="ltr"
                                                className="text-base font-bold tabular-nums"
                                            >
                                                {formatDzd(
                                                    product.computed_price_dzd,
                                                )}
                                            </span>
                                            {product.weight_grams && (
                                                <span
                                                    dir="ltr"
                                                    className="text-xs text-muted-foreground tabular-nums"
                                                >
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
                            {t('home.jeweler_eyebrow')}
                        </span>
                        <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                            {t('home.jeweler_title')}
                        </h2>
                        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#FAF9F6]/80">
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2 className="size-4 text-primary" />
                                {t('home.jeweler_feature_1')}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2 className="size-4 text-primary" />
                                {t('home.jeweler_feature_2')}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2 className="size-4 text-primary" />
                                {t('home.jeweler_feature_3')}
                            </span>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Button
                            size="lg"
                            asChild
                            className="rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                        >
                            <Link href="/register">
                                {t('home.jeweler_cta_register')}
                            </Link>
                        </Button>
                        <Button
                            size="lg"
                            variant="outline"
                            asChild
                            className="rounded-none border-[#FAF9F6]/30 bg-transparent text-[#FAF9F6] hover:bg-[#FAF9F6]/10 hover:text-[#FAF9F6]"
                        >
                            <Link href="/pricing">
                                {t('home.jeweler_cta_pricing')}
                            </Link>
                        </Button>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
