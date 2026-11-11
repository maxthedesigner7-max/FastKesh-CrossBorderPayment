# Merchant Guide

Everything a merchant needs to collect payments from customers in Bangladesh and
get the money out. For how the platform works underneath, read
[`platform-overview.md`](platform-overview.md) first. For the REST API, see
[`merchant-api.md`](merchant-api.md).

---

## What you can do with FastKesh

- Collect payments from customers in Bangladesh who pay with **bKash, Nagad, or
  Rocket** — no card, no bank transfer from them.
- Receive a **USD balance** the moment a payment confirms (seconds, not days).
- Withdraw that balance as **USDT** on TRON to a wallet you control, or as
  **BDT** to a Bangladeshi bank account.
- Track every payment to settlement, get **webhooks** on state changes, and
  reconcile against an events feed.

You never touch taka, mobile-money APIs, or foreign-exchange operations
yourself. You quote in USD; FastKesh does the rest.

---

## Getting started

### 1. Apply

Submit the onboarding form on the FastKesh site (or `POST
/api/public/merchants/apply`). You provide:

| Field | Required | Notes |
|-------|----------|-------|
| Business name | Yes | Legal or trading name. |
| Contact email | Yes | Must be unique. This becomes your portal login. |
| Business category | Yes | Used for compliance screening. |
| Phone, website, country, registration number, owner name, use case, expected monthly volume | No | Speeds up the KYB review. |

**Prohibited categories are refused immediately.** FastKesh does not onboard
gambling, betting, casinos, lotteries, adult content, unlicensed forex, binary
options, crypto exchanges, or unlicensed lending. The current list is available
at `GET /api/public/merchants/prohibited-categories`.

### 2. KYB review

A clean application lands as **PENDING** with KYB status **SUBMITTED**.
FastKesh Operations reviews your business, may ask for documents, and then
verifies KYB and activates the account.

### 3. Activation

When your account goes live you receive:

- **An API key** — shown **once**. Store it in a secret manager. It is your
  bearer token for every `/api/v1` request.
- **A webhook secret** (`whsec_…`) — used to verify that webhooks really came
  from FastKesh.

You can now log in to the merchant portal and start creating payments.

---

## The merchant portal at a glance

| Page | What it's for |
|------|---------------|
| **Dashboard** | Available balance, 24-hour volume, earnings, recent deposits and withdrawals. |
| **Payments** | Create a hosted checkout link for a customer and track it to settlement. |
| **Transactions** | Every collection, with its state, amounts, and FX rate. |
| **Balances** | Your USD balance (and taka balance, if you use BDT withdrawals). |
| **Withdrawals** | Request a BDT bank payout and see its status. |
| **Disputes** | Raise a dispute on a completed transaction and track the outcome. |
| **Webhook logs** | The last deliveries FastKesh attempted to your endpoint, with response codes and payloads. |
| **API keys** | Your key, webhook URL and secret, allowed-IP list, sandbox toggle, and a "fire test webhook" button. |
| **Profile / Security** | Account details, password, two-factor. |

---

## Taking a payment

There are two ways to integrate. Both end with the same hosted checkout page and
the same webhooks.

### Option A — Hosted checkout (simplest)

1. **Create the payment** — in the portal (*Payments → New payment*) or via
   `POST /api/v1/payments` with a USD `amount` and your own `externalId`.
2. FastKesh returns a **`paymentPageUrl`** and the exact **taka amount** the
   customer must pay.
3. **Send the customer to that URL.** The page shows the amount, the mobile-money
   options, a countdown, and (for the SMS-forwarder rail) the agent wallet to
   send to. It confirms itself as soon as the payment lands.
4. When the payment confirms you get a **`payment.succeeded`** webhook and the
   customer is redirected to your `redirectUrl` (if you set one).

### Option B — Full API integration

Drive your own checkout UI against the public payment endpoints
(`GET /api/pay/{token}`, `.../status`, `.../confirm`, and the provider-specific
create endpoints). The lifecycle, matching, and webhooks are identical. See
[`merchant-api.md`](merchant-api.md).

