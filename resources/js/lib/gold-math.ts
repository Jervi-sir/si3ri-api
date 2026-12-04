import Decimal from 'decimal.js';

Decimal.set({
    precision: 28,
    rounding: Decimal.ROUND_HALF_UP,
});

export const TROY_OUNCE_GRAMS = '31.1034768';

export type GoldPurity = '24k' | '22k' | '21k' | '18k' | '14k' | '10k' | '9k';

export const PURITY_KARATS: Record<GoldPurity, number> = {
    '24k': 24,
    '22k': 22,
    '21k': 21,
    '18k': 18,
    '14k': 14,
    '10k': 10,
    '9k': 9,
};

export const PURITY_LABELS: Record<GoldPurity, string> = {
    '24k': '24 carats (999‰)',
    '22k': '22 carats (916‰)',
    '21k': '21 carats (875‰)',
    '18k': '18 carats (750‰)',
    '14k': '14 carats (585‰)',
    '10k': '10 carats (417‰)',
    '9k': '9 carats (375‰)',
};

export const ORIGIN_LABELS: Record<string, string> = {
    algerian: 'Algérien',
    italian: 'Italien',
    turkish: 'Turc',
    other: 'Autre',
    unspecified: 'Non précisé',
};

export const DIRECTION_LABELS: Record<string, string> = {
    buy: 'Achat (reprise)',
    sell: 'Vente',
};

export function usdPerGram24k(priceUsdPerOunce: string): string {
    return new Decimal(priceUsdPerOunce)
        .div(TROY_OUNCE_GRAMS)
        .toDecimalPlaces(8, Decimal.ROUND_HALF_UP)
        .toFixed(8);
}

export function usdPerGramForPurity(
    priceUsdPerOunce: string,
    purity: GoldPurity,
): string {
    const gram24k = new Decimal(usdPerGram24k(priceUsdPerOunce));

    if (purity === '24k') {
        return gram24k.toFixed(8);
    }

    return gram24k
        .mul(PURITY_KARATS[purity])
        .div(24)
        .toDecimalPlaces(8, Decimal.ROUND_HALF_UP)
        .toFixed(8);
}

export function automaticStorePriceDzd(
    priceUsdPerOunce: string,
    purity: GoldPurity,
    usdDzdRate: string,
    adjustmentPercentage = '0',
    adjustmentAmountDzd = '0',
): string {
    const usdPerGram = new Decimal(
        usdPerGramForPurity(priceUsdPerOunce, purity),
    );
    const baseDzd = usdPerGram.mul(usdDzdRate);
    const multiplier = new Decimal(1).add(
        new Decimal(adjustmentPercentage || '0').div(100),
    );

    return baseDzd
        .mul(multiplier)
        .add(adjustmentAmountDzd || '0')
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
        .toFixed(2);
}

export function weightBasedProductPriceDzd(
    weightGrams: string,
    storeSellPriceDzd: string,
    craftsmanshipFeeDzd = '0',
): string {
    return new Decimal(weightGrams || '0')
        .mul(storeSellPriceDzd || '0')
        .add(craftsmanshipFeeDzd || '0')
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
        .toFixed(2);
}

export function formatDzd(value: string | number | null | undefined): string {
    if (value === null || value === undefined || value === '') {
        return '-';
    }

    const numeric = Number(value);

    if (Number.isNaN(numeric)) {
        return '-';
    }

    return `${new Intl.NumberFormat('fr-DZ', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(numeric)} DA`;
}

export function formatUsd(
    value: string | number | null | undefined,
    decimals = 2,
): string {
    if (value === null || value === undefined || value === '') {
        return '-';
    }

    const numeric = Number(value);

    if (Number.isNaN(numeric)) {
        return '-';
    }

    return new Intl.NumberFormat('fr-FR', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    }).format(numeric);
}
