---
name: sofizpay-subscriptions
description: Implements secure SofizPay CIB and Edahabiya payment integration, subscription management, payment verification, webhook processing, transaction reconciliation and subscription expiration using NestJS, Drizzle ORM and PostgreSQL.
---

# SofizPay Payment and Subscription Engineering

## Objective

Implement a secure subscription-based payment system allowing jewelry stores to purchase and renew monthly subscriptions using SofizPay through CIB and Edahabiya cards.

Keep payment processing independent from subscription business logic.

## Technology stack

- NestJS
- TypeScript
- Drizzle ORM
- PostgreSQL
- decimal.js
- Node.js crypto
- NestJS Schedule
- Swagger / OpenAPI

## Provider configuration

Provider: SofizPay

Base URL: https://sofizpay.com

Currency: DZD

Payment methods:

- CIB
- Edahabiya

The provider handles card collection and payment processing.

Never collect or store card numbers, CVV codes or banking credentials.

## Environment variables

```env
SOFIZPAY_ENABLED=true
SOFIZPAY_BASE_URL=https://sofizpay.com
SOFIZPAY_ACCOUNT=
SOFIZPAY_SANDBOX=true
SOFIZPAY_PUBLIC_KEY=
SOFIZPAY_RETURN_URL=
SOFIZPAY_WEBHOOK_URL=
SOFIZPAY_TIMEOUT_MS=15000
```

Validate configuration at application startup.

Keep sandbox and production transactions isolated.

Never accept provider account identifiers, callback URLs or payment amounts directly from untrusted clients.

## Payment initiation

Endpoint:

```http
GET https://sofizpay.com/make-cib-transaction/
```

Supported parameters:

| Parameter       | Description                               |
| --------------- | ----------------------------------------- |
| account         | Configured SofizPay receiving account     |
| amount          | Payment amount in DZD                     |
| full_name       | Customer full name                        |
| phone           | Customer phone number                     |
| email           | Customer email address                    |
| return_url      | Configured return URL                     |
| webhook_url     | Configured HTTPS webhook URL              |
| invoice_id      | Unique internal invoice reference         |
| language        | Gateway language                          |
| memo            | Transaction description, maximum 28 bytes |
| redirect        | yes or no                                 |
| keep_return_url | True or False                             |

Use `URLSearchParams` to encode query parameters.

Prefer `redirect=no` for server-side payment initiation so the backend can capture the transaction identifiers and payment URL.

Verify this behavior against the sandbox.

The documentation contains contradictory descriptions of keep_return_url. Do not assume its behavior. Verify it before production.

### Example successful response

```json
{
    "success": true,
    "transaction_id": "600aed3b-8dd2-490c-8e45-9b81267b1f2b",
    "cib_transaction_id": "2517039448",
    "payment_url": "https://cib.satim.dz/payment/merchants/SATIM/payment_ar.html?mdOrder=example",
    "amount": "150.75",
    "status": "pending_user_transfer_start",
    "more_info_url": "https://sofizpay.com/sep24/transaction/more_info?id=600aed3b-8dd2-490c-8e45-9b81267b1f2b"
}
```

Persist the provider transaction identifiers before returning the payment URL to the frontend.

Validate the returned payment URL against approved provider hosts.

A successfully created transaction is not a successfully paid transaction.

## Database schema

### subscription_plans

Defines available subscription plans.

Recommended columns:

- id
- code
- name
- description
- price_dzd
- duration_months
- features
- is_active
- created_at
- updated_at

Use JSONB for simple configurable feature limits.

Use numeric for monetary values.

### subscriptions

Represents a store's current subscription.

Recommended columns:

- id
- store_id
- plan_id
- status
- starts_at
- expires_at
- created_at
- updated_at

Supported statuses:

- active
- expired
- cancelled

A store should have at most one current subscription record.

Subscription history is preserved through invoices and verified payment records.

Do not introduce an organization layer.

### invoices

Represents a subscription purchase or renewal.

Recommended columns:

