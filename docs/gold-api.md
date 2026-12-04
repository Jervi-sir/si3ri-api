---
name: gold-market-data
description: Implements and maintains gold market data ingestion using Gold-API.com, NestJS, Drizzle ORM and PostgreSQL. Use when implementing gold price fetching, scheduled synchronization, historical snapshots, purity calculations, caching or market data endpoints.
---

# Gold Market Data Engineering

## Objective

Maintain a reliable centralized source of international gold prices for the platform.

Fetch the international gold price once and reuse it across all stores, users and marketplace features.

## External API

Provider: Gold-API.com

Base URL: https://api.gold-api.com

Endpoint:

GET /price/XAU/USD

Authentication: None.

Asset: XAU (Gold).

Currency: USD.

The symbols endpoint is unnecessary because the platform only tracks gold.

### Example response

```json
{
    "currency": "USD",
    "currencySymbol": "$",
    "exchangeRate": 1,
    "name": "Gold",
    "price": 3650,
    "symbol": "XAU",
    "updatedAt": "2026-11-28T20:41:27Z",
    "updatedAtReadable": "a few seconds ago"
}
```

## Provider constraints

- The provider requires caching prices for at least 30 seconds.
- Excessive requests can result in IP blocking.
- Never fetch external prices directly from frontend applications.
- Never fetch prices individually for each store or user.
- Never allow public API requests to trigger external provider requests.
- Use one centralized synchronization process.
- Prevent overlapping executions.
- Prevent duplicate synchronization across application instances.
- Respect the minimum polling interval during retries.

## Configuration

Use environment variables with validated defaults.

```env
GOLD_API_BASE_URL=https://api.gold-api.com
GOLD_API_SYMBOL=XAU
GOLD_API_CURRENCY=USD
GOLD_API_POLL_INTERVAL_SECONDS=30
GOLD_API_TIMEOUT_MS=10000
GOLD_API_ENABLED=true
```

Do not allow polling intervals below 30 seconds.

## NestJS module

Create a dedicated market-data module.

```text
src/modules/market-data/
├── market-data.module.ts
├── market-data.controller.ts
├── market-data.service.ts
├── market-data.scheduler.ts
├── providers/
│   └── gold-api.provider.ts
├── dto/
├── types/
└── utils/
    └── gold-conversion.util.ts
```

Responsibilities:

- Provider: External HTTP requests and response validation.
- Scheduler: Periodic synchronization.
- Service: Persistence, retrieval and synchronization logic.
- Controller: Public market data endpoints.
- Utilities: Gold measurement and purity calculations.

Avoid unnecessary abstractions until multiple providers are required.

## Database schema

Table: `gold_price_snapshots`

Recommended columns:

- `id`: Primary key.
- `symbol`: XAU.
- `currency`: USD.
- `source`: gold_api.
- `price_per_ounce`: Numeric with explicit precision.
- `quoted_at`: Provider's updatedAt timestamp.
- `created_at`: Timestamp when the snapshot was persisted.

Use timezone-aware timestamps.

Create a unique constraint on:

- source
- symbol
- currency
- quoted_at

Create an index supporting latest-price and historical-price queries.

Do not store duplicate snapshots when the provider returns the same quote timestamp.

Do not store updatedAtReadable because it becomes outdated.

Do not store derived purity prices unless a concrete performance requirement justifies it.

## Synchronization workflow

1. Execute the scheduled synchronization.
2. Acquire synchronization protection.
3. Verify that at least 30 seconds have passed since the previous provider request.
4. Fetch the XAU/USD price.
5. Validate the response.
6. Normalize the price and provider timestamp.
7. Insert the snapshot using conflict-safe insertion.
8. Determine whether a newer market quote was accepted.
9. Update the latest-price cache if applicable.
10. Emit a market price update event when appropriate.
11. Release synchronization protection.

A duplicate or older snapshot must not replace the latest accepted market price.

## Response validation

Validate the following:

- Symbol equals XAU.
- Currency equals USD.
- Price is finite and greater than zero.
- updatedAt is a valid timestamp.
- Timestamp is not unexpectedly in the future.
- Response structure matches the expected contract.

Do not persist malformed responses.

## Gold measurement

Use the following conversion constant:

```typescript
const TROY_OUNCE_IN_GRAMS = '31.1034768';
```

Calculate the theoretical pure gold price per gram by dividing the price per troy ounce by 31.1034768.

Verify the provider's measurement unit before implementing this conversion.

Use decimal.js for all calculations.

Never use JavaScript floating-point arithmetic for financial calculations.

## Gold purity

Use stable hardcoded domain values.

```typescript
export const GOLD_PURITY = {
    K24: '24k',
    K22: '22k',
    K21: '21k',
    K18: '18k',
    K14: '14k',
    K10: '10k',
    K9: '9k',
} as const;
```

Calculate theoretical purity prices using:

```text
purity_price = pure_gold_price × karat / 24
```

These calculations represent theoretical gold content value, not retail jewelry prices.

Gold origin is independent of purity.

Italian, Algerian and Turkish gold must not receive arbitrary market price multipliers.

Origin-based adjustments belong to the store pricing engine.

## Public API endpoints

Implement:

```text
GET /market-data/gold/latest
GET /market-data/gold/history
GET /market-data/gold/purities
```

The latest endpoint should return:

- Symbol.
- Currency.
- Price per troy ounce.
- Price per gram.
- Provider quote timestamp.
- Source.
- Staleness information.
- Calculated prices by purity.

The history endpoint should support:

- Date range.
- Time interval.
- Pagination or bounded result size.

Supported chart aggregation intervals may include:

- 1 minute.
- 5 minutes.
- 15 minutes.
- 1 hour.
- 1 day.

Perform aggregation in PostgreSQL where appropriate.

Never return an unbounded historical dataset.

## Failure handling

- Preserve the last valid price when the provider is unavailable.
- Never replace a valid price with zero or null.
- Expose stale market data explicitly.
- Use configurable staleness thresholds.
- Handle market closures separately from provider failures where possible.
- Handle HTTP errors, timeouts and invalid responses.
- Avoid aggressive retry loops.
- Log synchronization failures without exposing sensitive configuration.

## Integration with store pricing

The market-data module only manages international USD gold prices.

It must not:

- Fetch parallel-market exchange rates.
- Manage store exchange rates.
- Configure store buying or selling prices.
- Apply store profit margins.
- Calculate craftsmanship fees.
- Manage jewelry product prices.

Expose the latest accepted market price through a reusable service.

Publish a domain event when a newer quote changes the market price:

```text
gold.price.updated
```

The store pricing module may consume this event to recalculate automatic prices.

Fixed store prices must remain unaffected.

## Testing requirements

Test:

- Successful provider requests.
- Invalid provider responses.
- Duplicate snapshots.
- Out-of-order snapshots.
- Provider timeouts.
- Synchronization overlap prevention.
- Minimum polling interval enforcement.
- Troy ounce conversion.
- Purity calculations.
- Stale price handling.
- Historical query limits.

## Agent behavior

- Follow the nestjs-backend and drizzle-postgresql skills.
- Inspect existing project conventions before implementation.
- Do not introduce Redis or BullMQ unless necessary.
- Do not introduce additional external providers without approval.
- Do not invent API response fields.
- Do not modify unrelated modules.
- Verify provider units and data usage terms before production deployment.

## Definition of done

- Gold prices synchronize automatically.
- External requests respect the provider's caching requirements.
- Historical snapshots are persisted without duplicates.
- Purity calculations preserve decimal precision.
- Public endpoints read from local storage.
- Provider failures do not corrupt existing data.
- Tests, type checks and production builds pass.
