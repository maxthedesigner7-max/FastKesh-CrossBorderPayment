# Agent SMS-Forwarder — spec

**Rail 2** of the confirmation engine (see
[paykassma-parity-roadmap.md](paykassma-parity-roadmap.md)). An agent routes a
customer to their personal/agent bKash/Nagad/Rocket wallet; the provider sends
the agent's SIM a "you received Tk X" SMS; a small app on the agent's phone
forwards that SMS to FastKesh, where it becomes a `wallet_sighting` and matches
the open transaction.

This is the **only rail that needs no third-party merchant account** — it works
the day an agent installs the app. Rail 1 (official bKash/Nagad/Rocket PGW) is the
default once merchant accounts exist; Rail 2 is overflow + fallback.

> **Status.** Option **A** (native forwarder) is **implemented in the
> `agent-mobile` React Native app** — native `SmsReceiver` → persistent
> SharedPreferences queue → `WorkManager` drain (`ForwardWorker`) → this endpoint
> with `X-Agent-Token`, plus a foreground status service, boot restart, a
> `SmsForwarder` NativeModule, and a *SMS Forwarding* setup/status screen
> (`ForwarderScreen.js`). **Builds and runs.** Verified 2026-09-06 on a
> Pixel 9 Pro XL emulator (API 36): `assembleDebug` green; app installs, launches,
> the setup screen generates a device token and configures the rail; three
> simulated payment SMS (`adb emu sms send`) went `SmsReceiver` → queue →
> `ForwardWorker` → this endpoint → `wallet_sightings` (`recorded`/`recorded`/
> `skipped`), with `agent_devices.last_seen_at` bumped each time.
> **Still pending: a run on real hardware with real bKash/Nagad/Rocket SMS.**
> See `agent-mobile/README.md`.

---

## The flow

```
Agent SIM ──SMS──▶ Forwarder app ──HTTPS POST──▶ /api/internal/sms-gateway/forward
                                                      │
                                    SmsParserService.parse(sender, message)
                                                      │  {amount, trxId, provider}
                                    MatchingEngine.recordSighting("SMS", …) ──▶ wallet_sightings (UNMATCHED)
                                                      │
                                    MatchingEngine.ingestSighting()  ──▶  match by (agent, exact localAmount)
                                                      │
                                    TransactionOrchestrator.verifyPayment ──▶ COMPLETED + webhooks
```

The app's only job is **capture every relevant SMS and deliver it reliably**. All
parsing and matching is server-side — do **not** build a client-side parser, it
will drift from `SmsParserService`.

---

## API contract

### `POST /api/internal/sms-gateway/forward`

| | |
|---|---|
| **Auth** | **Preferred:** header `X-Agent-Token: sk_agtdev_…` — a per-agent device token (issue/revoke in the agent portal → *SMS Forwarder*). The agent is resolved from the token, so the body's `agentPhone` is not needed and is ignored. **Legacy pilot:** header `X-Internal-Secret: <SMS_GATEWAY_SECRET>` (shared, timing-safe) + a body `agentPhone`. Send one or the other. No JWT. |
| **Body** | `application/json` — `{ "sender": "bKash", "message": "<raw SMS text>" }`, plus `"agentPhone": "+8801811000000"` **only** on the legacy shared-secret path. |
| **`agentPhone`** | Legacy path only. Must exactly equal the agent's `phone` on their FastKesh `AgentProfile` (that's how the sighting is attributed to an agent and their float/heartbeat). With a device token the server supplies this itself. |
| **`sender`** | The SMS originator display name / short code as the OS reports it (`bKash`, `NAGAD`, `Rocket`, `16216`, `DBBL`…). Forward it verbatim — the parser keys on it. |
| **`message`** | The full SMS body, unaltered (newlines are fine — the server normalises them). |

**Responses** (always `200` unless auth/shape fails):

