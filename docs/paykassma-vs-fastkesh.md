# Paykassma vs FastKesh — operational flow, gap analysis, implementation plan

Reference notes for the FastKesh payment pipeline, benchmarked against Paykassma
(a scaled multi-country incumbent of the same P2P / agent-liquidity model).

- Research date: 2026-09-06
- Sources: `paykassma.com`, `docs.paykassma.com` (Confluence: API en, bKash en, Nagad en,
  Postback en), `swap.paykassma.com`, third-party reviews.
- FastKesh code refs are to this branch (`claude/project-refactor-improvements-d82eda`).

> Paykassma's own docs are the model reference only. They openly serve high-risk verticals
> (iGaming, betting, forex) and route around licensed acquiring with minimal KYC. Adopt the
> *mechanics* that make confirmation fast and reliable; the compliance posture is a separate
> business decision (see `AUDIT-2026-09-06.md` — fabricated compliance claims were removed).

---

## 1. Paykassma — how a single transaction operates

### 1.1 Deposit: customer -> agent wallet -> merchant credit

| # | Step | Endpoint / actor |
|---|------|------------------|
| 1 | Merchant asks which methods this user can pay with | `GET /api/v1/payment-systems/available` -> wallets with `type`, `currency`, **`is_manual`** |
| 2 | Merchant creates the intent | `POST /api/v1/transaction/create/{wallet_type}` (`label` = end-user id, `currency`) -> `identifier` |
| 3 | Paykassma returns **a specific wallet + account type** from its pool: personal ("Send money"), agent ("Cash out"), merchant ("Make Payment") | pool assignment |
| 4 | Customer pays that wallet from their own app, gets a **10-char trx ID** (e.g. `AAD6DHSAVC`) | customer |
| 5 | Customer **pastes the trx ID** into checkout | customer |
| 6 | Merchant activates: `is_manual=false` -> `POST /api/v1/transaction/activate` (`key1`=trx ID, `amount`, `custom_transaction_id`); `is_manual=true` -> `POST /api/v1/possible-transaction` (+ optional `screenshot`) | merchant |
| 7 | Paykassma answers **immediately**: `status:"ok"` (matched), `possible_transaction_created` (pending), or `400 "Check of deposit status started"` (suspicious) | matching engine |
| 8 | Paykassma sends a **postback**: `direction:"ingoing"`, `amount`, `wallet_type`, `signature`, `additional_data[]{ transaction_id, activated_datetime, exchanger_identifier, transaction_type (0=auto,1=debug), plugin_custom_order_id }` | webhook |
| 9 | Merchant must reply `{"status":"ok"}` HTTP 200, else Paykassma **retries on a schedule** | merchant |
| 10 | Fallback: `GET /api/v1/postback` (one) / `GET /api/v1/pullpostbacks` (batch) to reconcile without support | merchant |

`exchanger_identifier` = the agent ("exchanger") whose wallet received the money.
`swap.paykassma.com` recruits "teams of traders" who run those wallets for commission.

### 1.2 Withdrawal: merchant balance -> customer, via agent wallet

- `POST /v2/withdrawal/create`: `payment_system`, `amount` (min/max; PayTM multiples of 10),
  `account_number`, `account_name/email`, `bank_details`, `is_test`, `signature`.
- Signature: `ksort(params)` -> recursive `":"` join -> `md5` -> prepend private key -> `sha1`.
- An agent/exchanger with standing float pushes the local transfer out.
- Postback `withdrawal_status`: `1 = PROCESSED`, `5 = REJECTED`. Public SLA: **< 5 min**.

### 1.3 Why confirmation is fast

1. **Deterministic match**: wallet + exact amount + trx ID identify exactly one candidate.
2. **The transfer is usually already "seen"** before the customer clicks confirm — the
   exchanger/agent side streams incoming transfers into Paykassma continuously (statement
   polling / notification capture / app automation). `activate` is then a lookup, not a wait
   (`transaction_type: 0` = automatic).
3. **Pending, not fail**: no sighting yet -> `possible_transaction_created`, auto-resolves
   when the transfer lands. The customer is never hard-blocked.
4. **Postback the instant it matches**, with retry + pull endpoints so a missed webhook
   never needs a human.
5. **Standing agent float** so payouts don't wait on treasury movement.