### The exact-amount rule

FastKesh gives every open payment a **unique taka amount** — the converted
figure rounded up to whole taka, plus a 1–99 paisa marker (e.g. `৳2,856.47`).

> **Show the customer this amount to the paisa, and tell them to pay exactly it.**
> Do not round it. The exact amount is what lets FastKesh match an incoming
> mobile-money payment to your order automatically and instantly. A rounded
> payment may not auto-confirm.

The amount is held for **30 minutes**. After that the payment expires and you
get a `payment.failed` webhook; create a new one if the customer still wants to
pay.

### Tracking a payment to completion

| Signal | Use it for |
|--------|-----------|
| **`payment.succeeded` webhook** | The trigger to deliver the goods/service. Safe to fulfil. |
| **`payment.pending` webhook** | The customer said they paid; confirmation is in progress. **Do not fulfil on this.** |
| **`payment.failed` webhook** | The payment window expired or was failed by Operations. |
| **`GET /api/v1/payments/{id}`** | Authoritative current state. Poll this if a webhook is late. |
| **`GET /api/v1/payments/events?since=…`** | Catch-up feed of every payment that changed state since a timestamp. Your safety net for missed webhooks. |

Creating a payment with an `externalId` you have used before returns the
**existing** payment — retries are safe. Your ids are yours alone: another
merchant using the same order id never touches your payments.

---

## Your balance

`GET /api/v1/balance` (or the portal Balances page) reports:

| Field | Meaning |
|-------|---------|
| `available` | USD you can withdraw right now. |
| `reserved` | USD locked by settlement requests that are in flight. |
| `withdrawable` | What you can request in a new settlement. |

A settlement request debits `available` immediately. If it later fails or is
rejected, that amount is credited straight back.

---

## Getting paid out

### Crypto settlement — USDT on TRON (TRC20)

This is the primary path. FastKesh settles in crypto to an address **you
control** (self-custody).

1. **Set your address** — `PUT /api/v1/settlements/config` with a TRON address
   and, optionally, a minimum settlement size.
2. **Request a settlement** — `POST /api/v1/settlements` with a USD `amount`
   (at least the greater of your minimum and the platform floor of $10). Pass an
   `idempotencyKey` so retries return the original request.
3. **Track it** through these states:

| Status | Meaning |
|--------|---------|
| `REQUESTED` | Created, USD reserved, awaiting approval. Small amounts auto-approve. |
| `APPROVED` | Cleared for sending. |
| `SUBMITTED` | Sent — a transaction hash is set; waiting for confirmations. |
| `CONFIRMED` | Funds have left FastKesh. Terminal. Fires `payout.completed`. |
| `FAILED` / `REJECTED` | Did not go through. Your USD reserve is credited back. Fires `payout.failed`. |

Requests at or above a configurable threshold wait for Operations approval;
below it they auto-approve, up to a daily allowance — after that, further
requests that day wait for approval too. FastKesh may run settlement in a **manual mode**
where Operations sends the USDT from a treasury wallet and records the hash —
from your side the states and webhooks are the same.

> The old fiat customer-payout API (`/api/v1/payouts/**`) is **retired** and
> returns `410 Gone`. FastKesh settles your balance in crypto, or as a BDT bank
> transfer to *you* (below) — it does not disburse to your customers.

### BDT bank withdrawal

From the merchant portal you can withdraw to a **Bangladeshi bank account in
taka**. You enter the amount and the bank details; Operations approves it, an
agent delivers the funds, and the withdrawal is marked complete. A payout fee
(set on your account, default zero) is deducted. This path is manual and slower
than crypto settlement — use it when you need local currency.

---

## Fees — what you actually pay

FastKesh's margin is built into the FX rate as a **spread** (a percentage on top
of the base rate). You quote in USD; the customer pays taka at the rate
including the spread.

At settlement, most of that spread comes **back to you** as a rebate — with the
default split, your net cost is about **10% of the spread**, and there are no
separate per-transaction fees on collections.