- id
- reference
- store_id
- plan_id
- amount_dzd
- currency
- duration_months
- plan_snapshot
- status
- paid_at
- expires_at
- created_at
- updated_at

Supported statuses:

- pending
- paid
- expired
- cancelled

Invoice references must be unique.

Snapshot the plan price, duration and relevant terms when creating an invoice.

Subsequent plan changes must not alter existing invoices.

### payments

Represents individual payment attempts.

Recommended columns:

- id
- invoice_id
- provider
- environment
- provider_transaction_id
- provider_order_number
- amount_dzd
- currency
- status
- payment_url
- provider_status
- failure_reason
- verified_at
- paid_at
- created_at
- updated_at

Supported statuses:

- initiating
- pending
- processing
- succeeded
- failed
- cancelled
- unknown

An invoice may have multiple payment attempts.

Provider transaction identifiers and order numbers must be uniquely constrained within their provider and environment.

Only one successful payment may fulfill an invoice.

Additional verified payments must be recorded and flagged for manual reconciliation.

### payment_events

Stores payment verification and webhook audit history.

Recommended columns:

- id
- payment_id
- event_type
- source
- payload
- signature_valid
- verification_status
- processing_error
- processed_at
- created_at

Avoid storing unnecessary personal information.

Never persist card information or sensitive banking credentials.

## NestJS module structure

```text
src/modules/
├── subscriptions/
│   ├── subscriptions.module.ts
│   ├── subscriptions.controller.ts
│   ├── subscriptions.service.ts
│   ├── subscriptions.scheduler.ts
│   ├── subscription-plans.service.ts
│   ├── subscription-access.guard.ts
│   └── dto/
├── invoices/
│   ├── invoices.module.ts
│   ├── invoices.service.ts
│   └── invoices.controller.ts
└── payments/
    ├── payments.module.ts
    ├── payments.controller.ts
    ├── payments.service.ts
    ├── payments.scheduler.ts
    ├── providers/
    │   ├── payment-provider.interface.ts
    │   └── sofizpay/
    │       ├── sofizpay.provider.ts
    │       ├── sofizpay.types.ts
    │       ├── sofizpay-signature.util.ts
    │       └── sofizpay.config.ts
    ├── webhooks/
    │   └── sofizpay-webhook.controller.ts
    └── dto/
```

The SofizPay provider must not directly activate subscriptions.

The payment service verifies payments.

The subscription service handles subscription activation and renewal.

## Subscription checkout workflow

1. Authenticate the user.
2. Verify ownership of the selected store.
3. Retrieve the selected subscription plan.
4. Verify the plan is active.
5. Calculate the payment amount server-side.
6. Create a pending invoice with immutable pricing terms.
7. Create a payment attempt.
8. Initiate the SofizPay transaction.
9. Persist the returned provider identifiers.
10. Return the payment URL.
11. Redirect the customer to the hosted payment gateway.
12. Wait for webhook notification or transaction reconciliation.
13. Independently verify the transaction.
14. Mark the payment successful and invoice paid.
15. Activate or extend the store subscription.

Never activate subscriptions based solely on a browser redirect.

Do not blindly retry payment initiation after a network timeout. The provider may have created the transaction before the connection failed.

Mark ambiguous payment attempts as unknown and reconcile them.

## Webhook endpoint

```http
POST /webhooks/sofizpay/cib
```

Expected event:

```text
cib.payment.updated
```

Example payload:

```json
{
    "event": "cib.payment.updated",
    "payment_status": "success",
    "transaction_id": "bb979126-4e55-49dd-8ecc-a1d59867d2b0",
    "cib_transaction_id": "5965287001",
    "order_id": "satim_order_a1b2c3d4",
    "order_number": "5965287001",
    "order_status": 2,
    "amount": 150000,
    "currency": "012",
    "error_code": "0",
    "action_code": 0,
    "resp_code": "00",
    "message": "cibsuccess1500005965287001",
    "signature": "URL_SAFE_BASE64_SIGNATURE"
}
```

## Webhook signature verification

SofizPay uses:

- RSA signatures.
- PKCS#1 v1.5 padding.
- SHA-256.
- URL-safe Base64 signature encoding.

