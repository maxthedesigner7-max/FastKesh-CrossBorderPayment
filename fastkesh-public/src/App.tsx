import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Code2,
  Fingerprint,
  Lock,
  RefreshCcw,
  ScrollText,
  ShieldCheck,
  Webhook,
  Zap,
} from 'lucide-react';
import { Reveal, Appear, Section, Heading, CTA, CountUp, Marquee, Stagger, Item } from './components/site';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Calculator from './components/home/Calculator';
import Industries from './components/home/Industries';
import HeroDashboard from './components/home/HeroDashboard';
import Bento from './components/home/Bento';
import Capabilities from './components/home/Capabilities';
import CodeTabs from './components/home/CodeTabs';
import Faq from './components/home/Faq';
import { SwapArt } from './components/art/home';

import HowItWorks from './pages/HowItWorks';
import Product from './pages/Product';
import Pricing from './pages/Pricing';
import Coverage from './pages/Coverage';
import Developers from './pages/Developers';
import About from './pages/About';
import Apply from './pages/Apply';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';

const DocsHome = React.lazy(() => import('./pages/docs/DocsHome'));
const DocsLayout = React.lazy(() => import('./pages/docs/DocsLayout'));
const DocPage = React.lazy(() => import('./pages/docs/DocPage'));

/* ── Chrome ─────────────────────────────────────────────── */


