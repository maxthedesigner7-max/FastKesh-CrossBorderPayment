import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const BLUE = '#0fa968';
const INK = '#0c0d0e';
const SLATE = '#94a3b8';
const LINE = '#e6e4de';
const WASH = '#e7f6ee';
const OK = '#0fa968';
const RED = '#dc2626';

/* ── Per-step mini illustrations (200×120) ─────────────────── */

function PayArt({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full">
      <rect x="70" y="10" width="60" height="100" rx="12" fill="#fff" stroke={LINE} strokeWidth="2" />
      <rect x="70" y="10" width="60" height="22" rx="12" fill={WASH} />
      <text x="100" y="52" fontSize="13" fontWeight="800" fill={INK} textAnchor="middle">৳2,856.47</text>
      <text x="100" y="66" fontSize="7" fill={SLATE} textAnchor="middle">pay exactly</text>
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={84 + i * 16} cy="86" r="4" fill={i === 0 ? BLUE : '#cbd5e1'} />
      ))}
      {active && (
        <motion.circle
          cx="84" cy="86" r={4} fill="none" stroke={BLUE} strokeWidth="2"
          initial={{ r: 4, opacity: 0.8 }}
          animate={{ r: [4, 13], opacity: [0.8, 0] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
        />
      )}
    </svg>
  );
}

function FloatArt({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full">
      <text x="24" y="34" fontSize="8" fontWeight="700" fill={SLATE}>USD float</text>
      <rect x="24" y="40" width="152" height="12" rx="6" fill={WASH} />
      <motion.rect
        x="24" y="40" width={130} height="12" rx="6" fill={BLUE}
        initial={{ width: 130 }}
        animate={active ? { width: [130, 96, 96] } : { width: 130 }}
        transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 0.6 }}
      />
      <text x="24" y="80" fontSize="8" fontWeight="700" fill={SLATE}>Taka held</text>
      <rect x="24" y="86" width="152" height="12" rx="6" fill="#f1f5f9" />
      <motion.rect
        x="24" y="86" width={40} height="12" rx="6" fill="url(#hif-green)"
        initial={{ width: 40 }}
        animate={active ? { width: [40, 120, 120] } : { width: 40 }}
        transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 0.6 }}
      />
      <defs>
        <linearGradient id="hif-green" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0fa968" />
          <stop offset="1" stopColor="#3fd08e" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function BalanceArt({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full">
      <rect x="20" y="18" width="120" height="52" rx="10" fill="#fff" stroke={LINE} strokeWidth="2" />
      <text x="32" y="38" fontSize="7" fill={SLATE}>Your balance</text>
      <text x="32" y="58" fontSize="15" fontWeight="800" fill={INK}>$12,505</text>
      <path d="M150 44 l10 -12 l10 12" stroke={OK} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M160 32 v34" stroke={OK} strokeWidth="3" strokeLinecap="round" />
      <motion.g
        initial={{ x: -14, opacity: 0 }}
        animate={active ? { x: 0, opacity: 1 } : { x: -14, opacity: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <rect x="20" y="84" width="150" height="22" rx="7" fill={WASH} />
        <circle cx="34" cy="95" r="4" fill={OK} />
        <text x="46" y="99" fontSize="8" fontWeight="700" fill={INK}>payment.succeeded</text>
      </motion.g>
    </svg>
  );
}

const STEPS = [
  { n: 1, title: 'Customer pays', desc: 'The exact taka amount, from their bKash, Nagad or Rocket app.', Art: PayArt },
  { n: 2, title: 'Agent absorbs it', desc: 'A local agent holding pre-funded USD float takes the payment against it.', Art: FloatArt },
  { n: 3, title: 'The swap settles', desc: "The ledger moves USD from the agent to your balance in one transaction.", Art: BalanceArt },
];

const PAYLOAD = [
  { text: '৳2,856.47', tag: 'sent', color: INK },
  { text: 'held by the agent', tag: 'in float', color: BLUE },
  { text: '$24.95 credited', tag: '+ webhook', color: OK },
];

export default function HowItWorksFlow() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(reduce ? 2 : 0);

  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setStep((s) => (s + 1) % 3), 2400);
    return () => clearInterval(t);
  }, [reduce]);

  return (
    <div className="card-soft">
      <div className="relative">
        {/* connector rail with travelling coin (desktop) */}
        <div className="pointer-events-none absolute inset-x-[14%] top-[68px] hidden h-0.5 md:block">
          <div className="h-full w-full rounded bg-slate-200" />
          {!reduce && (
            <motion.div
              className="absolute -top-2 grid h-4 w-4 place-items-center rounded-full bg-primary text-white shadow-[0_0_0_4px_rgba(15,169,104,0.15)]"
              initial={false}
              animate={{ left: `${step * 50}%` }}
              transition={{ type: 'spring', stiffness: 90, damping: 16 }}
            >
              <span className="text-[8px] font-black">৳</span>
            </motion.div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => {
            const active = step === i;
            return (
              <motion.div
                key={s.n}
                className={`relative overflow-hidden rounded-xl border bg-white p-4 transition-all duration-500 ${
                  active
                    ? 'border-primary shadow-[0_18px_40px_-20px_rgba(15,169,104,0.35)]'
                    : 'border-ink/10'
                }`}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.45 }}
              >
                <motion.div
                  className="pointer-events-none absolute inset-x-0 top-0 h-0.5 origin-left bg-primary"
                  animate={{ scaleX: active ? 1 : 0 }}
                  transition={{ duration: 0.4 }}
                />
                <div className="flex items-center gap-2">
                  <span
                    className="grid h-6 w-6 place-items-center rounded-md text-[11px] font-black"
                    style={{
                      background: active ? BLUE : WASH,
                      color: active ? '#fff' : BLUE,
                    }}
                  >
                    {s.n}
                  </span>
                  <span className="text-sm font-bold text-ink">{s.title}</span>
                </div>
                <div className="mt-3 h-[104px] rounded-lg band p-2">
                  <s.Art active={active || !!reduce} />
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-500">{s.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* payload readout */}
      <div className="mt-5 flex items-center gap-3 rounded-lg bg-white px-4 py-3 ring-1 ring-slate-100">
        <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">What moves</span>
        <motion.span
          key={step}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="text-sm font-semibold"
          style={{ color: PAYLOAD[step].color, fontVariantNumeric: 'tabular-nums' }}
        >
          {PAYLOAD[step].text}{' '}
          <span className="text-slate-400" style={{ color: SLATE }}>
            · {PAYLOAD[step].tag}
          </span>
        </motion.span>
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Nothing crosses a border in real time — the money is pre-positioned on both sides, and only a
        ledger entry moves. If nothing confirms in 30&nbsp;minutes the payment expires with a{' '}
        <span className="font-semibold" style={{ color: RED }}>payment.failed</span> webhook.
      </p>
    </div>
  );
}
