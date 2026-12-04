<?php

namespace App\Support;

use App\Models\GoldPriceSnapshot;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

final class GoldHistoryImporter
{
    /** @var array<int, string> */
    public const array ALLOWED_GROUP_BY = ['year', 'month', 'week', 'day', 'hour', 'minute'];

    /** @var array<int, string> */
    public const array ALLOWED_AGGREGATIONS = ['max', 'min', 'avg'];

    /** @var array<int, string> */
    public const array ALLOWED_ORDER_BY = ['asc', 'desc'];

    /**
     * Fetch historical XAU/USD prices from Gold-API and store missing snapshots.
     *
     * @return array{ok: bool, fetched: int, created: int, skipped: int, error: string|null}
     */
    public static function import(
        int $startTimestamp,
        int $endTimestamp,
        string $symbol = 'XAU',
        string $groupBy = 'day',
        string $aggregation = 'max',
        string $orderBy = 'asc',
    ): array {
        $apiKey = (string) config('si3ri.gold_api.api_key', '');

        if ($apiKey === '') {
            return [
                'ok' => false,
                'fetched' => 0,
                'created' => 0,
                'skipped' => 0,
                'error' => 'GOLD_API_KEY is not configured.',
            ];
        }

        $url = (string) config('si3ri.gold_api.history_url', 'https://api.gold-api.com/history');

        try {
            $response = Http::connectTimeout(5)
                ->timeout(15)
                ->withHeaders([
                    'x-api-key' => $apiKey,
                ])
                ->acceptJson()
                ->get($url, [
                    'symbol' => $symbol,
                    'startTimestamp' => $startTimestamp,
                    'endTimestamp' => $endTimestamp,
                    'groupBy' => $groupBy,
                    'aggregation' => $aggregation,
                    'orderBy' => $orderBy,
                ]);
        } catch (ConnectionException $exception) {
            Log::warning('Gold-API history request connection failed', [
                'url' => $url,
                'message' => $exception->getMessage(),
            ]);

            return [
                'ok' => false,
                'fetched' => 0,
                'created' => 0,
                'skipped' => 0,
                'error' => 'Connection to Gold-API history endpoint failed.',
            ];
        }

        if (! $response->successful()) {
            Log::warning('Gold-API history request failed', [
                'status' => $response->status(),
                'url' => $url,
            ]);

            return [
                'ok' => false,
                'fetched' => 0,
                'created' => 0,
                'skipped' => 0,
                'error' => "Gold-API history returned HTTP {$response->status()}.",
            ];
        }

        $payload = $response->json();

        if (! is_array($payload) || ! array_is_list($payload)) {
            Log::warning('Gold-API history returned invalid payload', ['payload' => $payload]);

            return [
                'ok' => false,
                'fetched' => 0,
                'created' => 0,
                'skipped' => 0,
                'error' => 'Gold-API history returned an unexpected payload.',
            ];
        }

        $priceKey = "{$aggregation}_price";
        $fetched = count($payload);
        $created = 0;
        $skipped = 0;

        foreach ($payload as $row) {
            if (! is_array($row) || ! isset($row[$groupBy], $row[$priceKey]) || ! is_numeric((string) $row[$priceKey])) {
                $skipped++;

                continue;
            }

            $quotedAt = self::parsePeriodTimestamp((string) $row[$groupBy], $groupBy);

            if ($quotedAt === null) {
                $skipped++;

                continue;
            }

            $priceUsdPerOunce = GoldMath::normalize((string) $row[$priceKey], 8);

            $snapshot = GoldPriceSnapshot::query()->firstOrCreate(
                [
                    'source' => 'gold_api',
                    'quoted_at' => $quotedAt,
                ],
                [
                    'price_usd_per_ounce' => $priceUsdPerOunce,
                    'created_at' => now(),
                ],
            );

            if ($snapshot->wasRecentlyCreated) {
                $created++;
            } else {
                $skipped++;
            }
        }

        return [
            'ok' => true,
            'fetched' => $fetched,
            'created' => $created,
            'skipped' => $skipped,
            'error' => null,
        ];
    }

    private static function parsePeriodTimestamp(string $rawPeriod, string $groupBy): ?Carbon
    {
        $trimmed = trim($rawPeriod);

        if ($trimmed === '') {
            return null;
        }

        try {
            if ($groupBy === 'year' && preg_match('/^\d{4}$/', $trimmed) === 1) {
                return Carbon::createFromFormat('Y', $trimmed, 'UTC')?->startOfYear();
            }

            if ($groupBy === 'month' && preg_match('/^\d{4}-\d{2}$/', $trimmed) === 1) {
                return Carbon::createFromFormat('Y-m', $trimmed, 'UTC')?->startOfMonth();
            }

            return Carbon::parse($trimmed, 'UTC')->utc();
        } catch (Throwable) {
            return null;
        }
    }
}
