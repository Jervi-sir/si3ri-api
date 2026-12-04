<?php

namespace App\Enums;

enum PriceChangeSource: string
{
    case Manual = 'manual';
    case MarketUpdate = 'market_update';
    case ExchangeRateUpdate = 'exchange_rate_update';
}
