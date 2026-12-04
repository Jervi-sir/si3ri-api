# Si3ri - Complete Project Specification & Rebuild Context

Build **Si3ri**, a multi-tenant (store-centric) Algerian gold price tracking, jeweler price comparison, and jewelry marketplace platform with SaaS subscriptions for jewelers.

## 0. Target Stack

- **Backend:** Laravel 13 (PHP 8.4) + Laravel Fortify + Laravel Wayfinder
- **Database:** PostgreSQL
- **Frontend:** Inertia v3 + React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui + Lightweight Charts
- **Exact Decimal Library:** PHP `bcmath` (`BcMath\Number`) / `decimal.js` (JS/TS)

---

## 1. Core Domain & Scope

### Three Pillars

1. **International Gold Tracker (`XAU/USD`)**: Live spot price, theoretical USD/gram per karat (`24k`–`9k`), historical price charts (`1m`, `5m`, `15m`, `1h`, `1d`), and a gold value calculator.
2. **Algerian Jeweler Price Comparator & Storefronts**: Verified jewelry stores publish local **buy** and **sell** prices in **DZD** per `(purity, origin, direction)` filtered by Algerian `wilaya_code`. Stores set either `fixed` DZD prices or `automatic` prices computed from `XAU/USD` + their **private** `usd_dzd_rate` + margin adjustments.
3. **Jewelry Marketplace & Jeweler Subscriptions**: Stores list jewelry products (`fixed` or `weight_based` pricing) and pay for monthly subscriptions via **SofizPay** (Algerian CIB / Edahabiya cards).

### Explicitly Out of Scope (MVP)

- Shopping carts, customer orders/checkout, live chat, favorites, reviews, auctions, and multi-user organizations/memberships (1 user can own multiple stores directly).

---

## 2. Critical Business & Math Rules

### Exact Decimal Arithmetic

- **NEVER** use floating-point math for gold weights, `XAU/USD`, `usd_dzd_rate`, or DZD prices.
- **Troy Ounce Constant:** `31.1034768` grams per troy ounce.
- **Karat Formulas:**
    - `usd_per_gram_24k = price_usd_per_ounce / 31.1034768` (scale 8, HALF_UP)
    - `usd_per_gram_purity = usd_per_gram_24k * (karat / 24)` (scale 8, HALF_UP)

### Domain Taxonomies

- **Purities:** `24k`, `22k`, `21k`, `18k`, `14k`, `10k`, `9k`
- **Origins:** `algerian`, `italian`, `turkish`, `other`, `unspecified`
- **Directions:** `buy`, `sell`

### Automatic Store Gold Pricing

```text
base_dzd = usd_per_gram_for_purity(price_usd_per_ounce, purity) * store.usd_dzd_rate
final_dzd = base_dzd * (1 + adjustment_percentage / 100) + adjustment_amount_dzd
```

- Round `final_dzd` to 2 decimal places (`HALF_UP`).
- **Privacy Rule:** `stores.usd_dzd_rate` is strictly confidential to the store owner and admin. **Never** return or serialize `usd_dzd_rate` in any public endpoint, SSR payload, or storefront view.
- **Recalculation Triggers (Transactional):**
    1. Store owner updates `stores.usd_dzd_rate`.
    2. A new `gold_price_snapshots` row is recorded.
- **Audit Trail:** Every effective price change (`previous_price_dzd !== next_price_dzd`) must insert a row into `store_gold_price_history`.

### Product Weight-Based Pricing

```text
product_price_dzd = (weight_grams * store_sell_price_dzd) + craftsmanship_fee_dzd
```

---

## 3. PostgreSQL Database Schema (13 Core Tables)

Use UUIDs for business primary keys, `bigint` identity for high-volume history/snapshot/event tables, `timestamptz` for timestamps, and `numeric`/`decimal` for all monetary/weight values.

