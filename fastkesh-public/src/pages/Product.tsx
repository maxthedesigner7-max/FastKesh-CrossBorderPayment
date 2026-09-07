import { Link } from 'react-router-dom';
import { ArrowRight, Zap, Code2, RefreshCw, Wallet, Radio, LayoutDashboard } from 'lucide-react';
import { PageHero, Section, Reveal } from '../components/site';
import { CheckoutArt } from '../components/illustrations';

const BLOCKS = [
  {
    icon: Zap,
    title: 'Hosted checkout',
    body:
      'Create a payment and send the customer a link. The page shows the exact taka amount to the paisa, the mobile-money options, and a countdown, and it confirms itself the moment the payment lands — then redirects the customer back to you.',
    points: ['Exact paisa-marked amount', 'bKash · Nagad · Rocket', 'Auto-confirms and redirects', 'No PCI scope, no card data'],
  },
  {
    icon: Code2,
    title: 'One REST API',
    body:
      'Create a payment, read its state, list events, request a settlement. Bearer-token auth, JSON in and out, idempotent on your own reference id. Build your own checkout against the same public endpoints if you prefer.',
    points: ['POST /api/v1/payments', 'Idempotent on externalId', 'Events feed for catch-up', 'Sandbox mode from day one'],
  },
  {
    icon: RefreshCw,
    title: 'Confirmation engine',
    body:
      'Every open payment gets a unique paisa marker, so an incoming mobile-money payment matches exactly one payment on the amount alone. Evidence from the official rail, the agent SMS forwarder, and customer confirmation all reconcile in one place.',
    points: ['Deterministic amount match', 'Idempotent — safe to replay', 'Real pending state, not a hard fail', '30-minute payment window'],
  },
  {
    icon: Wallet,
    title: 'USD balance & settlement',
    body:
      'Your collected balance is held in USD. Withdraw it as USDT on TRON (TRC-20) to an address you control, or to a Bangladeshi bank account in taka. Available and reserved balances are always derived from the ledger.',
    points: ['USDT on TRON, self-custody', 'Or BDT to a local bank', 'payout.completed / payout.failed webhooks', 'Auto-approve under a threshold'],
  },
  {
    icon: Radio,
    title: 'Signed webhooks + events feed',
    body:
      'FastKesh POSTs an HMAC-signed JSON body on every payment and settlement state change, with retry and backoff. A polling events feed lets you reconcile anything a webhook missed without contacting support.',
    points: ['X-FastKesh-Signature (HMAC-SHA256)', 'Retries with backoff', 'GET /api/v1/payments/events', 'De-dupe on (event, id, status)'],
  },
  {
    icon: LayoutDashboard,
    title: 'Merchant dashboard',
    body:
      'A place to watch every payment settle, check your balance, request withdrawals, and raise disputes — plus your API keys, webhook URL and secret, allowed-IP list, and the last webhook deliveries with their response codes.',
    points: ['Payments and balances', 'Withdrawals and disputes', 'API keys and IP allowlist', 'Webhook delivery log'],
  },
];

export default function Product() {
  return (
    <>
      <PageHero
        eyebrow="Product"
        title="Take a payment in Bangladesh, and get the money out"
        lede="No cards, no monthly fee, no local entity required. One integration covers collection, confirmation, and settlement."
        art={<CheckoutArt />}
      >
        <Link to="/apply" className="btn-primary">
          Apply <ArrowRight size={16} />
        </Link>
        <Link to="/developers" className="btn-outline">
          Developer overview
        </Link>
      </PageHero>

      {BLOCKS.map((b, i) => (
        <Section key={b.title} className={i % 2 === 1 ? 'bg-slate-50' : ''}>
          <div className="grid gap-10 md:grid-cols-2 md:items-center">
            <Reveal>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <b.icon size={20} />
              </span>
              <h2 className="mt-5 text-2xl md:text-3xl text-slate-900">{b.title}</h2>
              <p className="mt-3 text-slate-600 leading-relaxed">{b.body}</p>
            </Reveal>
            <Reveal delay={0.05}>
              <div className="card-soft">
                <ul className="space-y-2.5">
                  {b.points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      <span className="font-medium">{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </Section>
      ))}

      <Section center title="See the exact contract">
        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/docs/merchant-api" className="btn-primary">
            API reference <ArrowRight size={16} />
          </Link>
          <Link to="/docs/platform-overview" className="btn-outline">
            Platform overview
          </Link>
        </div>
      </Section>
    </>
  );
}