Use Node.js crypto for verification.

Load the official SofizPay public key from trusted configuration.

Never trust a public key supplied inside a webhook request.

Rebuild the signed message using the exact provider-documented canonical format.

Compare the reconstructed message with the received message.

Verify the signature against the reconstructed message.

The supplied success example suggests the following format:

```text
cib + payment_status + amount + order_number
```

However, this format must be confirmed against the official webhook verification documentation before implementation, especially for failed payments.

Do not invent missing signature rules.

Reject invalid signatures.

Do not treat unsigned webhook fields as independently authenticated.

## Independent transaction verification

Production endpoint:

```http
GET https://sofizpay.com/cib-transaction-check/?order_number=ORDER_NUMBER
```

Sandbox endpoint:

```http
GET https://sofizpay.com/sandbox/cib-transaction-check/?order_number=ORDER_NUMBER
```

Example response:

```json
{
    "order_number": "2517039448",
    "orderStatus": 2,
    "errorCode": 0,
    "errorMessage": "Success",
    "respCode": "00",
    "destination_account": "CONFIGURED_SOFIZPAY_ACCOUNT",
    "Amount": "2333.25"
}
```

Before fulfilling an invoice, verify:

- The payment exists in the local database.
- The order number matches the stored provider order number.
- The provider transaction identifiers are consistent.
- orderStatus equals 2.
- Amount equals the expected invoice amount.
- destination_account equals the configured receiving account.
- The transaction belongs to the correct environment.
- The invoice has not already been fulfilled.

Only orderStatus 2 represents a successful payment.

Any other value must not activate a subscription.

A non-success status is not necessarily terminal. Distinguish pending, failed and cancelled transactions only when supported by documented provider status semantics.

## Monetary precision

All subscription prices are denominated in DZD.

The payment initiation endpoint accepts dinars.

The webhook amount is expressed in centimes.

The transaction verification endpoint returns Amount in dinars.

Example:

```text
Invoice amount: 1500.00 DZD
Webhook amount: 150000 centimes
Verification amount: 1500.00 DZD
```

Use decimal.js to normalize amounts.

Never compare monetary values using floating-point arithmetic.

Validate that DZD payment amounts contain no more than two decimal places.

Reject mismatched payment amounts.

## Idempotency and concurrency

Webhook deliveries may be repeated or arrive out of order.

Payment reconciliation and webhook processing may run concurrently.

Use database transactions and row-level locks or atomic conditional updates to guarantee that:

- A payment cannot be fulfilled twice.
- An invoice cannot activate a subscription twice.
- Concurrent payment attempts cannot extend the same subscription multiple times for one invoice.
- A successful payment cannot be downgraded by an older failed event.
- Subscription renewal and invoice fulfillment are atomic.

Perform external provider requests outside database transactions.

Revalidate local payment and invoice state inside the final transaction.

Record duplicate successful payments for manual reconciliation.

## Subscription activation

Subscriptions are store-scoped.

A user owning multiple stores may purchase independent subscriptions for each store.

For a new or expired subscription:

```text
starts_at = verified payment activation time
expires_at = starts_at + purchased duration
```

For renewal of an active subscription:

```text
expires_at = current expires_at + purchased duration
```

Do not discard remaining subscription time.

Use calendar months rather than fixed 30-day periods unless explicitly required by the business.

Define end-of-month behavior consistently.

Do not implement automatic card charging unless officially supported by SofizPay.

Monthly renewals require a new invoice and payment.

Do not implement plan upgrades, downgrades or prorated billing without explicit requirements.

## Subscription expiration

Implement a scheduled expiration job.

The job should:

- Find active subscriptions whose expiration timestamp has passed.
- Mark them expired.
- Trigger renewal reminders when configured.
- Remain safe when executed repeatedly.

Subscription access checks must evaluate expires_at directly.

Do not rely solely on the expiration job having executed.

## Feature access

Implement a reusable subscription access service or guard.

Supported feature examples:

