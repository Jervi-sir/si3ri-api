<?php

namespace App\Enums;

enum PaymentStatus: string
{
    case Initiating = 'initiating';
    case Pending = 'pending';
    case Processing = 'processing';
    case Succeeded = 'succeeded';
    case Failed = 'failed';
    case Cancelled = 'cancelled';
    case Unknown = 'unknown';
}
