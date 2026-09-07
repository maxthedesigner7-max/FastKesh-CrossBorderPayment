import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHero, Section, Reveal, Stagger, Item } from '../components/site';
import HowItWorksFlow from '../components/HowItWorksFlow';
import {
  SpeedCompareArt,
  RailScenes,
  SettlementMachine,
  CreateGlyph,
  PayGlyph,
  ConfirmGlyph,
  SettleGlyph,
  PoolsGlyph,
  AtomicGlyph,
  DerivedGlyph,
} from '../components/howItWorksArt';

const STEPS = [
  {
    Glyph: CreateGlyph,
    t: 'You create a payment',
    d: 'In the dashboard or via one API call, with a USD amount and your own reference id. FastKesh converts it to an exact, unique taka amount and reserves a local agent. Repeating the same reference id returns the same payment.',
  },
  {
    Glyph: PayGlyph,
    t: 'The customer pays',
    d: 'You send them the hosted checkout link. It shows the exact taka amount — down to the paisa — and the mobile-money options. They pay from their bKash, Nagad or Rocket app. The amount is held for 30 minutes.',
  },
  {
    Glyph: ConfirmGlyph,
    t: 'FastKesh confirms it',
    d: 'An incoming mobile-money payment is matched to your payment automatically — by the exact amount, and where known the transaction id. The customer is never blocked while this happens.',
  },
  {
    Glyph: SettleGlyph,
    t: 'The swap settles',
    d: 'The agent’s USD float is debited and your USD balance is credited in a single ledger transaction; the agent keeps the taka the customer paid. You get a payment.succeeded webhook.',
  },
];

const SWAP = [
  {
    Glyph: PoolsGlyph,
    t: 'Liquidity is already there',
    d: 'The agent has pre-funded USD with FastKesh; the customer’s taka is paid to the agent locally. No border crossing happens in real time.',
  },
  {
    Glyph: AtomicGlyph,
    t: 'It’s one transaction',
    d: 'The agent debit and your credit post together in a single database transaction — or neither posts. There is no half-settled state.',
  },
  {
    Glyph: DerivedGlyph,
    t: 'Balances are derived',
    d: 'Every balance is the running total of an append-only, double-entry ledger. There are no editable balance columns, so every number is auditable.',
  },
];

export default function HowItWorks() {
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title="Money is pre-positioned on both sides. Only a ledger entry moves."
        lede="A cross-border payout is slow because real money has to travel between countries before anyone is paid. FastKesh removes that wait with a network of local agents who hold pre-funded USD balances."
        art={<SpeedCompareArt />}
      />

      <Section eyebrow="The flow" title="One payment, end to end">
        <Reveal>
          <HowItWorksFlow />
        </Reveal>

        {/* illustrated vertical timeline */}
        <div className="relative mt-12 max-w-2xl">
          <div className="absolute left-[27px] top-2 bottom-2 w-px bg-slate-200 md:left-[31px]" aria-hidden="true" />
          <Stagger className="space-y-8">
            {STEPS.map((s, i) => (
              <Item key={s.t}>
                <div className="relative flex gap-5">
                  <div className="relative z-10 shrink-0">
                    <span className="grid h-14 w-14 place-items-center rounded-2xl border border-slate-200 bg-white shadow-sm md:h-16 md:w-16">
                      <s.Glyph className="h-9 w-9" />
                    </span>
                    <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-primary text-[10px] font-black text-white">
                      {i + 1}
                    </span>
                  </div>
                  <div className="pt-1.5">
                    <div className="font-bold text-slate-900">{s.t}</div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{s.d}</p>
                  </div>
                </div>
              </Item>
            ))}
          </Stagger>
        </div>
      </Section>

      <Section className="bg-slate-50" eyebrow="The atomic swap" title="Why it’s instant, and why nothing is lost">
        <Stagger className="grid gap-4 md:grid-cols-3">
          {SWAP.map((c) => (
            <Item key={c.t}>
              <div className="card card-lift h-full">
                <span className="grid h-12 w-16 place-items-center rounded-xl bg-white ring-1 ring-slate-100">
                  <c.Glyph className="h-9 w-14" />
                </span>
                <div className="mt-4 text-sm font-bold text-slate-900">{c.t}</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{c.d}</p>
              </div>
            </Item>
          ))}
        </Stagger>
      </Section>

      <Section eyebrow="Confirmation" title="Three ways a payment is confirmed">
        <Reveal>
          <RailScenes />
        </Reveal>
        <p className="mt-6 text-sm text-slate-500">
          Every live payment gets a unique 1–99 paisa marker, so an incoming amount matches exactly
          one open payment. Matching is idempotent — the same evidence arriving twice is harmless.
        </p>
      </Section>

      <Section className="bg-slate-50" eyebrow="Getting paid out" title="Settlement, and what happens when things go wrong">
        <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <Reveal>
            <div className="card-soft">
              <div className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Settlement states
              </div>
              <div className="mt-3">
                <SettlementMachine />
              </div>
            </div>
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
