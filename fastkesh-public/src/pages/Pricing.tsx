import { Link } from 'react-router-dom';
import { ArrowRight, Check, X } from 'lucide-react';
import { PageHero, Section, Reveal, CountUp } from '../components/site';

const EXAMPLE = [
  ['You create a payment', '$25.00'],
  ['Rate charged to the customer', '112.00 × (1 + 2%) = 114.24'],
  ['Customer pays', '৳2,856.47'],
  ['Platform margin (2% of $25)', '$0.50'],
  ['Rebated to you at settlement', '+$0.45'],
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
        title="A spread on the FX rate. Nothing else."
        lede="FastKesh makes its margin the same way a currency exchange does — a small spread on the rate. Most of it comes back to you at settlement."
      />

      <Section eyebrow="How it works" title="One number, mostly rebated">
        <div className="grid gap-8 md:grid-cols-2 md:items-start">
          <Reveal>
            <div className="space-y-4 text-slate-600 leading-relaxed">
              <p>
                When you create a payment, the customer is quoted the base rate plus a spread. That
                spread — a percentage of the amount — is FastKesh’s gross margin on the transaction.
              </p>
              <p>
                At settlement, <span className="font-semibold text-slate-800">most of the spread is
                rebated to your balance</span>. What remains is shared between the local agent who
                provided the liquidity and FastKesh. With the standard split your net cost is around
                a tenth of the spread.
              </p>
              <p>
                Your exact spread and rebate share are set when your account is activated and can be
                tuned by corridor. Withdrawing to a Bangladeshi bank carries a separate payout fee
                (zero by default); USDT settlement does not.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <div className="card-soft">
              <div className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Worked example
              </div>
              <div className="mt-4 space-y-2.5 text-sm">
                {EXAMPLE.map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-4">
                    <span className="text-slate-500">{k}</span>
                    <span className="shrink-0 font-semibold tabular-nums text-slate-800">{v}</span>
                  </div>
                ))}
                <div className="flex items-baseline justify-between border-t border-slate-200 pt-2.5">
                  <span className="font-bold text-slate-900">You’re credited</span>
                  <span className="text-lg font-extrabold tabular-nums text-slate-900">
                    <CountUp value={24.95} prefix="$" decimals={2} />
                  </span>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-slate-400">
                Base rate and spread shown are illustrative; the live figures are set by FastKesh.
              </p>
            </div>
          </Reveal>
        </div>
      </Section>

      <Section className="bg-slate-50" eyebrow="What that covers" title="Everything is in the one number">
        <div className="grid gap-4 md:grid-cols-2">
          <Reveal>
            <div className="card h-full">
              <div className="text-sm font-bold text-slate-900">Included</div>
              <ul className="mt-3 space-y-2">
                {INCLUDED.map((x) => (
                  <li key={x} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <Check size={15} className="mt-0.5 shrink-0 text-success" />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <div className="card h-full">
              <div className="text-sm font-bold text-slate-900">Not charged</div>
              <ul className="mt-3 space-y-2">
                {NOT.map((x) => (
                  <li key={x} className="flex items-start gap-2.5 text-sm text-slate-500">
                    <X size={15} className="mt-0.5 shrink-0 text-slate-300" />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </Section>

      <Section center title="Volume terms are a conversation">
        <p className="mx-auto max-w-xl text-slate-600 leading-relaxed">
          There are no published tiers. Tell us your expected volume in the application and we’ll
          come back with a spread.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/apply" className="btn-primary">
            Apply <ArrowRight size={16} />
          </Link>
          <Link to="/how-it-works" className="btn-outline">
            How it works
          </Link>
        </div>
      </Section>
    </>
  );
}
