import { ExternalLink, Maximize2, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    formatDzd,
    formatUsd,
    ORIGIN_LABELS,
    PURITY_KARATS,
    type GoldPurity,
} from '@/lib/gold-math';

const ORIGIN_ORDER = Object.keys(ORIGIN_LABELS);

function groupAndSortPrices(rows: DisplayBoardPrice[]) {
    const groups = new Map<string, DisplayBoardPrice[]>();

    for (const row of rows) {
        const list = groups.get(row.origin) ?? [];
        list.push(row);
        groups.set(row.origin, list);
    }

    return Array.from(groups.entries())
        .sort(([a], [b]) => {
            const ia = ORIGIN_ORDER.indexOf(a);
            const ib = ORIGIN_ORDER.indexOf(b);
            if (ia === -1 && ib === -1) return a.localeCompare(b);
            if (ia === -1) return 1;
            if (ib === -1) return -1;
            return ia - ib;
        })
        .map(([origin, items]) => ({
            origin,
            label: ORIGIN_LABELS[origin] ?? origin,
            items: [...items].sort((a, b) => {
                const ka = PURITY_KARATS[a.purity as GoldPurity] ?? 0;
                const kb = PURITY_KARATS[b.purity as GoldPurity] ?? 0;
                return kb - ka;
            }),
        }));
}

export interface DisplayBoardPrice {
    id: string;
    purity: string;
    origin: string;
    direction: string;
    current_price_dzd: string;
}

export interface DisplayBoardStore {
    name: string;
    slug: string;
    wilaya_code?: string | null;
    wilaya_name?: string | null;
    address?: string | null;
    phone?: string | null;
}

