import { motion, useReducedMotion } from 'framer-motion';
import { KeyRound, Shield, FlaskConical, LayoutDashboard } from 'lucide-react';


const STEPS = [
  { t: 'Apply', d: 'A short form — business, what you sell, expected volume.' },
  { t: 'We verify', d: 'KYB review, then we set your spread and terms.' },
  { t: 'Go live', d: 'Keys issued. Sandbox from day one, production when you’re ready.' },
];

/* Illustrated vertical timeline of the onboarding flow. */
export function ApplySteps() {
  const reduce = useReducedMotion();
  return (
    <div className="relative">
      <div className="absolute left-[15px] top-3 bottom-3 w-px bg-slate-200" aria-hidden="true" />
      <div className="space-y-6">
        {STEPS.map((s, i) => (
          <motion.div
            key={s.t}
            className="relative flex gap-4"
            initial={reduce ? false : { opacity: 0, x: -8 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1, duration: 0.4 }}
          >
            <span
              className="icon-tile-sm relative z-10 !h-8 !w-8 !rounded-full text-xs font-black"
            >
              {i + 1}
            </span>
            <div>
              <div className="text-sm font-bold text-ink">{s.t}</div>
              <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{s.d}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

const GRANTS = [
  { icon: KeyRound, t: 'API key', d: 'Bearer token for /api/v1' },
  { icon: Shield, t: 'Webhook secret', d: 'To verify every callback' },
  { icon: FlaskConical, t: 'Sandbox', d: 'Mock rails, no real money' },
  { icon: LayoutDashboard, t: 'Dashboard', d: 'Payments, balance, keys' },
];

/* What lands in your account on approval. */
export function OnApproval() {
  const reduce = useReducedMotion();
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <div className="text-xs font-bold uppercase tracking-widest text-slate-500">On approval</div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {GRANTS.map((g, i) => (
          <motion.div
            key={g.t}
            className="rounded-xl bg-mist p-3"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.06, duration: 0.35 }}
          >
            <span className="icon-tile-sm"><g.icon size={16} /></span>
            <div className="mt-1.5 text-xs font-bold text-ink">{g.t}</div>
            <div className="text-[11px] text-slate-500">{g.d}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
