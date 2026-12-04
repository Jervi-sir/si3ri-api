<?php

namespace App\Enums;

enum GoldPricingMode: string
{
    case Fixed = 'fixed';
    case Automatic = 'automatic';
}
