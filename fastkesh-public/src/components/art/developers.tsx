import { motion } from 'framer-motion';
import { C } from './palette';
import { useStory } from './story';
import { Caption, Card, Chip, Cross, Mover, Show, Stage, Tick, Txt, Wire } from './kit';

/* Developers page illustrations. */

/* ── Hero ─────────────────────────────────────────────────────────────────
   "One REST integration. Signed webhooks. A sandbox from day one." —
   "…clean endpoints, an idempotent create call, and a polling feed for
   anything a webhook misses." */
const DEV_STEPS = [
  'A sandbox from day one',
  'One REST call creates a payment',
  'The create call is idempotent',
  'Signed webhooks, verified on arrival',
  'A polling feed for anything a webhook misses',
] as const;

export function DevHeroArt() {
  const { ref, phase } = useStory([2000, 2400, 2400, 2400, 3400]);
  const line = (y: number, text: string, color = '#e2e8f0') => (
    <Txt x={28} y={y} s={9} w={500} c={color} mono>{text}</Txt>
  );
  return (
    <Stage svgRef={ref} w={500} h={340} maxW={520} label="Developer flow: sandbox mode from day one; one REST call creates a payment; repeating it returns the same payment; webhooks arrive signed and are verified; a webhook that was missed is recovered from the polling events feed.">
      {/* sandbox */}
      <rect x={14} y={14} width={50} height={26} rx={13} fill={C.amber} />
      <circle cx={51} cy={27} r={10} fill="#fff" />
      <Txt x={74} y={31.5} s={10} w={800} c={C.amber}>Sandbox</Txt>
      <Txt x={136} y={31.5} s={9} w={600} c={C.muted}>mock rails · no real money</Txt>
      <Chip x={348} y={16} w={138} h={22} tone="slate" s={8.5} mono>sk_test_4Fh…</Chip>

      {/* terminal */}
      <rect x={14} y={52} width={300} height={214} rx={12} fill={C.term} />
      {['#ff5f56', '#ffbd2e', '#27c93f'].map((c, i) => <circle key={c} cx={30 + i * 12} cy={66} r={3.5} fill={c} />)}
      <Show on={phase >= 1}>
        {line(92, '$ curl -X POST /api/v1/payments \\', '#a3e635')}
        {line(106, "   -d '{\"externalId\":\"order-10432\",")}
        {line(120, "        \"amount\":25.00}'")}
        {line(138, '← 201 {"paymentId":"pay_7Hx2"}', '#86efac')}
      </Show>
      <Show on={phase >= 2}>
        {line(162, '$ curl … (the same request)', '#a3e635')}
        {line(178, '← 200 {"paymentId":"pay_7Hx2"}', '#86efac')}
        <Chip x={196} y={166} w={108} h={16} tone="ok" s={7.5}>same payment</Chip>
      </Show>
      <Show on={phase >= 4}>
        {line(206, '$ curl /payments/events?since=10:00', '#a3e635')}
        {line(222, '← [ payment.succeeded … ]', '#86efac')}
        <Chip x={196} y={228} w={108} h={16} tone="blue" s={7.5}>missed one, found</Chip>
      </Show>

      {/* your webhook endpoint */}
      <Card x={326} y={52} w={160} h={214} r={14} />
      <Txt x={340} y={74} s={9.5} w={800}>Your webhook</Txt>
      <Txt x={340} y={88} s={8} w={600} c={C.muted}>POST, HMAC-signed</Txt>
      <Show on={phase >= 3}>
        <rect x={336} y={100} width={140} height={46} rx={9} fill={C.okSoft} stroke="#bbe5c8" />
        <Txt x={346} y={118} s={8.5} w={700} mono>payment.pending</Txt>
        <Txt x={346} y={134} s={8} w={600} c={C.ok}>signature verified · 200</Txt>
      </Show>
      <Show on={phase >= 4}>
        <rect x={336} y={154} width={140} height={46} rx={9} fill={C.redSoft} stroke="#fecaca" />
        <Txt x={346} y={172} s={8.5} w={700} mono>payment.succeeded</Txt>
        <Txt x={346} y={188} s={8} w={600} c={C.red}>endpoint was down · missed</Txt>
        <Tick x={466} y={170} r={7} on={phase >= 4} />
      </Show>
      {phase === 3 && <Mover path={[[314, 120], [336, 122]]} dur={0.6}><circle r={4} fill={C.blue} /></Mover>}

      <Caption x={14} y={292} w={472} steps={DEV_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Lifecycle ────────────────────────────────────────────────────────────
   "The states a payment moves through" — watched with webhooks
   (payment.pending / payment.succeeded / payment.failed) or by polling
   GET /api/v1/payments/{id}. */
const LIFE_STEPS = [
  'INIT — the payment is created',
  'ASSIGNED — an agent is reserved',
  'PENDING_MATCH — payment.pending',
  'COMPLETED — payment.succeeded',
  'Or, after 30 minutes unmatched: EXPIRED — payment.failed',
] as const;

const STATES = [
  { x: 52, s: 'INIT' },
  { x: 172, s: 'ASSIGNED' },
  { x: 292, s: 'PENDING_MATCH' },
  { x: 418, s: 'COMPLETED' },
] as const;

export function PaymentStatesArt() {
  const { ref, phase } = useStory([1800, 1800, 2200, 2600, 3200]);
  const expired = phase === 4;
  const at = expired ? 2 : phase;
  const current = expired ? 'EXPIRED' : STATES[phase].s;
  return (
    <Stage svgRef={ref} w={480} h={290} maxW={620} label="A payment moves INIT → ASSIGNED → PENDING_MATCH (payment.pending webhook) → COMPLETED (payment.succeeded), or to EXPIRED after 30 minutes unmatched (payment.failed). You can also poll GET /api/v1/payments/{id}.">
      <path d="M52 60 H418" stroke={C.line} strokeWidth={2.5} />
      <motion.path d="M52 60 H418" stroke={C.blue} strokeWidth={2.5} initial={false}
        animate={{ pathLength: Math.min(at, 3) / 3 }} transition={{ duration: phase === 0 ? 0 : 0.6 }} />
      {STATES.map((s, i) => (
        <g key={s.s}>
          {i === 3 ? (
            <Tick x={s.x} y={60} r={15} on={phase === 3} />
          ) : (
            <motion.circle cx={s.x} cy={60} r={12} strokeWidth={2} stroke={C.blue} initial={false}
              animate={{ fill: at >= i ? C.blue : C.card }} />
          )}
          <Txt x={s.x} y={96} s={8.5} w={800} a="middle" mono c={at >= i && !(expired && i === 3) ? C.ink : C.faint}>{s.s}</Txt>
        </g>
      ))}
      {/* webhooks fired at each transition */}
      <Show on={at >= 2}><Chip x={238} y={108} w={108} h={20} tone="amber" s={8} mono>payment.pending</Chip></Show>
      <Show on={phase === 3}><Chip x={356} y={108} w={120} h={20} tone="ok" s={8} mono>payment.succeeded</Chip></Show>

      {/* the expiry branch */}
      <Wire d="M292 130 C 292 146, 240 150, 210 150" on={expired} color={C.red} dash="4 4" arrow="red" />
      <motion.g initial={false} animate={{ opacity: expired ? 1 : 0.35 }}>
        <rect x={110} y={136} width={96} height={28} rx={9} fill={C.card} stroke="#fca5a5" />
        <Txt x={158} y={154} s={9} w={800} c={C.red} a="middle" mono>EXPIRED</Txt>
      </motion.g>
      <Show on={expired}>
        <Chip x={110} y={172} w={96} h={20} tone="red" s={8} mono>payment.failed</Chip>
        <Txt x={300} y={156} s={8.5} w={600} c={C.muted}>30 minutes, no matching payment</Txt>
      </Show>

      {/* or poll */}
      <rect x={16} y={206} width={448} height={30} rx={9} fill={C.term} />
      <Txt x={30} y={225} s={9} w={500} c="#a3e635" mono>GET /api/v1/payments/pay_7Hx2</Txt>
      <Txt x={250} y={225} s={9} w={500} c="#cbd5e1" mono>→ "state":</Txt>
      <motion.text key={current} x={330} y={225} fontSize={9} fontWeight={700} fill={expired ? '#fca5a5' : '#86efac'}
        fontFamily="ui-monospace, monospace" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        "{current}"
      </motion.text>

      <Caption x={16} y={248} w={448} steps={LIFE_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Delivery ─────────────────────────────────────────────────────────────
   "FastKesh POSTs a signed JSON body on every state change and expects a
   quick 2xx. Anything else retries with backoff — roughly 1m, 5m, 15m, 1h.
   If every attempt fails, the events feed lets you reconcile the exact set of
   changes you missed." */
const RETRY_STEPS = [
  'A signed POST — a quick 2xx is expected',
  'Anything else retries: 1m, then 5m…',
  '…15m, then 1h',
  'Every attempt failed? The events feed has it',
] as const;

const ATTEMPTS = [
  { x: 52, t: 'now', code: '500', at: 0 },
  { x: 132, t: '+1m', code: '502', at: 1 },
  { x: 212, t: '+5m', code: 'timeout', at: 1 },
  { x: 292, t: '+15m', code: '500', at: 2 },
  { x: 372, t: '+1h', code: '503', at: 2 },
] as const;

export function WebhookRetryArt() {
  const { ref, phase } = useStory([2000, 2400, 2400, 3400]);
  return (
    <Stage svgRef={ref} w={480} h={260} label="A webhook is POSTed signed and should get a quick 2xx; any other answer is retried with backoff at roughly 1 minute, 5 minutes, 15 minutes and 1 hour; if every attempt fails, the events feed returns the change you missed.">
      <rect x={14} y={16} width={130} height={44} rx={10} fill={C.blueSoft} stroke={C.blue} />
      <Txt x={28} y={34} s={9.5} w={800} c={C.blue}>POST · signed</Txt>
      <Txt x={28} y={50} s={8.5} w={600} c={C.muted} mono>payment.succeeded</Txt>
      <Txt x={466} y={42} s={9} w={700} c={C.muted} a="end">expects a quick 2xx</Txt>

      <path d="M52 112 H440" stroke={C.line} strokeWidth={2} />
      {ATTEMPTS.map((a) => {
        const done = phase >= a.at;
        return (
          <g key={a.t}>
            <motion.g initial={false} animate={{ opacity: done ? 1 : 0.25 }}>
              <Cross x={a.x} y={112} r={10} on={done} />
              {!done && <circle cx={a.x} cy={112} r={10} fill={C.card} stroke={C.line} strokeWidth={1.5} />}
              <Txt x={a.x} y={144} s={9} w={700} a="middle">{a.t}</Txt>
              <Txt x={a.x} y={86} s={8.5} w={700} c={C.red} a="middle" mono>{a.code}</Txt>
            </motion.g>
          </g>
        );
      })}
      {phase === 1 && <Mover path={[[52, 112], [132, 112], [212, 112]]} dur={1.6}><circle r={4} fill={C.amber} /></Mover>}
      {phase === 2 && <Mover path={[[212, 112], [292, 112], [372, 112]]} dur={1.6}><circle r={4} fill={C.amber} /></Mover>}
      <Txt x={212} y={166} s={8.5} w={600} c={C.amber} a="middle">backoff</Txt>

      <Show on={phase === 3}>
        <Wire d="M382 112 H420" on color={C.blue} dash="3 4" arrow="blue" />
        <Card x={316} y={180} w={150} h={36} r={10} lift />
        <Txt x={330} y={202} s={8.5} w={700} mono>GET /payments/events</Txt>
        <Tick x={440} y={112} r={13} on />
        <Txt x={440} y={144} s={9} w={800} c={C.ok} a="middle">reconciled</Txt>
      </Show>

      <Caption x={14} y={226} w={452} steps={RETRY_STEPS} phase={phase} />
    </Stage>
  );
}
