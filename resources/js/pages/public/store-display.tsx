import { Head, useHttp } from '@inertiajs/react';
import { Maximize2, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatDzd, formatUsd, ORIGIN_LABELS } from '@/lib/gold-math';

interface DisplayPrice {
    id: string;
    purity: string;
    origin: string;
    direction: string;
    current_price_dzd: string;
    updated_at: string | null;
}

interface DisplayProps {
    store: {
        id: string;
        name: string;
        slug: string;
        wilaya_code: string;
        wilaya_name: string | null;
        address: string | null;
        phone: string | null;
    };
    gold_prices: DisplayPrice[];
    market: {
        price_usd_per_ounce: string;
        quoted_at: string;
    } | null;
    refreshed_at: string;
}

export default function StoreDisplay(initialProps: DisplayProps) {
    const [prices, setPrices] = useState<DisplayPrice[]>(
        initialProps.gold_prices,
    );
    const [market, setMarket] = useState(initialProps.market);
    const [refreshedAt, setRefreshedAt] = useState(initialProps.refreshed_at);
    const [darkBoard, setDarkBoard] = useState(true);
    const [clock, setClock] = useState(() =>
        new Date().toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
        }),
    );

    const { get } = useHttp({});

    useEffect(() => {
        const clockTimer = window.setInterval(() => {
            setClock(
                new Date().toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit',
                }),
            );
        }, 15000);

        const refreshTimer = window.setInterval(() => {
            void get(`/stores/${initialProps.store.slug}/display`, {
                onSuccess: (res) => {
                    const payload = res as Partial<DisplayProps>;
                    if (payload.gold_prices) {
                        setPrices(payload.gold_prices);
                    }
                    if (payload.market !== undefined) {
                        setMarket(payload.market);
                    }
                    if (payload.refreshed_at) {
                        setRefreshedAt(payload.refreshed_at);
                    }
                },
            });
        }, 60000);

        return () => {
            window.clearInterval(clockTimer);
            window.clearInterval(refreshTimer);
        };
    }, [initialProps.store.slug]);

    function toggleFullscreen() {
        if (!document.fullscreenElement) {
            void document.documentElement.requestFullscreen();
        } else {
            void document.exitFullscreen();
        }
    }

    const sellPrices = prices.filter((p) => p.direction === 'sell');
    const buyPrices = prices.filter((p) => p.direction === 'buy');

    return (
        <div
            className={`flex min-h-screen flex-col justify-between p-6 sm:p-10 ${
                darkBoard
                    ? 'bg-[#18181B] text-[#FAF9F6]'
                    : 'bg-[#FAF9F6] text-[#18181B]'
            }`}
        >
            <Head
                title={`${initialProps.store.name} - Tableau des prix de l'or`}
            />

            {/* Header */}
            <header
                className={`flex flex-wrap items-center justify-between gap-4 border-b pb-6 ${
                    darkBoard ? 'border-white/15' : 'border-[#E7E5E0]'
                }`}
            >
                <div>
                    <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-[#B89545] uppercase">
                        <ShieldCheck className="size-4" />
                        Tarifs officiels du jour ·{' '}
                        {initialProps.store.wilaya_code} -{' '}
                        {initialProps.store.wilaya_name}
                    </div>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-5xl">
                        {initialProps.store.name}
                    </h1>
                </div>

                <div className="flex items-center gap-4">
                    <div className="text-right">
                        <div className="text-3xl font-bold tabular-nums sm:text-4xl">
                            {clock}
                        </div>
                        {market && (
                            <div className="text-xs text-[#B89545] tabular-nums">
                                XAU/USD :{' '}
                                {formatUsd(market.price_usd_per_ounce)}
                            </div>
                        )}
                    </div>

                    <div className="flex gap-1 print:hidden">
                        <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            onClick={() => setDarkBoard((v) => !v)}
                            className="rounded-none border-current/20 bg-transparent"
                            title="Changer le thème"
                        >
                            {darkBoard ? (
                                <Sun className="size-4" />
                            ) : (
                                <Moon className="size-4" />
                            )}
                        </Button>
                        <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            onClick={toggleFullscreen}
                            className="rounded-none border-current/20 bg-transparent"
                            title="Plein écran"
                        >
                            <Maximize2 className="size-4" />
                        </Button>
                    </div>
                </div>
            </header>

            {/* Main Price Boards */}
            <main className="my-8 grid flex-1 gap-8 lg:grid-cols-2">
                {/* Vente */}
                <section
                    className={`flex flex-col border ${
                        darkBoard
                            ? 'border-white/15 bg-white/[0.03]'
                            : 'border-[#E7E5E0] bg-white'
                    }`}
                >
                    <div className="flex items-center justify-between border-b border-[#B89545]/40 bg-[#B89545] px-6 py-4 text-white">
                        <h2 className="text-xl font-bold tracking-wider uppercase sm:text-2xl">
                            Vente (DZD / gramme)
                        </h2>
                        <span className="text-xs font-medium tracking-wider uppercase opacity-90">
                            Prix client
                        </span>
                    </div>
                    <div
                        className={`divide-y ${
                            darkBoard ? 'divide-white/10' : 'divide-[#E7E5E0]'
                        }`}
                    >
                        {sellPrices.length === 0 ? (
                            <div className="p-10 text-center text-sm opacity-60">
                                Aucun tarif de vente publié.
                            </div>
                        ) : (
                            sellPrices.map((row) => (
                                <div
                                    key={row.id}
                                    className="flex items-center justify-between px-6 py-5"
                                >
                                    <div className="flex items-center gap-4">
                                        <span className="inline-flex min-w-16 items-center justify-center border border-[#B89545] px-3 py-1.5 text-lg font-bold tracking-wider text-[#B89545] uppercase">
                                            {row.purity}
                                        </span>
                                        <span className="text-lg font-medium sm:text-xl">
                                            {ORIGIN_LABELS[row.origin] ??
                                                row.origin}
                                        </span>
                                    </div>
                                    <div className="text-2xl font-bold tabular-nums sm:text-4xl">
                                        {formatDzd(row.current_price_dzd)}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                {/* Achat / Reprise */}
                <section
                    className={`flex flex-col border ${
                        darkBoard
                            ? 'border-white/15 bg-white/[0.03]'
                            : 'border-[#E7E5E0] bg-white'
                    }`}
                >
                    <div
                        className={`flex items-center justify-between border-b px-6 py-4 ${
                            darkBoard
                                ? 'border-white/15 bg-white/10'
                                : 'border-[#E7E5E0] bg-[#18181B] text-white'
                        }`}
                    >
                        <h2 className="text-xl font-bold tracking-wider uppercase sm:text-2xl">
                            Achat / Reprise (DZD / g)
                        </h2>
                        <span className="text-xs font-medium tracking-wider uppercase opacity-80">
                            Rachat or
                        </span>
                    </div>
                    <div
                        className={`divide-y ${
                            darkBoard ? 'divide-white/10' : 'divide-[#E7E5E0]'
                        }`}
                    >
                        {buyPrices.length === 0 ? (
                            <div className="p-10 text-center text-sm opacity-60">
                                Aucun tarif de reprise publié.
                            </div>
                        ) : (
                            buyPrices.map((row) => (
                                <div
                                    key={row.id}
                                    className="flex items-center justify-between px-6 py-5"
                                >
                                    <div className="flex items-center gap-4">
                                        <span className="inline-flex min-w-16 items-center justify-center border border-current/30 px-3 py-1.5 text-lg font-bold tracking-wider uppercase">
                                            {row.purity}
                                        </span>
                                        <span className="text-lg font-medium sm:text-xl">
                                            {ORIGIN_LABELS[row.origin] ??
                                                row.origin}
                                        </span>
                                    </div>
                                    <div className="text-2xl font-bold tabular-nums sm:text-4xl">
                                        {formatDzd(row.current_price_dzd)}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer
                className={`flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs opacity-70 ${
                    darkBoard ? 'border-white/15' : 'border-[#E7E5E0]'
                }`}
            >
                <div>
                    {initialProps.store.address ??
                        initialProps.store.wilaya_name}
                    {initialProps.store.phone
                        ? ` · Tél : ${initialProps.store.phone}`
                        : ''}
                </div>
                <div className="tabular-nums">
                    Actualisé à{' '}
                    {new Date(refreshedAt).toLocaleTimeString('fr-FR')} ·
                    Propulsé par Si3ri
                </div>
            </footer>
        </div>
    );
}
