import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, KeyRound, LayoutGrid, ShieldAlert, Wallet, Webhook } from 'lucide-react';
import { fmtBdt, fmtUsd, useFeed, WALLET_COLOR } from './feed';
import type { Stage } from './feed';

const NAV = [
  { icon: LayoutGrid, t: 'Payments', on: true },
  { icon: Wallet, t: 'Balance' },
  { icon: ArrowUpRight, t: 'Settlements' },
  { icon: ShieldAlert, t: 'Disputes' },
  { icon: KeyRound, t: 'API keys' },
  { icon: Webhook, t: 'Webhooks' },
];

const STAGE: Record<Stage, { t: string; cls: string }> = {
  ASSIGNED: { t: 'Awaiting payment', cls: 'border-amber-500/30 bg-amber-500/10 text-amber-700' },
  PENDING_MATCH: { t: 'Confirming', cls: 'border-sky-500/25 bg-sky-500/10 text-sky-700' },
  COMPLETED: { t: 'Credited', cls: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700' },
};

/* The taka amount with its paisa marker picked out. */
function Taka({ v }: { v: number }) {
  const s = fmtBdt(v);
  const dot = s.lastIndexOf('.');
  return (
    <span className="font-mono tabular-nums text-slate-700">
      {s.slice(0, dot + 1)}
      <span className="text-primary-dark">{s.slice(dot + 1)}</span>
    </span>
  );
}

export default function HeroDashboard() {
  const { ref, rows, balance, lastCredit, count, tick } = useFeed<HTMLDivElement>(2400, 5);
  return (
    <div
      ref={ref}
      className="panel overflow-hidden text-left"
      role="img"
      aria-label="A sample FastKesh merchant dashboard: the USD balance rises as bKash, Nagad and Rocket payments are confirmed and credited."
    >
      {/* window chrome */}
      <div className="flex items-center gap-3 border-b border-line bg-mist px-4 py-3">
        <span className="flex gap-1.5" aria-hidden="true">
          <i className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
          <i className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
          <i className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
        </span>
        <span className="mx-auto hidden rounded-md border border-line bg-mist px-3 py-1 font-mono text-[11px] text-slate-500 sm:block">
          merchant.fastkesh.com/payments
        </span>
        <span className="tag ml-auto sm:ml-0">Sample data</span>
      </div>

      <div className="grid md:grid-cols-[176px_1fr]">
        {/* sidebar */}
        <aside className="hidden border-r border-line p-3 md:block" aria-hidden="true">
          {NAV.map(({ icon: Icon, t, on }) => (
            <div
              key={t}
              className={`mb-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium ${
                on ? 'bg-primary/10 text-primary-dark' : 'text-slate-500'
              }`}
            >
              <Icon size={15} /> {t}
            </div>
          ))}
        </aside>

        <div className="min-w-0 p-4 sm:p-5">
          {/* KPIs */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-mist p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">USD balance</div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="font-display text-2xl font-extrabold tabular-nums text-ink">{fmtUsd(balance)}</span>
                <AnimatePresence mode="popLayout">
                  <motion.span
                    key={tick}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-xs font-bold text-emerald-600"
                  >
                    +{fmtUsd(lastCredit)}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>
            <div className="rounded-xl border border-line bg-mist p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Payments today</div>
              <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-ink">{count}</div>
            </div>
            <div className="rounded-xl border border-line bg-mist p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Net cost</div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="font-display text-2xl font-extrabold text-ink">0.2%</span>
                <span className="text-xs text-slate-500">$0.05 on $25</span>
              </div>
            </div>
          </div>

          {/* live feed */}
          <div className="mt-4 overflow-hidden rounded-xl border border-line">
            <div className="flex items-center justify-between border-b border-line bg-mist px-4 py-2.5">
              <span className="flex items-center gap-2 text-[12px] font-semibold text-slate-600">
                <span className="live-dot" /> Live payments
              </span>
              <span className="hidden text-[11px] text-slate-500 sm:block">matched on the exact taka amount</span>
            </div>
            <div className="relative">
              <AnimatePresence initial={false}>
                {rows.map((r) => (
                  <motion.div
                    key={r.key}
                    layout
                    initial={{ opacity: 0, y: -14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-line px-4 py-2.5 text-[13px] last:border-0 sm:grid-cols-[1.1fr_0.9fr_1fr_0.8fr_auto]"
                  >
                    <span className="font-mono text-slate-600">{r.order}</span>
                    <span className="hidden items-center gap-2 text-slate-600 sm:flex">
                      <i className="h-2 w-2 rounded-full" style={{ background: WALLET_COLOR[r.wallet] }} />
                      {r.wallet}
                    </span>
                    <span className="hidden sm:block">
                      <Taka v={r.bdt} />
                    </span>
                    <span
                      className={`hidden font-mono tabular-nums sm:block ${
                        r.stage === 'COMPLETED' ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    >
                      {r.stage === 'COMPLETED' ? `+${fmtUsd(r.credited)}` : fmtUsd(r.usd)}
                    </span>
                    <span
                      className={`justify-self-end rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STAGE[r.stage].cls}`}
                    >
                      {STAGE[r.stage].t}
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