export default function StoreDisplayBoard({
    store,
    prices,
    market,
    refreshedAt,
    compact = false,
    onToggleFullscreen,
    openFullScreenUrl,
}: {
    store: DisplayBoardStore;
    prices: DisplayBoardPrice[];
    market: {
        price_usd_per_ounce: string;
        quoted_at?: string;
    } | null;
    refreshedAt?: string;
    compact?: boolean;
    onToggleFullscreen?: () => void;
    openFullScreenUrl?: string;
}) {
    const [darkBoard, setDarkBoard] = useState(true);
    const [clock, setClock] = useState<string>('');

    useEffect(() => {
        const updateClock = () => {
            setClock(
                new Date().toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit',
                }),
            );
        };
        updateClock();
        const timer = window.setInterval(updateClock, 15000);
        return () => window.clearInterval(timer);
    }, []);

    const sellGroups = useMemo(
        () => groupAndSortPrices(prices.filter((p) => p.direction === 'sell')),
        [prices],
    );
    const buyGroups = useMemo(
        () => groupAndSortPrices(prices.filter((p) => p.direction === 'buy')),
        [prices],
    );

    return (
        <div
            className={`flex flex-col justify-between ${
                compact
                    ? 'border border-border p-5 sm:p-6'
                    : 'min-h-screen p-6 sm:p-10'
            } ${
                darkBoard
                    ? 'bg-[#18181B] text-[#FAF9F6]'
                    : 'bg-[#FAF9F6] text-[#18181B]'
            }`}
        >
            {/* Header */}
            <header
                className={`flex flex-wrap items-center justify-between gap-4 border-b ${
                    compact ? 'pb-4' : 'pb-6'
                } ${darkBoard ? 'border-white/15' : 'border-[#E7E5E0]'}`}
            >
                <div>
                    <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-[#B89545] uppercase">
                        <ShieldCheck className="size-4" />
                        Tarifs officiels du jour
                        {store.wilaya_code && store.wilaya_name
                            ? ` · ${store.wilaya_code} - ${store.wilaya_name}`
                            : ''}
                    </div>
                    <div
                        className={`mt-1 font-bold tracking-tight ${
                            compact
                                ? 'text-xl sm:text-2xl'
                                : 'text-3xl sm:text-5xl'
                        }`}
                    >
                        {store.name}
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="text-right">
                        <div
                            className={`font-bold tabular-nums ${
                                compact
                                    ? 'text-xl sm:text-2xl'
                                    : 'text-3xl sm:text-4xl'
                            }`}
                        >
                            {clock || '--:--'}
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
                            title="Changer le thème du tableau"
                        >
                            {darkBoard ? (
                                <Sun className="size-4" />
                            ) : (
                                <Moon className="size-4" />
                            )}
                        </Button>
                        {onToggleFullscreen && (
                            <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                onClick={onToggleFullscreen}
                                className="rounded-none border-current/20 bg-transparent"
                                title="Plein écran"
                            >
                                <Maximize2 className="size-4" />
                            </Button>
                        )}
                        {openFullScreenUrl && (
                            <Button
                                size="icon"
                                variant="outline"
                                asChild
                                className="rounded-none border-current/20 bg-transparent"
                                title="Ouvrir l'écran vitrine en plein écran"
                            >
                                <a
                                    href={openFullScreenUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <ExternalLink className="size-4" />
                                </a>
                            </Button>
                        )}
                    </div>
                </div>
            </header>

            {/* Main Price Boards */}
            <div
                className={`grid flex-1 lg:grid-cols-2 ${
                    compact ? 'my-5 gap-5' : 'my-8 gap-8'
                }`}
            >
                {/* Vente */}
                <section
                    className={`flex flex-col border ${
                        darkBoard
                            ? 'border-white/15 bg-white/[0.03]'
                            : 'border-[#E7E5E0] bg-white'
                    }`}
                >
                    <div
                        className={`flex items-center justify-between border-b border-[#B89545]/40 bg-[#B89545] text-white ${
                            compact ? 'px-4 py-3' : 'px-6 py-4'
                        }`}
                    >
                        <h3
                            className={`font-bold tracking-wider uppercase ${
                                compact
                                    ? 'text-sm sm:text-base'
                                    : 'text-xl sm:text-2xl'
                            }`}
                        >
                            Vente (DZD / gramme)
                        </h3>
                        <span className="text-[11px] font-medium tracking-wider uppercase opacity-90">
                            Prix client
                        </span>
                    </div>
                    <div
                        className={`divide-y ${
                            darkBoard ? 'divide-white/10' : 'divide-[#E7E5E0]'
                        }`}
                    >
                        {sellGroups.length === 0 ? (
                            <div
                                className={`text-center text-xs opacity-60 ${
                                    compact ? 'p-6' : 'p-10 text-sm'
                                }`}
                            >
                                Aucun tarif de vente publié.
                            </div>
                        ) : (
                            sellGroups.map((group) => (
                                <div key={group.origin}>
                                    <div
                                        className={`text-[11px] font-bold tracking-widest uppercase ${
                                            compact
                                                ? 'px-4 py-2'
                                                : 'px-6 py-2.5 text-xs'
                                        } ${
                                            darkBoard
                                                ? 'bg-white/[0.06] text-[#B89545]'
                                                : 'bg-[#F3F1EC] text-[#8A6D2F]'
                                        }`}
                                    >
                                        Or {group.label}
                                    </div>
                                    <div
                                        className={`divide-y ${
                                            darkBoard
                                                ? 'divide-white/10'
                                                : 'divide-[#E7E5E0]'
                                        }`}
                                    >
                                        {group.items.map((row) => (
                                            <div
                                                key={row.id}
                                                className={`flex items-center justify-between ${
                                                    compact
                                                        ? 'px-4 py-2.5'
                                                        : 'px-6 py-4'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <span
                                                        className={`inline-flex items-center justify-center border border-[#B89545] font-bold tracking-wider text-[#B89545] uppercase ${
                                                            compact
                                                                ? 'min-w-12 px-2 py-0.5 text-xs'
                                                                : 'min-w-16 px-3 py-1.5 text-lg'
                                                        }`}
                                                    >
                                                        {row.purity}
                                                    </span>
                                                    <span
                                                        className={`opacity-75 ${
                                                            compact
                                                                ? 'text-xs'
                                                                : 'text-base'
                                                        }`}
                                                    >
                                                        {group.label}
                                                    </span>
                                                </div>
                                                <div
                                                    className={`font-bold tabular-nums ${
                                                        compact
                                                            ? 'text-lg sm:text-xl'
                                                            : 'text-2xl sm:text-4xl'
                                                    }`}
                                                >
                                                    {formatDzd(
                                                        row.current_price_dzd,
                                                    )}
                                                </div>
                                            </div>
                                        ))}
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
                        className={`flex items-center justify-between border-b ${
                            compact ? 'px-4 py-3' : 'px-6 py-4'
                        } ${
                            darkBoard
                                ? 'border-white/15 bg-white/10'
                                : 'border-[#E7E5E0] bg-[#18181B] text-white'
                        }`}
                    >
                        <h3
                            className={`font-bold tracking-wider uppercase ${
                                compact
                                    ? 'text-sm sm:text-base'
                                    : 'text-xl sm:text-2xl'
                            }`}
                        >
                            Achat / Reprise (DZD / g)
                        </h3>
                        <span className="text-[11px] font-medium tracking-wider uppercase opacity-80">
                            Rachat or
                        </span>
                    </div>
                    <div
                        className={`divide-y ${
                            darkBoard ? 'divide-white/10' : 'divide-[#E7E5E0]'
                        }`}
                    >
                        {buyGroups.length === 0 ? (
                            <div
                                className={`text-center text-xs opacity-60 ${
                                    compact ? 'p-6' : 'p-10 text-sm'
                                }`}
                            >
                                Aucun tarif de reprise publié.
                            </div>
                        ) : (
                            buyGroups.map((group) => (
                                <div key={group.origin}>
                                    <div
                                        className={`text-[11px] font-bold tracking-widest uppercase ${
                                            compact
                                                ? 'px-4 py-2'
                                                : 'px-6 py-2.5 text-xs'
                                        } ${
                                            darkBoard
                                                ? 'bg-white/[0.06] text-white/80'
                                                : 'bg-[#F3F1EC] text-[#18181B]/80'
                                        }`}
                                    >
                                        Or {group.label}
                                    </div>
                                    <div
                                        className={`divide-y ${
                                            darkBoard
                                                ? 'divide-white/10'
                                                : 'divide-[#E7E5E0]'
                                        }`}
                                    >
                                        {group.items.map((row) => (
                                            <div
                                                key={row.id}
                                                className={`flex items-center justify-between ${
                                                    compact
                                                        ? 'px-4 py-2.5'
                                                        : 'px-6 py-4'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <span
                                                        className={`inline-flex items-center justify-center border border-current/30 font-bold tracking-wider uppercase ${
                                                            compact
                                                                ? 'min-w-12 px-2 py-0.5 text-xs'
                                                                : 'min-w-16 px-3 py-1.5 text-lg'
                                                        }`}
                                                    >
                                                        {row.purity}
                                                    </span>
                                                    <span
                                                        className={`opacity-75 ${
                                                            compact
                                                                ? 'text-xs'
                                                                : 'text-base'
                                                        }`}
                                                    >
                                                        {group.label}
                                                    </span>
                                                </div>
                                                <div
                                                    className={`font-bold tabular-nums ${
                                                        compact
                                                            ? 'text-lg sm:text-xl'
                                                            : 'text-2xl sm:text-4xl'
                                                    }`}
                                                >
                                                    {formatDzd(
                                                        row.current_price_dzd,
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </div>

            {/* Footer */}
            <footer
                className={`flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs opacity-70 ${
                    darkBoard ? 'border-white/15' : 'border-[#E7E5E0]'
                }`}
            >
                <div>
                    {store.address ?? store.wilaya_name ?? store.name}
                    {store.phone ? ` · Tél : ${store.phone}` : ''}
                </div>
                <div className="tabular-nums">
                    {refreshedAt
                        ? `Actualisé à ${new Date(refreshedAt).toLocaleTimeString('fr-FR')} · `
                        : 'Aperçu en direct · '}
                    Propulsé par Si3ri
                </div>
            </footer>
        </div>
    );
}
