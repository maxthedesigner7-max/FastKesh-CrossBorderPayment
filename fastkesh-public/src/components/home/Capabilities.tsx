import { useState } from 'react';
import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { ApiArt, BalanceArt, CheckoutArt, DashboardArt, EngineArt, WebhookSignArt } from '../art/product';

const TABS: { id: string; tab: string; title: string; line: string; points: string[]; stat: [string, string]; Art: ComponentType }[] = [
  {
    id: 'checkout',
    tab: 'Hosted checkout',
    title: 'A checkout your customers already trust',
    line: 'Send a link. The page shows the exact taka amount and the wallets they use every day.',
    points: ['bKash, Nagad and Rocket', 'English and Bangla', 'Redirects back to you when paid'],
    stat: ['0', 'card data you touch'],
    Art: CheckoutArt,
  },
  {
    id: 'api',
    tab: 'REST API',
    title: 'One API, JSON in and out',
    line: 'Create a payment, read its state, list events, request a settlement.',
    points: ['Bearer-token auth', 'Idempotent on your order id', 'Sandbox from day one'],
    stat: ['1', 'integration for everything'],
    Art: ApiArt,
  },
  {
    id: 'confirm',
    tab: 'Auto-confirmation',
    title: 'Payments confirm themselves',
    line: 'Every open payment gets a unique paisa marker, so an incoming payment matches exactly one order.',
    points: ['Official rail, agent SMS, customer tap', 'Safe to replay — never double-credited', '30-minute window per payment'],
    stat: ['1:1', 'payment to order'],
    Art: EngineArt,
  },
  {
    id: 'settle',
    tab: 'Settlement',
    title: 'Your balance is USD. Take it out your way.',
    line: 'Withdraw as USDT on TRON to an address you control, or to a Bangladeshi bank in taka.',
    points: ['Small USDT requests auto-approved', 'payout.completed webhook', 'Every figure is a ledger sum'],
    stat: ['2', 'ways to settle'],
    Art: BalanceArt,
  },
  {
    id: 'webhooks',
    tab: 'Webhooks',
    title: 'Signed webhooks, plus a feed for anything missed',
    line: 'Every state change is POSTed to you, HMAC-signed. If your server is down, it retries.',
    points: ['X-FastKesh-Signature', 'Retries at 1m, 5m, 15m, 1h', 'Events feed to reconcile'],
    stat: ['5', 'delivery attempts'],
    Art: WebhookSignArt,
  },
  {
    id: 'dashboard',
    tab: 'Dashboard',
    title: 'Everything in one dashboard',
    line: 'Payments, balance, settlements, disputes, API keys and webhook logs — in one place.',
    points: ['Withdraw from the dashboard', 'IP allowlist and key rotation', 'Delivery log per webhook'],
    stat: ['1', 'login for all of it'],
    Art: DashboardArt,
  },
];

export default function Capabilities() {
  const [active, setActive] = useState(TABS[0].id);
  const tab = TABS.find((t) => t.id === active) ?? TABS[0];
  const { Art } = tab;
  return (
    <div>
      <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0" role="tablist" aria-label="Capabilities">
        <div className="mx-auto flex w-max gap-2 rounded-2xl border border-line bg-mist p-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={t.id === active}
              onClick={() => setActive(t.id)}
              className={`relative whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                t.id === active ? 'text-white' : 'text-slate-600 hover:text-ink'
              }`}
            >
              {t.id === active && (
                <motion.span
                  layoutId="cap-pill"
                  className="absolute inset-0 rounded-xl bg-primary"
                  transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                />
              )}
              <span className="relative">{t.tab}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="panel mt-8 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
            className="grid lg:grid-cols-[0.9fr_1.1fr]"
            role="tabpanel"
          >
            <div className="relative flex flex-col justify-center p-7 md:p-10">
              <div
                className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full opacity-60 blur-3xl"
                style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.14), transparent 70%)' }}
                aria-hidden="true"
              />
              <h3 className="relative text-2xl leading-tight md:text-[1.75rem]">{tab.title}</h3>
              <p className="relative mt-3 leading-relaxed text-slate-600">{tab.line}</p>
              <ul className="relative mt-6 space-y-2.5">
                {tab.points.map((p) => (
                  <li key={p} className="flex items-center gap-2.5 text-sm text-slate-700">
                    <span className="tick">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
              <div className="relative mt-8 flex items-end justify-between gap-4">
                <div>
                  <div className="font-display text-4xl font-extrabold text-primary-dark">{tab.stat[0]}</div>
                  <div className="text-xs text-slate-500">{tab.stat[1]}</div>
                </div>
                <Link to="/product" className="btn-ghost">
                  Explore the product <ArrowRight size={15} />
                </Link>
              </div>
            </div>
            <div className="border-t border-line bg-mist p-3 sm:p-5 lg:border-l lg:border-t-0">
              <Art />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
