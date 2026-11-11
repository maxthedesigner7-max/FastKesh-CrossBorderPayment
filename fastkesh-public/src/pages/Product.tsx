import { Link } from 'react-router-dom';
import { ArrowRight, Check, Zap, Code2, RefreshCw, Wallet, Radio, LayoutDashboard } from 'lucide-react';
import { PageHero, Section, Reveal, CTA } from '../components/site';
import { OneIntegrationArt, CheckoutArt, ApiArt, EngineArt, BalanceArt, WebhookSignArt, DashboardArt } from '../components/art/product';

const BLOCKS = [
  {
    id: 'checkout',
    icon: Zap,
    tag: 'Hosted checkout',
    title: 'A checkout page that confirms itself',
    Art: CheckoutArt,
    body: 'Send a link. Customers see the exact taka amount and pay with the app they already use.',
    points: ['bKash · Nagad · Rocket', 'Exact amount, to the paisa', 'Redirects back when paid', 'No card data, no PCI scope'],
  },
  {
    id: 'api',
    icon: Code2,
    tag: 'REST API',
    title: 'One API for the whole flow',
    Art: ApiArt,
    body: 'Create a payment, read its state, list events, request a settlement.',
    points: ['Bearer-token auth', 'Idempotent on your order id', 'Events feed for catch-up', 'Sandbox from day one'],
  },
  {
    id: 'confirm',
    icon: RefreshCw,
    tag: 'Confirmation',
    title: 'Every payment matched to one order',
    Art: EngineArt,
    body: 'A unique paisa marker per payment means the amount alone identifies the order.',
    points: ['Official rail, agent SMS, customer tap', 'Safe to replay', 'Real pending state', '30-minute window'],
  },
  {
    id: 'settle',
    icon: Wallet,
    tag: 'Balance & settlement',
    title: 'Hold USD. Withdraw your way.',
    Art: BalanceArt,
    body: 'Take it out as USDT on TRON to your own wallet, or to a Bangladeshi bank in taka.',
    points: ['USDT, self-custody', 'Or BDT to a local bank', 'Small requests auto-approved', 'payout.completed webhook'],
  },
  {
    id: 'webhooks',
    icon: Radio,
    tag: 'Webhooks',
    title: 'Signed webhooks you can trust',
    Art: WebhookSignArt,
    body: 'Every state change is POSTed to you, HMAC-signed, with retries if you’re down.',
    points: ['X-FastKesh-Signature', 'Retries with backoff', 'Events feed fallback', 'De-dupe on event, id, status'],
  },
  {
    id: 'dashboard',
    icon: LayoutDashboard,
    tag: 'Dashboard',
    title: 'Everything in one place',
    Art: DashboardArt,
    body: 'Payments, balance, withdrawals, disputes, keys and webhook logs — one login.',
    points: ['Live payments', 'Withdrawals and disputes', 'API keys, IP allowlist', 'Webhook delivery log'],
  },
];

export default function Product() {
  return (
    <>
      <PageHero
        eyebrow="Product"
        title={<>One integration. <span className="text-gradient">Payments in, USD out.</span></>}
        lede="Checkout, confirmation and settlement — without cards, a monthly fee or a local entity."
        art={<OneIntegrationArt />}
      >
        <Link to="/apply" className="btn-primary">
          Apply now <ArrowRight size={16} />
        </Link>
        <Link to="/developers" className="btn-outline">
          For developers
        </Link>
      </PageHero>

      {/* jump links */}
      <div className="sticky top-16 z-30 border-b border-line bg-white/85 backdrop-blur-xl">
        <div className="section flex gap-2 overflow-x-auto py-3">
          {BLOCKS.map((b) => (
            <a
              key={b.id}
              href={`#${b.id}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-mist px-3.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-primary/40 hover:text-ink"
            >
              <b.icon size={13} className="text-primary-dark" /> {b.tag}
            </a>
          ))}
        </div>
      </div>

      {BLOCKS.map((b, i) => (
        <Section key={b.id} id={b.id} className={`scroll-mt-28 ${i % 2 === 1 ? 'bg-mist' : ''}`}>
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
            <Reveal className={i % 2 === 1 ? 'lg:order-2' : ''}>
              <span className="eyebrow">{b.tag}</span>
              <h2 className="mt-5 text-3xl leading-tight md:text-4xl">{b.title}</h2>
              <p className="mt-4 text-lg leading-relaxed text-slate-600">{b.body}</p>
              <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                {b.points.map((p) => (
                  <li key={p} className="flex items-center gap-2.5 text-sm text-slate-700">
                    <span className="tick">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={0.05}>
              <div className="art-frame">
                <b.Art />
              </div>
            </Reveal>
          </div>
        </Section>
      ))}

      <CTA />
    </>
  );
}
