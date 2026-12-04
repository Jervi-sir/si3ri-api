import { Link, useHttp } from '@inertiajs/react';
import {
    Activity,
    LineChart,
    Minus,
    Pause,
    Play,
    RefreshCw,
    Table2,
    TrendingDown,
    TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { formatUsd } from '@/lib/gold-math';

export interface SnapshotFeedItem {
    id: number;
    source: string;
    price_usd_per_ounce: string;
    quoted_at: string;
    delta_usd: number | null;
    delta_pct: number | null;
    usd_per_gram: Record<string, string>;
}

export interface SnapshotFeedPayload {
    items: SnapshotFeedItem[];
    total: number;
    current_page: number;
    last_page: number;
    has_more: boolean;
    next_page: number | null;
}

export interface GoldLiveMarketData {
    id?: number;
    price_usd_per_ounce: string;
    quoted_at: string;
    is_stale?: boolean;
    usd_per_gram?: Record<string, string>;
}

export interface GoldLiveFeedProps {
    initialMarket?: GoldLiveMarketData | null;
    initialFeed?: SnapshotFeedPayload | null;
    perPage?: number;
    pollIntervalMs?: number;
    showHeader?: boolean;
    showSummaryCards?: boolean;
    showChartLink?: boolean;
    maxHeightClass?: string;
    defaultView?: 'table' | 'graph';
    allowViewToggle?: boolean;
    className?: string;
}

export default function GoldLiveFeed({
    initialMarket = null,
    initialFeed = null,
    perPage = 15,
    pollIntervalMs = 15000,
    showHeader = true,
    showSummaryCards = true,
    showChartLink = true,
    maxHeightClass,
    defaultView = 'table',
    allowViewToggle = true,
    className = '',
}: GoldLiveFeedProps) {
    const { t, locale } = useTranslation();
    const [viewMode, setViewMode] = useState<'table' | 'graph'>(defaultView);
    const [items, setItems] = useState<SnapshotFeedItem[]>(
        initialFeed?.items ?? [],
    );
    const [total, setTotal] = useState<number>(initialFeed?.total ?? 0);
    const [nextPage, setNextPage] = useState<number | null>(
        initialFeed?.next_page ?? null,
    );
    const [hasMore, setHasMore] = useState<boolean>(
        initialFeed?.has_more ?? false,
    );
    const [autoRefresh, setAutoRefresh] = useState<boolean>(
        pollIntervalMs > 0,
    );
    const [secondsSinceCheck, setSecondsSinceCheck] = useState<number>(0);
    const [highlightedIds, setHighlightedIds] = useState<Set<number>>(
        () => new Set(),
    );
    const [initialLoading, setInitialLoading] = useState<boolean>(
        initialFeed === null,
    );

    const scrollContainerRef = useRef<HTMLDivElement | null>(null);
    const sentinelRef = useRef<HTMLDivElement | null>(null);
    const loadingMoreRef = useRef<boolean>(false);

    const { get: fetchMoreReq, processing: loadingMore } = useHttp({});
    const { get: pollReq, processing: polling } = useHttp({});

    const latestItem = items[0] ?? null;
    const latestPrice =
        latestItem?.price_usd_per_ounce ?? initialMarket?.price_usd_per_ounce;
    const latest24k =
        latestItem?.usd_per_gram?.['24k'] ?? initialMarket?.usd_per_gram?.['24k'];
    const latest21k =
        latestItem?.usd_per_gram?.['21k'] ?? initialMarket?.usd_per_gram?.['21k'];
    const latest18k =
        latestItem?.usd_per_gram?.['18k'] ?? initialMarket?.usd_per_gram?.['18k'];

    // Self-fetch initial page when dropped into a page without initialFeed props
    useEffect(() => {
        if (initialFeed !== null) {
            return;
        }

        void fetchMoreReq(`/api/gold/snapshots?page=1&per_page=${perPage}`, {
            onSuccess: (res) => {
                const payload = res as SnapshotFeedPayload;
                setItems(payload.items);
                setTotal(payload.total);
                setHasMore(payload.has_more);
                setNextPage(payload.next_page);
                setSecondsSinceCheck(0);
                setInitialLoading(false);
            },
            onError: () => {
                setInitialLoading(false);
            },
        });
    }, [initialFeed, perPage]);

    const pollLatest = useCallback(() => {
        const latestId = items[0]?.id ?? 0;
        const query =
            latestId > 0
                ? `/api/gold/snapshots?after_id=${latestId}&per_page=${perPage}`
                : `/api/gold/snapshots?page=1&per_page=${perPage}`;

        void pollReq(query, {
            onSuccess: (res) => {
                const payload = res as SnapshotFeedPayload;
                setTotal(payload.total);
                setSecondsSinceCheck(0);

                if (payload.items.length > 0) {
                    setItems((prev) => {
                        const existingIds = new Set(prev.map((row) => row.id));
                        const fresh = payload.items.filter(
                            (row) => !existingIds.has(row.id),
                        );
                        if (fresh.length === 0) {
                            return prev;
                        }

                        setHighlightedIds(new Set(fresh.map((row) => row.id)));
                        window.setTimeout(() => {
                            setHighlightedIds(new Set());
                        }, 3000);

                        return [...fresh, ...prev];
                    });
                }
            },
        });
    }, [items, perPage, pollReq]);

    const loadMore = useCallback(() => {
        if (!hasMore || nextPage === null || loadingMoreRef.current) {
            return;
        }

        loadingMoreRef.current = true;

        void fetchMoreReq(
            `/api/gold/snapshots?page=${nextPage}&per_page=${perPage}`,
            {
                onSuccess: (res) => {
                    const payload = res as SnapshotFeedPayload;
                    setItems((prev) => {
                        const existingIds = new Set(prev.map((row) => row.id));
                        const appended = payload.items.filter(
                            (row) => !existingIds.has(row.id),
                        );
                        return [...prev, ...appended];
                    });
                    setTotal(payload.total);
                    setHasMore(payload.has_more);
                    setNextPage(payload.next_page);
                    loadingMoreRef.current = false;
                },
                onError: () => {
                    loadingMoreRef.current = false;
                },
            },
        );
    }, [fetchMoreReq, hasMore, nextPage, perPage]);

    // Tick seconds counter every second for live feedback
    useEffect(() => {
        const ticker = window.setInterval(() => {
            setSecondsSinceCheck((s) => s + 1);
        }, 1000);

        return () => window.clearInterval(ticker);
    }, []);

    // Auto-poll PostgreSQL snapshots when enabled
    useEffect(() => {
        if (!autoRefresh || pollIntervalMs <= 0) {
            return;
        }

        const interval = window.setInterval(() => {
            pollLatest();
        }, pollIntervalMs);

        return () => window.clearInterval(interval);
    }, [autoRefresh, pollIntervalMs, pollLatest]);

    // Infinite scroll via IntersectionObserver (supports both page scroll and bounded container scroll)
    useEffect(() => {
        const node = sentinelRef.current;
        if (!node || !hasMore) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    loadMore();
                }
            },
            {
                root: maxHeightClass ? scrollContainerRef.current : null,
                rootMargin: '200px',
            },
        );

        observer.observe(node);

        return () => observer.disconnect();
    }, [hasMore, loadMore, maxHeightClass]);

    const formatTimestamp = (iso: string): string => {
        return new Date(iso).toLocaleString(
            locale === 'ar' ? 'ar-DZ' : 'fr-FR',
            {
                year: 'numeric',
                month: 'short',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
            },
        );
    };

    const chartPoints = useMemo<ChartPoint[]>(() => {
        const byTime = new Map<number, ChartPoint>();

        for (let i = items.length - 1; i >= 0; i--) {
            const row = items[i];
            const ts = Math.floor(Date.parse(row.quoted_at) / 1000);
            if (!Number.isFinite(ts)) {
                continue;
            }
            const val = Number.parseFloat(row.price_usd_per_ounce);
            if (!Number.isFinite(val)) {
                continue;
            }
            byTime.set(ts, { time: ts, value: val });
        }

        return Array.from(byTime.values()).sort((a, b) => a.time - b.time);
    }, [items]);

    return (
        <div className={className}>
            {showHeader && (
                <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="relative flex size-2.5">
                                {autoRefresh && (
                                    <span className="absolute inline-flex size-full animate-ping bg-emerald-500 opacity-75" />
                                )}
                                <span
                                    className={`relative inline-flex size-2.5 ${
                                        autoRefresh
                                            ? 'bg-emerald-500'
                                            : 'bg-muted-foreground'
                                    }`}
                                />
                            </span>
                            <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                                {t('gold_live.eyebrow')}
                            </span>
                        </div>
                        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
                            {t('gold_live.title')}
                        </h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            {t('gold_live.subtitle')}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {allowViewToggle && (
                            <div className="flex border border-border bg-card p-0.5">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={
                                        viewMode === 'table'
                                            ? 'default'
                                            : 'ghost'
                                    }
                                    onClick={() => setViewMode('table')}
                                    className="h-7 rounded-none px-2.5 text-xs"
                                >
                                    <Table2 className="mr-1 size-3.5" />
                                    {t('gold_live.view_table')}
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={
                                        viewMode === 'graph'
                                            ? 'default'
                                            : 'ghost'
                                    }
                                    onClick={() => setViewMode('graph')}
                                    className="h-7 rounded-none px-2.5 text-xs"
                                >
                                    <LineChart className="mr-1 size-3.5" />
                                    {t('gold_live.view_graph')}
                                </Button>
                            </div>
                        )}
                        {pollIntervalMs > 0 && (
                            <Button
                                variant={autoRefresh ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setAutoRefresh((v) => !v)}
                                className="rounded-none"
                            >
                                {autoRefresh ? (
                                    <Pause data-icon="inline-start" />
                                ) : (
                                    <Play data-icon="inline-start" />
                                )}
                                {t('gold_live.auto_refresh')}
                            </Button>
                        )}
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={pollLatest}
                            disabled={polling}
                            className="rounded-none"
                        >
                            <RefreshCw
                                data-icon="inline-start"
                                className={polling ? 'animate-spin' : ''}
                            />
                            {t('gold_live.refresh_now')}
                        </Button>
                        {showChartLink && (
                            <Button
                                asChild
                                variant="outline"
                                size="sm"
                                className="rounded-none"
                            >
                                <Link href="/gold/history">
                                    <LineChart data-icon="inline-start" />
                                    {t('gold_live.chart_link')}
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            )}

            {showSummaryCards && (
                <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="border border-border bg-card p-5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground uppercase">
                            <span>XAU / USD</span>
                            <Badge
                                variant={autoRefresh ? 'default' : 'secondary'}
                                className="rounded-none"
                            >
                                <Activity className="mr-1 size-3" />
                                {autoRefresh
                                    ? t('gold_live.live_badge')
                                    : t('gold_live.paused_badge')}
                            </Badge>
                        </div>
                        <div
                            dir="ltr"
                            className="mt-2 text-2xl font-bold tabular-nums"
                        >
                            {latestPrice ? formatUsd(latestPrice) : '-'}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground tabular-nums">
                            {t('gold_live.last_checked', {
                                seconds: secondsSinceCheck,
                            })}
                        </div>
                    </div>

                    <div className="border border-border bg-card p-5">
                        <div className="text-xs text-muted-foreground uppercase">
                            {t('gold_live.col_24k')}
                        </div>
                        <div
                            dir="ltr"
                            className="mt-2 text-2xl font-bold tabular-nums"
                        >
                            {latest24k ? formatUsd(latest24k) : '-'}
                        </div>
                    </div>

                    <div className="border border-border bg-card p-5">
                        <div className="text-xs text-muted-foreground uppercase">
                            {t('gold_live.col_21k')}
                        </div>
                        <div
                            dir="ltr"
                            className="mt-2 text-2xl font-bold tabular-nums"
                        >
                            {latest21k ? formatUsd(latest21k) : '-'}
                        </div>
                    </div>

                    <div className="border border-border bg-card p-5">
                        <div className="text-xs text-muted-foreground uppercase">
                            {t('gold_live.col_18k')}
                        </div>
                        <div
                            dir="ltr"
                            className="mt-2 text-2xl font-bold tabular-nums"
                        >
                            {latest18k ? formatUsd(latest18k) : '-'}
                        </div>
                    </div>
                </div>
            )}

            <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                <span>
                    {t('gold_live.loaded_count', {
                        loaded: items.length,
                        total,
                    })}
                </span>
                {!showHeader && (
                    <div className="flex flex-wrap items-center gap-2">
                        {allowViewToggle && (
                            <div className="flex border border-border bg-card p-0.5">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={
                                        viewMode === 'table'
                                            ? 'default'
                                            : 'ghost'
                                    }
                                    onClick={() => setViewMode('table')}
                                    className="h-7 rounded-none px-2 text-xs"
                                >
                                    <Table2 className="mr-1 size-3" />
                                    {t('gold_live.view_table')}
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={
                                        viewMode === 'graph'
                                            ? 'default'
                                            : 'ghost'
                                    }
                                    onClick={() => setViewMode('graph')}
                                    className="h-7 rounded-none px-2 text-xs"
                                >
                                    <LineChart className="mr-1 size-3" />
                                    {t('gold_live.view_graph')}
                                </Button>
                            </div>
                        )}
                        {pollIntervalMs > 0 && (
                            <Button
                                variant={autoRefresh ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setAutoRefresh((v) => !v)}
                                className="h-7 rounded-none px-2 text-xs"
                            >
                                {autoRefresh ? (
                                    <Pause className="mr-1 size-3" />
                                ) : (
                                    <Play className="mr-1 size-3" />
                                )}
                                {t('gold_live.auto_refresh')}
                            </Button>
                        )}
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={pollLatest}
                            disabled={polling}
                            className="h-7 rounded-none px-2 text-xs"
                        >
                            <RefreshCw
                                className={`mr-1 size-3 ${polling ? 'animate-spin' : ''}`}
                            />
                            {t('gold_live.refresh_now')}
                        </Button>
                    </div>
                )}
            </div>

            {viewMode === 'graph' ? (
                <div className="border border-border bg-card p-5">
                    {initialLoading ? (
                        <div className="flex h-[380px] items-center justify-center gap-2 text-sm text-muted-foreground">
                            <RefreshCw className="size-4 animate-spin" />
                            <span>{t('gold_live.loading_more')}</span>
                        </div>
                    ) : (
                        <GoldPriceChart
                            points={chartPoints}
                            currency="USD"
                            height={380}
                            allowCandles={false}
                            hasMoreHistory={hasMore}
                            onLoadMoreHistory={loadMore}
                            emptyMessage={t('gold_live.empty')}
                        />
                    )}
                </div>
            ) : (
                <div
                    ref={scrollContainerRef}
                    className={`border border-border bg-card ${maxHeightClass ?? ''}`}
                >
                {initialLoading ? (
                    <div className="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
                        <RefreshCw className="size-4 animate-spin" />
                        <span>{t('gold_live.loading_more')}</span>
                    </div>
                ) : items.length === 0 ? (
                    <div className="p-10 text-center text-sm text-muted-foreground">
                        {t('gold_live.empty')}
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('gold_live.col_time')}</TableHead>
                                <TableHead className="text-right">
                                    {t('gold_live.col_ounce')}
                                </TableHead>
                                <TableHead className="text-right">
                                    {t('gold_live.col_change')}
                                </TableHead>
                                <TableHead className="text-right">
                                    {t('gold_live.col_24k')}
                                </TableHead>
                                <TableHead className="text-right">
                                    {t('gold_live.col_21k')}
                                </TableHead>
                                <TableHead className="text-right">
                                    {t('gold_live.col_18k')}
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {items.map((row) => {
                                const isHighlighted = highlightedIds.has(
                                    row.id,
                                );
                                const delta = row.delta_usd;

                                return (
                                    <TableRow
                                        key={row.id}
                                        className={
                                            isHighlighted
                                                ? 'bg-primary/10 transition-colors duration-700'
                                                : 'transition-colors duration-700'
                                        }
                                    >
                                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                                            {formatTimestamp(row.quoted_at)}
                                        </TableCell>
                                        <TableCell
                                            dir="ltr"
                                            className="text-right font-semibold tabular-nums"
                                        >
                                            {formatUsd(row.price_usd_per_ounce)}
                                        </TableCell>
                                        <TableCell
                                            dir="ltr"
                                            className="text-right tabular-nums"
                                        >
                                            {delta === null ? (
                                                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                                    <Minus className="size-3" />
                                                    -
                                                </span>
                                            ) : delta > 0 ? (
                                                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                                    <TrendingUp className="size-3" />
                                                    +{delta.toFixed(2)} (
                                                    {row.delta_pct?.toFixed(2)}
                                                    %)
                                                </span>
                                            ) : delta < 0 ? (
                                                <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                                                    <TrendingDown className="size-3" />
                                                    {delta.toFixed(2)} (
                                                    {row.delta_pct?.toFixed(2)}
                                                    %)
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                                    <Minus className="size-3" />
                                                    0.00
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell
                                            dir="ltr"
                                            className="text-right text-muted-foreground tabular-nums"
                                        >
                                            {row.usd_per_gram?.['24k']
                                                ? formatUsd(
                                                      row.usd_per_gram['24k'],
                                                  )
                                                : '-'}
                                        </TableCell>
                                        <TableCell
                                            dir="ltr"
                                            className="text-right text-muted-foreground tabular-nums"
                                        >
                                            {row.usd_per_gram?.['21k']
                                                ? formatUsd(
                                                      row.usd_per_gram['21k'],
                                                  )
                                                : '-'}
                                        </TableCell>
                                        <TableCell
                                            dir="ltr"
                                            className="text-right text-muted-foreground tabular-nums"
                                        >
                                            {row.usd_per_gram?.['18k']
                                                ? formatUsd(
                                                      row.usd_per_gram['18k'],
                                                  )
                                                : '-'}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                )}

                {maxHeightClass && (
                    <div
                        ref={sentinelRef}
                        className="flex flex-col items-center justify-center gap-3 border-t border-border py-4 text-xs text-muted-foreground"
                    >
                        {loadingMore && (
                            <div className="flex items-center gap-2">
                                <RefreshCw className="size-3.5 animate-spin" />
                                <span>{t('gold_live.loading_more')}</span>
                            </div>
                        )}
                        {!loadingMore && hasMore && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={loadMore}
                                className="rounded-none"
                            >
                                {t('gold_live.load_more')}
                            </Button>
                        )}
                        {!hasMore && items.length > 0 && (
                            <span>{t('gold_live.end_of_feed')}</span>
                        )}
                    </div>
                )}
            </div>
            )}

            {viewMode === 'table' && !maxHeightClass && (
                <div
                    ref={sentinelRef}
                    className="mt-6 flex flex-col items-center justify-center gap-3 py-4 text-xs text-muted-foreground"
                >
                    {loadingMore && (
                        <div className="flex items-center gap-2">
                            <RefreshCw className="size-3.5 animate-spin" />
                            <span>{t('gold_live.loading_more')}</span>
                        </div>
                    )}
                    {!loadingMore && hasMore && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={loadMore}
                            className="rounded-none"
                        >
                            {t('gold_live.load_more')}
                        </Button>
                    )}
                    {!hasMore && items.length > 0 && (
                        <span>{t('gold_live.end_of_feed')}</span>
                    )}
                </div>
            )}
        </div>
    );
}
