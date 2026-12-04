import { Head, useHttp } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import GoldPriceChart, { type ChartPoint } from '@/components/gold-price-chart';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import PublicLayout from '@/layouts/PublicLayout';
import { formatUsd } from '@/lib/gold-math';

interface HistoryResponse {
    points?: ChartPoint[];
    has_more?: boolean;
}

export default function GoldHistory({
    market,
}: {
    market: { price_usd_per_ounce: string; quoted_at: string } | null;
}) {
    const { t } = useTranslation();
    const [interval, setInterval] = useState('1d');
    const [points, setPoints] = useState<ChartPoint[]>([]);
    const [hasMore, setHasMore] = useState(false);
    const loadingOlderRef = useRef(false);
    const { get, processing } = useHttp({});
    const { get: getOlder } = useHttp({});

    const intervals = [
        { value: '1m', label: t('gold_history.interval_1min') },
        { value: '5m', label: t('gold_history.interval_5min') },
        { value: '15m', label: t('gold_history.interval_15min') },
        { value: '1h', label: t('gold_history.interval_1h') },
        { value: '1d', label: t('gold_history.interval_1day') },
    ];

    useEffect(() => {
        loadingOlderRef.current = false;
        void get(`/api/gold/history?interval=${interval}`, {
            onSuccess: (res) => {
                const payload = res as HistoryResponse;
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
                    const payload = res as HistoryResponse;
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
        <PublicLayout>
            <Head title={t('gold_history.head_title')} />

            <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
                    <div>
                        <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                            {t('gold_history.eyebrow')}
                        </span>
                        <h1 className="mt-1 text-3xl font-bold tracking-tight">
                            {t('gold_history.title')}
                        </h1>
                        {market && (
                            <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                                {t('gold_history.latest_rate')}{' '}
                                <strong
                                    dir="ltr"
                                    className="inline-block text-foreground"
                                >
                                    {formatUsd(market.price_usd_per_ounce)} / oz
                                </strong>
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-1 border border-border bg-card p-1">
                        {intervals.map((item) => (
                            <Button
                                key={item.value}
                                size="sm"
                                variant={
                                    interval === item.value
                                        ? 'default'
                                        : 'ghost'
                                }
                                onClick={() => setInterval(item.value)}
                                className="rounded-none"
                            >
                                {item.label}
                            </Button>
                        ))}
                    </div>
                </div>

                <div className="border border-border bg-card p-5">
                    {processing && points.length === 0 ? (
                        <div className="flex h-[420px] items-center justify-center text-sm text-muted-foreground">
                            {t('gold_history.loading')}
                        </div>
                    ) : (
                        <GoldPriceChart
                            points={points}
                            currency="USD"
                            height={420}
                            resetKey={interval}
                            hasMoreHistory={hasMore}
                            onLoadMoreHistory={loadMoreHistory}
                        />
                    )}
                </div>
            </section>
        </PublicLayout>
    );
}
