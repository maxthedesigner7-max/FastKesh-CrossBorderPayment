import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHero, Section, Reveal, Stagger, Item } from '../components/site';
import BrandMark from '../components/BrandMark';
import { OneMarketArt, CurrencyLoopArt, SettlePathsArt, SmsGlyph } from '../components/coverageArt';

const RAILS = [
  {
    slug: 'bkash',
    name: 'bKash',
    kind: 'Mobile money',
    note: 'Official gateway and the agent-wallet rail. The most common way customers pay.',
  },
  {
    slug: 'nagad',
    name: 'Nagad',
    kind: 'Mobile money',
    note: 'Official gateway and the agent-wallet rail.',
  },
  {
    slug: 'rocket',
    name: 'Rocket',
    kind: 'Mobile money',
    note: 'Official gateway and the agent-wallet rail (Dutch-Bangla).',
  },
  {
    slug: null,
    name: 'Agent SMS forwarder',
    kind: 'Overflow rail',
    note: 'Works with an agent’s own wallet and needs no third-party merchant account — available the day an agent is onboarded.',
  },
];

export default function Coverage() {
  return (
    <>
      <PageHero
        eyebrow="Coverage"
        title="One market, done properly"
        lede="FastKesh covers Bangladesh — deeply. Rather than a shallow footprint across many countries, everything is built around how money actually moves here."
        art={<OneMarketArt />}
      />

      <Section eyebrow="Collection" title="How customers pay">
        <Stagger className="grid gap-4 md:grid-cols-2">
          {RAILS.map((r) => (
            <Item key={r.name}>
              <div className="card card-lift h-full">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary-soft">
                      {r.slug ? (
                        <BrandMark
                          slug={r.slug}
                          name={r.name}
                          className="h-6 w-auto"
                          fallback={<span className="text-xs font-black text-primary">{r.name[0]}</span>}
                        />
                      ) : (
                        <SmsGlyph className="h-6 w-6" />
                      )}
                    </span>
                    <div className="text-base font-bold text-slate-900">{r.name}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                    {r.kind}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{r.note}</p>
              </div>
            </Item>
          ))}
        </Stagger>
        <p className="mt-6 text-sm text-slate-500">
          Customers are quoted in taka and pay from the app they already use. You never handle taka,
          mobile-money APIs, or FX operations yourself.
        </p>
      </Section>

      <Section className="bg-slate-50" eyebrow="Currency" title="USD in, taka to the customer">
        <Reveal>
          <div className="card-soft">
            <CurrencyLoopArt />
          </div>
        </Reveal>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            { t: 'You price in', v: 'USD' },
            { t: 'Customer pays in', v: 'BDT (৳)' },
            { t: 'You settle in', v: 'USDT or BDT' },
          ].map((c) => (
            <Reveal key={c.t}>
              <div className="card text-center">
                <div className="text-xs font-bold uppercase tracking-widest text-slate-400">{c.t}</div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">{c.v}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section eyebrow="Settlement" title="Where your balance goes">
        <div className="grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <Reveal>
            <SettlePathsArt />
          </Reveal>
          <Stagger className="grid gap-4">
            <Item>
              <div className="card card-lift h-full">
                <div className="text-sm font-bold text-slate-900">USDT on TRON (TRC-20)</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  To an address you control — self-custody. Small amounts auto-approve; a
                  <span className="font-semibold text-slate-700"> payout.completed</span> webhook fires on confirmation.
                </p>
              </div>
            </Item>
            <Item>
              <div className="card card-lift h-full">
                <div className="text-sm font-bold text-slate-900">Bangladeshi bank transfer</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  To a local account, in taka, from the dashboard. An agent delivers the funds and the
                  withdrawal is marked complete.
                </p>
              </div>
            </Item>
          </Stagger>
        </div>
      </Section>

      <Section className="bg-slate-50" center title="Need a market we don’t cover yet?">
        <p className="mx-auto max-w-xl leading-relaxed text-slate-600">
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