1. **`users`**: `id` (UUID PK), `first_name`, `last_name`, `email` (unique), `phone` (unique), `password`, `role` (`admin` | `customer`), `status` (`active` | `pending` | `suspended`), `email_verified_at`, `phone_verified_at`, timestamps.
2. **`stores`**: `id` (UUID PK), `owner_id` (FK `users`), `name`, `slug` (unique), `description`, `logo_url`, `cover_url`, `phone`, `email`, `wilaya_code`, `commune_code`, `address`, `latitude`, `longitude`, `usd_dzd_rate` (decimal 12,4 nullable, private), `status` (`pending` | `active` | `suspended` | `rejected`), `verified_at`, `is_published` (boolean, gated on `status === 'active'`), timestamps. Index `(status, is_published, wilaya_code)`.
3. **`gold_price_snapshots`**: `id` (bigint identity PK), `source` (`gold_api`), `price_usd_per_ounce` (decimal 18,8), `quoted_at` (timestamptz), `created_at`. Unique `(source, quoted_at)`. Index `quoted_at DESC`.
4. **`store_gold_prices`**: `id` (UUID PK), `store_id` (FK `stores`), `purity`, `origin`, `direction` (`buy` | `sell`), `pricing_mode` (`fixed` | `automatic`), `fixed_price_dzd` (decimal 14,2 nullable), `adjustment_percentage` (decimal 10,4 default 0), `adjustment_amount_dzd` (decimal 14,2 default 0), `current_price_dzd` (decimal 14,2 nullable), `is_published` (boolean), timestamps. Unique `(store_id, purity, origin, direction)`.
5. **`store_gold_price_history`**: `id` (bigint identity PK), `store_gold_price_id` (FK), `gold_price_snapshot_id` (FK nullable), `pricing_mode`, `previous_price_dzd`, `price_dzd`, `usd_dzd_rate`, `adjustment_percentage`, `adjustment_amount_dzd`, `changed_by` (FK `users` nullable), `change_source` (`manual` | `market_update` | `exchange_rate_update`), `created_at`.
6. **`product_categories`**: `id` (UUID PK), `parent_id` (self-FK nullable), `name_fr`, `name_ar`, `name_en`, `slug` (unique), `sort_order`, `is_active`.
7. **`products`**: `id` (UUID PK), `store_id` (FK `stores`), `category_id` (FK `product_categories`), `name`, `slug`, `description`, `purity`, `origin`, `weight_grams` (decimal), `pricing_mode` (`fixed` | `weight_based`), `fixed_price_dzd`, `craftsmanship_fee_dzd`, `status` (`draft` | `published` | `archived`), `is_available`, timestamps.
8. **`product_media`**: `id` (UUID PK), `product_id` (FK `products`), `type` (`image` | `video`), `url`, `sort_order`.
9. **`subscription_plans`**: `id` (UUID PK), `name`, `slug`, `price_dzd`, `duration_days`, `features` (jsonb), `is_active`.
10. **`subscriptions`**: `id` (UUID PK), `store_id` (FK `stores`), `plan_id` (FK), `status` (`active` | `expired` | `cancelled`), `starts_at`, `ends_at`, timestamps.
11. **`invoices`**: `id` (UUID PK), `store_id` (FK `stores`), `subscription_id` (FK nullable), `plan_id` (FK), `amount_dzd`, `status` (`pending` | `paid` | `expired` | `cancelled`), `due_at`, `paid_at`, timestamps.
12. **`payments`**: `id` (UUID PK), `invoice_id` (FK `invoices`), `provider` (`sofizpay`), `environment` (`sandbox` | `production`), `status` (`initiating` | `pending` | `processing` | `succeeded` | `failed` | `cancelled` | `unknown`), `amount_dzd`, `provider_transaction_id`, `cib_transaction_id`, `payment_url`, timestamps.
13. **`payment_events`**: `id` (bigint identity PK), `payment_id` (FK `payments`), `source` (`webhook` | `reconciliation` | `manual`), `payload` (jsonb), `created_at`.

---

## 4. External Integrations

### Gold-API.com (Market Data)