---

## 2. FastKesh — how it operates today

Entry points: `POST /api/merchant/transactions/initiate`
([MerchantPortalController.java:162](../backend/src/main/java/com/fastkesh/controller/merchant/MerchantPortalController.java))
and `POST /api/v1/payments`
([PaymentController.java:40](../backend/src/main/java/com/fastkesh/controller/publicapi/PaymentController.java)),
both -> `TransactionOrchestrator.initiateTransaction(...)`.

### 2.1 State machine — [TransactionOrchestrator.java](../backend/src/main/java/com/fastkesh/service/TransactionOrchestrator.java)

```
INIT --assignAgent--> ASSIGNED --verifyPayment--> VERIFIED --completeTransaction--> COMPLETED
                          |                                                              |
                    (30-min expiry)                                              atomic swap +
                          v                                                      webhook fire
                       EXPIRED
```

- **INIT** (`initiateTransaction`, line 50): idempotent on `externalId`; computes `localAmount`
  / `fxRate` / `spread`; `paymentPageToken = UUID`; `expiresAt = now + 30 min`; then immediately
  calls `assignAgent()`.
- **ASSIGNED** (`assignAgent`, line 91): `AgentMatchingService.findBestAgent(targetCurrency, usdAmount)`.
- **VERIFIED -> COMPLETED** (`verifyPayment` line 113 -> `completeTransaction` line 156):
  `LedgerService.postAtomicSwap(txn)` (agent local debit + merchant USD credit in one DB txn),
  `merchantService.notifyMerchant(txn)`, agent `successScore += 0.01`.
- **Scheduled sweep** (`expireStaleTransactions`, line 193, every 60s): `ASSIGNED`/`INIT`
  past `expiresAt` -> `EXPIRED`; expired `ASSIGNED` penalises agent `successScore -= 0.05`.

### 2.2 Agent matching — [AgentMatchingService.java:45](../backend/src/main/java/com/fastkesh/service/AgentMatchingService.java)

`findByStatusAndSupportedCurrency(ACTIVE, currency)` -> filter `float >= usdAmount`
(Redis-cached balance) -> sort by `successScore` desc, then float desc -> first.

### 2.3 Three confirmation paths

| Path | Trigger | Code | Verification performed |
|------|---------|------|------------------------|
| **A. Customer confirm** | customer pastes trx ID on `/pay/{token}` | `PaymentDataController.submitConfirmation` -> `orchestrator.verifyPayment(id, trxId, "CUSTOMER_CONFIRM")` ([PaymentDataController.java:126](../backend/src/main/java/com/fastkesh/controller/publicapi/PaymentDataController.java)) | **NONE** — the customer's claim alone completes the swap |
| **B. SMS auto** | agent's SMS-forwarder app POSTs to `/api/internal/sms-gateway/forward` | `SmsGatewayController` -> `SmsParserService.parse` -> `orchestrator.verifyViaSms(agentPhone, trxId, amount)` ([TransactionOrchestrator.java:128](../backend/src/main/java/com/fastkesh/service/TransactionOrchestrator.java)) | agent phone known + txn found by `assignedAgentId + customerTrxId` + **`localAmount == amount` exact** + not expired |
| **C. Agent manual** | agent taps confirm in the agent portal | `POST /api/agent/transactions/{id}/verify` or `/api/agent/confirm/{token}` -> `verifyPayment` | agent's word |

### 2.4 Webhook — [MerchantService.notifyMerchant:377](../backend/src/main/java/com/fastkesh/service/MerchantService.java)

- Payload built by hand-rolled `String.format` (only escapes `"` in `metadata`).
- Fields: `event`, `status`, `paymentId`, `externalId`, `amount`, `currency:"USD"`, `metadata`, `timestamp`.
- Signature: `hmacSha256(timestamp + "." + json, merchant.webhookSecret)` — sent via
  `WebhookRetryService` (exponential backoff 1m/5m/15m/1h, expects HTTP 200).
- Only `payment.succeeded` is ever emitted.

---

## 3. Side-by-side mapping