function ScrollToTop() {
  const { pathname, hash } = useLocation();
  React.useEffect(() => {
    if (hash) {
      /* wait a frame so the target section has rendered */
      const id = window.setTimeout(() => {
        document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return () => window.clearTimeout(id);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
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
    <section className="relative overflow-hidden">
      <div className="aurora" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="bg-grid absolute inset-0" aria-hidden="true" />
      <div className="section relative pt-36 pb-20 text-center md:pt-44 md:pb-28">
        <Appear>
          <span className="eyebrow">Cross-border collection · Bangladesh</span>
          <h1 className="mx-auto mt-6 max-w-4xl text-[2.6rem] leading-[1.02] sm:text-6xl md:text-7xl">
            Collect in Bangladesh.
            <br />
            <span className="text-gradient">Get paid in USD.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
            Your customers pay with bKash, Nagad or Rocket. Your USD balance is credited in seconds.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link to="/apply" className="btn-primary">
              Apply now <ArrowRight size={16} />
            </Link>
            <Link to="/how-it-works" className="btn-outline">
              See how it works
            </Link>
          </div>
          <div className="mt-7 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-600">
            {['No Bangladeshi entity needed', 'No setup or monthly fee', 'Sandbox from day one'].map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5">
                <Check size={15} className="text-primary-dark" /> {t}
              </span>
            ))}
          </div>
        </Appear>

        <Appear className="relative mx-auto mt-16 max-w-5xl md:mt-20">
          <div
            className="pointer-events-none absolute -inset-x-10 -top-10 bottom-10 rounded-[3rem] opacity-70 blur-3xl"
            style={{ background: 'radial-gradient(50% 50% at 50% 30%, rgba(34,197,94,0.22), transparent 70%)' }}
            aria-hidden="true"
          />
          <div className="relative">
            <HeroDashboard />
          </div>
          {/* floating callouts */}
          <div className="absolute -left-16 -top-10 hidden w-56 rounded-xl border border-line bg-white/90 p-3 text-left shadow-2xl backdrop-blur xl:block fk-float">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-600">
              <i className="h-2 w-2 rounded-full bg-[#e2136e]" /> bKash · received
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-ink">
              ৳2,856.<span className="text-primary-dark">47</span>
            </div>
            <div className="text-[11px] text-slate-500">the .47 marks this one payment</div>
          </div>
          <div className="absolute -bottom-16 -right-16 hidden w-60 rounded-xl border border-line bg-white/90 p-3 text-left shadow-2xl backdrop-blur xl:block fk-float-slow">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[12px] font-semibold text-ink">payment.succeeded</span>
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700">200</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Signed webhook delivered to your server</div>
          </div>
        </Appear>
      </div>
      <div className="h-px w-full bg-gradient-to-b from-transparent to-white" />
    </section>
  );
}

const RAILS = [
  { t: 'bKash', c: '#e2136e' },
  { t: 'Nagad', c: '#f7941d' },
  { t: 'Rocket', c: '#8c3494' },
  { t: 'USDT · TRON', c: '#2dd4bf' },
  { t: 'Bangladeshi banks', c: '#4ade80' },
  { t: 'REST API', c: '#6b9bff' },
  { t: 'Signed webhooks', c: '#16a34a' },
  { t: 'Hosted checkout', c: '#fbbf24' },
];

function RailStrip() {
  return (
    <div className="border-y border-line bg-mist py-6">
      <p className="mb-4 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
        Rails and networks FastKesh runs on
      </p>
      <Marquee speed={40}>
        {RAILS.map((r) => (
          <span
            key={r.t}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-mist px-4 py-2 text-sm font-semibold text-slate-600"
          >
            <i className="h-2 w-2 rounded-full" style={{ background: r.c }} /> {r.t}
          </span>
        ))}
      </Marquee>
    </div>
  );
}

function Facts() {
  const facts: { v: React.ReactNode; t: string; d: string }[] = [
    { v: <CountUp value={3} />, t: 'Mobile wallets', d: 'bKash · Nagad · Rocket' },
    { v: 'Seconds', t: 'To a USD balance', d: 'from the moment it confirms' },
    { v: <CountUp value={0.05} prefix="$" decimals={2} />, t: 'Net on a $25 payment', d: 'most of the spread rebated' },
    { v: <CountUp value={30} suffix=" min" />, t: 'Exact amount held', d: 'then it expires cleanly' },
  ];
  return (
    <section className="py-16 md:py-20">
      <div className="section">
        <Reveal>
          <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-mist-2 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map((f) => (
              <div key={f.t} className="bg-white p-7 text-center">
                <div className="font-display text-4xl font-extrabold tracking-tight text-ink md:text-[2.75rem]">{f.v}</div>
                <div className="mt-2 text-sm font-semibold text-slate-700">{f.t}</div>
                <div className="mt-0.5 text-xs text-slate-500">{f.d}</div>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const MODEL = [
  { t: 'Agents hold USD float', d: 'Local agents pre-fund a USD balance with FastKesh.' },
  { t: 'Your customer pays in taka', d: 'To an agent’s wallet — bKash, Nagad or Rocket.' },
  { t: 'One ledger entry pays you', d: 'The agent’s USD moves to your balance. Atomically.' },
];

function Model() {
  return (
    <Section>
      <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-center">
        <Reveal>
          <div className="art-frame">
            <SwapArt />
          </div>
        </Reveal>
        <div>
          <Heading
            eyebrow="The model"
            title={<>No money crosses a border <span className="text-gradient">in real time</span></>}
            lede="Liquidity is already waiting on both sides. That’s why it takes seconds, not days."
          />
          <Stagger className="mt-8 space-y-3">
            {MODEL.map((m, i) => (
              <Item key={m.t}>
                <div className="flex gap-4 rounded-xl border border-line bg-mist p-4">
                  <span className="icon-tile-sm !h-8 !w-8 font-mono text-sm font-bold">
                    {i + 1}
                  </span>
                  <div>
                    <div className="font-semibold text-ink">{m.t}</div>
                    <div className="text-sm text-slate-600">{m.d}</div>
                  </div>
                </div>
              </Item>
            ))}
          </Stagger>
          <Link to="/how-it-works" className="btn-ghost mt-7">
            See the full flow <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </Section>
  );
}

const DEV = [
  { icon: Code2, t: 'REST + webhooks', d: 'JSON in, JSON out, signed callbacks' },
  { icon: Zap, t: 'Sandbox', d: 'Mock rails, no real money' },
  { icon: RefreshCcw, t: 'Idempotent', d: 'Retry safely on your order id' },
  { icon: Webhook, t: 'Events feed', d: 'Reconcile anything you missed' },
];

function DevSection() {
  return (
    <section className="relative overflow-hidden border-y border-line bg-mist py-20 md:py-28">
      <div className="section grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <Reveal className="order-2 min-w-0 lg:order-1">
          <CodeTabs />
        </Reveal>
        <div className="order-1 min-w-0 lg:order-2">
          <Heading
            eyebrow="Developer first"
            title={<>Live in days, <span className="text-gradient">not months</span></>}
            lede="Create a payment with one call and send the customer to the checkout link."
          />
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {DEV.map(({ icon: Icon, t, d }) => (
              <div key={t} className="rounded-xl border border-line bg-mist p-4">
                <span className="icon-tile-sm">
                  <Icon size={17} />
                </span>
                <div className="mt-2.5 text-sm font-semibold text-ink">{t}</div>
                <div className="text-xs text-slate-500">{d}</div>
              </div>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap gap-5">
            <Link to="/docs/merchant-api" className="btn-ghost">
              API reference <ArrowRight size={15} />
            </Link>
            <Link to="/developers" className="btn-ghost !text-slate-600">
              Developer overview <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const TRUST = [
  { icon: ScrollText, t: 'Append-only ledger', d: 'Every balance is a sum of entries. Nothing is edited.', c: '#16a34a' },
  { icon: Lock, t: 'Atomic settlement', d: 'Agent debit and your credit post together, or not at all.', c: '#0d9488' },
  { icon: ShieldCheck, t: 'Signed webhooks', d: 'HMAC-SHA256 on every delivery.', c: '#65a30d' },
  { icon: Fingerprint, t: 'Full audit trail', d: 'Every approval and change is logged.', c: '#059669' },
];

function Trust() {
  return (
    <Section center eyebrow="Integrity" title={<>Money is never lost <span className="text-gradient">or double-counted</span></>}>
      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TRUST.map(({ icon: Icon, t, d, c }) => (
          <Item key={t}>
            <div
              className="card card-lift relative h-full overflow-hidden"
              style={{ background: `linear-gradient(180deg, ${c}14 0%, #ffffff 55%)`, borderColor: `${c}33` }}
            >
              <div className="absolute inset-x-0 top-0 h-1" style={{ background: `linear-gradient(90deg, ${c}, ${c}55)` }} />
              <span
                className="icon-tile"
                style={{ background: `linear-gradient(145deg, ${c}bb -20%, ${c} 60%)`, boxShadow: `0 8px 18px -8px ${c}` }}
              >
                <Icon size={19} />
              </span>
              <h3 className="mt-4 text-base">{t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{d}</p>
            </div>
          </Item>
        ))}
      </Stagger>
    </Section>
  );
}

function FaqSection() {
  return (
    <Section>
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <Heading eyebrow="FAQ" title="Questions, answered" lede="The short version. The guides have the rest." />
          <Link to="/docs/merchant-guide" className="btn-ghost mt-6">
            Read the merchant guide <ArrowRight size={15} />
          </Link>
        </div>
        <Reveal>
          <Faq />
        </Reveal>
      </div>
    </Section>
  );
}

function CalculatorBlock() {
  return (
    <section id="calculator" className="relative scroll-mt-20 overflow-hidden bg-forest py-20 md:py-28">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(50rem 30rem at 85% 0%, rgba(132,204,22,0.28), transparent 65%), radial-gradient(40rem 30rem at 0% 100%, rgba(34,197,94,0.25), transparent 65%)',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)', backgroundSize: '24px 24px' }}
        aria-hidden="true"
      />
      <div className="section relative grid gap-12 lg:grid-cols-[1fr_0.9fr] lg:items-center">
        <Reveal>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-lime">
            Calculator
          </span>
          <h2 className="mt-5 text-4xl leading-[1.05] !text-white sm:text-5xl md:text-6xl">
            Price in dollars.
            <br />
            <span className="text-lime">Keep almost all of it.</span>
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-emerald-50/80">
            Type a price and see the exact taka your customer pays — and the USD that lands in your balance.
          </p>
          <div className="mt-8 grid max-w-md grid-cols-3 gap-3">
            {[
              ['$0', 'setup fee'],
              ['$0', 'monthly fee'],
              ['0', 'card fees'],
            ].map(([v, l]) => (
              <div key={l} className="rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur">
                <div className="font-display text-2xl font-extrabold text-white">{v}</div>
                <div className="text-xs text-emerald-50/70">{l}</div>
              </div>
            ))}
          </div>
          <Link to="/pricing" className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-lime hover:gap-2.5 transition-all">
            How pricing works <ArrowRight size={15} />
          </Link>
        </Reveal>
        <Reveal delay={0.05}>
          <Calculator />
        </Reveal>
      </div>
    </section>
  );
}

function Home() {
  return (
    <>
      <Hero />
      <RailStrip />
      <Facts />
      <CalculatorBlock />
      <Section
        center
        eyebrow="Why FastKesh"
        title={<>Faster money, <span className="text-gradient">fewer moving parts</span></>}
        lede="Built for one corridor and done properly — from the checkout to the payout."
      >
        <Bento />
      </Section>
      <Section
        id="industries"
        className="bg-mist"
        eyebrow="Built for you"
        title={<>One integration, <span className="text-gradient">every kind of business</span></>}
        lede="If you sell to customers in Bangladesh, they can pay you the way they already pay."
      >
        <Industries />
      </Section>
      <Section
        center
        eyebrow="The platform"
        title="Everything to take a payment and get paid out"
        lede="Six building blocks, one integration."
      >
        <Capabilities />
      </Section>
      <Model />
      <DevSection />
      <Trust />
      <FaqSection />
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
          fallback={<div className="pt-52 pb-32 text-center text-sm font-semibold text-slate-500">Loading…</div>}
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
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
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
