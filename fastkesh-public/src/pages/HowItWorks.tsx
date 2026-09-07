import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHero, Section, Reveal, Stagger, Item } from '../components/site';
import HowItWorksFlow from '../components/HowItWorksFlow';
import { SwapArt, RailsArt, SettlementArt } from '../components/illustrations';

const STEPS = [
  {
    n: '01',
    t: 'You create a payment',
    d: 'In the dashboard or via one API call, with a USD amount and your own reference id. FastKesh converts it to an exact, unique taka amount and reserves a local agent. Repeating the same reference id returns the same payment.',
  },
  {
    n: '02',
    t: 'The customer pays',
    d: 'You send them the hosted checkout link. It shows the exact taka amount — down to the paisa — and the mobile-money options. They pay from their bKash, Nagad or Rocket app. The amount is held for 30 minutes.',
  },
  {
    n: '03',
    t: 'FastKesh confirms it',
    d: 'An incoming mobile-money payment is matched to your payment automatically — by the exact amount, and where known the transaction id. The customer is never blocked while this happens.',
  },
  {
    n: '04',
    t: 'The swap settles',
    d: 'The agent’s USD float is debited and your USD balance is credited in a single ledger transaction; the agent keeps the taka the customer paid. You get a payment.succeeded webhook.',
  },
];

const RAILS = [
  {
    t: 'Official mobile money',
    d: 'The customer pays through the official bKash / Nagad / Rocket gateway on the checkout page. The provider calls FastKesh back with the result and the payment settles.',
  },
  {
    t: 'Agent SMS forwarder',
    d: 'The customer sends money to an agent’s own wallet. The provider texts the agent’s SIM; a small app forwards that SMS to FastKesh, which matches it on the exact amount. Needs no third-party merchant account.',
  },
  {
    t: 'Customer confirmation',
    d: 'On the checkout page the customer can tap “I’ve paid”. This asks the matcher to look now, but never completes the payment on the customer’s word alone — a real sighting from one of the other rails still has to confirm it.',
  },
];

export default function HowItWorks() {
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title="Money is pre-positioned on both sides. Only a ledger entry moves."
        lede="A cross-border payout is slow because real money has to travel between countries before anyone is paid. FastKesh removes that wait with a network of local agents who hold pre-funded USD balances."
        art={<SwapArt />}
      />

      <Section eyebrow="The flow" title="One payment, end to end">
        <Reveal>
          <HowItWorksFlow />
        </Reveal>
        <Stagger className="mt-10 grid gap-6 md:grid-cols-2">
          {STEPS.map((s) => (
            <Item key={s.n}>
              <div className="flex gap-4">
                <span className="font-mono text-sm font-bold text-primary">{s.n}</span>
                <div>
                  <div className="font-bold text-slate-900">{s.t}</div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{s.d}</p>
                </div>
              </div>
            </Item>
          ))}
        </Stagger>
      </Section>

      <Section className="bg-slate-50" eyebrow="The atomic swap" title="Why it’s instant, and why nothing is lost">
        <Stagger className="grid gap-4 md:grid-cols-3">
          {[
            { t: 'Liquidity is already there', d: 'The agent has pre-funded USD with FastKesh; the customer’s taka is paid to the agent locally. No border crossing happens in real time.' },
            { t: 'It’s one transaction', d: 'The agent debit and your credit post together in a single database transaction — or neither posts. There is no half-settled state.' },
            { t: 'Balances are derived', d: 'Every balance is the running total of an append-only, double-entry ledger. There are no editable balance columns, so every number is auditable.' },
          ].map((c) => (
            <Item key={c.t}>
              <div className="card card-lift h-full">
                <div className="text-sm font-bold text-slate-900">{c.t}</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{c.d}</p>
              </div>
            </Item>
          ))}
        </Stagger>
      </Section>

      <Section eyebrow="Confirmation" title="Three ways a payment is confirmed">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <Stagger className="space-y-4">
            {RAILS.map((r) => (
              <Item key={r.t}>
                <div className="card card-lift">
                  <div className="font-bold text-slate-900">{r.t}</div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{r.d}</p>
                </div>
              </Item>
            ))}
          </Stagger>
          <Reveal delay={0.05}>
            <RailsArt />
          </Reveal>
        </div>
        <p className="mt-6 text-sm text-slate-500">
          Every live payment gets a unique 1–99 paisa marker, so an incoming amount matches exactly
          one open payment. Matching is idempotent — the same evidence arriving twice is harmless.
        </p>
      </Section>

      <Section className="bg-slate-50" eyebrow="Getting paid out" title="Settlement, and what happens when things go wrong">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <SettlementArt />
          </Reveal>
          <Stagger className="grid gap-4">
            <Item>
              <div className="card card-lift h-full">
                <div className="font-bold text-slate-900">Withdrawing your balance</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Your balance is USD. Send it as USDT on TRON to an address you control, or withdraw
                  to a Bangladeshi bank account in taka. Both fire a webhook when they complete.
                </p>
              </div>
            </Item>
            <Item>
              <div className="card card-lift h-full">
                <div className="font-bold text-slate-900">Disputes</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Raise a dispute on a completed payment from the dashboard. If FastKesh refunds it,
                  the swap is reversed — your payout is clawed back and the agent’s float reinstated.
                </p>
              </div>
            </Item>
          </Stagger>
        </div>
        <div className="mt-8">
          <Link to="/docs/platform-overview" className="btn-ghost">
            Full platform overview in the docs <ArrowRight size={15} />
          </Link>
        </div>
      </Section>
    </>
  );
}
