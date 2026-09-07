# FastKesh — Paykassma parity roadmap (solo build)

Companion to [paykassma-vs-fastkesh.md](paykassma-vs-fastkesh.md). That doc is the
analysis; this is the build plan for the scoped-down version.

## Locked decisions (2026-09-06)

| # | Decision | Consequence |
|---|----------|-------------|
| 1 | **Compliance-ready aggregator**, real merchant KYB, `prohibited_categories` gate (no gambling/betting/adult where illegal in BD). Not the grey-zone model. | Manual merchant approval; sanctions check on merchant + payout address; velocity + AML flag queue. **Separate legal question — a lawyer, not code — is whether BDT->crypto settlement can be operated from within Bangladesh at all (Bangladesh Bank has warned against crypto). Software is built compliance-ready; operation is the founder's call.** |
| 2 | **Bangladesh only.** bKash / Nagad / Rocket. | No multi-country abstraction. Method layer stays a small enum + config, not a plugin framework. |
| 3 | **Self-custody crypto.** | Manual approval above a threshold. **Pay-out is manual (`SETTLEMENT_MODE=manual`, 2026-09-06):** the founder sends USDT from their own wallet and records the tx hash in the admin panel — no hosted hot wallet, no signer on the server. Biggest operational risk for a solo operator — flagged at every step. |
| 4 | **Crypto-only merchant settlement** (USDT TRC20 primary, BTC optional). No fiat merchant payout, no card acquiring. | Removes FX-beyond-BDT, card rails, fiat-payout reconciliation. Merchant withdrawal == on-chain send. The pre-existing fiat customer-payout API (`/api/v1/payouts/**`) is now `@Deprecated` + disabled (`app.payouts.fiat-enabled=false` → `410 Gone`); use `/api/v1/settlements`. |
| 5 | **FastKesh-native API** (not byte-compatible with Paykassma). | Less surface to build; no Paykassma merchants to migrate. |
| 6 | **Solo, no team.** | 6-month plan is cut to ~8 weeks of focused work. Scope is ruthless. |

## Rails

| Rail | Mechanism | p95 confirm | Role |
|------|-----------|-------------|------|
| **1 — Official MFS APIs** (primary) | FastKesh registered as a *merchant* with bKash PGW / Nagad PG / Rocket. Customer pays the merchant account; provider sends a server-to-server callback. | < 10s | Default for every txn within merchant-account velocity limits. **Blocked on the founder obtaining merchant accounts — start that paperwork now, it takes weeks.** |
| **2 — Agent wallets + SMS forwarder** (overflow / fallback) | Route to an agent's personal/agent wallet; the agent's SMS-forwarder app posts the credit SMS; matched against the transaction. | < 60s | Volume beyond Rail 1, or when a provider API is down. Where the agent network still earns. |

Both rails write to **one `wallet_sightings` table** and are matched by **one `MatchingEngine`**.
The rest of the system does not care which rail confirmed a payment.

## Data model — the confirmation engine

### `wallet_sightings` (new, `V26`)

Every inbound payment event, matched or not.

| column | type | note |
|--------|------|------|
| `id` | uuid pk | |
| `source` | varchar(20) | `SMS` \| `BKASH_API` \| `NAGAD_API` \| `ROCKET_API` \| `MANUAL` |
| `provider` | varchar(20) | `BKASH` \| `NAGAD` \| `ROCKET` |
| `agent_id` | uuid null | reporting agent/device (null on the official-API rail) |
| `wallet_identifier` | varchar(64) null | destination number/account the money landed in |
| `sender` | varchar(64) null | payer number where the event carries it |
| `trx_id` | varchar(64) | provider transaction id |
| `amount` | numeric(19,6) | local amount (BDT) |
| `currency` | varchar(3) | default `BDT` |
| `raw_message` | text null | original SMS / payload |
| `status` | varchar(20) | `UNMATCHED` \| `MATCHED` \| `IGNORED` \| `DUPLICATE` |
| `matched_transaction_id` | uuid null | |
| `sighted_at` / `matched_at` / `created_at` | timestamp | |

- **Unique** `(provider, trx_id)` — re-posts of the same SMS are idempotent.
- Partial index on `status = 'UNMATCHED'` for the sweep.