> Example: base rate `112.00`, spread `2%`. On a `$25` payment the customer pays
> `৳2,856.xx`, the platform margin is `$0.50`, and after the rebate your net
> cost is about **$0.05**. You are credited roughly **$24.95**.

Your exact spread and rebate share are set by Operations and can be tuned per
corridor. BDT bank withdrawals carry a separate payout fee (default zero).

---

## Webhooks

FastKesh POSTs JSON to your webhook URL (set per account, or per payment via
`callbackUrl`) whenever a payment or settlement changes state.

- **Events:** `payment.succeeded`, `payment.failed`, `payment.pending`,
  `payout.completed`, `payout.failed`.
- **Headers:** `X-FastKesh-Signature` (hex HMAC-SHA256) and
  `X-FastKesh-Timestamp` (Unix seconds).
- **Verify every webhook.** Compute HMAC-SHA256 over `timestamp + "." + rawBody`
  with your webhook secret and compare. Reject anything that fails or is more
  than a few minutes old. Sign the **exact bytes** you received.
- **Respond `2xx` fast** and do your work asynchronously.
- **Retries:** up to 5 attempts with backoff (~1m, 5m, 15m, 1h). After that the
  delivery is marked failed — reconcile via the events feed.
- Deliveries are **not ordered** and may arrive **more than once**. De-duplicate
  on `(event, paymentId/payoutId, status)` and treat every webhook as a hint to
  go read the authoritative resource.

The portal's *API keys* page has a **"fire test webhook"** button that sends a
sample `payment.succeeded` to your endpoint.

---

## Disputes

Open a dispute from the merchant portal (*Disputes → New*) on a completed
transaction, with a reason. The transaction moves to `DISPUTED` and Operations
investigates.

| Outcome | What happens |
|---------|--------------|
| Resolved / Rejected | The transaction stands. No money moves. |
| Refunded | The swap is reversed — your payout for that transaction is clawed back. |

Use disputes for genuine settlement discrepancies, not for chargebacks — the
customer has no account and no chargeback mechanism.

---

## Security

- **Keep the API key server-side.** It is a bearer token; anyone with it can
  create payments and request settlements. Never put it in a browser, mobile
  app, or source control.
- **Regenerate immediately** if a key is exposed (portal → *API keys* →
  regenerate). The old key stops working at once.
- **IP allowlist.** Set `allowedIps` on your account to restrict `/api/v1`
  calls to your servers. Requests from other addresses get `403`.
- **Sandbox mode** uses mock rails so you can exercise the whole flow with no
  real money. Toggling sandbox regenerates your key.
- **Webhook secret** is separate from the API key — it only verifies inbound
  webhooks. Rotate it if exposed.

---

## Limits

| Limit | Value |
|-------|-------|
| API rate limit | ~1 request/second per key (`429` over that — back off and retry) |
| Payment amount | ≥ $0.01 USD |
| Payment window | 30 minutes |
| Settlement minimum | greater of your configured minimum and $10 |
| Supported destination currency | BDT (Bangladesh) |

---

## FAQ

**How fast does the money arrive?**
Your USD balance is credited the moment the payment confirms — typically
seconds after the customer pays. Withdrawing it to USDT is minutes; to a BDT
bank account is manual and slower.

**What if the customer pays the wrong amount?**
A payment that doesn't match the exact quoted amount won't auto-confirm. It sits
in the confirmation queue for Operations, who can match or fail it manually.

**What if I miss a webhook?**
Poll `GET /api/v1/payments/{id}` for one payment, or
`GET /api/v1/payments/events?since=…` for a catch-up feed. Webhooks are a
convenience, not the source of truth.

**Can I refund a customer?**
Not directly — the customer has no account. Raise a dispute; if Operations
refunds it, the swap is reversed on your side and you settle the customer
out-of-band.

**Do I need mobile-money accounts of my own?**
No. The agent SMS-forwarder rail works with agents' own wallets. Official
provider rails are used where merchant provider accounts exist, but that is
handled by FastKesh.

**Where's the API reference?**
[`merchant-api.md`](merchant-api.md) — full endpoint, field, error, and webhook
documentation with code samples.
