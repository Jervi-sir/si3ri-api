import { Head, Link, useHttp } from '@inertiajs/react';
import { ArrowRight, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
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

const INTERVALS = [
    { value: '5m', label: '5 min' },
    { value: '15m', label: '15 min' },
    { value: '1h', label: '1 heure' },
    { value: '1d', label: '1 jour' },
];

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
    const [market, setMarket] = useState<MarketData | null>(initialMarket);
    const [interval, setInterval] = useState('1h');
    const [points, setPoints] = useState<ChartPoint[]>([]);
    const { get, processing } = useHttp({});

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
        void get(`/api/gold/history?interval=${interval}`, {
            onSuccess: (res) => {
                const payload = res as { points?: ChartPoint[] };
                setPoints(payload.points ?? []);
            },
        });
    }, [interval]);

    return (
        <JewelerLayout store={store} title="Marché mondial de l'or (XAU/USD)">
            <Head title={`Marché XAU/USD - ${store.name}`} />

            {/* Top Spot Summary */}
            <div className="mb-8 grid gap-4 md:grid-cols-3">
                <div className="border border-border bg-card p-6 md:col-span-2">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            Cours spot XAU/USD (Cron 5 min)
                        </span>
                        {market?.is_stale ? (
                            <Badge
                                variant="destructive"
                                className="rounded-none"
                            >
                                Données différées
                            </Badge>
                        ) : (
                            <Badge className="rounded-none bg-[#15803D] text-white">
                                En direct
                            </Badge>
                        )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
                        <div className="text-3xl font-bold tabular-nums sm:text-4xl">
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
                            Actualiser
                        </Button>
                    </div>
                    <div className="mt-2 text-xs text-muted-foreground">
                        {market
                            ? `Dernière cotation : ${new Date(market.quoted_at).toLocaleString('fr-FR')}`
                            : 'Aucune cotation enregistrée.'}
                    </div>
                </div>

                <div className="flex flex-col justify-between border border-border bg-card p-6">
                    <div>
                        <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            Votre taux USD/DZD privé
                        </span>
                        <div className="mt-2 text-2xl font-bold tabular-nums">
                            {store.usd_dzd_rate
                                ? `${Number(store.usd_dzd_rate).toFixed(2)} DA`
                                : 'Non défini'}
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
                            Gérer mes tarifs
                            <ArrowRight data-icon="inline-end" />
                        </Link>
                    </Button>
                </div>
            </div>

            {/* Chart with Delta, High/Low, Crosshair & Candlesticks */}
            <div className="mb-8 border border-border bg-card p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-sm font-bold">
                        Évolution XAU/USD enregistrée
                    </h2>
                    <div className="flex flex-wrap gap-1 border border-border bg-background p-1">
                        {INTERVALS.map((item) => (
                            <Button
                                key={item.value}
                                type="button"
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
                <GoldPriceChart points={points} currency="USD" height={340} />
            </div>

            {/* Karats Table (USD/g + Store Base DZD/g) */}
            <div className="border border-border bg-card">
                <div className="border-b border-border px-5 py-3">
                    <h2 className="text-sm font-bold">
                        Équivalent par carat (Marché mondial vs votre taux
                        USD/DZD)
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        Base brute avant vos marges (% ou DZD) configurées dans
                        Tarifs Or.
                    </p>
                </div>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Carat</TableHead>
                            <TableHead>Pureté</TableHead>
                            <TableHead className="text-right">
                                Marché (USD / g)
                            </TableHead>
                            <TableHead className="text-right">
                                Base boutique (DZD / g)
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
                                        {PURITY_LABELS[purity]}
                                    </TableCell>
                                    <TableCell className="text-muted-foreground tabular-nums">
                                        {(
                                            (PURITY_KARATS[purity] / 24) *
                                            100
                                        ).toFixed(2)}{' '}
                                        %
                                    </TableCell>
                                    <TableCell className="text-right font-medium tabular-nums">
                                        {usdGram ? formatUsd(usdGram, 4) : '-'}
                                    </TableCell>
                                    <TableCell className="text-right font-bold tabular-nums">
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
                        Historique des cotations XAU/USD ({snapshots.total})
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        Relevés automatiques du cours mondial utilisés pour vos
                        calculs automatiques.
                    </p>
                </div>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date de cotation</TableHead>
                            <TableHead>Source</TableHead>
                            <TableHead className="text-right">
                                Cours (USD / oz)
                            </TableHead>
                            <TableHead className="text-right">
                                24k (USD / g)
                            </TableHead>
                            <TableHead className="text-right">
                                18k (USD / g)
                            </TableHead>
                            <TableHead className="text-right">
                                Base 18k (DZD / g)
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
                                    Aucune cotation enregistrée.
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
                                            ).toLocaleString('fr-FR')}
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant="outline"
                                                className="rounded-none uppercase"
                                            >
                                                {snap.source}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right font-semibold tabular-nums">
                                            {formatUsd(
                                                snap.price_usd_per_ounce,
                                                2,
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right text-muted-foreground tabular-nums">
                                            {formatUsd(
                                                snap.usd_per_gram_24k,
                                                4,
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right text-muted-foreground tabular-nums">
                                            {formatUsd(
                                                snap.usd_per_gram_18k,
                                                4,
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right font-bold tabular-nums">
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
                            Affichage {snapshots.from ?? 0}–{snapshots.to ?? 0}{' '}
                            sur {snapshots.total} cotation
                            {snapshots.total > 1 ? 's' : ''}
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
                                            <ChevronLeft className="size-4" />
                                            Précédent
                                        </Link>
                                    </Button>
                                ) : (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled
                                        className="rounded-none"
                                    >
                                        <ChevronLeft className="size-4" />
                                        Précédent
                                    </Button>
                                )}

                                <span className="px-2 font-medium text-foreground tabular-nums">
                                    Page {snapshots.current_page} /{' '}
                                    {snapshots.last_page}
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
                                            Suivant
                                            <ChevronRight className="size-4" />
                                        </Link>
                                    </Button>
                                ) : (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled
                                        className="rounded-none"
                                    >
                                        Suivant
                                        <ChevronRight className="size-4" />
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
