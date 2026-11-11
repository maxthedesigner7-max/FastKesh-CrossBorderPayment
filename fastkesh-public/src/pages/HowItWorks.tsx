import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHero, Section, Reveal, Stagger, Item, CTA } from '../components/site';
import { PrepositionedArt, MarkerArt, SettlementPathsArt } from '../components/art/howItWorks';
import { CreateScene, PayScene, ConfirmScene, SettleScene, StepStory } from '../components/art/steps';
import {
  LiquidityVignette,
  OneTxnVignette,
  DerivedVignette,
  OfficialRailVignette,
  SmsRailVignette,
  CustomerRailVignette,
} from '../components/art/vignettes';

const STEPS = [
  {
    Scene: CreateScene,
    t: 'You create a payment',
    d: 'One API call or a click in the dashboard. FastKesh quotes an exact taka amount and reserves a local agent.',
  },
  {
    Scene: PayScene,
    t: 'The customer pays',
    d: 'They open your checkout link and pay the exact amount from bKash, Nagad or Rocket. It’s held for 30 minutes.',
  },
  {
    Scene: ConfirmScene,
    t: 'FastKesh confirms it',
    d: 'The incoming payment is matched automatically on its exact amount. Nobody waits on a person.',
  },
  {
    Scene: SettleScene,
    t: 'The swap settles',
    d: 'The agent’s USD moves to your balance in one ledger transaction, and you get a payment.succeeded webhook.',
  },
];

const SWAP = [
  {
    Art: LiquidityVignette,
    t: 'Liquidity is already there',
    d: 'Agents pre-fund USD. The customer pays them taka locally. Nothing crosses a border in real time.',
  },
  {
    Art: OneTxnVignette,
    t: 'It’s one transaction',
    d: 'The agent’s debit and your credit post together, or not at all. No half-settled state.',
  },
  {
    Art: DerivedVignette,
    t: 'Balances are derived',
    d: 'Every balance is a sum of append-only ledger entries, so every number can be audited.',
  },
];

const RAILS = [
  {
    Art: OfficialRailVignette,
    t: 'Official mobile money',
    d: 'Paid through the provider’s gateway; its callback confirms the payment.',
  },
  {
    Art: SmsRailVignette,
    t: 'Agent SMS forwarder',
    d: 'Paid to an agent’s wallet; the “you received” SMS is forwarded and matched.',
  },
  {
    Art: CustomerRailVignette,
    t: 'Customer confirmation',
    d: '“I’ve paid” marks it pending — but real evidence from a rail still confirms it.',
  },
];

export default function HowItWorks() {
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title={<>Money waits on both sides. <span className="text-gradient">Only a ledger entry moves.</span></>}
        lede="Local agents hold pre-funded USD, so a payment in Bangladesh becomes your USD balance in seconds."
        art={<PrepositionedArt />}
      />

      <Section eyebrow="The flow" title="One payment, end to end">
        <div className="space-y-5">
          {STEPS.map((s, i) => (
            <Reveal key={s.t}>
              <div className="grid items-center gap-6 rounded-2xl border border-line bg-white p-5 md:grid-cols-[1fr_1.05fr] md:p-7">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-black text-white">
                      {i + 1}
                    </span>
                    <h3 className="text-lg font-bold text-ink">{s.t}</h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 md:text-[15px]">{s.d}</p>
                </div>
                <div className="rounded-xl bg-mist p-2 ring-1 ring-line">
                  <StepStory Scene={s.Scene} />
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section className="bg-mist" eyebrow="The atomic swap" title="Why it’s instant, and why nothing is lost">
        <Stagger className="grid gap-4 md:grid-cols-3">
          {SWAP.map((c) => (
            <Item key={c.t}>
              <div className="card card-lift h-full">
                <div className="-mx-2 -mt-2 rounded-lg bg-mist p-1 ring-1 ring-line">
                  <c.Art />
                </div>
                <div className="mt-4 text-sm font-bold text-ink">{c.t}</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{c.d}</p>
              </div>
            </Item>
          ))}
        </Stagger>
      </Section>

      <Section eyebrow="Confirmation" title="Three ways a payment is confirmed">
        <Stagger className="grid gap-4 md:grid-cols-3">
          {RAILS.map((r) => (
            <Item key={r.t}>
              <div className="card card-lift h-full">
                <div className="-mx-2 -mt-2 rounded-lg bg-mist p-1 ring-1 ring-line">
                  <r.Art />
                </div>
                <div className="mt-4 text-sm font-bold text-ink">{r.t}</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{r.d}</p>
              </div>
            </Item>
          ))}
        </Stagger>
        <Reveal className="mt-8">
          <div className="card-soft">
            <p className="mb-4 max-w-2xl text-sm text-slate-600">
              Each open payment ends in its own 1–99 paisa marker, so an amount matches exactly one payment.
            </p>
            <MarkerArt />
          </div>
        </Reveal>
      </Section>

      <Section className="bg-mist" eyebrow="Getting paid out" title="Settlement and disputes">
        <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <Reveal>
            <div className="card-soft bg-white">
              <SettlementPathsArt />
            </div>
          </Reveal>
          <Stagger className="grid gap-4">
            <Item>
              <div className="card card-lift h-full">
                <div className="font-bold text-ink">Withdrawing your balance</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  USDT on TRON to your own wallet, or taka to a Bangladeshi bank. A webhook fires when it’s done.
                </p>
              </div>
            </Item>
            <Item>
              <div className="card card-lift h-full">
                <div className="font-bold text-ink">Disputes</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Raise one from the dashboard. If it’s refunded, the swap is reversed in the ledger.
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

      <CTA />
    </>
  );
}
