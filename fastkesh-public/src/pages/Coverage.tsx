import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { PageHero, Section, Reveal, Stagger, Item } from '../components/site';
import { CoverageArt } from '../components/illustrations';

const RAILS = [
  {
    name: 'bKash',
    kind: 'Mobile money',
    note: 'Official gateway and the agent-wallet rail. The most common way customers pay.',
  },
  {
    name: 'Nagad',
    kind: 'Mobile money',
    note: 'Official gateway and the agent-wallet rail.',
  },
  {
    name: 'Rocket',
    kind: 'Mobile money',
    note: 'Official gateway and the agent-wallet rail (Dutch-Bangla).',
  },
  {
    name: 'Agent SMS forwarder',
    kind: 'Overflow rail',
    note: 'Works with an agent’s own wallet and needs no third-party merchant account — available the day an agent is onboarded.',
  },
];

const SETTLEMENT = [
  { name: 'USDT on TRON (TRC-20)', note: 'To an address you control. Self-custody.' },
  { name: 'Bangladeshi bank transfer', note: 'To a local account, in taka, from the dashboard.' },
];

export default function Coverage() {
  return (
    <>
      <PageHero
        eyebrow="Coverage"
        title="One market, done properly"
        lede="FastKesh covers Bangladesh — deeply. Rather than a shallow footprint across many countries, everything is built around how money actually moves here."
        art={<CoverageArt />}
      />

      <Section eyebrow="Collection" title="How customers pay">
        <Stagger className="grid gap-4 md:grid-cols-2">
          {RAILS.map((r) => (
            <Item key={r.name}>
              <div className="card card-lift h-full">
                <div className="flex items-center justify-between">
                  <div className="text-base font-bold text-slate-900">{r.name}</div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                    {r.kind}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{r.note}</p>
              </div>
            </Item>
          ))}
        </Stagger>
        <p className="mt-6 text-sm text-slate-500">
          Customers are quoted in taka and pay from the app they already use. You never handle taka,
          mobile-money APIs, or FX operations yourself.
        </p>
      </Section>

      <Section className="bg-slate-50" eyebrow="Settlement" title="Where your balance goes">
        <div className="grid gap-4 md:grid-cols-2">
          {SETTLEMENT.map((s) => (
            <Reveal key={s.name}>
              <div className="card h-full">
                <div className="flex items-start gap-2.5">
                  <Check size={16} className="mt-0.5 shrink-0 text-success" />
                  <div>
                    <div className="text-sm font-bold text-slate-900">{s.name}</div>
                    <p className="mt-1 text-sm text-slate-600">{s.note}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section eyebrow="Currency" title="USD in, taka to the customer">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { t: 'You price in', v: 'USD' },
            { t: 'Customer pays in', v: 'BDT (৳)' },
            { t: 'You settle in', v: 'USDT or BDT' },
          ].map((c) => (
            <Reveal key={c.t}>
              <div className="card-soft text-center">
                <div className="text-xs font-bold uppercase tracking-widest text-slate-400">{c.t}</div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">{c.v}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section center title="Need a market we don’t cover yet?">
        <p className="mx-auto max-w-xl text-slate-600 leading-relaxed">
          Bangladesh is where FastKesh operates today. If you’re collecting elsewhere in South Asia,
          tell us in the application — it helps us prioritise.
        </p>
        <div className="mt-8">
          <Link to="/apply" className="btn-primary">
            Apply <ArrowRight size={16} />
          </Link>
        </div>
      </Section>
    </>
  );
}
