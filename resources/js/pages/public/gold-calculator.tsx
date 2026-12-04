import { Head } from '@inertiajs/react';
import Decimal from 'decimal.js';
import { useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import PublicLayout from '@/layouts/PublicLayout';
import {
    formatDzd,
    formatUsd,
    PURITY_LABELS,
    usdPerGramForPurity,
    weightBasedProductPriceDzd,
    type GoldPurity,
} from '@/lib/gold-math';

export default function GoldCalculator({
    market,
}: {
    market: { price_usd_per_ounce: string } | null;
}) {
    const [weightGrams, setWeightGrams] = useState('10');
    const [purity, setPurity] = useState<GoldPurity>('18k');
    const [usdDzdRate, setUsdDzdRate] = useState('245');
    const [craftsmanshipFee, setCraftsmanshipFee] = useState('0');

    const calculation = useMemo(() => {
        if (!market?.price_usd_per_ounce) {
            return null;
        }

        try {
            const usdGram = usdPerGramForPurity(
                market.price_usd_per_ounce,
                purity,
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
    }, [market, weightGrams, purity, usdDzdRate, craftsmanshipFee]);

    return (
        <PublicLayout>
            <Head title="Calculateur de valeur de l'or - Si3ri" />

            <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 border-b border-border pb-6">
                    <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                        Calcul exact (Décimal)
                    </span>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight">
                        Calculateur de valeur d&apos;or
                    </h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Estimez la valeur exacte d&apos;un bijou ou d&apos;un
                        lingot à partir du cours XAU/USD actuel.
                    </p>
                </div>

                <div className="grid gap-8 md:grid-cols-2">
                    <div className="flex flex-col gap-5 border border-border bg-card p-6">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="weight">Poids (en grammes)</Label>
                            <Input
                                id="weight"
                                type="number"
                                step="0.01"
                                min="0"
                                value={weightGrams}
                                onChange={(e) => setWeightGrams(e.target.value)}
                                className="rounded-none tabular-nums"
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="purity">Titre / Carat</Label>
                            <select
                                id="purity"
                                value={purity}
                                onChange={(e) =>
                                    setPurity(e.target.value as GoldPurity)
                                }
                                className="h-9 border border-input bg-card px-3 text-sm"
                            >
                                {(
                                    Object.keys(PURITY_LABELS) as GoldPurity[]
                                ).map((p) => (
                                    <option key={p} value={p}>
                                        {PURITY_LABELS[p]}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="rate">
                                Taux de change estimé (1 USD en DZD)
                            </Label>
                            <Input
                                id="rate"
                                type="number"
                                step="0.5"
                                min="1"
                                value={usdDzdRate}
                                onChange={(e) => setUsdDzdRate(e.target.value)}
                                className="rounded-none tabular-nums"
                            />
                        </div>

                        <div className="flex flex-col gap-2">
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

                    <div className="flex flex-col justify-between border border-border bg-[#18181B] p-6 text-[#FAF9F6]">
                        <div>
                            <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                                Estimation calculée
                            </span>
                            <div className="mt-4 text-4xl font-bold tabular-nums">
                                {calculation
                                    ? formatDzd(calculation.totalDzd)
                                    : '-'}
                            </div>
                            <p className="mt-1 text-xs text-[#FAF9F6]/70">
                                Estimation indicative incluant les frais de
                                façon saisis.
                            </p>
                        </div>

                        <div className="mt-8 divide-y divide-[#FAF9F6]/15 border-t border-[#FAF9F6]/15 text-sm">
                            <div className="flex justify-between py-3">
                                <span className="text-[#FAF9F6]/70">
                                    Cours spot XAU/USD
                                </span>
                                <span className="font-semibold tabular-nums">
                                    {market
                                        ? formatUsd(market.price_usd_per_ounce)
                                        : '-'}
                                </span>
                            </div>
                            <div className="flex justify-between py-3">
                                <span className="text-[#FAF9F6]/70">
                                    Prix {purity} (USD / g)
                                </span>
                                <span className="font-semibold tabular-nums">
                                    {calculation
                                        ? formatUsd(calculation.usdGram, 4)
                                        : '-'}
                                </span>
                            </div>
                            <div className="flex justify-between py-3">
                                <span className="text-[#FAF9F6]/70">
                                    Prix {purity} (DZD / g)
                                </span>
                                <span className="font-semibold tabular-nums">
                                    {calculation
                                        ? formatDzd(calculation.dzdPerGram)
                                        : '-'}
                                </span>
                            </div>
                            <div className="flex justify-between py-3">
                                <span className="text-[#FAF9F6]/70">
                                    Valeur métal (USD)
                                </span>
                                <span className="font-semibold tabular-nums">
                                    {calculation
                                        ? formatUsd(calculation.totalUsd, 2)
                                        : '-'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