### `transactions` — new state

`TransactionState`: add **`PENDING_MATCH`** between `ASSIGNED` and `VERIFIED`.

```
INIT -> ASSIGNED -> PENDING_MATCH -> VERIFIED -> COMPLETED
             |            |
          (expiry)     (expiry)
             v            v
          EXPIRED      EXPIRED
```

- `ASSIGNED` — agent matched, wallet shown, waiting for the customer to pay.
- `PENDING_MATCH` — customer clicked "I've paid" (optionally with a trx ID), or an
  unmatched sighting is being worked. The matcher is trying; the customer is never blocked.
- `VERIFIED` — a sighting matched, or an agent confirmed manually. Triggers `completeTransaction`.

### Deterministic amount

`initiateTransaction` applies a per-intent offset so no two concurrently-live payments
to the same agent share an amount:

```
localAmount = ceil(fxAmount) + (1..99 paisa derived from externalId)
```

The checkout shows this exact figure. The matcher then matches on `amount == localAmount`
(tolerance 0), with the provider trx ID as a tiebreaker when known.

## Components

| Component | File | Change |
|-----------|------|--------|
| `WalletSighting` entity + repo | new `entity/WalletSighting.java`, `repository/WalletSightingRepository.java` | — |
| `MatchingEngine` | new `service/MatchingEngine.java` | `recordSighting(...)` (idempotent on provider+trxId), `ingestSighting(s)` (match a new sighting -> txn), `tryMatchTransaction(txnId)` (match a PENDING_MATCH txn -> sighting), `@Scheduled(10s) sweep()` over `UNMATCHED`. On match: mark sighting `MATCHED`, set `smsVerified`, call `orchestrator.verifyPayment(...)`. |
| `TransactionOrchestrator` | `service/TransactionOrchestrator.java` | remove `verifyViaSms` (logic moves to `MatchingEngine`); allow `PENDING_MATCH` in `verifyPayment` `assertState`; expire stale `PENDING_MATCH`; apply the unique-amount offset in `initiateTransaction`. |
| SMS ingest | `controller/internal/SmsGatewayController.java` | parse -> `matchingEngine.recordSighting(...)` -> `matchingEngine.ingestSighting(...)`. Never drop a parsed SMS; never 500 on an unknown agent phone. |
| Customer confirm | `controller/publicapi/PaymentDataController.java` | `submitConfirmation`: set `customerTrxId`, move `ASSIGNED -> PENDING_MATCH`, call `matchingEngine.tryMatchTransaction`; return `success` or `pending`. **No more `verifyPayment(..., "CUSTOMER_CONFIRM")`** — the customer's word alone never completes the swap. Gated by `app.payments.trust-customer-confirm` (default `false`). |
| SMS parser | `service/SmsParserService.java` | broaden patterns (case-insensitive, `TrxID`/`TxnID`/`Txn Id`/`TxID`, comma amounts, `received`/`credited`/`Cash In`/`Money Received` variants). Unit tests with real samples. |

## 8-week plan

- **Week 1–3 — confirmation engine** (this chunk). `wallet_sightings`, `MatchingEngine`,
  `PENDING_MATCH`, unique amounts, kill customer-auto-complete, 10s sweep, broader parser +
  tests. Works with the existing agent-SMS rail on day one.
- **Week 3–5 — official MFS APIs.** bKash PGW, Nagad PG, Rocket integrations, each a
  `source` on `wallet_sightings`. Gated on merchant accounts.
- **Week 5–7 — crypto payout, self-custody.** `CryptoPayoutService` (USDT TRC20), hot/cold
  split, withdrawal approval flow, on-chain confirm -> `payout.completed` webhook.
- **Week 7–8 — checkout v2 + merchant API + onboarding/compliance gate.** Method picker,
  exact amount, pending screen, bn/en; `POST /api/v1/payouts`, `GET /api/v1/balance`,
  DTO webhook with `payment.*` / `payout.*` events + `GET /api/v1/events?since=`;
  merchant KYB + `prohibited_categories`.
- **Ongoing** — monitoring (match-latency p95, wallet health, hot-wallet balance alerts),
  P1 items from the analysis doc.

## Progress

