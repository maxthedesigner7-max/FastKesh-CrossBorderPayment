import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, X, CheckCircle2 } from 'lucide-react';
import { Reveal, Appear, CountUp, Section, CTA } from './components/site';
import { FeatureGrid, ConfirmSection, SettleSection } from './components/sections';
import HowItWorksFlow from './components/HowItWorksFlow';
import BrandRow from './components/BrandRow';
import Logo from './components/Logo';
import { SwapArt, LedgerArt } from './components/illustrations';

import HowItWorks from './pages/HowItWorks';
import Product from './pages/Product';
import Pricing from './pages/Pricing';
import Coverage from './pages/Coverage';
import Developers from './pages/Developers';
import About from './pages/About';
import Apply from './pages/Apply';

const DocsHome = React.lazy(() => import('./pages/docs/DocsHome'));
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
    <header className="fixed inset-x-0 top-0 z-50 border-b border-ink/10 bg-paper/80 backdrop-blur">
      <div className="section flex h-16 items-center justify-between">
        <Wordmark />
        <nav className="hidden items-center gap-8 lg:flex">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `text-sm font-semibold transition-colors ${
                  isActive ? 'text-ink' : 'text-slate-500 hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <span className="relative">
                  {n.label}
                  {isActive && (
                    <span className="absolute -bottom-1.5 left-0 h-0.5 w-full rounded bg-primary" />
                  )}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link to="/apply" className="btn-primary hidden sm:inline-flex">
            Apply
          </Link>
          <button
            className="lg:hidden text-ink"
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-ink/10 bg-white lg:hidden">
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
    <footer className="border-t-2 border-ink band">
      {/* An editorial sign-off, not just a link dump */}
      <div className="section grid gap-8 py-16 md:grid-cols-[1.1fr_auto] md:items-end">
        <h2 className="max-w-xl text-3xl leading-[1.05] md:text-4xl">
          Collect in Bangladesh.<br />
          <span className="text-primary">Settle anywhere you bank.</span>
        </h2>
        <Link to="/apply" className="btn-primary w-fit">
          Apply <ArrowRight size={16} />
        </Link>
      </div>

      <div className="section grid gap-10 border-t border-ink/10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-500">
            Cross-border collection for Bangladesh. Merchants price in USD; customers pay with
            bKash, Nagad or Rocket.
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <div className="rule mb-4" aria-hidden="true" />
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
              {c.title}
            </div>
            <ul className="mt-4 space-y-3">
              {c.links.map((l) => (
                <li key={l.name}>
                  <Link
                    to={l.to}
                    className="text-sm font-medium text-slate-600 transition-colors hover:text-ink"
                  >
                    {l.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="section flex flex-col items-center justify-between gap-3 border-t border-ink/10 py-6 font-mono text-[11px] text-slate-400 md:flex-row">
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
    <section className="relative overflow-hidden border-b border-ink/10 bg-wash">
      <div className="bg-dots absolute inset-0 opacity-70" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full opacity-50 blur-3xl fk-float"
        style={{ background: 'radial-gradient(circle, rgba(15,169,104,0.28), transparent 70%)' }}
        aria-hidden="true"
      />
      <div className="section relative grid gap-14 pt-36 pb-20 md:pt-44 md:pb-28 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div>
          <Appear>
            <span className="eyebrow">Cross-border payments · Bangladesh</span>
          </Appear>
          <Appear delay={0.06}>
            <h1 className="mt-6 text-5xl font-extrabold leading-[0.98] tracking-[-0.03em] text-ink text-balance md:text-7xl">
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
          </Appear>

          {/* What the product actually is, counted. These are facts about the
              build — not performance numbers, which this site doesn't invent. */}
          <Appear delay={0.26}>
            <div className="rule mt-10" aria-hidden="true" />
            <dl className="mt-6 grid max-w-lg grid-cols-3 gap-6">
              {[
                { n: '3', label: 'payment rails', meta: 'bKash · Nagad · Rocket' },
                { n: '2', label: 'settlement routes', meta: 'USDT (TRON) · BDT bank' },
                { n: '1', label: 'REST API', meta: 'idempotent · sandbox' },
              ].map((s) => (
                <div key={s.label}>
                  <dt className="font-display text-4xl font-extrabold leading-none tracking-tight text-primary tabular-nums">
                    {s.n}
                  </dt>
                  <dd className="mt-2 text-sm font-bold text-ink">{s.label}</dd>
                  <dd className="mt-1 font-mono text-[11px] leading-relaxed text-slate-400">{s.meta}</dd>
                </div>
              ))}
            </dl>
          </Appear>
        </div>

        <Appear delay={0.22} className="fk-float-slow">
          <div className="rounded-xl border border-ink/10 bg-white p-5 shadow-[0_1px_2px_rgba(12,13,14,0.04),0_30px_60px_-24px_rgba(15,169,104,0.28)]">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-slate-400">
                Merchant balance
              </span>
              <span className="rounded-full bg-primary-soft px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-primary-dark">
                Illustrative
              </span>
            </div>
            <div className="mt-2 text-4xl font-extrabold tracking-tight text-ink tabular-nums">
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
                  className="flex items-center justify-between rounded-md px-3 py-2.5 text-sm"
                  style={{ background: 'color-mix(in srgb, var(--color-ink) 3.5%, transparent)' }}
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

function Home() {
  return (
    <>
      <Hero />

      <BrandRow />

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
        className="band"
        eyebrow="How it works"
        title="One payment, three moves"
        lede="Create it, the customer pays it, the swap settles it — follow the money through each move."
      >
        <Reveal>
          <HowItWorksFlow />
        </Reveal>
      </Section>

      <FeatureGrid />

      <ConfirmSection />

      <SettleSection />

      {/* pricing — count-up example */}
      <Section className="band" eyebrow="Pricing" title="A spread on the rate. Nothing else.">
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
                <div className="flex items-baseline justify-between border-t border-ink/10 pt-2">
                  <span className="font-bold text-ink">You're credited</span>
                  <span className="text-lg font-extrabold tabular-nums text-ink">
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
            <h2 className="mt-4 text-4xl md:text-5xl text-white text-balance">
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
            <Route path="/docs" element={<DocsHome />} />
            <Route path="/docs" element={<DocsLayout />}>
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