| Concern | Paykassma | FastKesh today | State |
|---------|-----------|----------------|-------|
| Create intent + wallet assignment | `transaction/create` + pool | `initiateTransaction` -> `assignAgent` | OK |
| Idempotency key | `custom_transaction_id` | `externalId` (unique) | OK |
| Auto-confirm from wallet monitoring | exchanger streams sightings; `activate` = lookup | `verifyViaSms` — but only matches an *already-submitted* trx ID | PARTIAL |
| Customer-claim confirm | matched against a real sighting | completes the swap with no check (path A) | **RISK** |
| Pending state w/ auto-resolve | `possible_transaction_created` | none — path A returns `"pending"` string but nothing re-drives it except the 60s expiry sweep | MISSING |
| Deterministic match key | wallet + unique amount + trx ID | `assignedAgentId + customerTrxId` + exact `localAmount`; amount not made unique | WEAK |
| Signed postback + retry + expects 200 | yes | `WebhookRetryService`, HMAC, backoff | OK |
| Merchant pull / reconcile | `GET /postback`, `GET /pullpostbacks` | only `/api/merchant/webhooks/logs` (view) + admin manual retry | MISSING |
| Agent id in webhook | `exchanger_identifier` on every postback | not in payload | MINOR |
| Payout SLA | `< 5 min`, auto for small ones | merchant withdrawal is admin-approval-gated end to end | GAP |
| Route to a *healthy* wallet | implicit (dead exchanger not assigned) | `findBestAgent` ignores `AgentProfile.lastHeartbeat` | GAP |
| Settlement safety | credits on sighting | credits only on `COMPLETED` (atomic swap, double-entry ledger) | FastKesh stronger |
| Failure events | postback for every outcome | only `payment.succeeded` | GAP |

**Summary:** FastKesh already implements the pipeline. The missing pieces are the ones that
make Paykassma feel instant *and* safe: a sightings store, matching against it, a real pending
state, health-aware routing, and merchant self-service reconcile.

---

## 4. Gap analysis (ranked by risk)

1. **Path A completes the swap on an unverified customer claim.**
   `PaymentDataController.java:126`. Any trx ID string -> merchant credited, agent float
   debited. No amount check, no receipt check. This is the single biggest correctness/fraud
   hole and it is also *why* path A "feels fast" — it skips verification entirely.

2. **Instant bank SMS is discarded if it arrives before the customer submits.**
   `verifyViaSms` queries `findByAssignedAgentIdAndCustomerTrxId` ([TransactionOrchestrator.java:135](../backend/src/main/java/com/fastkesh/service/TransactionOrchestrator.java)),
   so a sighting with no matching `customerTrxId` yet is logged and dropped
   ([SmsGatewayController.java:58](../backend/src/main/java/com/fastkesh/controller/internal/SmsGatewayController.java)).
   The fastest, most trustworthy signal is thrown away in the common case (SMS is instant,
   customers are slow). There is no `wallet_sightings` table.

3. **No real pending state.** Path A on failure returns a `"pending"` JSON string but nothing
   re-drives that transaction except `expireStaleTransactions` (which only *expires* it after
   30 min). Paykassma's `possible_transaction` auto-resolves in seconds.

4. **Match key is fragile.** `assignedAgentId + customerTrxId` + exact `localAmount`
   (`TransactionOrchestrator.java:143`). No uniqueness on the amount, so two live
   transactions on the same agent for the same amount are only separated by a
   correctly-typed trx ID. Paykassma nudges the amount to be unique per intent.

5. **Matching ignores agent health.** `AgentMatchingService.findBestAgent` sorts by
   `successScore` then float; `AgentProfile.lastHeartbeat` exists but is never read. A txn can
   be routed to an agent whose SMS forwarder is offline -> forced onto the slow manual path.

6. **No merchant pull/reconcile endpoint.** A dropped webhook becomes a support ticket.

