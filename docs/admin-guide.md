# Operations Guide

For FastKesh Operations — the people who review applications, onboard agents,
set FX rates, approve money movements, resolve disputes, and keep the
confirmation engine healthy. Read [`platform-overview.md`](platform-overview.md)
first; this guide assumes you know the atomic swap, the transaction lifecycle,
and the confirmation rails.

Everything here is done from the **admin portal**.

---

## The admin portal at a glance

| Section | Page | What you do here |
|---------|------|------------------|
| **People** | Agents | Create, activate, suspend agents; set float limit, commission rate, supported currency; reset a portal password; manage SMS-forwarder devices; view an agent's ledger. |
| | Merchants | Review applications, verify KYB, activate/suspend; set commission rate, payout fee, corridor overrides. |
| | Customers | Read-only directory of payout recipients (there is no customer account). |
| **Money** | Transactions | Every collection. Manually verify or force-complete a stuck one. |
| | Withdrawals | Every merchant BDT bank payout. |
| | Balances | Platform and per-account balances (derived from the ledger). |
| | Crypto Settlements | Merchant USDT settlement queue — approve, reject, mark as paid. |
| | Agent deposits | Agent float top-up requests — approve (credits float) or reject. |
| | Agent withdrawals | Agent commission payout requests — approve (debits ledger), mark as sent. |
| | Merchant Payouts | Merchant BDT bank withdrawal requests — approve (runs the reverse swap), complete. |
| | Interest Rates | Platform interest settings. |
| **Operations** | Wallet Sightings | Raw inbound payment evidence from every rail. Work the unmatched ones. |
| | Payment rails | Per-rail status (OFF / MOCK / SANDBOX / LIVE) and 24-hour counts. |
| | Reconciliation | Unmatched bank lines — assign to an agent or dismiss. |
| | FX & spreads | Base rate + spread per currency. **Maker-checker.** |
| | Disputes | Merchant disputes — investigate, resolve, or refund. |
| | Risk radar | Automated risk alerts (velocity, large amount, corridor spike). |
| | Reports | Downloadable activity summaries. |
| **Settings** | Team & Roles | Admin accounts and roles (`ADMIN` / `SUPER_ADMIN`). Administrator accounts and roles are managed by a `SUPER_ADMIN` only. |
| | API keys / Webhook logs | Platform-level API keys and outbound platform webhooks. |
| | Support | Support ticket queue. |
| | Audit log | Every admin action, immutable. |