- **W1–3 confirmation engine — DONE** (`f1ddcce`). `wallet_sightings` + `MatchingEngine`
  + `MatchingSweepJob` + `PENDING_MATCH` state + per-intent unique `localAmount`.
  Customer's trx-id claim no longer completes the swap. First `src/test/` in the repo.
- **P1 hardening — DONE** (`8d16836`). Heartbeat-aware agent matching
  (`POST /api/agent/heartbeat`, `app.agents.heartbeat-stale-minutes`); Jackson-serialised
  webhook (`dto/webhook/PaymentEventPayload`) with `payment.succeeded` / `payment.failed`
  / `payment.pending` and a richer body; `V27` fixes the `webhook_deliveries.status`
  CHECK so deliveries actually queue (they never did — every insert failed the constraint);
  merchant pull endpoints `GET /api/v1/payments/by-external/{externalId}` and
  `GET /api/v1/payments/events?since=`.
- **W5–7 crypto settlement — DONE** (`3e70550`). `PayoutService` state machine
  (REQUESTED→APPROVED→SUBMITTED→CONFIRMED, reserve on the merchant USD ledger,
  credit-back on FAILED/REJECTED), `PayoutJobs` (broadcast 15s / confirm 20s),
  `TronClient` with `MockTronClient` (default — full pipeline runs locally) and
  `TronGridClient` (`app.crypto.tron.mode=live` — reads real, broadcast is the
  follow-up). API: `POST /api/v1/settlements`, `GET /api/v1/balance`,
  `PUT /api/v1/settlements/config`, `GET/POST /api/admin/settlements/**`.
  Webhooks `payout.completed` / `payout.failed`. `V28__crypto_settlement.sql`.
  **To go live — manual pay-out (`cc0fb40` + `2b49103`, chosen):** set
  `SETTLEMENT_MODE=manual`. The job stops broadcasting APPROVED payouts; the
  operator sends USDT from their own wallet and records it via
  **`POST /api/admin/settlements/{id}/mark-paid`** (admin Settlements page →
  *Mark as paid*, tx-hash modal) → CONFIRMED + `payout.completed`. `/balance`
  responses carry `mode`, and the merchant Balances page shows a "how settlements
  are paid" note plus friendly status labels ("Under review" / "Approved —
  sending your USDT" / "Completed"). No hot wallet, no crypto library.
  **Or automated pay-out (not done):** provision a funded Tron
  hot wallet, set `TRON_HOT_KEY` / `TRON_HOT_ADDRESS` / `TRON_USDT_CONTRACT` /
  `TRON_MODE=live`, and implement `TronGridClient.submitUsdtTransfer` (needs
  `org.tron:trident` or a secp256k1 signer — not on the classpath).
- **W7–8 checkout v2 + merchant KYB gate — DONE** (`6e9f2fd`). Hosted checkout
  rewritten: exact local amount with the paisa marker highlighted, real state
  handling (INIT/ASSIGNED/PENDING_MATCH/COMPLETED/EXPIRED/FAILED), en+bn toggle,
  system fonts. `V29__merchant_kyb.sql` + `ComplianceService` (config prohibited
  categories) + `PublicMerchantController.apply` refuses prohibited categories
  with 422 before any account is created; clean applications land
  `kybStatus=SUBMITTED`. New `GET /api/public/merchants/prohibited-categories`.
- **W3–5 official MFS APIs — bKash + Nagad + Rocket rails (mock).** All three
  built to one pattern: `<Provider>Client` interface with a `Mock*Client` (default,
  `mode=mock` — local pay-now page) and an `Http*Client` (`mode=sandbox` — real
  signed flow), `POST /api/pay/{token}/<provider>/create` →
  `GET /api/pay/<provider>/callback` → execute/verify →
  `<PROVIDER>_API` `wallet_sighting` matched by the echoed invoice/order id
  (== `externalId`), a branded checkout button, and `app.provider.<provider>.*`
  config. `ProviderPaymentController.backTo` → `?<provider>=<result>`; shared
  `payable()` + `mockPayPage()` helpers.
  - **bKash** (`15a71b6`): tokenized checkout; grant-token / create / execute.
    `V30` added `wallet_sightings.reference`.
  - **Nagad** (`7cdb0de`): DFS checkout; RSA-signed initialize / complete / verify
    (`RSA/ECB/PKCS1Padding` + `SHA256withRSA`, `X-KM-*` headers).
  - **Rocket** (this pass): DBBL merchant checkout; HMAC-SHA256-signed create /
    verify.
  - All three verified end to end vs their mocks (create → mock pay page →
    approve → `<PROVIDER>_API` sighting `MATCHED` → txn `COMPLETED` → merchant
    credited; decline leaves the txn `ASSIGNED`), plus browser walkthroughs of
    the Nagad and Rocket buttons. `mvn verify` green (30 unit + 3 IT).
  **Remaining:** sandbox credentials for each and testing against the real
  sandboxes; then `*_MODE=live` once each merchant account is approved. The
  `Http{Nagad,Rocket}Client` crypto/endpoint details are a best effort from the
  public docs — expect to reconcile them with the live integration packs. A
  "generalise the 3 near-identical provider rails" cleanup is worth doing once
  they're all live-validated.

