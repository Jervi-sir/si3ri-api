<?php

namespace App\Enums;

enum ProductPricingMode: string
{
    case Fixed = 'fixed';
    case WeightBased = 'weight_based';
}
