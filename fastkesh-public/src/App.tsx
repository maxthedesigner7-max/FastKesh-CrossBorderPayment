import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import {
  ArrowRight, Menu, X, Wallet, Code2, RefreshCw, Radio, LayoutDashboard,
  Zap, CheckCircle2,
} from 'lucide-react';
import { Reveal, Appear, Stagger, Item, CountUp, Marquee, Section, FeatureCard, CTA } from './components/site';
import FlowDiagram from './components/FlowDiagram';
import Logo from './components/Logo';
import { SwapArt, RailsArt, SettlementArt, LedgerArt } from './components/illustrations';

import HowItWorks from './pages/HowItWorks';
import Product from './pages/Product';
import Pricing from './pages/Pricing';
import Coverage from './pages/Coverage';
import Developers from './pages/Developers';
import About from './pages/About';
import Apply from './pages/Apply';

const DocsLayout = React.lazy(() => import('./pages/docs/DocsLayout'));
const DocPage = React.lazy(() => import('./pages/docs/DocPage'));

const NAV = [
  { to: '/product', label: 'Product' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/coverage', label: 'Coverage' },
  { to: '/developers', label: 'Developers' },
  { to: '/docs', label: 'Docs' },
];

/* ── Chrome ─────────────────────────────────────────────── */

function Wordmark({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  return (
    <Link to="/" aria-label="FastKesh home" className="inline-flex">
      <Logo tone={tone} />
    </Link>
  );
}

function Navbar() {
  const [open, setOpen] = React.useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-slate-100 bg-white/85 backdrop-blur">
      <div className="section flex h-16 items-center justify-between">
        <Wordmark />
        <nav className="hidden items-center gap-8 lg:flex">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `text-sm font-semibold transition-colors ${
                  isActive ? 'text-primary' : 'text-slate-600 hover:text-slate-900'
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link to="/apply" className="btn-primary hidden sm:inline-flex">
            Apply
          </Link>
          <button
            className="lg:hidden text-slate-900"
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-slate-100 bg-white lg:hidden">
          <div className="section flex flex-col py-3">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className="py-2.5 text-sm font-semibold text-slate-700"
              >
                {n.label}
              </NavLink>
            ))}
            <Link to="/apply" onClick={() => setOpen(false)} className="btn-primary mt-3 w-full">
              Apply
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const cols = [
    {
      title: 'Product',
      links: [
        { name: 'Overview', to: '/product' },
        { name: 'How it works', to: '/how-it-works' },
        { name: 'Pricing', to: '/pricing' },
        { name: 'Coverage', to: '/coverage' },
      ],
    },
    {
      title: 'Developers',
      links: [
        { name: 'Developer overview', to: '/developers' },
        { name: 'Platform overview', to: '/docs/platform-overview' },
        { name: 'API reference', to: '/docs/merchant-api' },
        { name: 'Webhooks', to: '/docs/merchant-api#webhooks' },
      ],
    },
    {
      title: 'Company',
      links: [
        { name: 'About', to: '/about' },
        { name: 'Apply', to: '/apply' },
      ],
    },
  ];
  return (
    <footer className="border-t border-slate-100 bg-slate-50">
      <div className="section grid gap-10 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-500">
            Cross-border collection for Bangladesh. Merchants price in USD; customers pay with
            bKash, Nagad or Rocket.
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <div className="text-xs font-bold uppercase tracking-widest text-slate-400">{c.title}</div>
            <ul className="mt-4 space-y-3">
              {c.links.map((l) => (
                <li key={l.name}>
                  <Link to={l.to} className="text-sm font-medium text-slate-600 hover:text-primary">
                    {l.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="section flex flex-col items-center justify-between gap-3 border-t border-slate-200 py-6 text-xs text-slate-400 md:flex-row">
        <span>© {new Date().getFullYear()} FastKesh Ltd.</span>
        <span>Bangladesh · bKash · Nagad · Rocket</span>
      </div>
    </footer>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Navbar />
      <main className="flex-grow">{children}</main>
      <Footer />
    </div>
  );
}

/* ── Home ───────────────────────────────────────────────── */

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-slate-100 bg-wash">
      <div className="bg-dots absolute inset-0 opacity-70" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full opacity-40 blur-3xl fk-float"
        style={{ background: 'radial-gradient(circle, rgba(36,87,214,0.25), transparent 70%)' }}
        aria-hidden="true"
      />
      <div className="section relative grid gap-14 pt-36 pb-20 md:pt-44 md:pb-28 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div>
          <Appear>
            <span className="eyebrow">Cross-border payments · Bangladesh</span>
          </Appear>
          <Appear delay={0.06}>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 text-balance md:text-6xl">
              Collect payments in Bangladesh.<br />
              <span className="text-gradient">Settle in USD.</span>
            </h1>
          </Appear>
          <Appear delay={0.12}>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
              Your customers pay the way they already do — bKash, Nagad or Rocket. You price in USD
              and your balance is credited in seconds, then withdrawn as USDT or to a local bank.
            </p>
          </Appear>
          <Appear delay={0.18}>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/apply" className="btn-primary">
                Apply <ArrowRight size={16} />
              </Link>
              <Link to="/how-it-works" className="btn-outline">
                See how it works
              </Link>
            </div>
            <p className="mt-6 text-sm text-slate-500">
              One REST API · hosted checkout · signed webhooks · sandbox from day one.
            </p>
          </Appear>
        </div>

        <Appear delay={0.2} className="fk-float-slow">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_30px_60px_-24px_rgba(36,87,214,0.25)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Merchant balance
              </span>
              <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                Illustrative
              </span>
            </div>
            <div className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
              <CountUp value={12480} prefix="$" decimals={2} />
            </div>
            <div className="text-xs text-slate-400">USD available · settle any time</div>

            <div className="mt-5 space-y-2">
              {[
                { id: 'order-10432', bdt: '৳2,856.47', usd: '+$24.95' },
                { id: 'order-10431', bdt: '৳6,213.10', usd: '+$54.30' },
                { id: 'order-10430', bdt: '৳1,142.58', usd: '—' },
              ].map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 text-sm"
                >
                  <span className="font-mono text-xs text-slate-500">{r.id}</span>
                  <span className="tabular-nums text-slate-500">{r.bdt}</span>
                  <span
                    className={`tabular-nums font-semibold ${
                      r.usd === '—' ? 'text-slate-300' : 'text-success'
                    }`}
                  >
                    {r.usd}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Appear>
      </div>
    </section>
  );
}

const CHIPS = ['bKash', 'Nagad', 'Rocket', 'USDT', 'TRON (TRC-20)', 'Hosted checkout', 'Signed webhooks', 'Sandbox', 'USD settlement'];

const FEATURES = [
  { icon: Zap, title: 'Hosted checkout', body: 'Send a link. The page shows the exact taka amount and confirms itself when the customer pays.' },
  { icon: Code2, title: 'One REST API', body: 'Create a payment, read its state, list events. Idempotent on your own reference id.' },
  { icon: RefreshCw, title: 'Automatic confirmation', body: 'Each payment gets a unique paisa-marked amount, so an incoming mobile-money payment matches on its own.' },
  { icon: Wallet, title: 'USD balance & settlement', body: 'Your collected balance is USD. Withdraw as USDT on TRON to your own wallet, or to a Bangladeshi bank in taka.' },
  { icon: Radio, title: 'Signed webhooks + events feed', body: 'HMAC-signed webhooks on every state change, with a polling feed as a fallback for missed deliveries.' },
  { icon: LayoutDashboard, title: 'Merchant dashboard', body: 'Every payment, your balance, withdrawals and disputes — plus API keys and webhook logs.' },
];

function Home() {
  return (
    <>
      <Hero />

      {/* trust strip */}
      <div className="border-b border-slate-100 bg-white py-6">
        <Marquee>
          {CHIPS.map((c) => (
            <span
              key={c}
              className="whitespace-nowrap rounded-full border border-slate-200 px-4 py-1.5 text-sm font-semibold text-slate-600"
            >
              {c}
            </span>
          ))}
        </Marquee>
      </div>

      {/* the model — text + illustration */}
      <Section eyebrow="The model" title="Bangladesh only. On purpose.">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <p className="text-lg leading-relaxed text-slate-600">
              Cross-border collection into Bangladesh is slow and card-hostile. FastKesh pre-positions
              liquidity on both sides through a network of local agents, so a payment settles to your
              USD balance the moment it confirms — not days later.
            </p>
            <p className="mt-4 leading-relaxed text-slate-600">
              The agent's USD float goes down, your USD balance goes up, and the agent keeps the taka
              the customer paid. One ledger transaction. No border crossing in real time.
            </p>
            <Link to="/how-it-works" className="btn-ghost mt-6">
              Read how it works <ArrowRight size={15} />
            </Link>
          </Reveal>
          <Reveal delay={0.05}>
            <SwapArt />
          </Reveal>
        </div>
      </Section>

      {/* how it works — animated flow */}
      <Section
        className="bg-slate-50"
        eyebrow="How it works"
        title="One payment, three moves"
        lede="Create it, the customer pays it, the swap settles it."
      >
        <Reveal>
          <FlowDiagram />
        </Reveal>
      </Section>

      {/* what you get — staggered grid */}
      <Section eyebrow="What you get" title="Everything to take a payment and get the money out">
        <Stagger className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Item key={f.title}>
              <FeatureCard icon={f.icon} title={f.title}>
                {f.body}
              </FeatureCard>
            </Item>
          ))}
        </Stagger>
      </Section>

      {/* confirmation — illustration centrepiece + cards */}
      <Section
        className="bg-slate-50"
        eyebrow="Confirmation"
        title="A payment confirms itself"
        lede="The hard part of instant payments is knowing, fast and reliably, that the money arrived. FastKesh reconciles evidence from three rails against every open payment."
      >
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <Reveal>
            <RailsArt />
          </Reveal>
          <Stagger className="grid gap-4">
            {[
              { t: 'Official mobile money', d: 'The customer pays through the bKash, Nagad or Rocket gateway; the provider callback settles the payment.' },
              { t: 'Agent SMS forwarder', d: 'The customer sends to an agent wallet; the "you received Tk X" SMS is forwarded and matched on the exact amount.' },
              { t: 'Customer confirmation', d: '"I’ve paid" moves the payment to pending and asks the matcher — but a real sighting still has to confirm it.' },
            ].map((r) => (
              <Item key={r.t}>
                <div className="card card-lift">
                  <div className="text-sm font-bold text-slate-900">{r.t}</div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{r.d}</p>
                </div>
              </Item>
            ))}
          </Stagger>
        </div>
        <p className="mt-6 text-sm text-slate-500">
          The customer is never hard-blocked. If nothing confirms within the window, the payment
          expires and you get a <span className="font-semibold text-slate-700">payment.failed</span> webhook.
        </p>
      </Section>

      {/* settlement — illustration split */}
      <Section eyebrow="Settlement" title="Your money, out">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <SettlementArt />
          </Reveal>
          <Stagger className="grid gap-4">
            <Item>
              <div className="card card-lift">
                <div className="text-base font-bold text-slate-900">USDT on TRON (TRC-20)</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Set an address you control and request a settlement. Small amounts auto-approve;
                  you get a <span className="font-semibold text-slate-700">payout.completed</span> webhook when it confirms.
                </p>
              </div>
            </Item>
            <Item>
              <div className="card card-lift">
                <div className="text-base font-bold text-slate-900">Bangladeshi bank, in taka</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Withdraw to a local bank account from the dashboard. An agent delivers the funds and
                  the withdrawal is marked complete.
                </p>
              </div>
            </Item>
          </Stagger>
        </div>
      </Section>

      {/* pricing — count-up example */}
      <Section className="bg-slate-50" eyebrow="Pricing" title="A spread on the rate. Nothing else.">
        <div className="grid gap-8 md:grid-cols-2 md:items-center">
          <Reveal>
            <p className="text-lg leading-relaxed text-slate-600">
              FastKesh's margin is a small spread built into the FX rate. Most of it is rebated to you
              at settlement. No per-transaction card fee, no monthly fee, no setup fee.
            </p>
            <Link to="/pricing" className="btn-ghost mt-5">
              See the worked example <ArrowRight size={15} />
            </Link>
          </Reveal>
          <Reveal delay={0.05}>
            <div className="card">
              <div className="text-xs font-bold uppercase tracking-widest text-slate-400">Example</div>
              <div className="mt-3 space-y-2 text-sm">
                {[
                  ['You create', '$25.00'],
                  ['Customer pays', '৳2,856.47'],
                  ['Platform margin', '$0.50'],
                  ['Rebated to you', '+$0.45'],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between">
                    <span className="text-slate-500">{k}</span>
                    <span className="font-semibold tabular-nums text-slate-800">{v}</span>
                  </div>
                ))}
                <div className="flex items-baseline justify-between border-t border-slate-200 pt-2">
                  <span className="font-bold text-slate-900">You're credited</span>
                  <span className="text-lg font-extrabold tabular-nums text-slate-900">
                    <CountUp value={24.95} prefix="$" decimals={2} />
                  </span>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-slate-400">
                Rate and spread are set by FastKesh; figures illustrative.
              </p>
            </div>
          </Reveal>
        </div>
      </Section>

      {/* integrity — dark section with the ledger illustration */}
      <section className="bg-ink py-20 md:py-28 text-white">
        <div className="section grid gap-12 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <Reveal>
            <span className="eyebrow text-primary-soft">Integrity</span>
            <h2 className="mt-4 text-3xl md:text-4xl text-white text-balance">
              Built so money is never lost or double-counted
            </h2>
            <p className="mt-4 max-w-xl leading-relaxed text-slate-300">
              Every balance is the running total of an append-only, double-entry ledger — no editable
              balance fields. The agent debit and your credit post in one database transaction, or not
              at all. The numbers on this site are illustrative and labelled; we don't publish
              invented performance stats.
            </p>
            <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-sm font-semibold text-slate-200">
              {['Append-only ledger', 'Atomic settlement', 'Signed webhooks', 'Full audit trail'].map((x) => (
                <span key={x} className="inline-flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-primary-soft" /> {x}
                </span>
              ))}
            </div>
          </Reveal>
          <Reveal delay={0.05} className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
            <LedgerArt />
          </Reveal>
        </div>
      </section>

      <CTA />
    </>
  );
}

/* ── App ────────────────────────────────────────────────── */

export default function App() {
  return (
    <Router>
      <Layout>
        <React.Suspense
          fallback={<div className="pt-52 pb-32 text-center text-sm font-semibold text-slate-400">Loading…</div>}
        >
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/product" element={<Product />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/coverage" element={<Coverage />} />
            <Route path="/developers" element={<Developers />} />
            <Route path="/about" element={<About />} />
            <Route path="/apply" element={<Apply />} />
            <Route path="/docs" element={<DocsLayout />}>
              <Route index element={<Navigate to="/docs/platform-overview" replace />} />
              <Route path=":slug" element={<DocPage />} />
            </Route>
            {/* legacy paths */}
            <Route path="/products" element={<Navigate to="/product" replace />} />
            <Route path="/marketcoverage" element={<Navigate to="/coverage" replace />} />
            <Route path="/f/:featureId" element={<Navigate to="/product" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </React.Suspense>
      </Layout>
    </Router>
  );
}
