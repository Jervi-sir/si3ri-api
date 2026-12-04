<?php

use App\Jobs\ExpireOverdueSubscriptions;
use App\Jobs\ReconcilePendingPayments;
use App\Jobs\SyncMarketGoldPrice;
use Illuminate\Support\Facades\Schedule;

Schedule::job(new SyncMarketGoldPrice)
    ->everyFiveMinutes()
    ->withoutOverlapping();

Schedule::job(new ReconcilePendingPayments)
    ->everyFiveMinutes()
    ->withoutOverlapping();

Schedule::job(new ExpireOverdueSubscriptions)
    ->hourly()
    ->withoutOverlapping();