**Also shipped:** frontend for the whole W5-7 / W7-8 backend (`6fec909`) — admin
Crypto Settlements queue + Wallet Sightings monitor + merchant-detail KYB block,
merchant Balances rewritten with the withdraw flow.

**Production-readiness pass** (`3326474`, `c5fb522`, `d1b9459`):
- **Security review** of the new surface. Fixed: the official-API rail completed a
  swap on the provider reference without checking the processed amount (a partial
  payment would credit the merchant in full) — now an amount tolerance is enforced
  and a mismatch stays `UNMATCHED` for an operator; admin payout declines were
  recorded as `FAILED` instead of `REJECTED` (reason-string sniffing) — now an
  explicit terminal status with a double-reversal guard; the mock bKash pay page
  was served in every mode — now `mock` only. New `MatchingEngineTest` /
  `PayoutServiceTest`; live-verified the reject flow (status `REJECTED`, reserve
  credited back). `merchantId` request-attribute confirmed unspoofable;
  `/api/v1/**` and `/actuator/**` confirmed auth-gated.
- **Merchant API reference** — [merchant-api.md](merchant-api.md): auth, payment
  creation + the unique `localAmount`, reconciliation reads, settlement API + state
  machine, the `payment.*` / `payout.*` webhook catalog with the
  `X-FastKesh-Signature` HMAC scheme (+ Node/Python verify snippets), errors,
  mock-rail testing, KYB onboarding.
- **Observability** — `OpsMetrics` (Micrometer): `fastkesh.match.latency` timer
  (p50/p95/p99), sighting outcome counters, gauges for unmatched backlog + age,
  settlements pending, in-flight USDT, and hot-wallet USDT (`TronGridClient` reads
  it live; mock = unknown). `GET /api/admin/observability` snapshot with a
  threshold `alerts[]`; admin Dashboard "Ops health" panel. `/actuator/metrics`
  exposed, admin-only.

**End-to-end integration test** (`FullPaymentPipelineIT`): one real Spring context
on a random port over real HTTP, against a throwaway `atomicswap_it` Postgres DB
(dropped + recreated per JVM) and Redis logical DB 1. Three tests:
- **happy path** — `POST /api/v1/payments` → wallet sighting matches → swap
  `COMPLETED` + merchant USD credited → `POST /api/v1/settlements` auto-approved →
  broadcast → confirm (`MockTronClient`, `mock-confirm-after-seconds=0`) →
  `CONFIRMED`; both `payment.succeeded` and `payout.completed` webhooks delivered
  to an in-context sink with a signature that verifies against the merchant secret.
- **F1 guard** — an official-rail sighting for the wrong amount leaves the txn
  open, the sighting `UNMATCHED`, and the merchant uncredited.
- **customer-claim guard** — `POST /api/pay/{token}/confirm` with a bogus trx id
  moves the txn to `PENDING_MATCH` and never credits the merchant.

Runs under **`mvn verify`** (maven-failsafe-plugin); `mvn test` stays unit-only.
`LocalInfraCondition` skips the whole class when Postgres/Redis aren't reachable,
so `mvn verify` is green on a bare checkout too. The IT builds its schema from the
JPA entities (`ddl-auto=create`), **not** from Flyway.

