import { Head, Link, useHttp } from '@inertiajs/react';
import { Activity, Calculator, LineChart, RefreshCw } from 'lucide-react';
import { useState } from 'react';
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
import type { TranslationKey } from '@/i18n';
import PublicLayout from '@/layouts/PublicLayout';
import {
    formatUsd,
    PURITY_KARATS,
    PURITY_LABELS,
    type GoldPurity,
} from '@/lib/gold-math';

interface MarketData {
    price_usd_per_ounce: string;
    quoted_at: string;
    is_stale: boolean;
    usd_per_gram: Record<string, string>;
}

const PURITIES: GoldPurity[] = ['24k', '22k', '21k', '18k', '14k', '10k', '9k'];

export default function GoldTracker({
    market: initialMarket,
}: {
    market: MarketData | null;
}) {
    const { t, locale } = useTranslation();
    const [market, setMarket] = useState<MarketData | null>(initialMarket);
    const { get, processing } = useHttp({});

    const purityLabel = (purity: GoldPurity): string => {
        return (
            t(`gold.karat_${purity}` as TranslationKey) || PURITY_LABELS[purity]
        );
    };

    function refreshSpot() {
        void get('/api/gold/latest', {
            onSuccess: (response) => {
                const res = response as {
                    snapshot: {
                        price_usd_per_ounce: string;
                        quoted_at: string;
                    } | null;
                    is_stale: boolean;
                    usd_per_gram: Record<string, string>;
                };
                if (res.snapshot) {
                    setMarket({
                        price_usd_per_ounce: res.snapshot.price_usd_per_ounce,
                        quoted_at: res.snapshot.quoted_at,
                        is_stale: res.is_stale,
                        usd_per_gram: res.usd_per_gram,
                    });
                }
            },
        });
    }

    return (
        <PublicLayout>
            <Head title={t('gold_tracker.head_title')} />

            <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
                    <div>
                        <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                            {t('gold_tracker.eyebrow')}
                        </span>
                        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
                            {t('gold_tracker.title')}
                        </h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            {t('gold_tracker.subtitle')}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            variant="outline"
                            onClick={refreshSpot}
                            disabled={processing}
                            className="rounded-none"
                        >
                            <RefreshCw
                                data-icon="inline-start"
                                className={processing ? 'animate-spin' : ''}
                            />
                            {t('gold_tracker.refresh')}
                        </Button>
                        <Button asChild variant="outline" className="rounded-none">
                            <Link href="/gold/live">
                                <Activity data-icon="inline-start" />
                                {t('gold_live.live_badge')}
                            </Link>
                        </Button>
                        <Button asChild className="rounded-none">
                            <Link href="/gold/history">
                                <LineChart data-icon="inline-start" />
                                {t('gold_tracker.history_link')}
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Spot Hero Box */}
                <div className="mb-8 grid gap-6 md:grid-cols-3">
                    <div className="border border-border bg-card p-6 md:col-span-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                {t('gold_tracker.ounce_label')}
                            </span>
                            {market?.is_stale ? (
                                <Badge
                                    variant="destructive"
                                    className="rounded-none"
                                >
                                    {t('gold_tracker.badge_stale')}
                                </Badge>
                            ) : (
                                <Badge className="rounded-none bg-[#15803D] text-white">
                                    {t('gold_tracker.badge_live')}
                                </Badge>
                            )}
                        </div>
                        <div
                            dir="ltr"
                            className="mt-3 w-fit text-4xl font-bold tabular-nums sm:text-5xl"
                        >
                            {market
                                ? formatUsd(market.price_usd_per_ounce, 2)
                                : '-'}
                        </div>
                        <div className="mt-2 text-xs text-muted-foreground">
                            {market
                                ? t('gold_tracker.last_quote', {
                                      date: new Date(
                                          market.quoted_at,
                                      ).toLocaleString(
                                          locale === 'ar' ? 'ar-DZ' : 'fr-FR',
                                      ),
                                  })
                                : t('gold_tracker.no_quote')}
                        </div>
                    </div>

                    <div className="flex flex-col justify-between border border-border bg-card p-6">
                        <div>
                            <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                {t('gold_tracker.gram_24k_label')}
                            </span>
                            <div
                                dir="ltr"
                                className="mt-3 w-fit text-3xl font-bold tabular-nums"
                            >
                                {market?.usd_per_gram?.['24k']
                                    ? formatUsd(market.usd_per_gram['24k'], 4)
                                    : '-'}
                            </div>
                        </div>
                        <Button
                            variant="outline"
                            asChild
                            className="mt-4 w-full rounded-none"
                        >
                            <Link href="/gold/calculator">
                                <Calculator data-icon="inline-start" />
                                {t('gold_tracker.open_calculator')}
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* All Karats Table */}
                <div className="border border-border bg-card">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>
                                    {t('gold_tracker.col_carat')}
                                </TableHead>
                                <TableHead>
                                    {t('gold_tracker.col_purity')}
                                </TableHead>
                                <TableHead className="text-end">
                                    {t('gold_tracker.col_theoretical_price')}
                                </TableHead>
                                <TableHead className="text-end">
                                    {t('gold_tracker.col_ten_grams')}
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {PURITIES.map((purity) => {
                                const perGram = market?.usd_per_gram?.[purity];
                                const tenGrams = perGram
                                    ? Number(perGram) * 10
                                    : null;

                                return (
                                    <TableRow key={purity}>
                                        <TableCell className="font-semibold">
                                            {purityLabel(purity)}
                                        </TableCell>
                                        <TableCell
                                            dir="ltr"
                                            className="text-start text-muted-foreground tabular-nums"
                                        >
                                            {(
                                                (PURITY_KARATS[purity] / 24) *
                                                100
                                            ).toFixed(2)}{' '}
                                            %
                                        </TableCell>
                                        <TableCell
                                            dir="ltr"
                                            className="text-end font-bold tabular-nums"
                                        >
                                            {perGram
                                                ? formatUsd(perGram, 4)
                                                : '-'}
                                        </TableCell>
                                        <TableCell
                                            dir="ltr"
                                            className="text-end text-muted-foreground tabular-nums"
                                        >
                                            {tenGrams !== null
                                                ? formatUsd(tenGrams, 2)
                                                : '-'}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            </section>
        </PublicLayout>
    );
}
