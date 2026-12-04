<?php

use App\Http\Controllers\Api\GoldMarketController;
use App\Http\Controllers\Api\SofizPayWebhookController;
use Illuminate\Support\Facades\Route;

Route::prefix('gold')->name('api.gold.')->group(function () {
    Route::get('/latest', [GoldMarketController::class, 'latest'])->name('latest');
    Route::get('/history', [GoldMarketController::class, 'history'])->name('history');
    Route::get('/snapshots', [GoldMarketController::class, 'snapshots'])->name('snapshots');
    Route::get('/prices', [GoldMarketController::class, 'prices'])->name('prices');
});

Route::post('/webhooks/sofizpay', [SofizPayWebhookController::class, 'handle'])
    ->name('api.webhooks.sofizpay');
