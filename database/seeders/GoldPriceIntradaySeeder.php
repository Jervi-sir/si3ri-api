<?php

namespace Database\Seeders;

use App\Models\GoldPriceSnapshot;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class GoldPriceIntradaySeeder extends Seeder
{
    public const string SOURCE = 'gold_api_interpolated';

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $inserted = self::fillGaps(intervalMinutes: 5);

        $this->command?->info("Inserted {$inserted} interpolated 5-minute gold price snapshots.");
    }

    /**
     * Fill gaps larger than $intervalMinutes between existing snapshots with realistic fake 5-minute prices.
     */
    public static function fillGaps(int $intervalMinutes = 5, int $maxGapDays = 7): int
    {
        $stepSeconds = max(60, $intervalMinutes * 60);
        $maxGapSeconds = max($stepSeconds, $maxGapDays * 86400);

        $snapshots = GoldPriceSnapshot::query()
            ->orderBy('quoted_at')
            ->get(['price_usd_per_ounce', 'quoted_at']);

        if ($snapshots->count() < 2) {
            return 0;
        }

        $existingTimestamps = [];
        foreach ($snapshots as $snapshot) {
            $existingTimestamps[$snapshot->quoted_at->getTimestamp()] = true;
        }

        $now = now();
        $batch = [];
        $inserted = 0;

        for ($i = 0; $i < $snapshots->count() - 1; $i++) {
            $prev = $snapshots[$i];
            $next = $snapshots[$i + 1];

            $startTs = $prev->quoted_at->getTimestamp();
            $endTs = $next->quoted_at->getTimestamp();
            $gapSeconds = $endTs - $startTs;

            if ($gapSeconds <= $stepSeconds || $gapSeconds > $maxGapSeconds) {
                continue;
            }

            $startPrice = (float) $prev->price_usd_per_ounce;
            $endPrice = (float) $next->price_usd_per_ounce;
            $steps = intdiv($gapSeconds, $stepSeconds);

            // Brownian-bridge style offset so intermediate ticks look natural and converge cleanly to $endPrice
            $offset = 0.0;
            $volatility = max(0.35, $startPrice * 0.0007);

            for ($step = 1; $step < $steps; $step++) {
                $ts = $startTs + ($step * $stepSeconds);

                if (isset($existingTimestamps[$ts])) {
                    continue;
                }

                $progress = $step / $steps;
                $linearPrice = $startPrice + (($endPrice - $startPrice) * $progress);

                $randomShock = ((mt_rand(-1000, 1000) / 1000) * $volatility);
                $bridgeDamping = 1.0 - $progress;
                $offset = ($offset * 0.88 + $randomShock) * $bridgeDamping;

                $price = max(1.0, $linearPrice + $offset);

                $batch[] = [
                    'source' => self::SOURCE,
                    'price_usd_per_ounce' => number_format($price, 8, '.', ''),
                    'quoted_at' => Carbon::createFromTimestamp($ts, 'UTC'),
                    'created_at' => $now,
                ];

                $existingTimestamps[$ts] = true;

                if (count($batch) >= 500) {
                    $inserted += GoldPriceSnapshot::query()->insertOrIgnore($batch);
                    $batch = [];
                }
            }
        }

        if ($batch !== []) {
            $inserted += GoldPriceSnapshot::query()->insertOrIgnore($batch);
        }

        if ($inserted > 0) {
            GoldPriceSnapshot::bumpMarketCache();
        }

        return $inserted;
    }
}
