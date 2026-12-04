<?php

namespace App\Jobs;

use App\Enums\GoldPricingMode;
use App\Enums\PriceChangeSource;
use App\Models\GoldPriceSnapshot;
use App\Models\Store;
use App\Models\StoreGoldPrice;
use App\Models\StoreGoldPriceHistory;
use App\Support\GoldMath;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;

class RecalculateAutomaticStorePrices implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public function __construct(
        public ?int $snapshotId = null,
        public ?string $storeId = null,
        public PriceChangeSource $changeSource = PriceChangeSource::MarketUpdate,
        public ?string $changedBy = null,
    ) {}

    public function handle(): void
    {
        $snapshot = $this->snapshotId !== null
            ? GoldPriceSnapshot::query()->find($this->snapshotId)
            : GoldPriceSnapshot::latestSnapshot();

        if ($snapshot === null) {
            return;
        }

        $query = Store::query()
            ->whereNotNull('usd_dzd_rate')
            ->whereHas('goldPrices', fn ($q) => $q->where('pricing_mode', GoldPricingMode::Automatic));

        if ($this->storeId !== null) {
            $query->where('id', $this->storeId);
        }

        $query->chunkById(100, function ($stores) use ($snapshot): void {
            foreach ($stores as $store) {
                $this->recalculateForStore($store, $snapshot);
            }
        });
    }

    private function recalculateForStore(Store $store, GoldPriceSnapshot $snapshot): void
    {
        if ($store->usd_dzd_rate === null) {
            return;
        }

        DB::transaction(function () use ($store, $snapshot): void {
            $prices = StoreGoldPrice::query()
                ->where('store_id', $store->id)
                ->where('pricing_mode', GoldPricingMode::Automatic)
                ->lockForUpdate()
                ->get();

            foreach ($prices as $row) {
                $nextPrice = GoldMath::automaticStorePriceDzd(
                    priceUsdPerOunce: (string) $snapshot->price_usd_per_ounce,
                    purity: $row->purity,
                    usdDzdRate: (string) $store->usd_dzd_rate,
                    adjustmentPercentage: (string) $row->adjustment_percentage,
                    adjustmentAmountDzd: (string) $row->adjustment_amount_dzd,
                );

                $previousPrice = $row->current_price_dzd !== null
                    ? GoldMath::normalize((string) $row->current_price_dzd, 2)
                    : null;

                if ($previousPrice === $nextPrice) {
                    continue;
                }

                $row->update([
                    'current_price_dzd' => $nextPrice,
                ]);

                StoreGoldPriceHistory::query()->create([
                    'store_gold_price_id' => $row->id,
                    'gold_price_snapshot_id' => $snapshot->id,
                    'pricing_mode' => GoldPricingMode::Automatic,
                    'previous_price_dzd' => $previousPrice,
                    'price_dzd' => $nextPrice,
                    'usd_dzd_rate' => $store->usd_dzd_rate,
                    'adjustment_percentage' => $row->adjustment_percentage,
                    'adjustment_amount_dzd' => $row->adjustment_amount_dzd,
                    'changed_by' => $this->changedBy,
                    'change_source' => $this->changeSource,
                    'created_at' => now(),
                ]);
            }
        });
    }
}
