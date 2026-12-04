<?php

namespace App\Enums;

enum GoldPurity: string
{
    case K24 = '24k';
    case K22 = '22k';
    case K21 = '21k';
    case K18 = '18k';
    case K14 = '14k';
    case K10 = '10k';
    case K9 = '9k';

    public function karats(): int
    {
        return match ($this) {
            self::K24 => 24,
            self::K22 => 22,
            self::K21 => 21,
            self::K18 => 18,
            self::K14 => 14,
            self::K10 => 10,
            self::K9 => 9,
        };
    }

    public function label(): string
    {
        return match ($this) {
            self::K24 => '24 carats (999‰)',
            self::K22 => '22 carats (916‰)',
            self::K21 => '21 carats (875‰)',
            self::K18 => '18 carats (750‰)',
            self::K14 => '14 carats (585‰)',
            self::K10 => '10 carats (417‰)',
            self::K9 => '9 carats (375‰)',
        };
    }
}
