<?php

namespace App\Support;

use App\Enums\GoldPurity;
use BcMath\Number;
use InvalidArgumentException;
use RoundingMode;

final class GoldMath
{
    public const string TROY_OUNCE_GRAMS = '31.1034768';

    private const int WORKING_SCALE = 12;

    /**
     * Compute theoretical 24k USD price per gram (scale 8, HALF_UP).
     */
    public static function usdPerGram24k(string $priceUsdPerOunce): string
    {
        $ouncePrice = self::toNumber($priceUsdPerOunce);
        $troyOunce = self::toNumber(self::TROY_OUNCE_GRAMS);

        return $ouncePrice
            ->div($troyOunce, self::WORKING_SCALE)
            ->round(8, RoundingMode::HalfAwayFromZero)
            ->value;
    }

    /**
     * Compute theoretical USD price per gram for a given karat purity (scale 8, HALF_UP).
     */
    public static function usdPerGramForPurity(string $priceUsdPerOunce, GoldPurity|string $purity): string
    {
        $purityEnum = $purity instanceof GoldPurity ? $purity : GoldPurity::from($purity);
        $gram24k = self::toNumber(self::usdPerGram24k($priceUsdPerOunce));

        if ($purityEnum === GoldPurity::K24) {
            return $gram24k->round(8, RoundingMode::HalfAwayFromZero)->value;
        }

        $ratio = (new Number($purityEnum->karats()))->div(new Number(24), self::WORKING_SCALE);

        return $gram24k
            ->mul($ratio, self::WORKING_SCALE)
            ->round(8, RoundingMode::HalfAwayFromZero)
            ->value;
    }

    /**
     * Return all purity USD/gram prices for a given XAU/USD spot price.
     *
     * @return array<string, string>
     */
    public static function allPuritiesUsdPerGram(string $priceUsdPerOunce): array
    {
        $result = [];

        foreach (GoldPurity::cases() as $purity) {
            $result[$purity->value] = self::usdPerGramForPurity($priceUsdPerOunce, $purity);
        }

        return $result;
    }

    /**
     * Compute automatic store gold price in DZD (scale 2, HALF_UP).
     *
     * base_dzd = usd_per_gram_for_purity(price_usd_per_ounce, purity) * store.usd_dzd_rate
     * final_dzd = base_dzd * (1 + adjustment_percentage / 100) + adjustment_amount_dzd
     */
    public static function automaticStorePriceDzd(
        string $priceUsdPerOunce,
        GoldPurity|string $purity,
        string $usdDzdRate,
        string $adjustmentPercentage = '0',
        string $adjustmentAmountDzd = '0',
    ): string {
        $usdPerGram = self::toNumber(self::usdPerGramForPurity($priceUsdPerOunce, $purity));
        $rate = self::toNumber($usdDzdRate);
        $baseDzd = $usdPerGram->mul($rate, self::WORKING_SCALE);

        $pct = self::toNumber($adjustmentPercentage)->div(new Number(100), self::WORKING_SCALE);
        $multiplier = (new Number(1))->add($pct, self::WORKING_SCALE);
        $amount = self::toNumber($adjustmentAmountDzd);

        return $baseDzd
            ->mul($multiplier, self::WORKING_SCALE)
            ->add($amount, self::WORKING_SCALE)
            ->round(2, RoundingMode::HalfAwayFromZero)
            ->value;
    }

    /**
     * Compute weight-based product price in DZD (scale 2, HALF_UP).
     *
     * product_price_dzd = (weight_grams * store_sell_price_dzd) + craftsmanship_fee_dzd
     */
    public static function weightBasedProductPriceDzd(
        string $weightGrams,
        string $storeSellPriceDzd,
        string $craftsmanshipFeeDzd = '0',
    ): string {
        $weight = self::toNumber($weightGrams);
        $sellPrice = self::toNumber($storeSellPriceDzd);
        $fee = self::toNumber($craftsmanshipFeeDzd);

        return $weight
            ->mul($sellPrice, self::WORKING_SCALE)
            ->add($fee, self::WORKING_SCALE)
            ->round(2, RoundingMode::HalfAwayFromZero)
            ->value;
    }

    /**
     * Convert centimes (integer or numeric string) to DZD string with scale 2.
     */
    public static function centimesToDzd(int|string $centimes): string
    {
        return self::toNumber($centimes)
            ->div(new Number(100), self::WORKING_SCALE)
            ->round(2, RoundingMode::HalfAwayFromZero)
            ->value;
    }

    /**
     * Normalize a decimal string to a fixed scale using HALF_UP.
     */
    public static function normalize(string $value, int $scale = 2): string
    {
        return self::toNumber($value)
            ->round($scale, RoundingMode::HalfAwayFromZero)
            ->value;
    }

    private static function toNumber(int|string $value): Number
    {
        if (is_int($value)) {
            return new Number($value);
        }

        $trimmed = trim($value);

        if (! is_numeric($trimmed)) {
            throw new InvalidArgumentException("Invalid numeric value: {$value}");
        }

        return new Number($trimmed);
    }
}