7. **Webhook payload**: hand-rolled JSON (`String.format`, `MerchantService.java:388`) — a `\`
   or newline in `metadata` produces invalid JSON; no `agentId`, `providerReference`,
   `localAmount`, `fxRate`; only `payment.succeeded` is emitted (no failed/expired event).

8. **`verifyViaSms` throws raw `RuntimeException`** on an unknown agent phone
   (`TransactionOrchestrator.java:133`); `SmsGatewayController` returns HTTP 500 with
   `e.getMessage()` (`:62`).

---

## 5. Prioritized implementation plan

Effort: S ~ half day, M ~ 1-2 days, L ~ 3-5 days. Each item lists the files it touches.

### P0 — correctness & the fast/safe confirmation core

**P0.1 — `wallet_sightings` table + ingest every SMS immediately.** (M)
- New entity `WalletSighting { id, agentId, provider, trxId, amount(local), rawMessage,
  sightedAt, matchedTransactionId (nullable), status: UNMATCHED|MATCHED|IGNORED }`.
  Flyway `V26__wallet_sightings.sql`. Unique index `(agentId, provider, trxId)` for
  idempotent re-posts.
- `SmsGatewayController.receiveForwardedSms`: after `smsParser.parse(...)`, **always persist
  a `WalletSighting` first**, then attempt a match. Never drop a parsed SMS.
- Files: new `entity/WalletSighting.java`, `repository/WalletSightingRepository.java`,
  `db/migration/V26__wallet_sightings.sql`,
  `controller/internal/SmsGatewayController.java`.
- Acceptance: POST a bKash SMS for an `ASSIGNED` txn whose `customerTrxId` is not yet set ->
  row stored `UNMATCHED`; no completion yet; no error.

**P0.2 — a real matcher over sightings + a `PENDING_REVIEW` txn state.** (M)
- Add `TransactionState.PENDING_REVIEW` (between `ASSIGNED` and `VERIFIED`).
- New `PaymentMatchingService.tryMatch(...)` invoked from three triggers:
  (a) a new sighting arrives, (b) the customer submits a trx ID, (c) a 15s scheduled sweep
  over `UNMATCHED` sightings + `ASSIGNED`/`PENDING_REVIEW` txns.
  Match rule: `agentId` == `assignedAgentId` AND `trxId` == `customerTrxId` (when known)
  AND `abs(sighting.amount - txn.localAmount) <= tolerance`. On match -> `verifyViaSms`
  path -> `VERIFIED` -> `COMPLETED`; mark sighting `MATCHED`.
- Files: new `service/PaymentMatchingService.java`;
  `service/TransactionOrchestrator.java` (add state, `PENDING_REVIEW` handling in
  `assertState` / `completeTransaction`); `service/SmsParserService.java` (unchanged);
  `controller/internal/SmsGatewayController.java` (call matcher); scheduler.
- Acceptance: SMS-before-customer and customer-before-SMS both converge to `COMPLETED`
  within one sweep; the transaction sits in `PENDING_REVIEW`, not `COMPLETED`, until a
  sighting confirms it.

**P0.3 — stop path A auto-completing on the customer's word.** (S, depends on P0.2)
- `PaymentDataController.submitConfirmation`: persist `customerTrxId`, move the txn to
  `PENDING_REVIEW`, call `PaymentMatchingService.tryMatch`, and return
  `{"status":"pending"}` when no sighting matches yet. Only a matched sighting (P0.2) or an
  explicit agent confirmation (path C) completes the swap.
- Keep a config flag `app.payments.trust-customer-confirm=false` so the old behaviour is
  still reachable for a controlled sandbox, defaulting off.
- Files: `controller/publicapi/PaymentDataController.java`,
  `TransactionOrchestrator.java`, `application.yml`.
- Acceptance: submitting a bogus trx ID with no matching SMS never credits the merchant;
  the `/pay/{token}/status` poll shows `PENDING_REVIEW` then `COMPLETED` once the SMS lands.

**P0.4 — unique local amount per payment intent.** (S)
- In `initiateTransaction`, after computing `localAmount`, add a deterministic sub-unit
  offset (e.g. `+ (hash(externalId) % 99) / 100`) so no two concurrently-live transactions
  for the same agent share an amount. Store the exact figure; show it on the payment page.
- Files: `service/TransactionOrchestrator.java`, `service/FxRateService.java` (helper),
  payment page copy (display the exact amount prominently).
- Acceptance: two intents, same nominal amount, same agent -> different `localAmount`;
  P0.2 tolerance tightened to `0`.

### P1 — speed & reliability

**P1.1 — health-aware agent matching.** (S)
- `AgentMatchingService.findBestAgent`: drop candidates whose `lastHeartbeat` is null or
  older than `app.agents.heartbeat-timeout` (e.g. 10 min); keep `successScore`/float as the
  tiebreak. Agent SMS-forwarder app should already be pinging an endpoint — if not, add
  `POST /api/agent/heartbeat` that bumps `lastHeartbeat`.
- Files: `service/AgentMatchingService.java`, `controller/agent/AgentPortalController.java`,
  `application.yml`.
- Acceptance: an agent with a stale heartbeat is not assigned while a healthy one with less
  float is available.

**P1.2 — merchant pull / reconcile endpoints.** (S)
- `GET /api/merchant/transactions/{externalId}` -> current state + timestamps + provider ref.
- `GET /api/merchant/transactions?since=&state=&cursor=` -> batch, cursor-paginated
  (Paykassma `pullpostbacks` equivalent).
- Files: `controller/merchant/MerchantPortalController.java`,
  `repository/TransactionRepository.java`, a `dto/response/TransactionView` record.
- Acceptance: a merchant that never received a webhook can reconstruct final state from the
  pull endpoint alone.

**P1.3 — richer, safely-serialised webhook + failure events.** (S)
- Replace the `String.format` payload with a DTO + Jackson (`ObjectMapper` is already a bean
  in `MerchantService`).
- Add `agentId`, `providerReference`, `customerTrxId`, `localAmount`, `targetCurrency`,
  `fxRate` to the payload.
- Emit `payment.failed` (from `expireStaleTransactions`) and `payment.pending`
  (on entry to `PENDING_REVIEW`) alongside `payment.succeeded`.
- Files: `service/MerchantService.java` (`notifyMerchant`),
  new `dto/webhook/PaymentEventPayload.java`, `service/TransactionOrchestrator.java`
  (call `notifyMerchant` on expiry with a `failed` event).
- Acceptance: `metadata` containing `\`, `"`, newline round-trips as valid JSON; merchant
  receives a terminal event for every transaction, not just successes.

