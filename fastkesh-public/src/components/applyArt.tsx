import { motion, useReducedMotion } from 'framer-motion';
import { ArtDefs } from './illustrations';
import { KeyRound, Shield, FlaskConical, LayoutDashboard } from 'lucide-react';

const BLUE = '#0fa968';
const INK = '#0c0d0e';
const SLATE = '#94a3b8';
const OK = '#0fa968';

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
              className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-black"
              style={{ background: i === STEPS.length - 1 ? OK : BLUE, color: '#fff' }}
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
    <div className="rounded-2xl border border-ink/10 bg-white p-5">
      <div className="text-xs font-bold uppercase tracking-widest text-slate-400">On approval</div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {GRANTS.map((g, i) => (
          <motion.div
            key={g.t}
            className="rounded-xl band p-3"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.06, duration: 0.35 }}
          >
            <g.icon size={16} color={BLUE} />
            <div className="mt-1.5 text-xs font-bold text-ink">{g.t}</div>
            <div className="text-[11px] text-slate-500">{g.d}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* Decorative header mark for the form panel. */
export function FormMark() {
  return (
    <svg viewBox="0 0 60 24" className="h-6 w-16" aria-hidden="true">
      <ArtDefs />
      <rect x="0" y="4" width="34" height="6" rx="3" fill={BLUE} />
      <rect x="0" y="14" width="22" height="6" rx="3" fill={SLATE} opacity="0.5" />
      <circle cx="48" cy="12" r="9" fill="none" stroke={OK} strokeWidth="3" />
      <path d="M44 12l3 3 6-7" stroke={OK} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <text x="0" y="0" fill={INK} />
    </svg>
  );
}
