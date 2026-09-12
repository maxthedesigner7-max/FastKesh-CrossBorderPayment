import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Section, Reveal, Stagger, Item } from './site';
import { RailsArt, SettlementArt } from './illustrations';

const BLUE = '#0fa968';
const SOFT = '#c9d8ff';
const OK = '#16a34a';

/* ── small 2-tone feature glyphs (48×48) ─────────────────── */
type GlyphProps = { className?: string };

const Checkout = ({ className }: GlyphProps) => (
  <svg viewBox="0 0 48 48" className={className}>
    <rect x="14" y="6" width="20" height="36" rx="5" fill={SOFT} />
    <rect x="17" y="10" width="14" height="24" rx="2" fill="#fff" />
    <path d="M21 22l3 3 6-7" stroke={BLUE} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="24" cy="38" r="1.6" fill={BLUE} />
  </svg>
);
const Api = ({ className }: GlyphProps) => (
  <svg viewBox="0 0 48 48" className={className}>
    <rect x="6" y="12" width="36" height="24" rx="5" fill={SOFT} />
    <path d="M18 20l-5 4 5 4M30 20l5 4-5 4M26 18l-4 12" stroke={BLUE} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Confirm = ({ className }: GlyphProps) => (
  <svg viewBox="0 0 48 48" className={className}>
    <circle cx="24" cy="24" r="16" fill={SOFT} />
    <path d="M9 24h8M31 24h8" stroke={BLUE} strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="24" cy="24" r="6" fill="#fff" stroke={BLUE} strokeWidth="2.4" />
  </svg>
);
const Payout = ({ className }: GlyphProps) => (
  <svg viewBox="0 0 48 48" className={className}>
    <rect x="8" y="16" width="26" height="18" rx="4" fill={SOFT} />
    <circle cx="21" cy="25" r="5" fill="#fff" stroke={BLUE} strokeWidth="2.2" />
    <path d="M36 25h6m-3-3l3 3-3 3" stroke={OK} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Hook = ({ className }: GlyphProps) => (
  <svg viewBox="0 0 48 48" className={className}>
    <circle cx="18" cy="24" r="14" fill={SOFT} />
    <path d="M18 16a8 8 0 010 16M18 20a4 4 0 010 8" stroke={BLUE} strokeWidth="2.4" fill="none" strokeLinecap="round" />
    <path d="M30 32l8 4-2-8" stroke={BLUE} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Board = ({ className }: GlyphProps) => (
  <svg viewBox="0 0 48 48" className={className}>
    <rect x="8" y="8" width="14" height="14" rx="3" fill={BLUE} />
    <rect x="26" y="8" width="14" height="14" rx="3" fill={SOFT} />
    <rect x="8" y="26" width="14" height="14" rx="3" fill={SOFT} />
    <rect x="26" y="26" width="14" height="14" rx="3" fill={SOFT} />
  </svg>
);

const FEATURES = [
  { Glyph: Checkout, title: 'Hosted checkout', body: 'Send a link. The page shows the exact taka amount and confirms itself the moment the customer pays.', meta: 'redirect · en / bn · auto-confirm' },
  { Glyph: Api, title: 'One REST API', body: 'Create a payment, read its state, list events, request a settlement. Idempotent on your own reference id.', meta: 'POST /api/v1/payments' },
  { Glyph: Confirm, title: 'Automatic confirmation', body: 'Every payment gets a unique paisa marker, so an incoming mobile-money payment matches exactly one order on the amount alone.', meta: 'deterministic · idempotent' },
  { Glyph: Payout, title: 'USD balance & settlement', body: 'Your balance is USD. Withdraw as USDT on TRON to an address you control, or to a Bangladeshi bank in taka.', meta: 'payout.completed webhook' },
  { Glyph: Hook, title: 'Signed webhooks + events feed', body: 'HMAC-signed webhooks on every state change, with a polling feed so a missed delivery never needs support.', meta: 'X-FastKesh-Signature' },
  { Glyph: Board, title: 'Merchant dashboard', body: 'Every payment, your balance, withdrawals and disputes — plus API keys, the IP allow-list, and webhook logs.', meta: 'payments · balances · keys' },
];

export function FeatureGrid() {
  return (
    <Section eyebrow="What you get" title="Everything to take a payment and get the money out">
      {/* Ruled, not boxed: each entry hangs off a hairline that picks up the
          accent on hover. No index numbers — these are a set, not a sequence. */}
      <Stagger className="grid gap-x-12 md:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <Item key={f.title}>
            <div className="group h-full border-t-2 border-ink/10 pt-5 pb-9 transition-colors duration-300 hover:border-primary">
              <div className="flex items-center gap-3">
                <f.Glyph className="h-7 w-7" />
                <h3 className="font-display text-lg font-extrabold tracking-tight text-ink">
                  {f.title}
                </h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{f.body}</p>
              <p className="mt-4 font-mono text-[11px] text-slate-400">{f.meta}</p>
            </div>
          </Item>
        ))}
      </Stagger>
    </Section>
  );
}

