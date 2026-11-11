import { useState } from 'react';
import type { ComponentType } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Check, GraduationCap, Layers, ShoppingBag } from 'lucide-react';
import { WALLET_COLOR } from './feed';
import type { Wallet } from './feed';

/* Amounts follow the site's illustrative rate: USD × 114.24 + a paisa marker. */
type Case = {
  id: string;
  label: string;
  icon: ComponentType<{ size?: number }>;
  title: string;
  line: string;
  points: string[];
  mock: { site: string; kind: string; item: string; sub: string; usd: string; bdt: string; wallet: Wallet; done: string; event: string };
};

const CASES: Case[] = [
  {
    id: 'saas',
    label: 'SaaS & apps',
    icon: Layers,
    title: 'Sell your software to Bangladesh, priced in USD',
    line: 'Keep one USD price list. Users pay from bKash, Nagad or Rocket, and your webhook unlocks the plan.',
    points: ['One payment per invoice or renewal', 'Webhook activates the plan', 'Safe retries on your invoice id'],
    mock: { site: 'app.yoursaas.com/billing', kind: 'Upgrade', item: 'Pro plan · monthly', sub: '5 seats', usd: '$25.00', bdt: '2,856.47', wallet: 'bKash', done: 'Plan activated', event: 'payment.succeeded' },
  },
  {
    id: 'ecommerce',
    label: 'E-commerce',
    icon: ShoppingBag,
    title: 'Checkout that Bangladeshi shoppers already know',
    line: 'Send shoppers to a hosted checkout with the exact taka amount. They’re redirected back when it’s paid.',
    points: ['Hosted checkout link', 'Auto-confirmed on the exact amount', 'Redirect back to your store'],
    mock: { site: 'shop.example/checkout', kind: 'Order #10434', item: 'Leather backpack + strap', sub: '2 items · ships from abroad', usd: '$54.38', bdt: '6,213.10', wallet: 'Rocket', done: 'Order confirmed', event: 'payment.succeeded' },
  },
  {
    id: 'education',
    label: 'Online courses',
    icon: GraduationCap,
    title: 'Enrol students in seconds, not days',
    line: 'Students pay course fees from their own wallet. You see USD in your balance as soon as it confirms.',
    points: ['No international card needed', 'Credited in seconds', 'Every payment in the dashboard'],
    mock: { site: 'learn.example/enrol', kind: 'Enrolment', item: 'Data analytics course', sub: '8 weeks · live sessions', usd: '$50.00', bdt: '5,712.83', wallet: 'Nagad', done: 'Student enrolled', event: 'payment.succeeded' },
  },
  {
    id: 'services',
    label: 'Agencies & services',
    icon: Briefcase,
    title: 'Get paid by Bangladeshi clients without the wire',
    line: 'Send a checkout link with each invoice. Settle the USD as USDT or to a bank when it suits you.',
    points: ['A link per invoice', 'USDT or BDT settlement', 'Signed webhooks for your books'],
    mock: { site: 'studio.example/invoices', kind: 'Invoice INV-2041', item: 'Website redesign', sub: 'Milestone 2 of 3', usd: '$150.00', bdt: '17,136.29', wallet: 'bKash', done: 'Invoice paid', event: 'payment.succeeded' },
  },
];

function Mock({ m }: { m: Case['mock'] }) {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="panel overflow-hidden">
        <div className="flex items-center gap-2 border-b border-line bg-mist px-4 py-2.5">
          <span className="flex gap-1.5" aria-hidden="true">
            <i className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
            <i className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
            <i className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
          </span>
          <span className="mx-auto truncate font-mono text-[11px] text-slate-500">{m.site}</span>
        </div>
        <div className="p-5">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">{m.kind}</div>
          <div className="mt-2 flex items-start justify-between gap-4">
            <div>
              <div className="font-semibold text-ink">{m.item}</div>
              <div className="text-xs text-slate-500">{m.sub}</div>
            </div>
            <div className="font-display text-xl font-extrabold text-ink">{m.usd}</div>
          </div>
          <div className="mt-4 rounded-xl border border-line bg-mist p-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="flex items-center gap-1.5 font-semibold text-slate-600">
                <i className="h-2 w-2 rounded-full" style={{ background: WALLET_COLOR[m.wallet] }} /> Pay with {m.wallet}
              </span>
              <span>exact amount</span>
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-ink">
              ৳{m.bdt.slice(0, -2)}
              <span className="text-primary">{m.bdt.slice(-2)}</span>
            </div>
          </div>
          <motion.div
            initial={{ backgroundColor: '#f4f9f5' }}
            animate={{ backgroundColor: '#16a34a' }}
            transition={{ delay: 0.9, duration: 0.4 }}
            className="mt-4 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold"
          >
            <motion.span initial={{ color: '#64748b' }} animate={{ color: '#ffffff' }} transition={{ delay: 0.9 }} className="flex items-center gap-2">
              <Check size={16} /> {m.done}
            </motion.span>
          </motion.div>
        </div>
      </div>
      {/* toasts */}
      <motion.div
        initial={{ opacity: 0, x: 16, y: 6 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ delay: 1.2, duration: 0.45 }}
        className="absolute -right-3 -top-4 rounded-xl border border-line bg-white px-3 py-2 shadow-lg sm:-right-8"
      >
        <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
          <span className="live-dot" /> USD balance
        </div>
        <div className="font-display text-sm font-extrabold text-primary-dark">credited</div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, x: -16, y: -6 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ delay: 1.5, duration: 0.45 }}
        className="absolute -bottom-5 -left-3 flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 shadow-lg sm:-left-8"
      >
        <span className="font-mono text-[11px] font-semibold text-ink">{m.event}</span>
        <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700">200</span>
      </motion.div>
    </div>
  );
}

export default function Industries() {
  const [active, setActive] = useState(CASES[0].id);
  const c = CASES.find((x) => x.id === active) ?? CASES[0];
  return (
    <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
      <div>
        <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Industries">
          {CASES.map(({ id, label, icon: Icon }) => {
            const on = id === active;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={on}
                onClick={() => setActive(id)}
                className={`flex items-center gap-3 rounded-2xl border p-3 text-left text-sm font-semibold transition-all ${
                  on ? 'border-primary/40 bg-primary-soft text-ink shadow-sm' : 'border-line bg-white text-slate-600 hover:border-primary/30'
                }`}
              >
                <span className={on ? 'icon-tile-sm' : 'grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mist text-slate-500'}>
                  <Icon size={17} />
                </span>
                {label}
              </button>
            );
          })}
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28 }}
            className="mt-8"
          >
            <h3 className="text-2xl leading-tight md:text-3xl">{c.title}</h3>
            <p className="mt-3 leading-relaxed text-slate-600">{c.line}</p>
            <ul className="mt-5 space-y-2.5">
              {c.points.map((p) => (
                <li key={p} className="flex items-center gap-2.5 text-sm text-slate-700">
                  <span className="tick">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="art-frame relative px-6 py-12 sm:px-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={c.id}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.3 }}
          >
            <Mock m={c.mock} />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