| Body | Meaning | App should |
|---|---|---|
| `{ "status": "matched", "trxId", "sightingId" }` | Parsed **and** matched an open transaction. | Mark delivered. |
| `{ "status": "recorded", "trxId", "sightingId" }` | Parsed, stored as `UNMATCHED` (customer hasn't confirmed yet, or amount not yet live). The 10 s sweep / arrival trigger will finish it. | Mark delivered. |
| `{ "status": "skipped", "reason": "unrecognized_format" }` | Not an MFS credit SMS (OTP, promo, balance-only…). | Mark delivered — **never retry.** |
| `403 "Unknown or revoked device token"` | `X-Agent-Token` not recognised or revoked. | Stop, tell the agent the device was revoked — they need a fresh token. Do not retry. |
| `403 "Unauthorized"` | Legacy path: bad/missing `X-Internal-Secret`. | Stop, surface a config error. Do not retry in a loop. |
| `400 "Missing required fields…"` | `sender` / `message` / `agentPhone` absent. | Bug in the app — log, drop. |
| network error / `5xx` | Transient. | Retry with backoff (below). |

**Idempotency:** the server dedupes on `(provider, trxId)` — re-sending the same
SMS returns the same `sightingId` and is harmless. When in doubt, re-send.

**`400 "Missing required fields: sender, message, agentPhone"`** — on the device-token
path, `agentPhone` is filled in by the server, so this really means `sender` or
`message` was blank.

**Heartbeat:** every SMS that attributes to a known agent bumps that agent's
`lastHeartbeat`, so an actively-forwarding phone stays "fresh" automatically (the
matcher prefers fresh agents; the admin **Payment Rails** page shows per-rail 24 h
counts). A phone that is alive but idle will still go stale — if you want to
distinguish "no payments" from "app dead", also call
`POST /api/agent/heartbeat` every ~5 min, which needs an **agent JWT** (log in
once with the agent's portal credentials, refresh the token before expiry).
Optional for v1.

---

## Which SMS to forward

Forward **every SMS whose sender contains** (case-insensitive) `bkash`, `nagad`,
`rocket`, `dbbl`, or the short code `16216`. Let the server decide relevance
(`skipped` costs nothing).

Optional cheap client-side prefilter to cut noise — forward only if the body also
contains `Tk` / `TK` **and** one of `received` / `Cash In` / `credited` /
`TrxID` / `TxnID`. Keep it loose; a false negative here loses a payment.

Real formats the server handles today (from `SmsParserServiceTest`):

```
bKash   You have received Tk 500.00 from 01712345678. … TrxID ABC123DEF4 at …
bKash   You have received payment of Tk 2,500 from 01812345678. TrxId 9XY8ZW7QLM. …
Nagad   Cash In Amount: Tk 1,000.00 Sender: 01911223344 TxnID: NGD00112233 …
Nagad   Money Received. Amount: Tk 750.50 Sender: 017… Txn ID: NG7A8B9C0D at …
Rocket  Tk 300.00 has been credited to your A/C. TxnID: RKT55667788. …
```

---

## Security model

**Per-agent device token — built (V31, `agent_devices`).** This is the path to use.

- `agent_devices(id, agent_id, token_hash, label, revoked, last_seen_at, created_at)`.
  Only the SHA-256 hex of the token is stored (`ApiKeyService.hashKey`); the
  plaintext `sk_agtdev_…` is shown exactly once at creation.
- **Agent portal** → *Settings ▸ SMS Forwarder*: `GET/POST /api/agent/devices`,
  `POST /api/agent/devices/{id}/revoke`. Max 5 active devices per agent.
- **Admin**: the Agents drawer lists an agent's devices and can revoke one
  (`GET /api/admin/agents/{id}/devices`, `POST …/{deviceId}/revoke`) — for a
  lost/compromised phone, without touching anyone else.
- `SmsGatewayController` resolves `X-Agent-Token` → device → agent, fills in
  `agentPhone` server-side, and bumps `last_seen_at` on every successful call.
  A revoked token gets `403` immediately.
- Both `CREATE_AGENT_DEVICE` and `REVOKE_AGENT_DEVICE` are written to the audit log.

**Legacy shared `X-Internal-Secret`** still works (the endpoint accepts either
header) for the existing 1–3 pilot phones. `agentPhone` on that path is
**unauthenticated** — retire it once every agent is on a device token.

Still open: rate-limit per token, and alert on a token posting from many IPs.

---

## App responsibilities

| Concern | Requirement |
|---|---|
| **Permissions** | `RECEIVE_SMS`, `READ_SMS`, `INTERNET`, `POST_NOTIFICATIONS` (Android 13+), `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_DATA_SYNC`. `RECEIVE_BOOT_COMPLETED` to auto-start. |
| **Capture** | `BroadcastReceiver` on `android.provider.Telephony.SMS_RECEIVED` (works without being the default SMS app for *reading* incoming). Multi-part SMS: reassemble by `originatingAddress`. |
| **Delivery queue** | Persist every candidate SMS to a local store (Room / SQLite) *before* the first POST attempt. A row is `pending → sent → done`, or `dropped` for `skipped`/`400`. Survives crash, reboot, force-stop. |
| **Retry / backoff** | On network/`5xx`: retry at 5 s, 30 s, 2 m, 10 m, 30 m, then hourly, capped at 24 h. Use `WorkManager` with a unique periodic drain job so retries survive process death. Give up (and flag in-app) after 24 h. |
| **Dedupe** | Key each SMS by `sha256(originatingAddress + '|' + body + '|' + timestampMillisRoundedToMinute)`. Skip if already `sent`/`done`. (The server is also idempotent — this just avoids wasted calls.) |
| **Offline** | Buffer indefinitely while offline; drain oldest-first on reconnect. |
| **Battery** | Run a foreground `Service` with a low-priority persistent notification ("FastKesh forwarding — N delivered today"). On first run, prompt the user to allowlist the app from Doze / battery optimisation (`ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`), and on OEM skins (Xiaomi/Oppo/Vivo/Samsung) link to the "Autostart" / "no restrictions" setting. |
| **Clock** | Don't trust the phone clock for anything the server cares about — the server timestamps the sighting. Only used locally for the dedupe key and the retry schedule. |
| **In-app status** | Show: connection OK, last SMS seen, last successful forward, pending count, any stuck item. This is the agent's only feedback that the rail is alive. |
| **Setup** | One screen: base URL (prefilled) + paste the `sk_agtdev_…` device token from the agent portal. "Send test" button that POSTs a known sample and shows the `status`. (Legacy builds instead take `X-Internal-Secret` + agent phone.) |
| **Privacy** | Only forward SMS from the allow-listed MFS senders. Never read/forward anything else. State this in the store listing and a first-run consent screen. |

---

## Build options

| # | Approach | When | Effort |
|---|---|---|---|
| **A** | **Native Android**, in the `agent-mobile` RN app (Kotlin: `BroadcastReceiver` + persistent queue + `WorkManager` + foreground `Service`) | Production, many agents | **implemented — needs build + device test** |
| **B** | **Tasker** profile: *Event → Received Text* (sender filter `bKash*/NAGAD*/Rocket*`) → *HTTP Request* POST with the JSON body | Pilot with a handful of agents; validate the rail end-to-end before shipping app A | ~1 h/device, no code |
| **C** | **Termux + termux-api**: a loop polling `termux-sms-list -l 20` and POSTing new rows | Dev / your own test phone only | ~1 h |

### A — as implemented in `agent-mobile`

| Piece | File |
|---|---|
| SMS intercept + loose MFS pre-filter, multi-part reassembly, enqueue | `android/…/com/agentmobile/SmsReceiver.kt` |
| Persistent queue + config + counters (SharedPreferences, `sha256(sender|body|minute)` dedupe, 24 h give-up) | `…/forwarder/ForwardStore.kt` |
| WorkManager one-time unique job, `NetworkType.CONNECTED`, exponential backoff from 30 s | `…/forwarder/ForwardScheduler.kt` |
| Drain worker: POST `{sender, message}` + `X-Agent-Token`; 200→done · 400→drop · 401/403→stop+flag · 5xx/IO→retry | `…/forwarder/ForwardWorker.kt` |
| Foreground status notification ("N delivered today · M pending"), API-34-safe `startForeground` | `…/forwarder/SmsForegroundService.kt` |
| Restart service + kick drain after reboot | `…/com/agentmobile/BootReceiver.kt` |
| `SmsForwarder` NativeModule (`configure` / `getStatus` / `getHistory` / `sendTest` / `retryNow` / `setEnabled`, emits `FKForwarderStatus`) | `…/forwarder/SmsForwarderModule.kt` + `SmsForwarderPackage.kt` (registered in `MainApplication.kt`) |
| Setup + status screen (server URL, generate/paste token, permission checklist, send-test, recent-forwards feed, device list + revoke) | `src/screens/ForwarderScreen.js` (+ `src/services/forwarder.js`) |
| Foreground-resume nudge | `App.tsx` `AppState` listener → `forwarder.retryNow()` |

Manifest: `RECEIVE_SMS` / `READ_SMS` / `POST_NOTIFICATIONS` / `FOREGROUND_SERVICE(_DATA_SYNC)` / `RECEIVE_BOOT_COMPLETED` / `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`; `SmsReceiver` at priority 999, `BootReceiver` (`BOOT_COMPLETED` + `QUICKBOOT_POWERON`), `SmsForegroundService` (`foregroundServiceType="dataSync"`). Gradle: `androidx.work:work-runtime-ktx:2.9.1`; npm: `@react-native-clipboard/clipboard`.

### B — Tasker HTTP Request action

```
Method:  POST
URL:     https://<host>/api/internal/sms-gateway/forward
Headers: X-Agent-Token: sk_agtdev_<token from the agent portal>
         Content-Type: application/json
Body:    {"sender":"%SMSRF","message":"%SMSRB"}
```
(Tasker vars: `%SMSRF` = sender, `%SMSRB` = body, from the *Received Text* event.)

### curl (for the "send test" button / manual check)

```bash
curl -X POST https://<host>/api/internal/sms-gateway/forward \
  -H "X-Agent-Token: sk_agtdev_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{"sender":"bKash","message":"You have received Tk 500.00 from 01712345678. TrxID ABC123DEF4"}'
# → {"status":"recorded","trxId":"ABC123DEF4","sightingId":"…"}
```

---

## Acceptance criteria

- An MFS credit SMS received while the app is backgrounded is forwarded and
  accepted (`matched`/`recorded`) within **10 s** on a normal connection.
- The app auto-starts after a device reboot and resumes forwarding with no user
  action.
- With the network off for 24 h, every SMS in that window is buffered and drains
  (oldest-first) within 5 min of reconnect.
- Forwarding the same SMS twice is a no-op (same `sightingId`, no double credit).
- A promo/OTP SMS from a non-MFS sender is never forwarded.
- Killing the app from the task switcher does not stop forwarding (foreground
  service restarts).
- The agent can see "last forward" and "pending count" in the app.

---

## Rollout

1. **Backend**: `POST /api/internal/sms-gateway/forward` is permitted in
   SecurityConfig and the **per-agent device token** is built (V31 + agent/admin
   UI) — done.
2. **Build app A** — done and running. `npm install` (picks up
   `@react-native-clipboard/clipboard`) then `npm run android`; the first Gradle
   build pulls `androidx.work`. Verified on an API-36 emulator with simulated SMS
   (see Status). Still owed: a run on a real phone with a SIM receiving MFS SMS —
   the emulator can't validate real message wording, Doze, or OEM kill behaviour.
3. **Pilot**: 1–3 agents, each generating their own `X-Agent-Token` on the
   *SMS Forwarding* screen. Confirm real bKash / Nagad / Rocket wording parses
   server-side (`status != skipped`) and the swap completes; feed unparsed
   formats back into `SmsParserService` + `SmsParserServiceTest`. (In the emulator
   test a `16216` "Cash In" SMS classified as `ROCKET`, not `NAGAD` — reconcile
   the parser against real Nagad shortcodes/wording here.) Tasker (option B) is
   still fine as a zero-build fallback for a device that can't run the app.
4. **Monitor**: admin **Payment Rails** → *Agent SMS* row (24 h count, last
   activity); the agent's device list shows per-device "last forwarded". Add a
   stale-forwarder alert.

## Still open

- **Field-test app A on real hardware** — it builds and passes an emulator
  round-trip with simulated SMS, but has not run against a real SIM / real MFS
  message wording / real Doze + OEM background limits.
- Reconcile `SmsParserService` with real **Nagad** SMS (the emulator's `16216`
  "Cash In" test parsed as `ROCKET`).
- Rate-limit per device token; alert on one token posting from many IPs.
- Admin dashboard alert when a normally-active forwarder goes quiet (the raw
  `last_seen_at` per device is already there).
- Optional: accept a batch (`{ "messages": [ … ] }`) so a phone draining an
  offline backlog does it in one request. `ForwardWorker` posts one at a time
  today.
- OEM autostart deep-links (Xiaomi/Oppo/Vivo/Samsung) — the app only opens the
  generic battery-optimisation settings screen.
