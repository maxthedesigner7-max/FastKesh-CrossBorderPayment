import { useEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  ChevronDown,
  Code2,
  LayoutDashboard,
  Menu,
  Radio,
  RefreshCw,
  Terminal,
  Wallet,
  Webhook,
  X,
  Zap,
} from 'lucide-react';
import Logo from './Logo';

type Sub = { to: string; t: string; d: string; icon: ComponentType<{ size?: number }> };
type Entry = {
  to: string;
  label: string;
  menu?: { items: Sub[]; feature: { to: string; kicker: string; t: string; d: string; cta: string; code?: string } };
};

const NAV: Entry[] = [
  {
    to: '/product',
    label: 'Product',
    menu: {
      items: [
        { to: '/product#checkout', t: 'Hosted checkout', d: 'bKash, Nagad and Rocket on one page', icon: Zap },
        { to: '/product#api', t: 'REST API', d: 'Create, read and settle payments', icon: Code2 },
        { to: '/product#confirm', t: 'Auto-confirmation', d: 'Matched to the paisa, in seconds', icon: RefreshCw },
        { to: '/product#settle', t: 'Balance & settlement', d: 'Hold USD, withdraw USDT or BDT', icon: Wallet },
        { to: '/product#webhooks', t: 'Webhooks', d: 'Signed, retried, never lost', icon: Radio },
        { to: '/product#dashboard', t: 'Dashboard', d: 'Payments, payouts and keys', icon: LayoutDashboard },
      ],
      feature: {
        to: '/pricing#calculator',
        kicker: 'Calculator',
        t: 'See what you’d receive',
        d: 'Type a USD price and see the taka your customer pays and the USD you get.',
        cta: 'Try it',
      },
    },
  },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/coverage', label: 'Coverage' },
  {
    to: '/developers',
    label: 'Developers',
    menu: {
      items: [
        { to: '/developers', t: 'Developer overview', d: 'The integration in one page', icon: Terminal },
        { to: '/docs/merchant-api', t: 'API reference', d: 'Endpoints, fields and errors', icon: Code2 },
        { to: '/docs/merchant-api#webhooks', t: 'Webhooks', d: 'Verify signatures, handle events', icon: Webhook },
        { to: '/docs/merchant-guide', t: 'Merchant guide', d: 'From onboarding to payouts', icon: BookOpen },
      ],
      feature: {
        to: '/docs/merchant-api',
        kicker: 'Quickstart',
        t: 'Your first payment',
        d: 'One call returns a checkout link with the exact taka amount.',
        cta: 'Read the API',
        code: 'POST /api/v1/payments\n{ "amount": 25.00,\n  "targetCurrency": "BDT" }',
      },
    },
  },
  { to: '/docs', label: 'Docs' },
];

const BAR_KEY = 'fk-announce-calculator';

function readDismissed() {
  try {
    return window.localStorage.getItem(BAR_KEY) === '1';
  } catch {
    return false;
  }
}