- **Endpoint:** `GET https://api.gold-api.com/price/XAU/USD` (no auth).
- **Rules:**
    - Centralized scheduler/job only; **minimum 30-second polling interval** (never below 30s).
    - Never allow frontend or public API requests to trigger external provider calls.
    - Prevent overlapping executions and deduplicate on `(source, quoted_at)`.
    - Expose a staleness indicator (`now() - quoted_at > threshold_seconds`) in public market responses.

### SofizPay (CIB & Edahabiya Payments in DZD)

- **Initiation:** `GET https://sofizpay.com/make-cib-transaction/` with `redirect=no` from the backend to capture `transaction_id`, `cib_transaction_id`, and `payment_url`.
- **Security Rules:**
    - Never collect or store card numbers/CVVs.
    - Never accept `account`, `webhook_url`, or `amount` from the client.
    - Validate returned `payment_url` against approved SofizPay/SATIM hosts.
    - **Never infer payment success from return URL redirects.** Always verify via webhook (with **RSA signature verification** using `SOFIZPAY_PUBLIC_KEY`), `orderStatus === 2` / centime-to-DZD checks, or backend reconciliation.
    - Fulfillment must be idempotent (active subscription extends `ends_at`; expired/new starts from `now()`).

---

## 5. Background Jobs / Scheduler

1. **`SyncMarketGoldPrice`** (every 1–5 min, >= 30s): Fetch `XAU/USD` -> save `gold_price_snapshots` -> dispatch recalculation job.
2. **`RecalculateAutomaticStorePrices`**: Chunk stores with `usd_dzd_rate IS NOT NULL` and `pricing_mode = 'automatic'` -> recalculate transactionally -> log `store_gold_price_history`.
3. **`ReconcilePendingPayments`**: Poll/verify pending SofizPay transactions and fulfill or mark failed.
4. **`ExpireOverdueSubscriptions`**: Transition `active` subscriptions past `ends_at` to `expired`.

---

## 6. Frontend Pages, Localization & Design System

### Localization

- Support **Arabic (RTL, `IBM Plex Sans Arabic`)**, **French**, and **English (`Geist`)**.

### Visual Identity

- **Theme:** Light warm-stone (`#FAF9F6` background, `#FFFFFF` cards, `#18181B` foreground, `#E7E5E0` borders).
- **Primary Accent:** `#B89545` (hover `#A68538`) - used as an accent, not a dominant background.
- **Semantic Financial Colors:** `#15803D` (green) and `#DC2626` (red) exclusively for price deltas, statuses, and success/error states.
- **Typography:** Always use `tabular-nums` for prices, weights, percentages, and financial tables.

### Key Routes

- **Public:** `/` (homepage), `/gold` (live tracker), `/gold/history`, `/gold/prices` (comparator by wilaya/purity/origin/direction), `/gold/calculator`, `/marketplace`, `/marketplace/{product}`, `/stores`, `/stores/{slug}`, `/pricing`, `/for-jewelers`.
- **Auth & Account:** `/login`, `/register`, `/forgot-password`, `/reset-password`, `/account/*`.
- **Jeweler Dashboard (`/dashboard/stores/{store}`):** Store overview, `/gold-prices` (live `XAU/USD` widget + private `usd_dzd_rate` form + `automatic`/`fixed` pricing table + `/history`), `/products` (CRUD + media), `/subscription` & `/invoices`, `/payments/return` & `/payments/{payment}`.
- **Admin (`/admin`):** Store verification queue (`pending` -> `active` / `rejected` / `suspended`), users/products/categories moderation, market data monitor (with manual "Sync Now"), subscription plans, payments & reconciliation.

---

## 7. Engineering & Verification Standards

- Follow all conventions in `AGENTS.md` and `.agents/skills/` (use Laravel Boost `search-docs` for version-specific Laravel/Inertia/Fortify/Wayfinder APIs before writing code).
- Write Pest HTTP feature tests and unit tests using model factories and Laravel fakes (`Http::fake()`, `Queue::fake()`, `Event::fake()`) for jobs, webhooks, and math/privacy rules.
- Every phase must pass `composer ci:check` (`npm run check`, `npm run types:check`, `pint --parallel --test`, `phpstan analyse`, and `php artisan test`) before moving on.
