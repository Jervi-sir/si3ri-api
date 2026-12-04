import { Head, Link, useHttp } from '@inertiajs/react';
import { ArrowRight, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import GoldLiveFeed from '@/components/gold-live-feed';
import GoldPriceChart, { type ChartPoint } from '@/components/gold-price-chart';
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
import JewelerLayout from '@/layouts/JewelerLayout';
import {
    automaticStorePriceDzd,
    formatDzd,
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

interface SnapshotItem {
    id: number;
    source: string;
    price_usd_per_ounce: string;
    usd_per_gram_24k: string;
    usd_per_gram_18k: string;
    quoted_at: string;
}

interface PaginatedSnapshots {
    data: SnapshotItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
}

const PURITIES: GoldPurity[] = ['24k', '22k', '21k', '18k', '14k', '10k', '9k'];

export default function StoreMarket({
    store,
    market: initialMarket,
    snapshots,
}: {
    store: {
        id: string;
        name: string;
        slug: string;
        usd_dzd_rate: string | null;
    };
    market: MarketData | null;
    snapshots: PaginatedSnapshots;
}) {
    const { t, locale } = useTranslation();
    const [market, setMarket] = useState<MarketData | null>(initialMarket);
    const [interval, setInterval] = useState('1h');
    const [points, setPoints] = useState<ChartPoint[]>([]);
    const [hasMore, setHasMore] = useState(false);
    const loadingOlderRef = useRef(false);
    const { get, processing } = useHttp({});
    const { get: getOlder } = useHttp({});

    const intervals = [
        { value: '5m', label: t('store_market.interval_5m') },
        { value: '15m', label: t('store_market.interval_15m') },
        { value: '1h', label: t('store_market.interval_1h') },
        { value: '1d', label: t('store_market.interval_1d') },
    ];

    const purityLabel = (p: GoldPurity): string => {
        return t(`gold.karat_${p}` as TranslationKey) || PURITY_LABELS[p];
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

    useEffect(() => {
        loadingOlderRef.current = false;
        void get(`/api/gold/history?interval=${interval}`, {
            onSuccess: (res) => {
                const payload = res as {
                    points?: ChartPoint[];
                    has_more?: boolean;
                };
                setPoints(payload.points ?? []);
                setHasMore(Boolean(payload.has_more));
            },
        });
    }, [interval]);

    const loadMoreHistory = useCallback(() => {
        if (loadingOlderRef.current || !hasMore || points.length === 0) {
            return;
        }

        const oldestTime = points[0].time;
        loadingOlderRef.current = true;

        void getOlder(
            `/api/gold/history?interval=${interval}&before=${oldestTime}`,
            {
                onSuccess: (res) => {
                    const payload = res as {
                        points?: ChartPoint[];
                        has_more?: boolean;
                    };
                    const older = payload.points ?? [];
                    setHasMore(Boolean(payload.has_more));

                    if (older.length > 0) {
                        setPoints((prev) => {
                            const existingTimes = new Set(
                                prev.map((p) => p.time),
                            );
                            const fresh = older.filter(
                                (p) => !existingTimes.has(p.time),
                            );
                            if (fresh.length === 0) {
                                return prev;
                            }
                            return [...fresh, ...prev].sort(
                                (a, b) => a.time - b.time,
                            );
                        });
                    }

                    loadingOlderRef.current = false;
                },
                onError: () => {
                    loadingOlderRef.current = false;
                },
            },
        );
    }, [getOlder, hasMore, interval, points]);

    return (
        <JewelerLayout store={store} title={t('store_market.layout_title')}>
            <Head title={t('store_market.head_title', { store: store.name })} />

            {/* Top Spot Summary */}
            <div className="mb-8 grid gap-4 md:grid-cols-3">
                <div className="border border-border bg-card p-6 md:col-span-2">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            {t('store_market.spot_label')}
                        </span>
                        {market?.is_stale ? (
                            <Badge
                                variant="destructive"
                                className="rounded-none"
                            >
                                {t('store_market.badge_stale')}
                            </Badge>
                        ) : (
                            <Badge className="rounded-none bg-[#15803D] text-white">
                                {t('store_market.badge_live')}
                            </Badge>
                        )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
                        <div
                            dir="ltr"
                            className="w-fit text-3xl font-bold tabular-nums sm:text-4xl"
                        >
                            {market
                                ? `${formatUsd(market.price_usd_per_ounce)} / oz`
                                : '-'}
                        </div>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={refreshSpot}
                            disabled={processing}
                            className="rounded-none"
                        >
                            <RefreshCw
                                data-icon="inline-start"
                                className={processing ? 'animate-spin' : ''}
                            />
                            {t('store_market.refresh_btn')}
                        </Button>
                    </div>
                    <div className="mt-2 text-xs text-muted-foreground">
                        {market
                            ? t('store_market.last_quote', {
                                date: new Date(
                                    market.quoted_at,
                                ).toLocaleString(
                                    locale === 'ar' ? 'ar-DZ' : 'fr-FR',
                                ),
                            })
                            : t('store_market.no_quote')}
                    </div>
                </div>

                <div className="flex flex-col justify-between border border-border bg-card p-6">
                    <div>
                        <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            {t('store_market.private_rate_label')}
                        </span>
                        <div
                            dir="ltr"
                            className="mt-2 w-fit text-2xl font-bold tabular-nums"
                        >
                            {store.usd_dzd_rate
                                ? `${Number(store.usd_dzd_rate).toFixed(2)} DA`
                                : t('store_market.not_defined')}
                        </div>
                    </div>
                    <Button
                        size="sm"
                        asChild
                        className="mt-4 w-full rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                    >
                        <Link
                            href={`/dashboard/stores/${store.id}/gold-prices`}
                        >
                            {t('store_market.manage_rates_btn')}
                            <ArrowRight
                                data-icon="inline-end"
                                className="rtl:rotate-180"
                            />
                        </Link>
                    </Button>
                </div>
            </div>

            {/* Live Scrollable Snapshot Feed */}
            <div className="mb-8">
                <h2 className="mb-3 text-base font-bold">
                    {t('gold_live.title')}
                </h2>
                <GoldLiveFeed
                    initialMarket={market}
                    showHeader={false}
                    showSummaryCards={false}
                    maxHeightClass="max-h-[420px] overflow-y-auto"
                    perPage={15}
                    defaultView='graph'
                />
            </div>

            {/* Karats Table (USD/g + Store Base DZD/g) */}
            <div className="border border-border bg-card">
                <div className="border-b border-border px-5 py-3">
                    <h2 className="text-sm font-bold">
                        {t('store_market.karat_table_title')}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        {t('store_market.karat_table_sub')}
                    </p>
                </div>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('store_market.col_carat')}</TableHead>
                            <TableHead>
                                {t('store_market.col_purity')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('store_market.col_market_usd')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('store_market.col_store_base')}
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {PURITIES.map((purity) => {
                            const usdGram = market?.usd_per_gram?.[purity];
                            const baseDzd =
                                market?.price_usd_per_ounce &&
                                    store.usd_dzd_rate
                                    ? automaticStorePriceDzd(
                                        market.price_usd_per_ounce,
                                        purity,
                                        store.usd_dzd_rate,
                                        '0',
                                        '0',
                                    )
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
                                        className="text-end font-medium tabular-nums"
                                    >
                                        {usdGram ? formatUsd(usdGram, 4) : '-'}
                                    </TableCell>
                                    <TableCell
                                        dir="ltr"
                                        className="text-end font-bold tabular-nums"
                                    >
                                        {baseDzd ? formatDzd(baseDzd) : '-'}
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </div>

            {/* Paginated XAU/USD Snapshots History */}
            <div className="mt-8 border border-border bg-card">
                <div className="border-b border-border px-5 py-3">
                    <h2 className="text-sm font-bold">
                        {t('store_market.snapshots_title', {
                            count: snapshots.total,
                        })}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        {t('store_market.snapshots_sub')}
                    </p>
                </div>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>
                                {t('store_market.col_quote_date')}
                            </TableHead>
                            <TableHead>
                                {t('store_market.col_source')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('store_market.col_oz_usd')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('store_market.col_24k_usd')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('store_market.col_18k_usd')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('store_market.col_18k_dzd')}
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {snapshots.data.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={6}
                                    className="py-10 text-center text-muted-foreground"
                                >
                                    {t('store_market.empty_snapshots')}
                                </TableCell>
                            </TableRow>
                        ) : (
                            snapshots.data.map((snap) => {
                                const base18kDzd = store.usd_dzd_rate
                                    ? automaticStorePriceDzd(
                                        snap.price_usd_per_ounce,
                                        '18k',
                                        store.usd_dzd_rate,
                                        '0',
                                        '0',
                                    )
                                    : null;

                                return (
                                    <TableRow key={snap.id}>
                                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                                            {new Date(
                                                snap.quoted_at,
                                            ).toLocaleString(
                                                locale === 'ar'
                                                    ? 'ar-DZ'
                                                    : 'fr-FR',
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant="outline"
                                                className="rounded-none uppercase"
                                            >
                                                {snap.source}
                                            </Badge>
                                        </TableCell>
                                        <TableCell
                                            dir="ltr"
                                            className="text-end font-semibold tabular-nums"
                                        >
                                            {formatUsd(
                                                snap.price_usd_per_ounce,
                                                2,
                                            )}
                                        </TableCell>
                                        <TableCell
                                            dir="ltr"
                                            className="text-end text-muted-foreground tabular-nums"
                                        >
                                            {formatUsd(
                                                snap.usd_per_gram_24k,
                                                4,
                                            )}
                                        </TableCell>
                                        <TableCell
                                            dir="ltr"
                                            className="text-end text-muted-foreground tabular-nums"
                                        >
                                            {formatUsd(
                                                snap.usd_per_gram_18k,
                                                4,
                                            )}
                                        </TableCell>
                                        <TableCell
                                            dir="ltr"
                                            className="text-end font-bold tabular-nums"
                                        >
                                            {base18kDzd
                                                ? formatDzd(base18kDzd)
                                                : '-'}
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>

                {snapshots.total > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground">
                        <span className="tabular-nums">
                            {t('store_market.pagination_showing', {
                                from: snapshots.from ?? 0,
                                to: snapshots.to ?? 0,
                                total: snapshots.total,
                            })}
                        </span>

                        {snapshots.last_page > 1 && (
                            <div className="flex items-center gap-2">
                                {snapshots.prev_page_url ? (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        asChild
                                        className="rounded-none"
                                    >
                                        <Link
                                            href={snapshots.prev_page_url}
                                            preserveScroll
                                        >
                                            <ChevronLeft className="size-4 rtl:rotate-180" />
                                            {t('store_market.prev_btn')}
                                        </Link>
                                    </Button>
                                ) : (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled
                                        className="rounded-none"
                                    >
                                        <ChevronLeft className="size-4 rtl:rotate-180" />
                                        {t('store_market.prev_btn')}
                                    </Button>
                                )}

                                <span className="px-2 font-medium text-foreground tabular-nums">
                                    {t('store_market.page_label', {
                                        current: snapshots.current_page,
                                        last: snapshots.last_page,
                                    })}
                                </span>

                                {snapshots.next_page_url ? (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        asChild
                                        className="rounded-none"
                                    >
                                        <Link
                                            href={snapshots.next_page_url}
                                            preserveScroll
                                        >
                                            {t('store_market.next_btn')}
                                            <ChevronRight className="size-4 rtl:rotate-180" />
                                        </Link>
                                    </Button>
                                ) : (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled
                                        className="rounded-none"
                                    >
                                        {t('store_market.next_btn')}
                                        <ChevronRight className="size-4 rtl:rotate-180" />
                                    </Button>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>

        </JewelerLayout>
    );
}
