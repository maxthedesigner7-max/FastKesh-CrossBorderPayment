import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUp, BookOpen, Calculator, LayoutGrid, Mail } from 'lucide-react';
import Logo from './Logo';

const QUICK = [
  { to: '/product', icon: LayoutGrid, t: 'Explore the product', d: 'Checkout, API, confirmation and settlement' },
  { to: '/pricing#calculator', icon: Calculator, t: 'Try the calculator', d: 'See what you’d receive on any payment' },
  { to: '/docs', icon: BookOpen, t: 'Read the docs', d: 'Guides and the full API reference' },
];

const COLS: { title: string; links: { name: string; to: string; external?: boolean }[] }[] = [
  {
    title: 'Product',
    links: [
      { name: 'Overview', to: '/product' },
      { name: 'How it works', to: '/how-it-works' },
      { name: 'Pricing', to: '/pricing' },
      { name: 'Calculator', to: '/pricing#calculator' },
      { name: 'Coverage', to: '/coverage' },
      { name: 'Industries', to: '/#industries' },
    ],
  },
  {
    title: 'Developers',
    links: [
      { name: 'Developer overview', to: '/developers' },
      { name: 'API reference', to: '/docs/merchant-api' },
      { name: 'Webhooks', to: '/docs/merchant-api#webhooks' },
      { name: 'Platform overview', to: '/docs/platform-overview' },
    ],
  },
  {
    title: 'Guides',
    links: [
      { name: 'Merchant guide', to: '/docs/merchant-guide' },
      { name: 'Agent guide', to: '/docs/agent-guide' },
      { name: 'SMS forwarder', to: '/docs/agent-sms-forwarder' },
      { name: 'All docs', to: '/docs' },
    ],
  },
  {
    title: 'Company',
    links: [
      { name: 'About', to: '/about' },
      { name: 'Apply', to: '/apply' },
      { name: 'Contact', to: 'mailto:hello@fastkesh.com', external: true },
      { name: 'Privacy Policy', to: '/privacy' },
      { name: 'Terms of Service', to: '/terms' },
    ],
  },
];

const RAILS = [
  { t: 'bKash', c: '#e2136e' },
  { t: 'Nagad', c: '#f7941d' },
  { t: 'Rocket', c: '#b05cc0' },
  { t: 'USDT', c: '#2dd4bf' },
];

/* Bangladesh flag: green field, red disc set slightly toward the hoist. */
function Flag() {
  return (
    <svg viewBox="0 0 20 12" className="h-3 w-5 rounded-[2px]" aria-hidden="true">
      <rect width="20" height="12" fill="#006a4e" />
      <circle cx="9" cy="6" r="4" fill="#f42a41" />
    </svg>
  );
}

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-[#06180f] text-emerald-50/70">
      {/* glow + dots */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(50rem 24rem at 15% 0%, rgba(34,197,94,0.18), transparent 70%), radial-gradient(40rem 26rem at 100% 100%, rgba(132,204,22,0.12), transparent 70%)',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
          maskImage: 'linear-gradient(180deg, #000, transparent 70%)',
          WebkitMaskImage: 'linear-gradient(180deg, #000, transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div className="section relative">
        {/* quick starts */}
        <div className="grid gap-3 border-b border-white/10 py-10 md:grid-cols-3 md:py-12">
          {QUICK.map(({ to, icon: Icon, t, d }) => (
            <Link
              key={to}
              to={to}
              className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition-all hover:-translate-y-0.5 hover:border-lime/40 hover:bg-white/[0.07]"
            >
              <span className="icon-tile-sm !h-11 !w-11 !rounded-[14px]">
                <Icon size={19} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-white">{t}</span>
                <span className="block text-xs text-emerald-50/60">{d}</span>
              </span>
              <ArrowRight size={16} className="shrink-0 text-lime transition-transform group-hover:translate-x-1" />
            </Link>
          ))}
        </div>

        {/* brand + links */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-14 md:grid-cols-4 lg:grid-cols-[1.5fr_repeat(4,1fr)]">
          <div className="col-span-2 md:col-span-4 lg:col-span-1">
            <Link to="/" aria-label="FastKesh home" className="inline-flex">
              <Logo tone="light" />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed">
              Collect from customers in Bangladesh with the wallets they already use. Get paid in USD.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {RAILS.map((r) => (
                <span
                  key={r.t}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-emerald-50/80"
                >
                  <i className="h-1.5 w-1.5 rounded-full" style={{ background: r.c }} /> {r.t}
                </span>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/apply"
                className="inline-flex items-center gap-2 rounded-xl bg-lime px-4 py-2.5 text-sm font-bold text-forest transition-transform hover:-translate-y-px"
              >
                Apply now <ArrowRight size={15} />
              </Link>
              <a
                href="mailto:hello@fastkesh.com"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                <Mail size={15} /> hello@fastkesh.com
              </a>
            </div>
          </div>

          {COLS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <div className="text-xs font-bold uppercase tracking-[0.16em] text-lime">{c.title}</div>
              <ul className="mt-4 space-y-3">
                {c.links.map((l) => (
                  <li key={l.name}>
                    {l.external ? (
                      <a href={l.to} className="text-sm transition-colors hover:text-white">
                        {l.name}
                      </a>
                    ) : (
                      <Link to={l.to} className="text-sm transition-colors hover:text-white">
                        {l.name}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      {/* oversized wordmark */}
      <div className="relative select-none overflow-hidden" aria-hidden="true">
        <div
          className="section -mb-[0.22em] text-center font-display font-extrabold leading-none tracking-[-0.06em]"
          style={{
            fontSize: 'clamp(4.5rem, 17vw, 15rem)',
            background: 'linear-gradient(180deg, rgba(190,242,100,0.22) 0%, rgba(34,197,94,0.06) 70%, transparent 100%)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          FastKesh
        </div>
      </div>

      {/* bottom bar */}
      <div className="relative border-t border-white/10">
        <div className="section flex flex-col items-center justify-between gap-4 py-6 text-xs sm:flex-row">
          <span className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <span>© {new Date().getFullYear()} FastKesh Ltd.</span>
            <Link to="/privacy" className="transition-colors hover:text-white">Privacy</Link>
            <Link to="/terms" className="transition-colors hover:text-white">Terms</Link>
          </span>
          <span className="inline-flex items-center gap-2">
            <Flag /> Built for Bangladesh · bKash · Nagad · Rocket
          </span>
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 font-semibold text-white transition-colors hover:bg-white/10"
          >
            Back to top <ArrowUp size={13} />
          </button>
        </div>
      </div>
    </footer>
  );
}
