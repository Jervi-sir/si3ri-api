import { Head, useHttp } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import GoldPriceChart, { type ChartPoint } from '@/components/gold-price-chart';
import { Button } from '@/components/ui/button';
import PublicLayout from '@/layouts/PublicLayout';
import { formatUsd } from '@/lib/gold-math';

const INTERVALS = [
    { value: '1m', label: '1 min' },
    { value: '5m', label: '5 min' },
    { value: '15m', label: '15 min' },
    { value: '1h', label: '1 heure' },
    { value: '1d', label: '1 jour' },
];

export default function GoldHistory({
    market,
}: {
    market: { price_usd_per_ounce: string; quoted_at: string } | null;
}) {
    const [interval, setInterval] = useState('1h');
    const [points, setPoints] = useState<ChartPoint[]>([]);
    const { get, processing } = useHttp({});

    useEffect(() => {
        void get(`/api/gold/history?interval=${interval}`, {
            onSuccess: (res) => {
                const payload = res as { points?: ChartPoint[] };
                setPoints(payload.points ?? []);
            },
        });
    }, [interval]);

    return (
        <PublicLayout>
            <Head title="Historique du cours de l'or (XAU/USD) - Si3ri" />

            <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
                    <div>
                        <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                            Graphique XAU/USD
                        </span>
                        <h1 className="mt-1 text-3xl font-bold tracking-tight">
                            Historique du cours de l&apos;or
                        </h1>
                        {market && (
                            <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                                Dernier cours :{' '}
                                <strong className="text-foreground">
                                    {formatUsd(market.price_usd_per_ounce)} / oz
                                </strong>
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-1 border border-border bg-card p-1">
                        {INTERVALS.map((item) => (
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
                            Chargement de l&apos;historique…
                        </div>
                    ) : (
                        <GoldPriceChart
                            points={points}
                            currency="USD"
                            height={420}
                        />
                    )}
                </div>
            </section>
        </PublicLayout>
    );
}
