# How FastKesh Works

FastKesh is cross-border payment infrastructure for Bangladesh. An overseas
merchant collects money from customers in Bangladesh, and receives a **USD**
balance in seconds — while the customer pays the way they already do, with
**bKash, Nagad, or Rocket**. The merchant later cashes that balance out as
**USDT** on the TRON network, or as **BDT** to a local bank account.

This document explains the moving parts and how money flows through them. It is
written for merchants, agents, and support/operations staff — no code. If you
are integrating the API, read [`merchant-api.md`](merchant-api.md) after this.

- **Merchant guide:** [`merchant-guide.md`](merchant-guide.md)
- **Agent guide:** [`agent-guide.md`](agent-guide.md)

---

## The one-paragraph version

A merchant creates a payment for, say, **$25**. FastKesh shows the customer an
exact taka amount to pay and reserves a local **agent** who already holds a
pre-funded USD balance ("float"). The customer pays that taka amount from their
bKash/Nagad/Rocket app. FastKesh confirms the payment automatically, then runs
an **atomic swap**: the agent's USD float goes down by $25, the merchant's USD
balance goes up by ~$25, and the agent keeps the taka the customer just paid.
The merchant gets a `payment.succeeded` webhook and can withdraw the USD.

```
[Customer]  --pays ৳ via bKash/Nagad/Rocket-->  [Agent]
[Agent USD float]  --debited instantly (ledger)-->  [Merchant USD balance]
[Merchant]  <--payment.succeeded webhook--  [FastKesh]
```

---

## Who is involved

| Party | Has a login? | Role |
|-------|--------------|------|
| **Merchant** | Yes — the merchant portal | An overseas business collecting money from customers in Bangladesh. Creates payments, holds a USD balance, withdraws it. |
| **Customer** | No | The person in Bangladesh paying the merchant. They only ever see a checkout page and their own bKash/Nagad/Rocket app. |
| **Agent** | Yes — the agent portal | A local partner who provides liquidity. They keep a pre-funded balance and, in return for commission, absorb each payment against it. |
| **FastKesh Operations** | Yes — the admin portal | Reviews merchant applications, onboards agents, sets FX rates, approves withdrawals, resolves disputes, monitors the confirmation engine. |

There is no "customer account" — customers are identified only by the payment
they are paying and the mobile-money transaction they send.

---

## The core idea: the atomic swap

A normal cross-border payout is slow because real money has to physically move
between countries before anyone is paid. FastKesh removes that wait by
**pre-positioning the money on both sides** and only moving a bookkeeping entry
at the moment of the transaction.

- The **agent** has already funded a USD balance with FastKesh (their *float*).
- The **customer's** taka is paid to the agent locally.
- FastKesh's **ledger** moves USD from the agent to the merchant in a single
  database transaction — the "swap".

Nothing crosses a border in real time. The agent has effectively bought the
customer's taka with their USD float; FastKesh has moved that USD to the
merchant. Cross-border settlement between FastKesh and its agents happens
separately, in batches, off the critical path.

Every balance in the system is the running total of an **append-only ledger**.
There are no editable "balance" fields — a balance is always the sum of its
ledger entries, which makes every number auditable and every movement traceable
to a transaction.

---

## Money flow, end to end (a collection)

```mermaid
sequenceDiagram
    participant M as Merchant
    participant FK as FastKesh
    participant C as Customer
    participant A as Agent

    M->>FK: Create payment ($25)
    FK->>FK: Convert to ৳ at the live rate, add a unique paisa marker
    FK->>FK: Reserve an agent with enough float
    FK-->>M: paymentPageUrl + exact ৳ amount
    M->>C: Redirect to the checkout page
    C->>A: Pay the exact ৳ amount (bKash / Nagad / Rocket)
    FK->>FK: Confirm the payment (see "How a payment is confirmed")
    FK->>FK: Atomic swap — agent USD down, merchant USD up, agent keeps the ৳
    FK-->>M: payment.succeeded webhook
    M->>M: Deliver the goods / service
```

