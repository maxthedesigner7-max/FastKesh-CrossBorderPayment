# Agent Guide

Everything a FastKesh agent needs: what the role is, how float works, how you
fulfil payments, and how you get paid. For how the platform works underneath,
read [`platform-overview.md`](platform-overview.md) first.

---

## What an agent does

You provide **local liquidity**. You keep a pre-funded balance with FastKesh
(your *float*), and every time a customer in Bangladesh pays a merchant, your
float absorbs that payment: your USD float goes down, and you keep the taka the
customer paid. FastKesh pays you **commission** for it.

In plain terms: you are buying customers' taka with your USD float, at a small
margin, thousands of times a day, automatically.

Two kinds of work flow to you:

- **Customer deposits (collections)** — a customer pays a merchant; your USD
  float covers it. This is the bulk of the volume and is mostly hands-off.
- **Merchant payouts (cash-outs)** — a merchant withdraws taka to a local bank
  account; you deliver the cash and your taka float covers it.

---

## Getting started

Agents are onboarded by FastKesh Operations, not by self sign-up.

1. **Operations creates your account** with:
   - your **supported currency** (BDT),
   - a **unique reference** — the code you put on bank transfers so FastKesh can
     attribute your float top-ups to you,
   - a **float limit** (the maximum USD float you're allowed to hold, default
     $10,000),
   - a **commission rate** (your share of the platform margin, default 3%),
   - a starting **trust score** of `1.00`.
2. Your account starts as **PENDING**. Operations **activates** it when your
   details and first float deposit are in place.
3. You log in to the agent portal, set your password, and (strongly
   recommended) pair the **SMS forwarder** app on a dedicated phone.

You only start receiving assignments once you are **ACTIVE** and hold enough
float.

---

## The agent portal at a glance

| Page | What it's for |
|------|---------------|
| **Dashboard** | Your available float, float limit, this week's / today's earnings, customers served, recent deposits and payouts. |
| **Customer Deposits** | Every collection assigned to you, with its state and amount. Open one to confirm it manually or see delivery proof. |
| **Merchant Payouts** | Taka bank payouts assigned to you. Confirm each once you've sent the cash. |
| **Earnings** | Commission history — total, today, and per transaction. |
| **Float Top-up** | Request a float top-up after you've transferred money to FastKesh's collection account. |
| **Float Cashout** | Withdraw your earned commission (and spare float) to your bank. |
| **SMS Forwarder** | Generate and revoke the device token that pairs your forwarder phone. |
| **Customers** | Directory of the end-customers you've paid out to. |
| **Reports** | Downloadable activity summaries. |
| **Profile / Security** | Your details, password, two-factor. |

---

## Float

Your **float** is your pre-funded balance with FastKesh. Every balance is the
running total of an append-only ledger — what you see is always the sum of your
credits and debits.

- **USD float** backs **customer deposits**. When a collection is assigned to
  you and completes, your USD float drops by the payment's USD amount and rises
  by your commission.
