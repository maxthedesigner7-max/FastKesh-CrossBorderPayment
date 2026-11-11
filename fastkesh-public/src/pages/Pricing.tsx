import { PageHero, Section, Heading, Reveal, Stagger, Item, CountUp, CTA } from '../components/site';
import Calculator from '../components/home/Calculator';
import {
  RateBoardArt,
  WaterfallArt,
  FeeStackArt,
  IncludedGlyph,
  NotChargedGlyph,
} from '../components/art/pricing';

const EXAMPLE = [
  ['You create a payment', '$25.00'],
  ['Rate charged to the customer', '112.00 × (1 + 2%) = 114.24'],
  ['Customer pays', '৳2,856.47'],
  ['Platform margin (2% of $25)', '$0.50'],
  ['Rebated to you at settlement', '+$0.45'],
];

const STATS = [
  { v: '2%', l: 'Example spread', d: 'on the base rate' },
  { v: '90%', l: 'Rebated to you', d: 'with the standard split' },
  { v: '$0.05', l: 'Net cost on $25', d: 'about a tenth of the spread' },
];

const INCLUDED = [
  'Hosted checkout and the REST API',
  'Automatic confirmation across all three rails',
  'Signed webhooks and the events feed',
  'Sandbox environment',
  'Merchant dashboard, API keys, webhook logs',
  'USDT (TRON) settlement to your own wallet',
];

const NOT = [
  'Per-transaction card fees — there are no cards',
  'Monthly or setup fees',
  'Minimums or lock-in',
  'Charges to hold a USD balance',
];

export default function Pricing() {
  return (
    <>
      <PageHero
        eyebrow="Pricing"
        title={<>A spread on the rate. <span className="text-gradient">Nothing else.</span></>}
        lede="No setup fee, no monthly fee, no card fees. A small spread on the exchange rate — mostly rebated to you."
        art={<RateBoardArt />}
      />

      <section id="calculator" className="scroll-mt-24 py-16 md:py-24">
        <div className="section grid gap-12 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <Heading
            eyebrow="Calculator"
            title={<>See exactly what <span className="text-gradient">you’d receive</span></>}
            lede="Type a USD price. You’ll see the taka your customer pays and the USD credited to you."
          />
          <Reveal delay={0.05}>
            <Calculator tone="light" />
          </Reveal>
        </div>
      </section>

      <Section className="bg-mist" eyebrow="How it works" title="One number, mostly rebated" lede="The customer is quoted the base rate plus a spread. Most of that spread comes back to you.">
        <Stagger className="grid gap-4 sm:grid-cols-3">
          {STATS.map((x) => (
            <Item key={x.l}>
              <div className="card h-full">
                <div className="font-display text-4xl font-extrabold text-ink">{x.v}</div>
                <div className="mt-2 text-sm font-semibold text-slate-700">{x.l}</div>
                <div className="text-xs text-slate-500">{x.d}</div>
              </div>
            </Item>
          ))}
        </Stagger>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Reveal>
            <div className="art-frame h-full">
              <WaterfallArt />
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <div className="card h-full">
              <div className="text-xs font-bold uppercase tracking-widest text-slate-500">Worked example</div>
              <div className="mt-4 space-y-3 text-sm">
                {EXAMPLE.map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-4">
                    <span className="text-slate-600">{k}</span>
                    <span className="shrink-0 font-mono font-semibold tabular-nums text-ink">{v}</span>
                  </div>
                ))}
                <div className="flex items-baseline justify-between border-t border-line pt-3">
                  <span className="font-bold text-ink">You’re credited</span>
                  <span className="font-display text-2xl font-extrabold tabular-nums text-primary-dark">
                    <CountUp value={24.95} prefix="$" decimals={2} />
                  </span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
        <p className="mt-5 text-xs text-slate-500">
          Figures are illustrative. Your spread and rebate are set when your account goes live. Bank
          withdrawals can carry a payout fee (zero by default); USDT settlement doesn’t.
        </p>
      </Section>

      <Section
        eyebrow="What that covers"
        title="One line, not a page of line items"
        lede="Compare it to a card-first gateway’s pricing sheet."
      >
        <Reveal>
          <FeeStackArt />
        </Reveal>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Reveal>
            <div className="card h-full">
              <div className="flex items-center gap-2.5">
                <IncludedGlyph className="h-7 w-7" />
                <div className="text-sm font-bold text-ink">Included</div>
              </div>
              <Stagger className="mt-3 space-y-2">
                {INCLUDED.map((x) => (
                  <Item key={x}>
                    <div className="flex items-start gap-2.5 text-sm text-slate-700">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                      {x}
                    </div>
                  </Item>
                ))}
              </Stagger>
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <div className="card h-full">
              <div className="flex items-center gap-2.5">
                <NotChargedGlyph className="h-7 w-7" />
                <div className="text-sm font-bold text-ink">Not charged</div>
              </div>
              <Stagger className="mt-3 space-y-2">
                {NOT.map((x) => (
                  <Item key={x}>
                    <div className="flex items-start gap-2.5 text-sm text-slate-500">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300" />
                      {x}
                    </div>
                  </Item>
                ))}
              </Stagger>
            </div>
          </Reveal>
        </div>
      </Section>

      <CTA
        title="Volume terms are a conversation"
        body="No published tiers. Tell us your expected volume when you apply and we’ll come back with a spread."
      />
    </>
  );
}