1. **Create.** The merchant creates a payment (in the portal, or via the API)
   with a USD amount and their own reference id (`externalId`).
2. **Quote.** FastKesh converts the USD amount to taka at the current rate and
   rounds it to an **exact, unique** figure (see
   [The exact-amount rule](#the-exact-amount-rule)). This amount is held for
   **30 minutes**.
3. **Reserve.** An agent with enough float and support for the corridor is
   assigned to the payment.
4. **Pay.** The customer is sent to the hosted checkout page and pays the exact
   taka amount from their mobile-money app.
5. **Confirm.** FastKesh matches the incoming mobile-money payment to the open
   transaction — automatically in the normal case.
6. **Swap.** The ledger posts the atomic swap. The merchant's USD balance is
   credited; the agent's USD float is debited; the agent's taka balance is
   credited with what the customer paid; commission is booked.
7. **Notify.** A `payment.succeeded` webhook is sent to the merchant, and the
   transaction is `COMPLETED`.

If step 5 never happens within the 30-minute window, the transaction
**expires** and the merchant gets a `payment.failed` webhook. No balances move.

---

## Pricing: the FX rate and the spread

FastKesh publishes one **base rate** and one **spread** per currency (today,
BDT). Operations sets both from the admin portal.

- **Effective rate** = base rate × (1 + spread%). This is the rate the customer
  is charged.
- **Customer pays** = USD amount × effective rate, rounded up to whole taka,
  plus a 1–99 paisa marker.
- **Platform margin** = USD amount × spread%. This is FastKesh's gross margin on
  the transaction, expressed in USD.

At settlement, that margin is split three ways. Each party has a configurable
percentage; the defaults are:

| Slice | Default share of the margin | Goes to |
|-------|-----------------------------|---------|
| Merchant rebate | 90% | Credited back to the merchant's USD balance |
| Agent commission | 3% | Credited to the agent's USD float, and recorded as earnings |
| Platform fee | 7% | FastKesh revenue |

So with the defaults, the merchant's **net cost** is about **10% of the
spread**, and the agent earns **3% of the spread** for providing the liquidity.
Merchant shares can be overridden per corridor by Operations.

### Worked example

> Base rate `112.00`, spread `2%` → effective rate `114.24`.
> Merchant creates a **$25.00** payment.
>
> - Customer pays **৳2,856.xx** (25 × 114.24 = 2,856.00, rounded up, plus the
>   paisa marker).
> - Platform margin = 25 × 2% = **$0.50**.
> - At settlement: merchant is credited 25 − 0.50 = $24.50, then rebated
>   0.90 × 0.50 = $0.45 → **merchant nets $24.95**.
> - Agent commission = 0.03 × 0.50 = **$0.015**.
> - Platform fee = **$0.035**.
> - Agent's float: **−$25.00 USD**, **+৳2,856.xx**, **+$0.015 commission**.

Numbers are illustrative — the live rate and spread are set by Operations.

---

## The transaction lifecycle

Every collection is a **transaction** that moves through a fixed set of states.

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> ASSIGNED: agent reserved
    ASSIGNED --> PENDING_MATCH: customer clicked "I've paid"
    ASSIGNED --> VERIFIED: payment confirmed
    PENDING_MATCH --> VERIFIED: payment confirmed
    VERIFIED --> COMPLETED: atomic swap posted
    INIT --> EXPIRED: window closed
    ASSIGNED --> EXPIRED: window closed
    PENDING_MATCH --> EXPIRED: window closed
    COMPLETED --> DISPUTED: merchant raises a dispute
    DISPUTED --> REFUNDED: Operations refunds
    COMPLETED --> [*]
```

| State | Meaning |
|-------|---------|
| `INIT` | Created. FX amount locked. No agent assigned yet (usually only momentary). |
| `ASSIGNED` | An agent is reserved and shown on the checkout page. Waiting for the customer to pay. |
| `PENDING_MATCH` | The customer said "I've paid" but no confirmation has landed yet. **The customer is never blocked here** — confirmation runs in the background. |
| `VERIFIED` | A confirmed mobile-money payment has been matched to this transaction. The swap is about to post. |
| `COMPLETED` | The atomic swap is done. The merchant's balance is credited. Terminal. Fires `payment.succeeded`. |
| `EXPIRED` | The 30-minute window closed with no matching payment. Terminal. Fires `payment.failed`. |
| `DISPUTED` | The merchant has opened a dispute on a completed transaction. Under review by Operations. |
| `REFUNDED` | Operations reversed a disputed transaction. The swap is unwound. Terminal. |

A background job checks for stale transactions **every minute**. If an
`ASSIGNED` transaction expires (the agent was reserved but nothing was paid),
the agent takes a small score penalty; `INIT` and `PENDING_MATCH` expiries carry
no agent penalty.

---

## How a payment is confirmed

The hard part of any "instant" payment system is knowing, quickly and reliably,
that the customer actually paid. FastKesh confirms a payment through a small
**confirmation engine** that reconciles *sightings* — evidence that money
arrived — against open transactions.

The match rule is deliberately simple: a sighting matches a transaction when the
**amount is exactly equal** (this is why every live payment gets a unique paisa
marker) and, where known, the agent and the mobile-money transaction id line up.
Matching is idempotent — the same evidence arriving twice is harmless.

There are three ways a sighting is produced:

### Rail 1 — Official mobile-money checkout

The customer pays through the official bKash / Nagad / Rocket payment gateway on
the checkout page. The provider calls FastKesh back with the result, echoing the
merchant's order reference. FastKesh records a sighting carrying that reference
and the amount, and the transaction completes. This is the default once a
merchant has provider accounts configured. The amount the provider actually
processed must match what was quoted (within ~1 taka for rounding) or the
sighting is held for an operator to look at.

### Rail 2 — Agent SMS forwarder

The customer sends money to the **agent's own** bKash/Nagad/Rocket wallet. The
provider texts the agent's SIM ("You have received Tk X…"). A small app on the
agent's phone forwards that SMS to FastKesh, which parses out the amount and
transaction id, records a sighting attributed to that agent, and completes the
matching transaction.

This rail needs no third-party merchant account — it works the day an agent
installs the app. The matcher **prefers agents whose forwarder is alive** (it
has sent a recent heartbeat), because those agents can auto-confirm. Details:
[`agent-sms-forwarder.md`](agent-sms-forwarder.md).

### Rail 3 — Customer confirmation + operator

On the checkout page the customer can click **"I've paid"** (optionally typing
their transaction id). This moves the transaction to `PENDING_MATCH` and asks
the matcher to look now — but it **never completes the swap on the customer's
word alone**. A real sighting from Rail 1 or Rail 2 still has to confirm it. If
none arrives before the window closes, the transaction expires. Operations can
also verify or force-complete a transaction manually from the admin portal.

---

## Agent matching — who gets a payment

When a payment is created, FastKesh picks one agent:

1. The agent must be **ACTIVE** and support the payment's currency.
2. The agent's **USD float must be at least the payment amount**.
3. Among those, rank by:
   - **forwarder alive** (fresh heartbeat) first — they can auto-confirm;
   - then **trust score**, highest first;
   - then **float size**, largest first.

If no agent qualifies (all offline, or none with enough float), the payment
stays `INIT` and the checkout page shows that capacity is unavailable; it
expires if capacity never appears.

---

## Getting money out

### Merchant — crypto settlement (USDT on TRON)

The merchant's collected balance is held in **USD**. They set a TRON (TRC20)
address they control and request a settlement; FastKesh sends **USDT** to that
address. Requests below a configurable threshold auto-approve; larger ones wait
for Operations. Settlement can run in an automated mode (broadcast on-chain and
wait for confirmations) or a **manual mode** where Operations sends the USDT
from a treasury wallet and records the transaction hash. Either way the merchant
gets a `payout.completed` (or `payout.failed`) webhook.

### Merchant — BDT bank withdrawal

Alternatively the merchant can withdraw to a **Bangladeshi bank account in
taka**, from the merchant portal. Operations approves it, which runs a **reverse
atomic swap**: the merchant's USD is debited, an agent with enough taka float
delivers the cash to the bank account, the agent's USD float is replenished
(net of a payout fee), and FastKesh takes the fee. The agent confirms delivery;
Operations marks it complete.

### Agent — commission payout

An agent's earnings accumulate in their USD float as commission. They request a
payout from the agent portal; Operations approves it (which debits their ledger)
and marks it paid once the funds have been sent to the agent's bank.

### Agent — float top-up

To raise their float, an agent transfers money to FastKesh's collection account
and submits a top-up request with the reference. Operations verifies the deposit
and credits the agent's ledger.

---

## Disputes and refunds

A merchant can open a **dispute** on a completed transaction from the merchant
portal (for example, a customer claims they were charged but the order shows
unpaid). The transaction moves to `DISPUTED` and Operations investigates.

| Outcome | Effect |
|---------|--------|
| `RESOLVED` / `REJECTED` | No money moves. The transaction stands as completed. |
| `REFUNDED` | The swap is **reversed**: the merchant's payout is clawed back, the agent's USD float is reinstated, and part of the agent's commission is reversed. |

---

## Environments

| | Sandbox | Live |
|---|---------|------|
| API key prefix | issued with the account | issued on activation |
| Mobile-money rails | mock "pay now" pages — the full flow runs with no real money | real bKash / Nagad / Rocket |
| Crypto settlement | mock — a fabricated tx hash confirms after a few seconds | real USDT on TRON |
| Purpose | build and test an integration end to end | production traffic |

A merchant toggles sandbox mode from the portal; toggling it regenerates the API
key so sandbox and live traffic can never be mixed.

The API is rate-limited to roughly **one request per second per key**. Write
endpoints accept an idempotency key so retries are safe.

---

## The three portals

| Portal | Who | What they do here |
|--------|-----|-------------------|
| **Merchant** | Merchant staff | Create payments, watch them settle, manage API keys and webhooks, check the balance, request withdrawals, raise disputes. |
| **Agent** | Agent staff | Watch assigned payments, confirm payouts, manage float, track earnings, pair the SMS forwarder, request commission payouts. |
| **Admin** | FastKesh Operations | Review merchant KYB, onboard and suspend agents, set FX rates and fees, approve deposits/withdrawals, resolve disputes, monitor the confirmation engine and settlement pipeline. |

All three portals carry a **notification bell** that fills in real time as money
moves — a new assignment for an agent, a settled payment for a merchant, a
withdrawal request for Operations, and so on.

---

## Glossary

| Term | Meaning |
|------|---------|
| **Atomic swap** | The single ledger transaction that moves USD from an agent to a merchant while the agent keeps the customer's taka. |
| **Float** | An agent's pre-funded balance with FastKesh. USD float backs collections; taka float backs merchant bank withdrawals. |
| **Spread** | The percentage margin added to the base FX rate. FastKesh's gross margin on a transaction. |
| **Corridor** | A source→destination currency route (today, USD→BDT). |
| **Sighting** | A recorded piece of evidence that a mobile-money payment arrived, from any rail. |
| **Rail** | A source of sightings — official checkout, agent SMS forwarder, or customer confirmation. |
| **Trust / success score** | An agent's reliability rating (0–1). Higher scores get priority routing. |
| **Settlement** | Moving a merchant's USD balance out of FastKesh — as USDT, or as a BDT bank transfer. |
| **KYB** | "Know Your Business" — the merchant due-diligence check before an account goes live. |
| **`externalId`** | The merchant's own id for a payment. The idempotency handle, echoed on every webhook. |

---

## Where to go next

- **Merchants:** [`merchant-guide.md`](merchant-guide.md), then
  [`merchant-api.md`](merchant-api.md) for the API reference.
- **Agents:** [`agent-guide.md`](agent-guide.md), and
  [`agent-sms-forwarder.md`](agent-sms-forwarder.md) for the forwarder app.
- **Operations:** the admin portal, plus `docs/` for the confirmation-engine and
  settlement design notes.
