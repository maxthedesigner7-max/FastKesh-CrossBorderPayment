import { motion, useReducedMotion } from 'framer-motion';
import { Smartphone, Users, Wallet } from 'lucide-react';

const NODES = [
  { icon: Smartphone, title: 'Customer pays', detail: 'The exact taka amount, from their bKash, Nagad or Rocket app.' },
  { icon: Users, title: 'Agent absorbs it', detail: 'A local agent holding pre-funded USD float takes the payment.' },
  { icon: Wallet, title: 'You hold USD', detail: 'The ledger moves USD from the agent to you in one transaction.' },
];

export default function FlowDiagram() {
  const reduce = useReducedMotion();
  return (
    <div className="card-soft">
      <div className="relative grid gap-3 md:grid-cols-3">
        {/* animated connector rail (desktop) */}
        <div className="pointer-events-none absolute inset-x-[16%] top-9 hidden h-0.5 md:block">
          <div className="h-full w-full rounded bg-slate-200" />
          {!reduce && (
            <motion.div
              className="absolute -top-[3px] h-2 w-2 rounded-full bg-primary"
              initial={{ left: '0%' }}
              animate={{ left: ['0%', '100%'] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.4 }}
            />
          )}
        </div>

        {NODES.map((n, i) => (
          <motion.div
            key={n.title}
            className="relative rounded-xl border border-slate-200 bg-white p-4"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.12, duration: 0.45 }}
          >
            <span className="icon-tile h-9 w-9">
              <n.icon size={16} />
            </span>
            <div className="mt-3 text-sm font-bold text-slate-900">{n.title}</div>
            <div className="mt-1 text-xs text-slate-500 leading-relaxed">{n.detail}</div>
          </motion.div>
        ))}
      </div>
      <p className="mt-4 text-xs text-slate-500">
        Nothing crosses a border in real time — the money is pre-positioned on both sides, and only a
        ledger entry moves. A <span className="font-semibold text-slate-700">payment.succeeded</span>{' '}
        webhook confirms it.
      </p>
    </div>
  );
}
