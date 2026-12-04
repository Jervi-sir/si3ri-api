<?php

namespace App\Enums;

enum PaymentEventSource: string
{
    case Webhook = 'webhook';
    case Reconciliation = 'reconciliation';
    case Manual = 'manual';
}
