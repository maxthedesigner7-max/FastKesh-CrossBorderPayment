# UI coverage audit — backend features vs. portal management surface

**Date:** 2026-09-06 · **Method:** every controller under
`backend/src/main/java/com/fastkesh/controller/` cross-referenced against the
three portals' routes (`*/src/App.jsx`), nav (`*/src/components/*Layout.jsx`),
pages, and `*/src/api.js`.

**Verdict:** the large majority of backend features have a management UI — every
core money flow, people-management, and ops-monitoring surface is wired. The
original audit found **7 gaps** — **all 7 are now closed** (#1 merchant
create-payment, #2 Payment Rails page, #3 platform-webhooks, #4 interest
approvals + corridor rates, #5 fiat payouts deprecated, #6 reconciliation review,
#7 global search into Cmd+K). The **cleanup / confusion** items below are still
open — they're tidy-ups, not missing capability.

Legend: ✅ full · 🟡 partial · ❌ none · ⚠️ works but confusing/legacy · ⚙️ API-only
by design (not a gap).

---

## Admin portal (`/api/admin/**`, `/api/auth`, `/api/notifications`)

| Feature | Backend | UI | Status |
|---|---|---|---|
| Login / sessions | `AuthController` | `Login.jsx` | ✅ |
| Dashboard KPIs, volume trend, risk alerts | `AdminDashboardController` `/dashboard`, `/risk/alerts` | `Dashboard.jsx` → `AdminDashboard.jsx` | ✅ |
| Ops health (match latency, sighting backlog, in-flight/hot-wallet USDT, alerts) | `AdminObservabilityController` | `OpsHealthPanel` (embedded on Dashboard) | ✅ |
| Agents: list/create/edit, activate/suspend, reset password, ledger, stats | `AdminAgentController` | `Agents.jsx` | ✅ |
| Merchants: list/create/edit, KYB approve, activate/suspend, regen key, set webhook, reset password | `AdminMerchantController` | `Merchants.jsx` | ✅ |
| Customers list | `AdminCustomerController` | `Customers.jsx` | ✅ |
| Agent deposits: approve/reject + bank-statement upload | `AdminFinanceController` `/agent-...`, `ReconciliationController` `/upload` | `AgentDeposits.jsx` | ✅ |
| Merchant withdrawals (fiat): approve/reject/complete | `AdminFinanceController` `/withdrawals` | `Withdrawals.jsx` | ✅ |
| Agent withdrawals: approve/reject/complete | `AdminFinanceController` `/agent-withdrawals` | `AgentWithdrawalManagement.jsx` | ✅ |
| Disputes: resolve | `AdminFinanceController` `/disputes` | `Disputes.jsx` | ✅ |
| Crypto settlement queue: approve/reject | `AdminSettlementController` | `Settlements.jsx` (`/finance/settlements`) | ✅ |
| Wallet sighting monitor + stats | `AdminSightingController` | `Sightings.jsx` | ✅ |
| Balances (multi-currency) + ledger drill-down | `AdminBalanceController` | `Balances.jsx` | ✅ |
| FX rates: edit / deactivate | `AdminFxController` | `FxControl.jsx` | ✅ |
| Interest rates: merchant + agent flat rates | `AdminInterestController` `/merchants`, `/agents` | `AdminInterestSettings.jsx` | ✅ |
| Interest rates: change-approval queue + merchant corridor overrides | `AdminInterestController` `/approvals`, `/approvals/{id}/approve\|reject`, `/merchants/{id}/corridors` | `AdminInterestSettings.jsx` — "Pending Approvals" tab + expandable merchant rows | ✅ **closed** — maker-checker queue (approve/reject-with-reason) + per-merchant corridor overrides (add → proposal, delete → immediate) |
| Transactions: list + manual verify + force complete | `AdminTransactionController` | `Transactions.jsx` | ✅ (nav mislabels it "Deposits") |
| Team & roles (system users) | `AdminUserController` | `Team.jsx` | ✅ |
| Admin/service API keys | `AdminApiConfigController` `/api/admin/api-keys` | `ApiConfig.jsx` | ✅ |
| Webhook delivery logs + manual retry | `AdminWebhookController` | `WebhookLogs.jsx` | ✅ |
| Platform webhooks: list / add / toggle-active / delete platform-wide outbound hooks | `PlatformWebhookController` (+ new `PUT /{id}`) | `WebhookLogs.jsx` — "Platform webhooks" section | ✅ **closed** — add endpoint (URL + events, one-time secret reveal), per-row active `Switch` + delete |
| Support tickets: list/detail/respond/status | `SupportController` | `Support.jsx` | ✅ |
| Audit trail | `AdminAuditController` / `AdminLogController` | `AuditLogs.jsx` | ✅ |
| Reports + CSV export + corridor/forecast analytics | `AdminDashboardController` `/reports/...`, `/analytics/*` | `Reports.jsx`, `RiskRadar.jsx` | ✅ |
| Global search (merchants, agents, transactions, audit, webhooks) | `AdminSearchController` `/api/admin/search` | Cmd+K palette (`shared/CommandPalette` `onSearch`) | ✅ **closed** — the palette now shows debounced server-side results above the nav items; each jumps to the entity's page |
| Reconciliation "pending review" queue | `ReconciliationController` `/pending` + new `/{id}/assign` + `/{id}/dismiss` | `Reconciliation.jsx` (`/operations/reconciliation`, nav → Operations) | ✅ **closed** — unmatched bank lines with statement upload; per-row Assign-to-agent (credits float) or Dismiss |
| Payment-rail status (bKash / Nagad / Rocket / Agent SMS: enabled, mode, activity) | `AdminPaymentRailsController` `/api/admin/payment-rails` | `PaymentRails.jsx` (`/operations/payment-rails`, nav → Operations) | ✅ **closed (read-only)** — per-rail status/mode + 24h sighting counts + last activity; still env-configured |
| Notifications | `NotificationController` | `NotificationCenter` bell (all portals) | ✅ |

---

## Merchant portal (`/api/merchant/**`, `/api/v1/**`)

| Feature | Backend | UI | Status |
|---|---|---|---|
| Dashboard | `MerchantPortalController` `/dashboard` | `MerchantDashboard.jsx` | ✅ |
| Transactions list | `/transactions` | `Transactions.jsx` | ✅ |
| Create a payment / checkout link from the portal | `POST /api/merchant/transactions/initiate` | `Payments.jsx` (`/payments`, nav → Operations) | ✅ **closed** — "New payment" form → hosted `paymentPageUrl` with copy/open + a payments table (per-row copy-link for open payments) |
| Crypto settlement: balance + withdraw to USDT + payout-address config | `MerchantSettlementController` (`/settlement-balance`, `/crypto-settlements[/config]`) | `Balances.jsx` | ✅ |
| Fiat-withdrawal history ("Settlements") | `MerchantPortalController` `/settlements` | `Settlements.jsx` (`/settlements`) | ⚠️ overlaps `Balances`; legacy after crypto-only pivot |
| Deposits | `MerchantPortalController` | `Deposits.jsx` | ✅ |
| Withdrawals (fiat) | `/withdrawals` | `Withdrawals.jsx` | ✅ |
| Disputes: raise / list | `/disputes` | `Disputes.jsx` | ✅ |
| Customers | `/customers` | `Customers.jsx` | ✅ |
| Reports + analytics + forecast | `/analytics*` | `Reports.jsx` | ✅ |
| Developer Hub: API-key regen, webhook URL, IP allowlist, sandbox toggle, fire-test-webhook | `MerchantPortalController` `/api-config`, `/api-key/regenerate`, `/webhook`, `/security/ips`, `/sandbox/toggle`, `/fire-test-webhook` | `ApiConfig.jsx` | ✅ |
| Webhook logs | `/webhooks/logs` | `WebhookLogs.jsx` | ✅ |
| ~~Customer payouts (fiat disbursement): initiate + bulk~~ | `PayoutController` `/api/v1/payouts/**` | — | 🚫 **deprecated** — `@Deprecated`, disabled by default (`app.payouts.fiat-enabled=false` → `410 Gone`). No UI by design. |
| Profile / Security / MFA | `UserProfileController` | `Profile.jsx`, `Security.jsx` | ✅ |
| Hosted checkout page | `PaymentPageController` + `static/pay/index.html` | backend static page | ✅ (see `Checkout.jsx` note below) |
| Notifications | `NotificationController` | `NotificationCenter` | ✅ |

---

## Agent portal (`/api/agent/**`)

| Feature | Backend | UI | Status |
|---|---|---|---|
| Dashboard | `/dashboard` | `AgentDashboard.jsx` | ✅ |
| Verify / fulfill a transaction (manual) | `/transactions/{id}/verify` | `AgentDashboard.jsx` fulfill modal | ✅ |
| Transactions list | `/transactions` | Dashboard / `Customers.jsx` | ✅ |
| Merchant withdrawals: list + confirm | `/merchant-withdrawals`, `/{id}/confirm` | `MerchantWithdrawals.jsx` | ✅ |
| Earnings / commissions | `/commissions`, `/earnings` | `Earnings.jsx` | ✅ |
| Agent deposit requests | `AgentFinanceController` `/deposits` | `AgentDeposits.jsx` | ✅ |
| Agent withdrawal requests | `/withdrawals` | `AgentWithdrawals.jsx` | ✅ |
| Customers | `/customers` | `Customers.jsx` | ✅ |
| Reports / forecast | `/analytics/forecast` | `Reports.jsx` | ✅ |
| Heartbeat | `/heartbeat` | — | ⚙️ posted by the SMS-forwarder app; no UI needed |
| SMS-forwarder device tokens: list / issue / revoke | `AgentDeviceController` `/devices` (+ admin `/api/admin/agents/{id}/devices`) | `Forwarder.jsx` (`/forwarder`, Settings nav); admin Agents drawer | ✅ **closed** — one-time `sk_agtdev_…` token, max 5 active, per-device "last forwarded", audit-logged |
| Public per-transaction confirm link | `/confirm/{token}` | shared link | ⚙️ |
| Profile / Security | `UserProfileController` | `Profile.jsx`, `Security.jsx` | ✅ |
| Notifications | `NotificationController` | `NotificationCenter` | ✅ |

---

## Gaps — ranked

1. ~~**Merchant "create a payment" UI.**~~ ✅ **Done.** `Payments.jsx` (`/payments`,
   Operations nav) — "New payment" form (amount, currency, reference,
   redirect/webhook URL, metadata) → result card with the hosted `paymentPageUrl`
   (copy / open) + a payments table with a per-row copy-link for open payments.
   `MerchantPortalController.getTransactions` / `initiate` now return a
   `paymentPageUrl` per row.
2. ~~**Admin "Payment Rails" page.**~~ ✅ **Done.** `PaymentRails.jsx`
   (`/operations/payment-rails`, Operations nav) — read-only cards for bKash /
   Nagad / Rocket / Agent SMS: status (OFF · MOCK · SANDBOX · LIVE), mode,
   enabled flag, 24h sighting + matched counts, last activity, base URL (live/
   sandbox only). Backed by `GET /api/admin/payment-rails`. Still env-configured;
   the page says so.
3. ~~**Admin platform-webhooks management.**~~ ✅ **Done.** "Platform webhooks"
   section at the top of `WebhookLogs.jsx` — list (URL, events, masked secret +
   copy, active `Switch`, created), add endpoint (URL + optional events, secret
   shown once), delete. Backend gains `PUT /api/admin/platform-webhooks/{id}`
   for the active toggle; `DELETE` now returns a JSON body (the shared api client
   parses every response as JSON — an empty `200` threw).
4. ~~**Admin interest-change approvals + corridor rates.**~~ ✅ **Done.**
   `AdminInterestSettings.jsx` gains a **Pending Approvals** tab (badge count;
   approve with confirm, reject with a reason) — rate/fee edits already went
   through `approvalService.propose` (maker-checker; the backend blocks
   same-user approval), they just had nowhere to be actioned. Merchant rows are
   now expandable → **corridor overrides** for that merchant: add (→ proposal),
   delete (immediate). The "Save" buttons are relabelled "Propose" and the
   footer note explains the maker-checker flow.
5. ~~**Merchant fiat customer payouts.**~~ 🚫 **Deprecated** (decision: out of
   scope after the crypto-only pivot). `PayoutController` is `@Deprecated` and
   disabled by default — `/api/v1/payouts/**` returns `410 Gone` with a pointer
   to `/api/v1/settlements`. Re-enable only via `app.payouts.fiat-enabled=true`.
   Scheduled for removal. No UI.
6. ~~**Admin reconciliation review screen.**~~ ✅ **Done.** `Reconciliation.jsx`
   (`/operations/reconciliation`, Operations nav) — the unmatched-bank-line queue
   (`GET /pending`) with the CSV statement upload, plus two new actions the
   backend gained: **Assign** (`POST /{id}/assign {agentId}` → credits that
   agent's float, marks the deposit `MATCHED`) and **Dismiss**
   (`POST /{id}/dismiss` → drops a non-float line like a bank fee).
7. ~~**Dead: `AdminSearchController` / `globalSearch()`.**~~ ✅ **Done.** Wired
   into the Cmd+K palette: `shared/CommandPalette` gained an optional `onSearch`
   prop (debounced 200 ms, ≥ 2 chars); `AdminLayout` passes `globalSearch`.
   Server results (Merchant / Agent / Transaction / AuditLog / WebhookLog) show
   above the nav items with a sub-line, and jump to the entity's page. Fixed two
   stale `url`s in the controller (`/audit-logs` → `/settings/audit`,
   `/api-config` → `/settings/webhooks`). Merchant/agent portals pass no
   `onSearch`, so they're unchanged.

## Cleanup / confusion — all resolved

All done in one pass:

- ~~**Merchant `Settlements.jsx` vs `Balances.jsx`.**~~ `Settlements.jsx` deleted
  (nav + route + `getMerchantSettlements`) — it read the never-written `settlements`
  table and duplicated the withdrawal form. `Balances` (USDT withdraw) and
  `Withdrawals` (fiat requests) stay. The dead backend `GET /api/merchant/settlements`
  + `Settlement` entity + `settlements` table remain unused, harmless.
- ~~**`admin-portal/src/pages/UserDeposits.jsx`.**~~ Deleted (orphan) with its
  unused `getUserDeposits` api fn.
- ~~**`merchant-portal/src/pages/Checkout.jsx`.**~~ Deleted — it was a
  `setTimeout` mock ("Simulate fetching transaction by token", hardcoded fake
  data), never called the API, no provider integration. The real hosted checkout
  is `backend/.../static/pay/index.html`. The `/pay/:token` merchant route is
  gone too.
- ~~**Admin nav "Deposits" label.**~~ Renamed to "Transactions" (NAV +
  `ROUTE_META` for `/deposits` and `/operations/transactions`); the page it opens
  is the customer-payment ledger with manual verify / force-complete.

## API-only by design (not gaps)

- Public payment API (`/api/v1/payments`, `/api/v1/settlements`, `/api/v1/events`)
  — merchants integrate server-to-server; the portal is for oversight.
- Agent `/heartbeat` — the SMS-forwarder app posts it.
- Provider callbacks (`/api/pay/{bkash,nagad,rocket}/callback`) — hit by the
  providers.
- `/api/internal/**` (SMS gateway, bank-statement reconcile) — service-to-service.
  The SMS gateway now prefers a per-agent `X-Agent-Token` (managed in the agent
  portal / admin Agents drawer); the shared `X-Internal-Secret` is the legacy
  pilot path.