- **Taka (BDT) float** backs **merchant payouts**. When you deliver a taka bank
  payout, your taka float drops by that amount and your USD float is replenished
  with the USD equivalent (net of the platform's payout fee).

### Topping up

1. Transfer money to FastKesh's collection account, quoting your **unique
   reference**.
2. In the portal, *Float Top-up → New request*: enter the amount, the currency
   (USD or BDT), and the transfer reference.
3. Operations verifies the transfer against the bank statement and **approves**
   it. Your ledger is credited and you get a notification.

Keep your USD float comfortably above your typical payment size — see
[Matching](#how-you-get-matched). If your float runs low the system simply stops
routing new collections to you until you top up.

### The float limit

You cannot hold more USD float than your configured limit (default $10,000).
Ask Operations to raise it if your volume needs it.

---

## Fulfilling a customer deposit (collection)

This is the common case and is mostly automatic.

```mermaid
sequenceDiagram
    participant FK as FastKesh
    participant Ag as You, the agent
    participant C as Customer

    FK->>Ag: New transaction to fulfil - a taka payout is assigned
    C->>Ag: Customer pays the exact taka amount via bKash / Nagad / Rocket
    Note over FK,Ag: Confirmation happens one of three ways
    FK->>FK: Atomic swap - your USD float down, commission up
    FK->>Ag: You keep the taka the customer paid
```

### How you get matched

When a merchant creates a payment, FastKesh picks one agent:

1. You must be **ACTIVE** and support the currency.
2. Your **USD float must be at least the payment amount**.
3. Among eligible agents, FastKesh prefers:
   - agents whose **SMS forwarder is alive** (recent heartbeat) — you can
     auto-confirm;
   - then higher **trust score**;
   - then larger **float**.

Keeping the forwarder online and your score high means more volume routed to
you.

### The three ways a deposit confirms

| Rail | Your part |
|------|-----------|
| **Official mobile-money checkout** | Nothing. The customer pays through the official gateway; FastKesh gets the callback and completes it. |
| **SMS forwarder** | Nothing, if the app is running. The customer sends to your wallet; your SIM gets the "received Tk X" SMS; the app forwards it; FastKesh matches it on the exact amount and completes. |
| **Manual confirmation** | Open the deposit in *Customer Deposits*, check the money is really in your wallet, enter the provider reference (e.g. the bKash transaction id), and confirm. Use this only when the automatic rails didn't fire. |

FastKesh matches on the **exact taka amount** (each payment has a unique paisa
marker), so as long as the customer paid exactly what the checkout page showed,
confirmation is automatic.

### The 30-minute window

Each assigned deposit has a **30-minute** window. If it is still unconfirmed
when the window closes:

- the transaction **expires** and the merchant is told the payment failed;
- because it was assigned to you and never confirmed, your **trust score drops
  by 0.05**.

If the customer genuinely didn't pay, that's expected. If they did pay and it
didn't auto-confirm, confirm it manually **before** the window closes.

### What you gain and lose on a completed deposit

- **USD float:** −(payment USD amount), then +(your commission).
- **Taka float:** +(the exact amount the customer paid).
- **Earnings:** your commission is recorded and shown on the *Earnings* page.

---

## The SMS forwarder app

The forwarder is what makes collections hands-off on the agent rail. It runs on
a phone with the SIM that receives your bKash/Nagad/Rocket notifications, and it
forwards every incoming "you received Tk X" SMS to FastKesh.

- **Pair it** from the portal: *SMS Forwarder → generate device token*. The
  token looks like `sk_agtdev_…`. Enter it in the app once.
- **It keeps your heartbeat warm.** Every forwarded SMS tells FastKesh your
  forwarder is alive, which is what makes the matcher prefer you.
- **If a phone is lost or replaced,** revoke its token from the portal and
  generate a new one for the new device. A revoked token stops working
  immediately.
- The app only **captures and delivers** SMS — all parsing and matching is done
  by FastKesh, so it stays correct even as message formats change.

Full setup and troubleshooting: [`agent-sms-forwarder.md`](agent-sms-forwarder.md).

> Run the forwarder on a dedicated device that stays powered, online, and is not
> used for anything else. It is the difference between earning while you sleep
> and confirming every payment by hand.

---

## Fulfilling a merchant payout (cash-out)

When a merchant withdraws taka to a Bangladeshi bank account, Operations
assigns the payout to an agent with enough **taka float**.

1. You get a **"transaction assigned to you"** notification and see it under
   *Merchant Payouts*, with the recipient's bank, account number, name, and the
   taka amount.
2. **Send the taka** to that bank account through your normal channel.
3. Open the payout and **confirm delivery**, entering the transfer reference
   (mobile transaction id or bank reference).
4. Operations verifies and **completes** it.

On completion: your **taka float** drops by the amount you sent, and your **USD
float** is replenished with the USD equivalent (net of the platform's payout
fee). You are effectively selling taka back for USD.

Only confirm a payout **after** the money has actually left your account — the
confirmation is what tells Operations to finalise the swap.

---

## Earnings and commission

Your commission is a **share of the platform's margin** (the FX spread) on each
collection — your `commissionRate`, default **3%** of the spread.

> Example: on a `$25` payment with a `2%` spread, the platform margin is `$0.50`
> and your commission is `3% × $0.50 = $0.015`. Small per transaction; it adds
> up with volume.

Commission is credited to your **USD float** as it's earned and is also recorded
as an earnings line. The *Earnings* page shows total earned, today's earnings,
and a per-transaction history. The *Dashboard* shows this week's and today's
figures.

Refunds claw commission back: if Operations refunds a disputed transaction you
fulfilled, your float is reinstated and part of that transaction's commission is
reversed.

---

## Withdrawing your earnings

1. *Float Cashout → New request*: enter a USD amount (cannot exceed your USD
   float balance) and your payout details.
2. Operations **approves** it — your ledger is debited at that point (once, not
   before).
3. Operations sends the funds to your bank and **marks it complete**. You get a
   notification at each step.

You can withdraw earned commission plus any float you no longer need to hold.
Leave enough USD float to keep receiving collections.

---

## Trust and performance score

Your **trust score** is a number from 0 to 1 that controls how much volume
FastKesh routes to you. Everyone starts at `1.00`.

| Event | Effect on score |
|-------|-----------------|
| A collection you were assigned **completes** | **+0.01** (capped at 1.00) |
| A collection you were assigned **expires unconfirmed** | **−0.05** (floored at 0) |

Higher score = higher priority in matching, so you see more payments. The way to
keep it high is simple: keep the forwarder online, keep enough float, and
confirm anything manual before its window closes.

---

## Good practice

- **Dedicated forwarder phone**, always powered and online.
- **Watch your float.** Top up before it gets tight; a low float means no new
  volume.
- **Confirm manually only when you've verified the money is really in your
  wallet** — and always with the real provider reference.
- **Confirm merchant payouts only after the cash has left your account.**
- **Don't share your device token or portal login.** Revoke a token the moment a
  phone is lost.
- **Reconcile daily** — match the *Earnings* and *Customer Deposits* pages
  against your own wallet and bank records.

---

## FAQ

**Why did a payment go to another agent?**
Matching prefers agents with a live forwarder, then higher trust score, then
larger float. If your forwarder was offline or your float was below the payment
amount, you were skipped.

**A customer paid but the deposit didn't auto-confirm. What do I do?**
Check the amount they actually sent. If it matches the checkout amount exactly,
open the deposit and confirm it manually with the provider reference before the
30-minute window closes. If they paid a rounded or wrong amount, tell Operations.

**My score dropped — why?**
An assigned collection expired without being confirmed. Either the customer
didn't pay, or a real payment wasn't confirmed in time.

**Can I hold more float than my limit?**
No. Ask Operations to raise your float limit.

**How is my commission calculated?**
It's your commission rate (default 3%) applied to the platform's FX margin on
each transaction, not to the transaction amount.

**Do I need my own bKash/Nagad/Rocket merchant account?**
No. Your personal/agent wallet plus the SMS forwarder is enough for the agent
rail.
