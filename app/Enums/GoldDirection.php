<?php

namespace App\Enums;

enum GoldDirection: string
{
    case Buy = 'buy';
    case Sell = 'sell';

    public function label(): string
    {
        return match ($this) {
            self::Buy => 'Achat (reprise)',
            self::Sell => 'Vente',
        };
    }
}
