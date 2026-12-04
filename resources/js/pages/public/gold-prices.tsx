import { Head, Link, useHttp } from '@inertiajs/react';
import Decimal from 'decimal.js';
import { Calculator, ExternalLink, MapPin, ShieldCheck, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
    DIRECTION_LABELS,
    formatDzd,
    formatUsd,
    ORIGIN_LABELS,
    PURITY_LABELS,
    usdPerGramForPurity,
    weightBasedProductPriceDzd,
    type GoldPurity,
} from '@/lib/gold-math';
import { WILAYAS } from '@/lib/wilayas';

interface ComparatorItem {
    id: string;
    purity: string;
    origin: string;
    direction: string;
    pricing_mode: string;
    current_price_dzd: string;
    updated_at: string | null;
    store: {
        id: string;
        name: string;
        slug: string;
        wilaya_code: string;
        wilaya_name: string | null;
        phone: string | null;
        address: string | null;
    };
}

export default function GoldPricesComparator({
    market,
    show_calculator = false,
    initial_filters,
}: {
    market: { price_usd_per_ounce: string } | null;
    show_calculator?: boolean;
    initial_filters: {
        wilaya_code: string;
        purity: string;
        origin: string;
        direction: string;
    };
}) {
    // Comparator state
    const [wilayaCode, setWilayaCode] = useState(
        initial_filters.wilaya_code || '',
    );
    const [purity, setPurity] = useState(initial_filters.purity || '18k');
    const [origin, setOrigin] = useState(initial_filters.origin || '');
    const [direction, setDirection] = useState(
        initial_filters.direction || 'sell',
    );
    const [sort, setSort] = useState('price_asc');
    const [items, setItems] = useState<ComparatorItem[]>([]);

    // Calculator state
    const [showCalculator, setShowCalculator] = useState(show_calculator);
    const [calcMode, setCalcMode] = useState<'spot' | 'store'>('spot');
    const [selectedStoreQuote, setSelectedStoreQuote] = useState<{
        storeName: string;
        priceDzd: string;
        purity: string;
    } | null>(null);
    const [weightGrams, setWeightGrams] = useState('10');
    const [calcPurity, setCalcPurity] = useState<GoldPurity>('18k');
    const [usdDzdRate, setUsdDzdRate] = useState('245');
    const [customDzdPerGram, setCustomDzdPerGram] = useState('16500');
    const [craftsmanshipFee, setCraftsmanshipFee] = useState('0');

    const { get, processing } = useHttp({});

    useEffect(() => {
        const params = new URLSearchParams();
        if (wilayaCode) params.set('wilaya_code', wilayaCode);
        if (purity) params.set('purity', purity);
        if (origin) params.set('origin', origin);
        if (direction) params.set('direction', direction);
        params.set('sort', sort);

        void get(`/api/gold/prices?${params.toString()}`, {
            onSuccess: (res) => {
                const payload = res as { items?: ComparatorItem[] };
                setItems(payload.items ?? []);
            },
        });
    }, [wilayaCode, purity, origin, direction, sort]);

    const calculation = useMemo(() => {
        try {
            if (calcMode === 'store') {
                const totalDzd = weightBasedProductPriceDzd(
                    weightGrams || '0',
                    customDzdPerGram || '0',
                    craftsmanshipFee || '0',
                );
                return {
                    usdGram: null,
                    totalUsd: null,
                    dzdPerGram: customDzdPerGram || '0',
                    totalDzd,
                };
            }

            if (!market?.price_usd_per_ounce) {
                return null;
            }

            const usdGram = usdPerGramForPurity(
                market.price_usd_per_ounce,
                calcPurity,
            );
            const totalUsd = new Decimal(usdGram)
                .mul(weightGrams || '0')
                .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
                .toFixed(2);
            const dzdPerGram = new Decimal(usdGram)
                .mul(usdDzdRate || '0')
                .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
                .toFixed(2);
            const totalDzd = weightBasedProductPriceDzd(
                weightGrams || '0',
                dzdPerGram,
                craftsmanshipFee || '0',
            );

            return { usdGram, totalUsd, dzdPerGram, totalDzd };
        } catch {
            return null;
        }
    }, [
        calcMode,
        calcPurity,
        craftsmanshipFee,
        customDzdPerGram,
        market,
        usdDzdRate,
        weightGrams,
    ]);

    function applyRowToCalculator(row: ComparatorItem) {
        setCalcMode('store');
        setCustomDzdPerGram(row.current_price_dzd);
        if (row.purity in PURITY_LABELS) {
            setCalcPurity(row.purity as GoldPurity);
        }
        setSelectedStoreQuote({
            storeName: row.store.name,
            priceDzd: row.current_price_dzd,
            purity: row.purity,
        });
        setShowCalculator(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    return (
        <PublicLayout>
            <Head title="Comparateur & Calculateur d'or en Algérie - Si3ri" />

            <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
                    <div>
                        <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                            Comparateur & Calculateur (DZD)
                        </span>
                        <h1 className="mt-1 text-3xl font-bold tracking-tight">
                            Tarifs des bijoutiers & calculateur de valeur
                        </h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Comparez les tarifs d&apos;achat et de vente par
                            wilaya ou estimez la valeur exacte d&apos;un poids
                            en grammes.
                        </p>
                    </div>

                    <Button
                        type="button"
                        variant={showCalculator ? 'outline' : 'default'}
                        onClick={() => setShowCalculator((prev) => !prev)}
                        className={
                            showCalculator
                                ? 'rounded-none'
                                : 'rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]'
                        }
                    >
                        {showCalculator ? (
                            <>
                                <X data-icon="inline-start" />
                                Masquer le calculateur
                            </>
                        ) : (
                            <>
                                <Calculator data-icon="inline-start" />
                                Ouvrir le calculateur
                            </>
                        )}
                    </Button>
                </div>

                {/* Integrated Gold Value Calculator */}
                {showCalculator && (
                    <div className="mb-8 border border-border bg-card">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                            <div>
                                <h2 className="text-base font-bold">
                                    Calculateur de valeur d&apos;or (Décimal
                                    exact)
                                </h2>
                                {selectedStoreQuote && calcMode === 'store' && (
                                    <p className="mt-0.5 text-xs text-primary">
                                        Tarif appliqué :{' '}
                                        <strong>
                                            {selectedStoreQuote.storeName}
                                        </strong>{' '}
                                        (
                                        {selectedStoreQuote.purity.toUpperCase()}{' '}
                                        ·{' '}
                                        {formatDzd(selectedStoreQuote.priceDzd)}
                                        /g)
                                    </p>
                                )}
                            </div>
                            <div className="inline-flex border border-border bg-background p-0.5">
                                <button
                                    type="button"
                                    onClick={() => setCalcMode('spot')}
                                    className={`px-3 py-1.5 text-xs font-semibold ${
                                        calcMode === 'spot'
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Cours XAU/USD
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCalcMode('store')}
                                    className={`px-3 py-1.5 text-xs font-semibold ${
                                        calcMode === 'store'
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Tarif DZD/g
                                </button>
                            </div>
                        </div>

                        <div className="grid lg:grid-cols-2">
                            <div className="grid gap-4 p-6 sm:grid-cols-2">
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="weight">
                                        Poids (en grammes)
                                    </Label>
                                    <Input
                                        id="weight"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={weightGrams}
                                        onChange={(e) =>
                                            setWeightGrams(e.target.value)
                                        }
                                        className="rounded-none tabular-nums"
                                    />
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="calc_purity">
                                        Titre / Carat
                                    </Label>
                                    <select
                                        id="calc_purity"
                                        value={calcPurity}
                                        onChange={(e) =>
                                            setCalcPurity(
                                                e.target.value as GoldPurity,
                                            )
                                        }
                                        disabled={calcMode === 'store'}
                                        className="h-9 border border-input bg-card px-3 text-sm disabled:opacity-60"
                                    >
                                        {(
                                            Object.keys(
                                                PURITY_LABELS,
                                            ) as GoldPurity[]
                                        ).map((p) => (
                                            <option key={p} value={p}>
                                                {PURITY_LABELS[p]}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {calcMode === 'spot' ? (
                                    <div className="flex flex-col gap-1.5">
                                        <Label htmlFor="rate">
                                            Taux estimé (1 USD en DZD)
                                        </Label>
                                        <Input
                                            id="rate"
                                            type="number"
                                            step="0.5"
                                            min="1"
                                            value={usdDzdRate}
                                            onChange={(e) =>
                                                setUsdDzdRate(e.target.value)
                                            }
                                            className="rounded-none tabular-nums"
                                        />
                                    </div>
                                ) : (
                                    <div className="flex flex-col gap-1.5">
                                        <Label htmlFor="custom_dzd">
                                            Prix au gramme (DZD / g)
                                        </Label>
                                        <Input
                                            id="custom_dzd"
                                            type="number"
                                            step="50"
                                            min="0"
                                            value={customDzdPerGram}
                                            onChange={(e) => {
                                                setCustomDzdPerGram(
                                                    e.target.value,
                                                );
                                                setSelectedStoreQuote(null);
                                            }}
                                            className="rounded-none tabular-nums"
                                        />
                                    </div>
                                )}

                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="fee">
                                        Frais de façon / main-d&apos;œuvre (DZD)
                                    </Label>
                                    <Input
                                        id="fee"
                                        type="number"
                                        step="100"
                                        min="0"
                                        value={craftsmanshipFee}
                                        onChange={(e) =>
                                            setCraftsmanshipFee(e.target.value)
                                        }
                                        className="rounded-none tabular-nums"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col justify-between bg-[#18181B] p-6 text-[#FAF9F6]">
                                <div>
                                    <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                                        Estimation calculée
                                    </span>
                                    <div className="mt-2 text-3xl font-bold tabular-nums sm:text-4xl">
                                        {calculation
                                            ? formatDzd(calculation.totalDzd)
                                            : '-'}
                                    </div>
                                    <p className="mt-1 text-xs text-[#FAF9F6]/70">
                                        {calcMode === 'store'
                                            ? 'Calcul basé sur le tarif DZD/g saisi ou sélectionné, frais de façon inclus.'
                                            : 'Estimation indicative à partir du cours mondial XAU/USD, frais de façon inclus.'}
                                    </p>
                                </div>

                                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#FAF9F6]/15 pt-4 text-xs sm:grid-cols-3">
                                    <div>
                                        <div className="text-[#FAF9F6]/60">
                                            Prix au gramme
                                        </div>
                                        <div className="mt-0.5 font-semibold tabular-nums">
                                            {calculation
                                                ? formatDzd(
                                                      calculation.dzdPerGram,
                                                  )
                                                : '-'}
                                        </div>
                                    </div>
                                    {calcMode === 'spot' && (
                                        <>
                                            <div>
                                                <div className="text-[#FAF9F6]/60">
                                                    Spot XAU/USD
                                                </div>
                                                <div className="mt-0.5 font-semibold tabular-nums">
                                                    {market
                                                        ? formatUsd(
                                                              market.price_usd_per_ounce,
                                                          )
                                                        : '-'}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-[#FAF9F6]/60">
                                                    Valeur métal (USD)
                                                </div>
                                                <div className="mt-0.5 font-semibold tabular-nums">
                                                    {calculation?.totalUsd
                                                        ? formatUsd(
                                                              calculation.totalUsd,
                                                              2,
                                                          )
                                                        : '-'}
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Filters Bar */}
                <div className="mb-6 grid gap-3 border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-muted-foreground">
                            Direction
                        </label>
                        <div className="grid grid-cols-2 border border-border">
                            {(['sell', 'buy'] as const).map((dir) => (
                                <button
                                    key={dir}
                                    type="button"
                                    onClick={() => setDirection(dir)}
                                    className={`px-3 py-2 text-xs font-semibold uppercase transition-colors ${
                                        direction === dir
                                            ? 'bg-foreground text-background'
                                            : 'bg-card text-foreground hover:bg-secondary'
                                    }`}
                                >
                                    {dir === 'sell' ? 'Vente' : 'Achat'}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-muted-foreground">
                            Wilaya
                        </label>
                        <select
                            value={wilayaCode}
                            onChange={(e) => setWilayaCode(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="">Toutes les wilayas</option>
                            {WILAYAS.map((w) => (
                                <option key={w.code} value={w.code}>
                                    {w.code} - {w.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-muted-foreground">
                            Carat
                        </label>
                        <select
                            value={purity}
                            onChange={(e) => setPurity(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="">Tous les carats</option>
                            {(Object.keys(PURITY_LABELS) as GoldPurity[]).map(
                                (p) => (
                                    <option key={p} value={p}>
                                        {PURITY_LABELS[p]}
                                    </option>
                                ),
                            )}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-muted-foreground">
                            Origine
                        </label>
                        <select
                            value={origin}
                            onChange={(e) => setOrigin(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="">Toutes origines</option>
                            {Object.entries(ORIGIN_LABELS).map(
                                ([key, label]) => (
                                    <option key={key} value={key}>
                                        {label}
                                    </option>
                                ),
                            )}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-muted-foreground">
                            Trier par
                        </label>
                        <select
                            value={sort}
                            onChange={(e) => setSort(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="price_asc">Prix croissant</option>
                            <option value="price_desc">Prix décroissant</option>
                            <option value="updated_desc">
                                Mis à jour récemment
                            </option>
                        </select>
                    </div>
                </div>

                {/* Results Table */}
                <div className="border border-border bg-card">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Bijouterie</TableHead>
                                <TableHead>Wilaya</TableHead>
                                <TableHead>Carat / Origine</TableHead>
                                <TableHead>Opération</TableHead>
                                <TableHead className="text-right">
                                    Tarif (DZD / g)
                                </TableHead>
                                <TableHead className="text-right">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {processing && items.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="py-12 text-center text-muted-foreground"
                                    >
                                        Recherche des tarifs…
                                    </TableCell>
                                </TableRow>
                            ) : items.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="py-12 text-center text-muted-foreground"
                                    >
                                        Aucun tarif trouvé pour ces critères.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                items.map((row) => (
                                    <TableRow key={row.id}>
                                        <TableCell className="font-semibold">
                                            <Link
                                                href={`/stores/${row.store.slug}`}
                                                className="inline-flex items-center gap-1.5 hover:text-primary"
                                            >
                                                <ShieldCheck className="size-4 text-primary" />
                                                {row.store.name}
                                            </Link>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            <span className="inline-flex items-center gap-1">
                                                <MapPin className="size-3.5" />
                                                {row.store.wilaya_code} -{' '}
                                                {row.store.wilaya_name}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Badge
                                                    variant="secondary"
                                                    className="rounded-none uppercase"
                                                >
                                                    {row.purity}
                                                </Badge>
                                                <span className="text-xs text-muted-foreground">
                                                    {ORIGIN_LABELS[
                                                        row.origin
                                                    ] ?? row.origin}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {DIRECTION_LABELS[row.direction] ??
                                                row.direction}
                                        </TableCell>
                                        <TableCell className="text-right text-base font-bold tabular-nums">
                                            {formatDzd(row.current_price_dzd)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="inline-flex items-center justify-end gap-1.5">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        applyRowToCalculator(
                                                            row,
                                                        )
                                                    }
                                                    className="rounded-none"
                                                    title="Calculer avec ce tarif"
                                                >
                                                    <Calculator className="size-3.5" />
                                                    Calculer
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    asChild
                                                    className="rounded-none"
                                                >
                                                    <Link
                                                        href={`/stores/${row.store.slug}`}
                                                    >
                                                        Boutique
                                                        <ExternalLink data-icon="inline-end" />
                                                    </Link>
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </section>
        </PublicLayout>
    );
}