/* ── Confirmation ─────────────────────────────────────────── */

const RAILS = [
  { t: 'Official mobile money', d: 'The customer pays through the bKash, Nagad or Rocket gateway; the provider callback settles the payment.', tag: 'default' },
  { t: 'Agent SMS forwarder', d: 'The customer sends to an agent wallet; the "you received Tk X" SMS is forwarded and matched on the exact amount.', tag: 'no merchant account' },
  { t: 'Customer confirmation', d: '"I’ve paid" moves the payment to pending and asks the matcher — a real sighting still has to confirm it.', tag: 'never on its own' },
];

const PIPE = ['Payment created', 'Sighting recorded', 'Matched on amount', 'payment.succeeded'];

function Pipeline() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(reduce ? PIPE.length - 1 : 0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((v) => (v + 1) % (PIPE.length + 1)), 1100);
    return () => clearInterval(t);
  }, [reduce]);
  return (
    <div className="card">
      <div className="text-xs font-bold uppercase tracking-widest text-slate-400">The reconcile loop</div>
      <div className="mt-4 space-y-3">
        {PIPE.map((label, idx) => {
          const done = idx < i;
          const live = idx === i;
          return (
            <div key={label} className="flex items-center gap-3">
              <motion.span
                className="grid h-6 w-6 place-items-center rounded-full text-[11px] font-black"
                animate={{
                  backgroundColor: done || live ? BLUE : '#e7f6ee',
                  color: done || live ? '#fff' : BLUE,
                  scale: live ? 1.12 : 1,
                }}
                transition={{ duration: 0.3 }}
              >
                {done ? '✓' : idx + 1}
              </motion.span>
              <span className={`text-sm ${live ? 'font-semibold text-ink' : 'text-slate-500'}`}>
                {label}
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-slate-500">
        The customer is never hard-blocked while this runs. No sighting in 30&nbsp;minutes → the
        payment expires with a <span className="font-semibold text-red-600">payment.failed</span> webhook.
      </p>
    </div>
  );
}

export function ConfirmSection() {
  return (
    <Section
      className="band"
      eyebrow="Confirmation"
      title="A payment confirms itself"
      lede="The hard part of instant payments is knowing, fast and reliably, that the money arrived. FastKesh reconciles evidence from three rails against every open payment."
    >
      <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
        <Reveal>
          <RailsArt />
        </Reveal>
        <div className="space-y-5">
          <Stagger className="grid gap-3">
            {RAILS.map((r) => (
              <Item key={r.t}>
                <div className="card card-lift">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-bold text-ink">{r.t}</div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-500">
                      {r.tag}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{r.d}</p>
                </div>
              </Item>
            ))}
          </Stagger>
          <Reveal>
            <Pipeline />
          </Reveal>
        </div>
      </div>
    </Section>
  );
}

/* ── Settlement ───────────────────────────────────────────── */

function StepChips({ steps }: { steps: string[] }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(reduce ? steps.length - 1 : 0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((v) => (v + 1) % (steps.length + 1)), 900);
    return () => clearInterval(t);
  }, [reduce, steps.length]);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      {steps.map((s, idx) => (
        <motion.span
          key={s}
          className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
          animate={{
            backgroundColor: idx <= i ? '#e7f6ee' : '#f1f5f9',
            color: idx <= i ? BLUE : '#94a3b8',
          }}
          transition={{ duration: 0.25 }}
        >
          {s}
        </motion.span>
      ))}
    </div>
  );
}

export function SettleSection() {
  return (
    <Section eyebrow="Settlement" title="Your money, out">
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
        <Reveal>
          <SettlementArt />
        </Reveal>
        <Stagger className="grid gap-4">
          <Item>
            <div className="card card-lift">
              <div className="text-base font-bold text-ink">USDT on TRON (TRC-20)</div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Set an address you control and request a settlement. Small amounts auto-approve; you
                get a <span className="font-semibold text-slate-700">payout.completed</span> webhook when it confirms.
              </p>
              <StepChips steps={['Request', 'Approve', 'Broadcast', 'Confirmed']} />
            </div>
          </Item>
          <Item>
            <div className="card card-lift">
              <div className="text-base font-bold text-ink">Bangladeshi bank, in taka</div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Withdraw to a local bank account from the dashboard. An agent delivers the funds and
                the withdrawal is marked complete.
              </p>
              <StepChips steps={['Request', 'Approve', 'Agent pays', 'Complete']} />
            </div>
          </Item>
        </Stagger>
      </div>
    </Section>
  );
}
