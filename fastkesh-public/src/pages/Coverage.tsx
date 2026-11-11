import { PageHero, Section, Reveal, Stagger, Item, CTA } from '../components/site';
import BrandMark from '../components/BrandMark';
import { OneMarketArt, CurrencyLoopArt, SettlePathsArt, SmsGlyph } from '../components/art/coverage';

const RAILS = [
  {
    slug: 'bkash',
    name: 'bKash',
    kind: 'Mobile money',
    color: '#e2136e',
    note: 'The most common way customers pay. Official gateway and agent wallets.',
  },
  {
    slug: 'nagad',
    name: 'Nagad',
    kind: 'Mobile money',
    color: '#f7941d',
    note: 'Official gateway and agent wallets.',
  },
  {
    slug: 'rocket',
    name: 'Rocket',
    kind: 'Mobile money',
    color: '#8c3494',
    note: 'Dutch-Bangla’s wallet. Official gateway and agent wallets.',
  },
  {
    slug: null,
    name: 'Agent SMS forwarder',
    kind: 'Overflow rail',
    color: '#16a34a',
    note: 'Uses an agent’s own wallet — live the day the agent is onboarded.',
  },
];

export default function Coverage() {
  return (
    <>
      <PageHero
        eyebrow="Coverage"
        title={<>One market, <span className="text-gradient">done properly</span></>}
        lede="Bangladesh, in depth — built around how people here actually pay and get paid."
        art={<OneMarketArt />}
      />

      <Section eyebrow="Collection" title="How customers pay">
        <Stagger className="grid gap-4 md:grid-cols-2">
          {RAILS.map((r) => (
            <Item key={r.name}>
              <div className="card card-lift h-full">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
                      style={{ background: `${r.color}22`, boxShadow: `inset 0 0 0 1px ${r.color}55` }}
                    >
                      {r.slug ? (
                        <BrandMark
                          slug={r.slug}
                          name={r.name}
                          className="h-6 w-auto"
                          fallback={<span className="text-sm font-black" style={{ color: r.color }}>{r.name[0]}</span>}
                        />
                      ) : (
                        <SmsGlyph className="h-6 w-6" />
                      )}
                    </span>
                    <div className="text-base font-bold text-ink">{r.name}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-mist-2 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                    {r.kind}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{r.note}</p>
              </div>
            </Item>
          ))}
        </Stagger>
        <p className="mt-6 text-sm text-slate-500">
          You never handle taka, mobile-money APIs or FX yourself.
        </p>
      </Section>

      <Section className="bg-mist" eyebrow="Currency" title="USD in, taka to the customer">
        <Reveal>
          <div className="art-frame">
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
                <div className="text-xs font-bold uppercase tracking-widest text-slate-500">{c.t}</div>
                <div className="mt-2 text-2xl font-extrabold text-ink">{c.v}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section eyebrow="Settlement" title="Where your balance goes">
        <div className="grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <Reveal>
            <div className="art-frame">
              <SettlePathsArt />
            </div>
          </Reveal>
          <Stagger className="grid gap-4">
            <Item>
              <div className="card card-lift h-full">
                <div className="text-sm font-bold text-ink">USDT on TRON (TRC-20)</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  To your own wallet. Small amounts auto-approve; a <span className="font-semibold text-slate-700">payout.completed</span> webhook fires.
                </p>
              </div>
            </Item>
            <Item>
              <div className="card card-lift h-full">
                <div className="text-sm font-bold text-ink">Bangladeshi bank transfer</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  In taka, to a local account — requested from the dashboard, delivered by an agent.
                </p>
              </div>
            </Item>
          </Stagger>
        </div>
      </Section>

      <CTA
        title="Collecting elsewhere in South Asia?"
        body="Bangladesh is where we operate today. Tell us where else you collect when you apply — it helps us prioritise."
      />
    </>
  );
}