The **Dashboard** carries an *Ops health* panel — the fastest read on whether
the platform is working (see [Watching the engine](#watching-the-engine)).

---

## Merchant onboarding & KYB

```mermaid
stateDiagram-v2
    [*] --> PENDING: application submitted
    PENDING --> PENDING: request documents
    PENDING --> ACTIVE: KYB verified + activated
    ACTIVE --> SUSPENDED: policy / risk
    SUSPENDED --> ACTIVE: reinstated
```

1. **Application lands.** A merchant applies from the site. Prohibited
   categories (gambling, betting, adult, unlicensed forex, crypto exchange,
   unlicensed lending, …) are **refused automatically** before an account is
   created — you never see those. A clean application is `PENDING` with KYB
   status `SUBMITTED`, and you get a "New merchant application" notification.
2. **Review** on the Merchants page: business identity, registration number,
   website, stated use case, expected volume. Request documents if needed.
3. **Verify KYB and activate.** On activation the merchant's **API key and
   webhook secret are issued** (they see them once, in their own portal).
4. **Set commercial terms** on the merchant record:
   - **Commission rate** — the merchant's share of the FX spread that is
     rebated to them at settlement (default 90%).
   - **Payout fee rate** — the platform fee on a merchant *BDT bank*
     withdrawal (default 0%).
   - **Corridor override** — a per-currency commission rate that overrides the
     default for that merchant.
5. **Suspend / reinstate** at any time. A suspended merchant cannot create
   payments; existing balances are untouched.

---

## Agent onboarding & lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING: agent created
    PENDING --> ACTIVE: activated
    ACTIVE --> SUSPENDED: manual
    SUSPENDED --> ACTIVE: reinstated
    ACTIVE --> REJECTED: manual
```

**Create the agent** (Agents → new) with:

| Field | Notes |
|-------|-------|
| Full name, email, phone | Email is the portal login. Phone must match the SIM used by the SMS forwarder (legacy path) — the device-token path doesn't rely on it. |
| Supported currency | `BDT`. |
| Unique reference | The code the agent puts on bank transfers so their float top-ups can be attributed. |
| Float limit (USD) | Maximum USD float they may hold. Default **$10,000**. |
| Commission rate | Their share of the FX spread. Default **3%**. |
| — | Starting trust score is **1.00**. |

**Activate** once their details and first float deposit are in place — only
`ACTIVE` agents with enough float receive collections.

Other actions on the Agents page:

- **Reset portal password** → returns a one-time temporary password to hand to
  the agent (they change it on first sign-in).
- **Suspend** — stops new routing immediately.
- **SMS-forwarder devices** — list the agent's paired devices and **revoke** a
  lost one (a revoked device token stops working at once; the agent generates a
  new one from their portal).
- **Ledger** — the agent's full USD and BDT entry history.

An agent is eligible for a collection when they are `ACTIVE`, support the
currency, and hold USD float ≥ the payment amount. Among those, routing prefers
a **live SMS forwarder**, then a **higher trust score**, then **more float**.

---

## Money movements you approve

Four queues. Each is a separate page under **Money**.

### Agent float top-ups — *Agent deposits*

The agent transfers money to the FastKesh collection account and submits a
request with the transfer reference.

- **Verify** the transfer against the bank statement.
- **Approve** → a ledger `CREDIT` posts to the agent's USD (or BDT) float, and
  the agent is notified.
- **Reject** with a reason if the transfer can't be found.

> Approving credits real float. Do not approve on the agent's word — confirm the
> money arrived.

### Agent commission payouts — *Agent withdrawals*

The agent requests a payout of earned USD (cannot exceed their USD balance).

- **Approve** → the ledger `DEBIT` posts **once**, at approval.
- **Mark as sent / complete** once you've actually transferred the funds to the
  agent's bank.
- **Reject** with a reason (no ledger movement).

### Merchant crypto settlements — *Crypto Settlements*

The merchant requests USDT (TRON) to an address they control.

| Status | Meaning / your action |
|--------|----------------------|
| `REQUESTED` | USD reserved, awaiting approval. Requests **below the auto-approve threshold** (default **$200**) skip straight to `APPROVED` — until the merchant's auto-approved total for the last 24 hours would pass the **daily allowance** (default **$200**); after that every request waits here, so a large settlement split into small ones still reaches you. |
| `APPROVED` | Cleared to send. |
| `SUBMITTED` | Broadcast on-chain (tx hash set). |
| `CONFIRMED` | Done. Fires `payout.completed`. |
| `FAILED` / `REJECTED` | Reserve credited back. Fires `payout.failed`. |

With `SETTLEMENT_MODE=manual` (the current setup) nothing broadcasts
automatically: you send the USDT from the treasury wallet and record the tx
hash via **"Mark as paid"** → the settlement goes `CONFIRMED` and the merchant
gets `payout.completed`. **Reject** with a reason to bounce it back (reserve is
credited back).

### Merchant BDT bank withdrawals — *Merchant Payouts*

The merchant asks for taka to a Bangladeshi bank account.

**Approve** runs the **reverse atomic swap** in one transaction:

1. Merchant USD is debited (gross).
2. An agent with enough **BDT float** is selected to deliver the cash.
3. The agent's USD float is replenished (net of the merchant's payout fee).
4. The platform takes the payout fee.

Then the agent delivers the funds and **confirms delivery** with a reference;
you **mark it complete**.

> Approval is **blocked (503)** if there is no active BDT/USD FX rate — set one
> on *FX & spreads* first. This is deliberate: a stale rate would mis-pay the
> merchant and the agent.

---

## FX rates & spreads

On **FX & spreads**, each currency has a **base rate** and a **spread** (a
percentage). The customer is charged `base × (1 + spread%)`; the platform's
gross margin per transaction is `USD amount × spread%`, split at settlement
(merchant rebate / agent commission / platform — see the overview).

**Rate and spread changes are maker-checker.** One admin *proposes* the change;
a **different** admin approves it. The backend refuses same-user approval, so
testing needs two super-admin accounts. Corridor-specific merchant rates are set
on the merchant record, not here.

---

## Watching the engine

### Dashboard — *Ops health*

Refreshes every 30 seconds.

| Tile | Watch for |
|------|-----------|
| Match latency (mean / max) | Rising max = sightings arriving but not matching quickly. |
| Unmatched sightings + oldest age | Anything more than a few minutes old needs a look. |
| Settlements pending | Crypto settlements waiting for your approval. |
| In-flight USDT | Broadcast, not yet confirmed. |
| Failed settlements (24h) | Investigate any non-zero value. |
| Hot wallet USDT | `—` in manual mode is expected. |

### Wallet Sightings

Every inbound payment event from every rail, with a status:

| Status | Meaning |
|--------|---------|
| `MATCHED` | Reconciled to a transaction. |
| `UNMATCHED` | No open transaction yet — the sweep will retry. **Or** the amount didn't match what was quoted (partial / wrong amount) — this one is parked for you. |
| `IGNORED` | From an unrecognised agent phone, or not a payment SMS. |

An `UNMATCHED` sighting with a real amount discrepancy is the main thing to work
here — decide whether to match it manually, fail the transaction, or follow up
with the agent.

### Payment rails

Per-rail mode (OFF / MOCK / SANDBOX / LIVE) and 24-hour sighting / matched
counts, including the agent SMS rail. Use it to confirm a rail is actually
producing sightings.

### Stuck transactions

From **Transactions** you can **verify** (mark a confirmed payment as received)
or **force-complete** a transaction that should have settled but didn't. Both
are logged to the audit trail. Use force-complete only when you've established
the money really arrived.

---

## Disputes

A merchant opens a dispute on a completed transaction; it moves to `DISPUTED`
and you get a notification. Work it from **Disputes**.

| Resolution | Effect |
|------------|--------|
| `RESOLVED` / `REJECTED` | The transaction stands. No money moves. |
| `REFUNDED` | The swap is **reversed** — the merchant's payout is clawed back, the agent's USD float is reinstated, and part of the agent's commission is reversed. |

Disputes are for genuine settlement discrepancies. Customers have no account and
no chargeback path.

---

## Reconciliation

**Reconciliation** holds bank lines that couldn't be auto-matched (plus a CSV
upload for a statement). Per row:

- **Assign to agent** → credits that agent's float and marks the `bank_deposits`
  row matched.
- **Dismiss** → removes the line.

---

## Risk radar

Every transaction is scored before it settles. An alert is raised (and shown on
**Risk radar**) when any of these trip; a score ≥ 80 stays `OPEN`, lower scores
auto-dismiss:

| Reason | Default trigger | Config |
|--------|-----------------|--------|
| `LARGE_AMOUNT` | transaction > $2,000 | `app.risk.large-amount-threshold` |
| `HIGH_VELOCITY` | > 3 txns from one merchant in 10 min | `app.risk.velocity-window-minutes`, `app.risk.velocity-max-txns` |
| `CORRIDOR_SPIKE` | > 10 txns in a currency in 1 hour | `app.risk.corridor-window-hours`, `app.risk.corridor-max-txns` |

Risk scoring flags for review; it does not block settlement on its own.

---

## Team, webhooks, audit

- **Team & Roles** — admin accounts. `SUPER_ADMIN` can do everything including
  the second half of a maker-checker approval; `ADMIN` is day-to-day operations.
  Only a `SUPER_ADMIN` changes roles or edits, deactivates or resets the password
  of an administrator account; an `ADMIN` manages merchant and agent logins.
  Deactivating an account or resetting its password signs it out everywhere at
  once. A merchant's or agent's email can't be changed to one another login uses.
- **Webhook logs → Platform webhooks** — outbound webhooks FastKesh itself
  sends (separate from a merchant's own webhook). Add, toggle active, delete;
  the signing secret is shown once.
- **Audit log** — every admin action and configuration change, immutable.
  Filter by actor, entity, or action when investigating.

---

## Config flags worth knowing

Set in the backend environment, not the portal.

| Flag | Default | Effect |
|------|---------|--------|
| `SETTLEMENT_MODE` | `manual` | `manual` = you send USDT and record the hash; otherwise settlements broadcast automatically. |
| `app.crypto.settlement.auto-approve-below-usd` | `200` | Settlement requests at/above this wait for admin approval. |
| `app.crypto.settlement.auto-approve-daily-usd` | `200` | Most a merchant can have auto-approved in any 24 hours; beyond it, every request waits for approval. |
| `app.provider.{bkash,nagad,rocket}.mode` | `mock` | `mock` / `sandbox` / `live` per official rail. |
| `app.compliance.prohibited-categories` | (list) | Business categories refused at application time. |
| `app.agents.heartbeat-stale-minutes` | `10` | How long since a forwarder's last ping before the agent is treated as "not live" for routing. |
| `app.payouts.fiat-enabled` | `false` | Keep off — the old fiat customer-payout API stays `410 Gone`. |

---

## Common tasks

| I need to… | Where |
|------------|-------|
| Onboard a merchant | Merchants → review → verify KYB → activate |
| Add an agent | Agents → create → activate (after first float deposit) |
| Raise an agent's float ceiling | Agents → edit → float limit |
| Credit an agent's float | Agent deposits → verify transfer → approve |
| Pay an agent their commission | Agent withdrawals → approve → mark sent |
| Change the FX spread | FX & spreads → propose → (second admin) approve |
| Settle a merchant in USDT | Crypto Settlements → send from treasury → Mark as paid |
| Pay a merchant to a BD bank | Merchant Payouts → approve → agent confirms → complete |
| Rescue a stuck payment | Transactions → verify / force-complete (check the money arrived) |
| Refund a disputed payment | Disputes → resolve as Refunded |
| Revoke a lost forwarder phone | Agents → the agent → devices → revoke |

---

## Where to go next

- [`platform-overview.md`](platform-overview.md) — the model end to end.
- [`merchant-guide.md`](merchant-guide.md) — what merchants see and do.
- [`agent-guide.md`](agent-guide.md) — what agents see and do.
- [`merchant-api.md`](merchant-api.md) — the merchant REST API.