- Automatic gold pricing.
- Public store visibility.
- Maximum published products.
- Advanced pricing history.
- Marketplace promotion.

Feature restrictions must be enforced server-side.

Do not delete store data when a subscription expires.

Expired stores must retain access to billing and renewal functionality.

The exact free and paid feature restrictions must come from project requirements.

## Payment reconciliation

Implement a scheduled reconciliation job for pending and unknown payments.

The job should:

- Retrieve a bounded batch of eligible payments.
- Verify transactions with SofizPay.
- Apply verified status changes.
- Recover payments when webhooks are missing.
- Respect provider rate limits.
- Prevent overlapping executions.
- Use bounded retries and configurable backoff.

If an ambiguous payment attempt has no provider order number, flag it for manual reconciliation unless the provider offers a documented lookup by invoice reference.

Never invent undocumented reconciliation endpoints.

## API endpoints

### Subscription plans

```http
GET /subscription-plans
```

### Store subscriptions

```http
GET /stores/:storeId/subscription
POST /stores/:storeId/subscription/checkout
GET /stores/:storeId/subscription/invoices
```

### Payments

```http
GET /payments/:paymentId
POST /payments/:paymentId/verify
```

### Webhooks

```http
POST /webhooks/sofizpay/cib
```

### Administrative endpoints

```http
GET /admin/payments
GET /admin/payments/:paymentId
POST /admin/payments/:paymentId/reconcile
GET /admin/subscriptions
```

All protected endpoints must enforce ownership or administrator authorization.

Rate-limit manual verification endpoints.

The webhook endpoint must not require customer authentication. It must instead enforce provider signature verification.

## Sandbox testing

Enable SofizPay Testing Mode in the provider application.

Use sandbox endpoints only for sandbox payments.

Verify the exact sandbox transaction initiation endpoint from official documentation.

Never mix sandbox and production transactions.

Test the complete payment lifecycle before enabling production payments.

## Security requirements

- Never trust frontend payment amounts.
- Never activate subscriptions from return URL parameters.
- Never trust unverified webhook payloads.
- Always verify the receiving account.
- Always verify transaction amounts.
- Always verify provider order identifiers.
- Never expose payment provider configuration unnecessarily.
- Redact personal information from HTTP request logs.
- Disable sensitive query-string logging for provider requests.
- Use HTTPS.
- Enforce request timeouts.
- Avoid logging complete payment URLs.
- Never perform destructive financial migrations without approval.

## Testing requirements

Test the following scenarios:

- Successful payment initiation.
- Invalid provider response.
- Provider timeout during initiation.
- Successful signed webhook.
- Invalid webhook signature.
- Duplicate webhook delivery.
- Out-of-order webhook delivery.
- Unknown transaction identifier.
- Incorrect receiving account.
- Incorrect payment amount.
- Centime-to-dinar conversion.
- Non-success orderStatus.
- Missing webhook recovered through reconciliation.
- Concurrent verification requests.
- Duplicate successful payments for one invoice.
- New subscription activation.
- Active subscription renewal.
- Expired subscription renewal.
- Subscription expiration.
- Unauthorized store access.
- Sandbox and production isolation.

## Agent behavior

- Follow nestjs-backend, drizzle-postgresql and code-review skills.
- Inspect existing project conventions.
- Reuse existing authentication and store ownership logic.
- Keep payment processing independent from subscriptions.
- Avoid unnecessary billing abstractions.
- Do not introduce Redis or BullMQ unless justified.
- Do not invent SofizPay API capabilities.
- Do not implement recurring card charging without documentation.
- Report missing provider documentation as a blocker.
- Never claim successful payment integration without testing.

## Definition of done

- Stores can initiate subscription payments.
- Customers are redirected to the hosted gateway.
- Provider transactions are persisted.
- Webhook signatures are verified.
- Payments are independently verified.
- Amounts and receiving accounts are validated.
- Duplicate payments cannot duplicate subscription activation.
- Subscriptions activate, renew and expire correctly.
- Missing webhooks can be recovered through reconciliation.
- Sandbox tests, type checks and production builds pass.
