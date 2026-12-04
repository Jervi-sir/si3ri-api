<?php

namespace App\Enums;

enum GoldOrigin: string
{
    case Algerian = 'algerian';
    case Italian = 'italian';
    case Turkish = 'turkish';
    case Other = 'other';
    case Unspecified = 'unspecified';

    public function label(): string
    {
        return match ($this) {
            self::Algerian => 'Algérien',
            self::Italian => 'Italien',
            self::Turkish => 'Turc',
            self::Other => 'Autre',
            self::Unspecified => 'Non précisé',
        };
    }
}
