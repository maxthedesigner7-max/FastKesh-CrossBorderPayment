# FastKesh Merchant API

Accept mobile-money payments in Bangladesh (bKash / Nagad / Rocket) and settle
your balance on-chain as USDT (TRC20).

- **Base URL (local dev):** `http://localhost:8080`
- **Content type:** `application/json` for every request and response body
- **Versioning:** the payment + settlement API is under `/api/v1`. Breaking
  changes get a new prefix; additive fields do not.

> The hosted checkout (`/api/pay/**`) and onboarding (`/api/public/**`) endpoints
> are public. Everything under `/api/v1/**` requires your API key.

---

## Authentication

Send your secret key as a bearer token on every `/api/v1` request:

```
Authorization: Bearer sk_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

- Keys are issued when your account is approved. The key is shown **once** — store
  it in a secret manager, never in source control or the browser.
- **Scope:** a key authenticates `/api/v1/**` and nothing else. It is not a merchant
  portal credential: changing your settlement wallet, IP allowlist, webhook or the
  key itself takes a portal sign-in.
- **Account status:** the API answers only while your account is **active**. Before
  FastKesh has verified and activated it, or while it is suspended, every call gets
  `403` with an `{"error": …}` saying which.
- **IP allowlist:** if you set `allowedIps` on your account, requests from any
  other source get `403` with `{"error":"Forbidden: Unauthorized IP address (…)"}`.
- **Rate limit:** roughly one request per second per key. Over that you get
  `429` with `{"error":"Rate limit exceeded. Try again in a second."}`. Back off
  and retry.
- A missing or unknown key falls through to `401`.

Keep the key server-side. All calls in this guide are server-to-server.

---

## Quickstart

1. **Create a payment** → you get a `paymentPageUrl` and the exact `localAmount`
   the customer must pay.
2. **Redirect the customer** to `paymentPageUrl` (or render your own page against
   the public checkout endpoints).
3. The customer pays the displayed amount from their bKash/Nagad/Rocket app.
4. FastKesh matches the incoming payment and drives the transaction to
   `COMPLETED`.
5. You receive a **`payment.succeeded`** webhook. (Poll `GET /api/v1/payments/{id}`
   or the events feed as a fallback.)
6. Your USD balance grows. **Request a settlement** to withdraw it as USDT.

---

## Payments

### Create a payment

```
POST /api/v1/payments
POST /api/v1/payments/{targetCurrency}
```

`targetCurrency` may be given in the path or the body; the path wins if both are
present. Today the only supported value is `BDT`.

**Request**

| field         | type    | required | notes |
|---------------|---------|----------|-------|
| `externalId`  | string  | yes      | Your own id for this payment. `^[a-zA-Z0-9_\-]+$`, ≤ 128 chars. Unique among **your** payments (other merchants' ids never collide with yours). Used as the idempotency handle and echoed on every webhook. |
| `amount`      | decimal | yes      | Amount in USD, ≥ 0.01. FastKesh converts to BDT at the current rate. |
| `targetCurrency` | string | yes*   | ISO-4217, uppercase. `BDT`. Not required if given in the path. |
| `metadata`    | string  | no       | Free-form, ≤ 500 chars. Returned as-is on reads and webhooks. |
| `redirectUrl` | string  | no       | Where the hosted checkout sends the customer when done. ≤ 2048 chars. |
| `callbackUrl` | string  | no       | Per-payment webhook URL. Overrides your account webhook URL for this payment only. ≤ 2048 chars; must be a public http(s) URL (see [Allowed URLs](#delivery)) or the request is rejected with `400`. |

```bash
curl -X POST http://localhost:8080/api/v1/payments \
  -H "Authorization: Bearer sk_live_..." \
  -H "Content-Type: application/json" \
  -d '{
    "externalId": "order-10432",
    "amount": 25.00,
    "targetCurrency": "BDT",
    "metadata": "{\"cart\":\"10432\"}",
    "redirectUrl": "https://shop.example.com/thanks",
    "callbackUrl": "https://shop.example.com/hooks/fastkesh"
  }'
```

**Response `201 Created`**

```json
{
  "paymentId": "6b1c…",
  "externalId": "order-10432",
  "state": "ASSIGNED",
  "usdAmount": 25.00,
  "localAmount": 3062.47,
  "targetCurrency": "BDT",
  "fxRate": 122.4988,
  "paymentPageUrl": "http://localhost:8080/pay/uXm…",
  "metadata": "{\"cart\":\"10432\"}",
  "expiresAt": "2026-09-06T05:10:00"
}
```

**`localAmount` is exact and unique.** FastKesh adds a 1–99 paisa marker derived
from your `externalId` so that no two concurrently-open payments to the same
collection wallet share an amount. Show the customer `localAmount` to the paisa
and tell them to pay exactly that — it is what makes automatic confirmation
reliable. Do not round it.

`state` on creation is `ASSIGNED` (a collection wallet/agent is reserved and
shown on the checkout page). If no capacity is available the payment may be
`INIT` briefly; the checkout page handles this.

### Get a payment

```
GET /api/v1/payments/{paymentId}
GET /api/v1/payments/by-external/{externalId}
```

Use `by-external` for reconciliation when you only kept your own id. It looks only
among your payments: `404` if you have none with that `externalId`. By
`paymentId`, a payment that belongs to another merchant answers `403`.

**Response `200`**

```json
{
  "paymentId": "6b1c…",
  "externalId": "order-10432",
  "state": "COMPLETED",
  "event": "payment.succeeded",
  "usdAmount": 25.00,
  "localAmount": 3062.47,
  "targetCurrency": "BDT",
  "fxRate": 122.4988,
  "provider": "BKASH",
  "providerReference": "TX1A2B3C4D",
  "customerTrxId": "8N7A6S5D4F",
  "failureReason": null,
  "createdAt": "2026-09-06T04:40:00",
  "updatedAt": "2026-09-06T04:41:12",
  "completedAt": "2026-09-06T04:41:12"
}
```

Fields that are null are omitted from the JSON (the API serialises non-null only).
Treat any absent key as null.

**`state` values**

| state           | meaning |
|-----------------|---------|
| `INIT`          | Created, no collection capacity assigned yet. |
| `ASSIGNED`      | Wallet/agent reserved, waiting for the customer to pay. |
| `PENDING_MATCH` | Customer said "I've paid" (or a payment sighting is being worked). Confirmation in progress — the customer is never blocked. |
| `COMPLETED`     | Payment matched and settled to your USD balance. Terminal. |
| `EXPIRED`       | The window closed with no matching payment. Terminal. |
| `DISPUTED` / `REFUNDED` | Manual states set by operations. |

`event` maps state to the webhook event name (`payment.succeeded`,
`payment.failed`, `payment.pending`, …).

### Events feed (webhook fallback)

```
GET /api/v1/payments/events?since=2026-09-06T00:00:00
```

Every payment of yours whose state changed since `since` (ISO-8601 local
date-time, default: last 24h), oldest first, capped at 100.

```json
{
  "events": [ { …same shape as Get a payment… } ],
  "nextSince": "2026-09-06T04:41:12",
  "hasMore": false
}
```

Poll on a schedule, persist `nextSince`, and pass it back on the next call. When
`hasMore` is `true` there are more than 100 changes — call again immediately with
the returned `nextSince`. `since` that doesn't parse returns `400`.

This feed is a safety net for missed webhooks, not a replacement — it does not
carry `payout.*` events.

---

## Hosted checkout (informational)

Redirecting the customer to `paymentPageUrl` is the simplest integration. That
page is served by these public endpoints (no auth — the URL token is the
capability):

| endpoint | purpose |
|----------|---------|
| `GET /api/pay/{token}` | Payment + masked agent details for rendering. Includes `bkashEnabled`. |
| `GET /api/pay/{token}/status` | Lightweight `{ state, completedAt }` poll (checkout polls every ~5s). |
| `POST /api/pay/{token}/confirm` | Customer clicks "I've paid", optional `{ "trxId": "…" }`. Moves the payment to `PENDING_MATCH` and asks the matcher; **never completes the swap on the customer's word alone.** |
| `POST /api/pay/{token}/bkash/create` | Starts an official bKash PGW checkout; returns `{ bkashUrl, paymentId }` to redirect to. Only when `bkashEnabled`. |
| `GET /api/pay/bkash/callback` | bKash redirect target; FastKesh executes and records the payment, then bounces the customer back to `/pay/{token}`. |

If you build your own page, drive it from these same endpoints.

---

## Crypto settlement

Your collected balance is held in **USD**. Withdrawing it sends **USDT on TRON
(TRC20)** to an address you control (self-custody).

> The old `/api/v1/payouts/**` API (fiat disbursement to *your* customers via an
> agent) is **deprecated and disabled** — those endpoints return `410 Gone`.
> FastKesh settles in crypto only.

### Check balance

```
GET /api/v1/balance
```

```json
{
  "currency": "USD",
  "available": 412.30,
  "reserved": 100.00,
  "withdrawable": 412.30,
  "settlement": {
    "currency": "USDT",
    "network": "TRON",
    "address": "T…",
    "minUsd": 10
  }
}
```

- `available` — spendable now.
- `reserved` — locked by settlement requests that are `REQUESTED` / `APPROVED` /
  `SUBMITTED`.
- A settlement request debits `available` immediately; a `FAILED` / `REJECTED`
  request credits it straight back.

### Set the settlement address

```
PUT /api/v1/settlements/config
```

```json
{ "address": "T…", "minUsd": 25, "autoPayoutEnabled": false }
```

All fields optional; only the ones you send are changed. `address` must be a
TRON (TRC20) address (`T…`, 30–40 chars). Returns the stored config.

### Request a settlement

```
POST /api/v1/settlements
```

| field            | type    | required | notes |
|------------------|---------|----------|-------|
| `amount`         | decimal | yes      | USD, ≥ the greater of your `minUsd` and the platform floor (`10`). |
| `address`        | string  | no       | Override the configured address for this withdrawal. TRON address. |
| `idempotencyKey` | string  | no       | Reuse to make retries safe — the same key returns the original request. |

```bash
curl -X POST http://localhost:8080/api/v1/settlements \
  -H "Authorization: Bearer sk_live_..." \
  -H "Content-Type: application/json" \
  -d '{ "amount": 150.00, "idempotencyKey": "wd-2026-09-06-a" }'
```

**Response `201 Created`**

```json
{
  "id": "8b41…",
  "merchantId": "811f…",
  "amountUsd": 150.00,
  "amountToken": 150.00,
  "tokenCurrency": "USDT",
  "network": "TRON",
  "toAddress": "T…",
  "status": "APPROVED",
  "txHash": null,
  "confirmations": 0,
  "idempotencyKey": "wd-2026-09-06-a",
  "approvedBy": "auto",
  "failureReason": null,
  "requestedAt": "2026-09-06T04:26:36",
  "approvedAt": "2026-09-06T04:26:36",
  "broadcastAt": null,
  "confirmedAt": null
}
```

Common `400` bodies: `{"error":"amount is below the minimum settlement of 25 USD"}`,
`{"error":"insufficient balance: available 120.00 USD, requested 150.00"}`,
`{"error":"address does not look like a TRON (TRC20) address"}`,
`{"error":"no settlement address — pass 'address' or set one in the settlement config"}`.

### List / get settlements

```
GET /api/v1/settlements
GET /api/v1/settlements/{id}
```

`{id}` returns `403` for another merchant's settlement, `404` if unknown.

### Settlement state machine

```
REQUESTED ──approve──▶ APPROVED ──broadcast──▶ SUBMITTED ──confirm──▶ CONFIRMED
    │                     │                        │
    └── REJECTED          └────────── FAILED ◀──────┘
```

| status      | meaning |
|-------------|---------|
| `REQUESTED` | Created, USD reserved, awaiting approval. Amounts below the auto-approve threshold skip straight to `APPROVED` (`approvedBy: "auto"`) — up to a daily allowance of auto-approved settlements per merchant; past it, requests wait for approval whatever their size. |
| `APPROVED`  | Cleared for broadcast. A background job picks it up within ~15s. |
| `SUBMITTED` | Broadcast on-chain (`txHash` set); waiting for confirmations. |
| `CONFIRMED` | Enough confirmations — funds have left the platform. Terminal. Fires `payout.completed`. |
| `FAILED`    | Validation / broadcast / on-chain failure. Reserve credited back. Terminal. Fires `payout.failed`. |
| `REJECTED`  | An admin declined it. Reserve credited back. Terminal. Fires `payout.failed`. |

Track a settlement to completion via the `payout.completed` / `payout.failed`
webhooks or by polling `GET /api/v1/settlements/{id}`.

---

## Webhooks

FastKesh POSTs a JSON body to your webhook URL (account-level, or the payment's
`callbackUrl`) when a payment or settlement changes state.

### Delivery

- `POST`, `Content-Type: application/json`.
- Headers:
  - `X-FastKesh-Signature` — lowercase hex HMAC-SHA256 (see below).
  - `X-FastKesh-Timestamp` — Unix seconds, the value signed alongside the body.
- Sent as soon as the change is committed — the first attempt is immediate.
- Respond `2xx` quickly (do your work asynchronously). Any non-2xx, a connect
  timeout (5 s) or a read timeout (10 s) is a failure; the status code your
  endpoint returned is shown in the portal's webhook log.
- **Retries:** up to 5 attempts in total — after the first failure, again at
  1 min, 5 min, 15 min and 1 h. After the last failed attempt the delivery is
  marked `FAILED` and not retried — reconcile via
  `GET /api/v1/payments/events` or `GET /api/v1/settlements`.
- **Allowed URLs:** `https://` (or `http://`) to a host that resolves to a
  public internet address. URLs pointing at localhost, private / link-local
  networks, or containing a username/password are rejected with `400` when you
  save them (and refused at delivery time). This applies to the account webhook
  and to a payment's `callbackUrl`.
- Deliveries are **not ordered** and may arrive more than once. De-duplicate on
  (`event`, `paymentId`/`payoutId`, `status`) and treat webhooks as hints to go
  read the authoritative resource.

### Verifying the signature

Signed string is `timestamp + "." + rawBody`, key is your webhook secret
(`whsec_…`), digest is HMAC-SHA256 as lowercase hex.

```js
// Node — Express raw body
const crypto = require("crypto");

function verify(req) {
  const ts = req.header("X-FastKesh-Timestamp");
  const sig = req.header("X-FastKesh-Signature");
  const expected = crypto
    .createHmac("sha256", process.env.FASTKESH_WEBHOOK_SECRET)
    .update(ts + "." + req.rawBody)          // rawBody: exact bytes received
    .digest("hex");
  const ok =
    sig &&
    crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  if (!ok) throw new Error("bad signature");
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) throw new Error("stale");
}
```

```python
# Python
import hashlib, hmac, time

def verify(raw_body: bytes, ts: str, sig: str, secret: str) -> bool:
    expected = hmac.new(secret.encode(), f"{ts}.".encode() + raw_body,
                        hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, sig or ""):
        return False
    return abs(time.time() - int(ts)) <= 300
```

Reject anything that fails the signature check or is older than a few minutes.
Sign against the **exact bytes** you received — re-serialising the JSON changes
the signature.

### Payment events

`event` is one of `payment.succeeded`, `payment.failed`, `payment.pending`.

```json
{
  "event": "payment.succeeded",
  "status": "succeeded",
  "paymentId": "6b1c…",
  "externalId": "order-10432",
  "amount": 25.00,
  "currency": "USD",
  "localAmount": 3062.47,
  "targetCurrency": "BDT",
  "fxRate": 122.4988,
  "provider": "BKASH",
  "providerReference": "TX1A2B3C4D",
  "customerTrxId": "8N7A6S5D4F",
  "agentId": "f0…",
  "failureReason": null,
  "metadata": "{\"cart\":\"10432\"}",
  "timestamp": 1788654072
}
```

| event | when |
|-------|------|
| `payment.pending`   | Customer indicated they paid; confirmation in progress. Informational — do **not** fulfil on this. |
| `payment.succeeded` | Payment matched and credited. Safe to fulfil the order. |
| `payment.failed`    | The payment window expired (or was failed by operations). `failureReason` is set. |

Null fields are omitted. `amount` is your USD settlement amount; `localAmount` is
what the customer paid in BDT.

### Settlement events

`event` is `payout.completed` or `payout.failed`.

```json
{
  "event": "payout.completed",
  "status": "completed",
  "payoutId": "8b41…",
  "idempotencyKey": "wd-2026-09-06-a",
  "amountUsd": 150.00,
  "amountToken": 150.00,
  "tokenCurrency": "USDT",
  "network": "TRON",
  "toAddress": "T…",
  "txHash": "9f2c…",
  "confirmations": 20,
  "failureReason": null,
  "timestamp": 1788654400
}
```

`payout.failed` covers both `FAILED` and `REJECTED`; `failureReason` carries the
detail. In both cases the USD reserve has already been credited back to your
balance.

---

## Errors

| status | body | meaning |
|--------|------|---------|
| `400`  | `{"error":"…"}` | Validation failed. Message is human-readable. |
| `401`  | —              | Missing / unknown API key. |
| `403`  | `{"error":"…"}` or empty | Account not active (pending verification or suspended), IP not allowlisted, or the resource belongs to another merchant. |
| `404`  | `{"error":"…"}` | Unknown id / token. |
| `422`  | `{"error":"…","category":"…"}` | Onboarding only — prohibited business category. |
| `429`  | `{"error":"Rate limit exceeded…"}` | Slow down. |
| `5xx`  | `{"error":"…"}` | Transient. Retry with backoff; use `idempotencyKey` on writes. |

Field-validation errors on `POST /api/v1/payments` come back from the global
handler with the offending field's message (e.g. `amount must be at least 0.01`).

---

## Testing

The stack ships with mock rails so the whole flow runs locally with no external
accounts:

- **`app.provider.bkash.mode=mock`** (default) — `POST /api/pay/{token}/bkash/create`
  returns a local mock "pay now" page. `GET /api/pay/bkash/mock/{paymentId}` is
  served **only** in this mode (404 otherwise). Set `=sandbox` with the four
  `BKASH_*` credentials to hit the real bKash sandbox; `=live` for production.
- **`app.crypto.tron.mode=mock`** (default) — settlements broadcast a fabricated
  tx hash and confirm after a few seconds, so `REQUESTED → CONFIRMED` runs end to
  end. Set `=live` with a funded hot wallet (`TRON_HOT_KEY`, `TRON_HOT_ADDRESS`,
  `TRON_USDT_CONTRACT`) for real transfers.
- **`app.crypto.settlement.auto-approve-below-usd`** (default `200`) — requests at
  or above this stay `REQUESTED` for manual approval; below it auto-approve…
- **`app.crypto.settlement.auto-approve-daily-usd`** (default `200`) — …until the
  merchant's auto-approved settlements in the last 24 hours (this one included)
  would exceed this. Then they wait for approval too, so splitting a large
  settlement into small ones doesn't skip review.

To exercise a payment without a real customer: create it, then post a matching
sighting through the SMS gateway or drive the bKash mock callback.

---

## Onboarding & KYB

Before you get an API key:

```
GET  /api/public/merchants/prohibited-categories   → ["gambling","betting",…]
POST /api/public/merchants/apply
```

**Apply body**

| field | required | notes |
|-------|----------|-------|
| `businessName` (or `firstName` + `lastName`) | yes | |
| `email` | yes | Must be unique. |
| `category` | yes | Rejected with `422` if prohibited. |
| `phone`, `website`, `countryCode` (default `BD`), `registrationNo`, `ownerName`, `useCase`, `expectedMonthlyVolumeUsd` | no | Feeds the KYB review. |

A clean application lands as `PENDING` / `kybStatus = SUBMITTED`. An admin
reviews it, verifies KYB, and activates the account — at which point your API key
and webhook secret are issued.
