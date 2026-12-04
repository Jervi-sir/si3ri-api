<?php

use App\Http\Controllers\Admin\AdminController;
use App\Http\Controllers\Api\PaymentStatusController;
use App\Http\Controllers\Dashboard\DashboardController;
use App\Http\Controllers\Dashboard\StoreController;
use App\Http\Controllers\Dashboard\StoreGoldPriceController;
use App\Http\Controllers\Dashboard\StoreProductController;
use App\Http\Controllers\Dashboard\StoreSubscriptionController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\PublicPageController;
use App\Http\Middleware\EnsureUserIsAdmin;
use Illuminate\Support\Facades\Route;

Route::post('/locale', LocaleController::class)->name('locale.update');

// Public marketing, gold tracker, comparator, marketplace & storefronts
Route::get('/', [PublicPageController::class, 'home'])->name('home');
Route::get('/gold', [PublicPageController::class, 'gold'])->name('gold.index');
Route::get('/gold/live', [PublicPageController::class, 'goldLive'])->name('gold.live');
Route::get('/gold/history', [PublicPageController::class, 'goldHistory'])->name('gold.history');
Route::get('/gold/prices', [PublicPageController::class, 'goldPrices'])->name('gold.prices');
Route::get('/gold/calculator', [PublicPageController::class, 'goldCalculator'])->name('gold.calculator');
Route::get('/marketplace', [PublicPageController::class, 'marketplace'])->name('marketplace.index');
Route::get('/marketplace/{product:slug}', [PublicPageController::class, 'product'])->name('marketplace.show');
Route::get('/stores', [PublicPageController::class, 'stores'])->name('stores.index');
Route::get('/stores/{store:slug}', [PublicPageController::class, 'store'])->name('stores.show');
Route::get('/stores/{store:slug}/products', [PublicPageController::class, 'storeProducts'])->name('stores.products');
Route::get('/stores/{store:slug}/display', [PublicPageController::class, 'storeDisplay'])->name('stores.display');
Route::get('/pricing', [PublicPageController::class, 'pricing'])->name('pricing');
Route::get('/for-jewelers', [PublicPageController::class, 'forJewelers'])->name('for-jewelers');

// Authenticated Jeweler Dashboard
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('api/payments/{payment}/status', [PaymentStatusController::class, 'show'])->name('api.payments.status');

    Route::prefix('dashboard/stores')->name('dashboard.stores.')->group(function () {
        Route::post('/', [StoreController::class, 'store'])->name('store');
        Route::get('/{store}', [StoreController::class, 'show'])->name('show');
        Route::put('/{store}', [StoreController::class, 'update'])->name('update');
        Route::put('/{store}/exchange-rate', [StoreController::class, 'updateExchangeRate'])->name('exchange-rate.update');

        Route::get('/{store}/gold-prices', [StoreGoldPriceController::class, 'index'])->name('gold-prices.index');
        Route::post('/{store}/gold-prices', [StoreGoldPriceController::class, 'upsert'])->name('gold-prices.upsert');
        Route::delete('/{store}/gold-prices/{goldPrice}', [StoreGoldPriceController::class, 'destroy'])->name('gold-prices.destroy');
        Route::get('/{store}/gold-prices/history', [StoreGoldPriceController::class, 'history'])->name('gold-prices.history');
        Route::get('/{store}/market', [StoreGoldPriceController::class, 'market'])->name('market');

        Route::get('/{store}/products', [StoreProductController::class, 'index'])->name('products.index');
        Route::post('/{store}/products', [StoreProductController::class, 'store'])->name('products.store');
        Route::get('/{store}/products/{product}/edit', [StoreProductController::class, 'edit'])->name('products.edit');
        Route::put('/{store}/products/{product}', [StoreProductController::class, 'update'])->name('products.update');
        Route::delete('/{store}/products/{product}', [StoreProductController::class, 'destroy'])->name('products.destroy');

        Route::get('/{store}/subscription', [StoreSubscriptionController::class, 'index'])->name('subscription.index');
        Route::post('/{store}/subscription/checkout', [StoreSubscriptionController::class, 'checkout'])->name('subscription.checkout');
        Route::get('/{store}/payments/return', [StoreSubscriptionController::class, 'paymentReturn'])->name('payments.return');
        Route::get('/{store}/payments/{payment}', [StoreSubscriptionController::class, 'showPayment'])->name('payments.show');
    });
});

// Admin Console
Route::middleware(['auth', 'verified', EnsureUserIsAdmin::class])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('/', [AdminController::class, 'index'])->name('index');
        Route::put('/stores/{store}/status', [AdminController::class, 'updateStoreStatus'])->name('stores.status');
        Route::post('/gold/sync', [AdminController::class, 'syncGoldNow'])->name('gold.sync');
        Route::post('/gold/history/import', [AdminController::class, 'importGoldHistory'])->name('gold.history.import');
        Route::post('/payments/{payment}/reconcile', [AdminController::class, 'reconcilePayment'])->name('payments.reconcile');
        Route::post('/categories', [AdminController::class, 'storeCategory'])->name('categories.store');
        Route::post('/plans', [AdminController::class, 'storePlan'])->name('plans.store');
    });

require __DIR__.'/settings.php';