function Announcement({ hidden, onClose }: { hidden: boolean; onClose: () => void }) {
  return (
    <div
      className={`overflow-hidden bg-forest text-white transition-[height] duration-300 ${hidden ? 'h-0' : 'h-9'}`}
      aria-hidden={hidden}
    >
      <div className="section relative flex h-9 items-center justify-center gap-2 pr-12 text-[12.5px] sm:pr-14">
        <span className="hidden rounded-full bg-lime px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-forest sm:inline">
          New
        </span>
        <span className="truncate text-emerald-50/90">See exactly what you’d receive on any payment</span>
        <Link to="/pricing#calculator" className="inline-flex shrink-0 items-center gap-1 font-semibold text-lime hover:underline" tabIndex={hidden ? -1 : 0}>
          Try the calculator <ArrowRight size={13} />
        </Link>
        <button
          onClick={onClose}
          className="absolute right-3 grid h-6 w-6 place-items-center rounded-md text-emerald-50/70 hover:bg-white/10 hover:text-white sm:right-6"
          aria-label="Dismiss announcement"
          tabIndex={hidden ? -1 : 0}
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

function MegaMenu({ entry, onNavigate }: { entry: Entry; onNavigate: () => void }) {
  const m = entry.menu!;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.98 }}
      transition={{ duration: 0.18 }}
      className="absolute left-1/2 top-full z-50 mt-3 w-[720px] -translate-x-1/2"
    >
      <div className="grid grid-cols-[1.45fr_1fr] overflow-hidden rounded-2xl border border-line bg-white shadow-[0_30px_70px_-20px_rgba(12,59,40,0.35)]">
        <div className="grid grid-cols-2 gap-1 p-3">
          {m.items.map(({ to, t, d, icon: Icon }) => (
            <Link
              key={to + t}
              to={to}
              onClick={onNavigate}
              className="group flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-mist"
            >
              <span className="icon-tile-sm">
                <Icon size={16} />
              </span>
              <span>
                <span className="block text-sm font-semibold text-ink group-hover:text-primary-dark">{t}</span>
                <span className="block text-xs leading-snug text-slate-500">{d}</span>
              </span>
            </Link>
          ))}
        </div>
        <Link
          to={m.feature.to}
          onClick={onNavigate}
          className="group relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0f5132] to-forest p-5 text-white"
        >
          <div
            className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-60 blur-2xl"
            style={{ background: 'radial-gradient(circle, rgba(132,204,22,0.6), transparent 70%)' }}
            aria-hidden="true"
          />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-lime">
              {m.feature.code ? <Terminal size={11} /> : <Calculator size={11} />} {m.feature.kicker}
            </span>
            <div className="mt-3 font-display text-lg font-extrabold !text-white">{m.feature.t}</div>
            <p className="mt-1 text-xs leading-relaxed text-emerald-50/80">{m.feature.d}</p>
            {m.feature.code ? (
              <pre className="mt-3 rounded-lg bg-black/25 p-2.5 font-mono text-[10.5px] leading-relaxed text-lime">{m.feature.code}</pre>
            ) : (
              <div className="mt-3 rounded-lg bg-white/10 p-2.5 font-mono text-[11px] leading-relaxed">
                <div className="flex justify-between"><span className="text-emerald-50/70">You charge</span><span>$25.00</span></div>
                <div className="flex justify-between"><span className="text-emerald-50/70">Customer pays</span><span>৳2,856.47</span></div>
                <div className="flex justify-between font-bold text-lime"><span>You get</span><span>$24.95</span></div>
              </div>
            )}
          </div>
          <span className="relative mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-lime transition-all group-hover:gap-2.5">
            {m.feature.cta} <ArrowRight size={14} />
          </span>
        </Link>
      </div>
    </motion.div>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [dismissed, setDismissed] = useState(readDismissed);
  const { pathname } = useLocation();
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(BAR_KEY, '1');
    } catch {
      /* storage unavailable — the bar just comes back next visit */
    }
  };

  const openMenu = (to: string) => {
    window.clearTimeout(closeTimer.current);
    setMenu(to);
  };
  const closeSoon = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setMenu(null), 140);
  };
  const closeAll = () => {
    setMenu(null);
    setOpen(false);
  };

  const solid = scrolled || open || pathname.startsWith('/docs/');

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <Announcement hidden={dismissed || scrolled} onClose={dismiss} />
      <div
        className={`transition-colors duration-300 ${
          solid ? 'border-b border-line bg-white/85 backdrop-blur-xl' : 'border-b border-transparent'
        }`}
      >
        <div className="section flex h-16 items-center justify-between gap-6">
          <Link to="/" aria-label="FastKesh home" className="inline-flex" onClick={closeAll}>
            <Logo />
          </Link>

          <nav className="hidden items-center gap-1 rounded-full border border-line bg-white/70 p-1 shadow-sm backdrop-blur lg:flex" aria-label="Main">
            {NAV.map((n) =>
              n.menu ? (
                <div key={n.to} className="relative" onMouseEnter={() => openMenu(n.to)} onMouseLeave={closeSoon}>
                  <button
                    onClick={() => setMenu((m) => (m === n.to ? null : n.to))}
                    onFocus={() => openMenu(n.to)}
                    aria-expanded={menu === n.to}
                    aria-haspopup="true"
                    className={`inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                      menu === n.to || pathname.startsWith(n.to) ? 'bg-mist-2 text-ink' : 'text-slate-600 hover:text-ink'
                    }`}
                  >
                    {n.label}
                    <ChevronDown size={13} className={`transition-transform ${menu === n.to ? 'rotate-180' : ''}`} />
                  </button>
                  <AnimatePresence>{menu === n.to && <MegaMenu entry={n} onNavigate={closeAll} />}</AnimatePresence>
                </div>
              ) : (
                <NavLink
                  key={n.to}
                  to={n.to}
                  onClick={closeAll}
                  className={({ isActive }) =>
                    `rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                      isActive ? 'bg-mist-2 text-ink' : 'text-slate-600 hover:text-ink'
                    }`
                  }
                >
                  {n.label}
                </NavLink>
              ),
            )}
          </nav>

          <div className="flex items-center gap-3">
            <Link to="/apply" className="btn-primary hidden !px-4 !py-2 sm:inline-flex" onClick={closeAll}>
              Apply now
            </Link>
            <button
              className="grid h-10 w-10 place-items-center rounded-lg border border-line bg-white text-ink lg:hidden"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {open && (
          <div className="max-h-[calc(100vh-6rem)] overflow-y-auto border-t border-line bg-white lg:hidden">
            <div className="section flex flex-col py-3">
              {NAV.map((n) => (
                <div key={n.to}>
                  <NavLink
                    to={n.to}
                    onClick={closeAll}
                    className={({ isActive }) =>
                      `block rounded-lg px-3 py-3 text-sm font-semibold ${isActive ? 'bg-mist-2 text-ink' : 'text-slate-700'}`
                    }
                  >
                    {n.label}
                  </NavLink>
                  {n.menu && (
                    <div className="mb-2 grid grid-cols-2 gap-1 pl-3">
                      {n.menu.items.map(({ to, t, icon: Icon }) => (
                        <Link key={to + t} to={to} onClick={closeAll} className="flex items-center gap-2 rounded-lg px-2 py-2 text-[13px] text-slate-600">
                          <Icon size={14} /> {t}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <Link to="/apply" onClick={closeAll} className="btn-primary mt-3 w-full">
                Apply now
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