**P1.4 — fast-path small payouts.** (M)
- Merchant withdrawal <= `app.payouts.auto-threshold-usd` to an agent whose float and
  heartbeat are healthy: skip admin approval, execute immediately, postback
  `PROCESSED`/`REJECTED`. Above the threshold keeps the current admin flow.
- Files: `controller/merchant/MerchantPortalController.java` (or the withdrawal service),
  `controller/admin/AdminFinanceController.java` (leave large flow intact), `application.yml`.
- Acceptance: a $20 withdrawal settles without a human; a $2,000 one still needs approval.

### P2 — hygiene & polish

**P2.1 — SMS parser hardening.** (S)
- `verifyViaSms`: unknown agent phone -> `NoSuchElementException` (maps to 404 via
  `GlobalExceptionHandler`), not raw `RuntimeException`; `SmsGatewayController` returns a
  generic body, not `e.getMessage()`.
- Broaden `SmsParserService` patterns (merchant-account SMS wording differs from personal;
  add "Cash In"/"Payment received"/"Money Received" variants per provider) and add unit
  tests with real SMS samples.
- Files: `service/TransactionOrchestrator.java`, `controller/internal/SmsGatewayController.java`,
  `service/SmsParserService.java`, new `SmsParserServiceTest.java`.

**P2.2 — payment-page UX for the pending window.** (S)
- `/pay/{token}` shows "Waiting for confirmation..." while `PENDING_REVIEW`, with the exact
  amount and the agent number; the existing 5s `/status` poll already drives it.
- Files: `backend/src/main/resources/static/pay/index.html`
  (served via `PaymentPageController` -> `forward:/pay/index.html`).

**P2.3 — observability.** (S)
- Timers around `INIT->ASSIGNED`, `ASSIGNED->matched`, `matched->COMPLETED`, and a counter
  for `sighting_unmatched_total`. Surface p50/p95 confirmation time in the admin dashboard.
- Files: wherever metrics are wired (Micrometer), `AdminDashboardController`.

### Sequencing

```
P0.1 -> P0.2 -> P0.3        (the safe fast-confirm core; do together)
P0.4                        (independent, pairs with P0.2 tolerance)
P1.1, P1.2, P1.3            (parallel, each independent)
P1.4                        (after P1.1 — needs heartbeat)
P2.*                        (anytime)
```

Do **not** ship P0.3 without P0.1 + P0.2 — you would break the only working auto-confirm
path. The migration order in the branch is currently at `V25`; new tables start at `V26`.