> **Flyway migration-chain repair — DONE.** The chain had been retrofitted onto a
> Hibernate-`ddl-auto` database, so several objects the entities rely on were
> never captured as migrations: a from-scratch `flyway migrate` died at V14
> (`merchant_profiles.api_key_hash`), then would have died at V25 (`user_sessions`
> never created), then failed Hibernate `validate` on 14 more drifted columns
> across 6 tables plus a `webhook_deliveries.id` uuid/varchar type mismatch.
> **`V13_1__reconcile_seed_prerequisites.sql`** (runs before V14/V25, adds
> `api_key_hash` + creates `user_sessions` with a legacy `token` column so V25's
> transform still works) and **`V32__reconcile_entity_schema_drift.sql`** (the
> remaining columns + the `webhook_deliveries.id` conversion) close it. All
> statements are `IF [NOT] EXISTS`-guarded / DO-block-guarded so both files are
> no-ops on an existing DB. `spring.flyway.out-of-order: true` lets V13.1 apply
> retroactively. Verified: the app boots clean (33 migrations, `validate` passes)
> against **both** an empty DB and a clone of the current dev DB; `mvn verify`
> still green (30 unit + 3 IT). The derivation diffed a pure entity-generated
> schema (the IT's `ddl-auto=create` DB) against a fresh Flyway run.

**Agent SMS-forwarder (Rail 2) — spec + device token + forwarder app all built**
([agent-sms-forwarder.md](agent-sms-forwarder.md)).

- **Ingest endpoint** `POST /api/internal/sms-gateway/forward` made reachable (was
  locked to `ROLE_SUPER_ADMIN` under `/api/internal/**`, so the rail was dead).
- **Per-agent `X-Agent-Token`** (`agent_devices` table, V31; SHA-256-hashed
  `sk_agtdev_…`, shown once, max 5 active/agent) — the agent is resolved from the
  token and `agentPhone` is server-supplied. Managed in the **agent portal**
  (*Settings ▸ SMS Forwarder*, `Forwarder.jsx`) and the **admin Agents drawer**;
  issue/revoke are audit-logged. Shared `X-Internal-Secret` stays as the legacy
  pilot path.
- **Forwarder app (option A)** — built in `agent-mobile` (separate gitignored RN
  repo, commit `df253a5`). Native-owned pipeline: `SmsReceiver` → SharedPreferences
  queue (`sha256` dedupe, 24 h give-up) → `WorkManager` drain (`ForwardWorker`,
  exponential backoff) → the ingest endpoint with `X-Agent-Token`; plus a
  foreground status service, boot restart, a `SmsForwarder` NativeModule, and an
  in-app *SMS Forwarding* setup/status screen (`ForwarderScreen.js`). Parsing
  stays server-side. **Builds and runs** — verified 2026-09-06 on an API-36
  emulator: `assembleDebug` green; token generated from the setup screen; three
  simulated SMS (`adb emu sms send`) flowed receiver → queue → `ForwardWorker` →
  ingest → `wallet_sightings` (`recorded`/`recorded`/`skipped`) with
  `agent_devices.last_seen_at` bumped. **Real-hardware / real-MFS-SMS run still
  pending** (emulator can't cover message wording, Doze, OEM kill).

Still open from the roadmap: sandbox credentials + live cutover for each of the
three official rails; **run the Rail 2 forwarder app on real hardware** +
reconcile `SmsParserService` with real Nagad SMS (emulator `16216` test parsed as
`ROCKET`). (Crypto settlement will run in **manual pay-out** mode — the founder
sends USDT from a regular wallet and records the tx hash — so
`TronGridClient.submitUsdtTransfer` / a funded hot wallet is no longer on the
critical path.)

## Acceptance for Week 1–3

- An SMS for an `ASSIGNED` txn whose `customerTrxId` is not yet set -> `wallet_sightings`
  row `UNMATCHED`, no completion, no error.
- SMS-before-customer and customer-before-SMS both converge to `COMPLETED` within one
  10s sweep.
- Submitting a bogus trx ID with no matching sighting never credits the merchant; the
  `/pay/{token}/status` poll shows `PENDING_MATCH` then `COMPLETED` once the SMS lands.
- Two intents, same nominal amount, same agent -> different `localAmount`.
- `mvn clean compile` + `mvn test` green; existing suspend/login/route behaviour unchanged.
