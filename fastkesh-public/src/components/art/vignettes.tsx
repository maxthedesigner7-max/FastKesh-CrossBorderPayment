import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { C } from './palette';
import { useStory } from './story';
import { Card, Chip, Coin, Cross, Illustrative, Lock, Mover, Person, Show, Stage, Strike, Tick, Txt, Wire } from './kit';

/*
 * Card vignettes: a small scene at the top of a feature card that acts out
 * that card's one or two sentences, in a short loop while the card is on
 * screen. 260 × 96 each.
 */

function Vignette({ label, steps = [1500, 1500, 2600], render }: {
  label: string;
  steps?: readonly number[];
  render: (phase: number) => ReactNode;
}) {
  const { ref, phase } = useStory(steps, { amount: 0.5 });
  return (
    <Stage svgRef={ref} w={260} h={96} maxW={340} label={label}>
      {render(phase)}
    </Stage>
  );
}

const Amount = ({ x, y, s = 13, a = 'start' as const }: { x: number; y: number; s?: number; a?: 'start' | 'middle' | 'end' }) => (
  <Txt x={x} y={y} s={s} w={800} a={a}>৳2,856.<tspan fill={C.taka}>47</tspan></Txt>
);

/* ── Home · What you get ─────────────────────────────────────────────── */

/* "Send a link. The page shows the exact taka amount and confirms itself the moment the customer pays." */
export function HostedCheckoutVignette() {
  return (
    <Vignette
      label="You send a link; the checkout page shows the exact taka amount and confirms itself when the customer pays."
      render={(p) => (
        <>
          <Card x={8} y={34} w={100} h={28} r={14} lift={p === 0} />
          <path d="M22 48 a4 4 0 0 1 4 -4 h4 M34 48 a4 4 0 0 1 -4 4 h-4 M25 48 h6" stroke={C.blue} strokeWidth={1.6} fill="none" strokeLinecap="round" />
          <Txt x={42} y={51.5} s={9} w={700} c={C.blue} mono>pay/7Hx2</Txt>
          <Wire d="M110 48 H130" on={p >= 1} color={C.blue} arrow="blue" />
          {p === 1 && (
            <Mover path={[[110, 48], [132, 48]]} dur={0.6}>
              <circle r={3} fill={C.blue} />
            </Mover>
          )}
          <Card x={136} y={8} w={116} h={80} r={12} />
          <Txt x={148} y={26} s={8} w={600} c={C.muted}>Pay exactly</Txt>
          <Show on={p >= 1}><Amount x={148} y={46} s={14} /></Show>
          <motion.rect x={148} y={58} width={92} height={20} rx={7} initial={false} animate={{ fill: p >= 2 ? C.ok : C.blueSoft }} />
          <Txt x={194} y={71.5} s={8.5} w={800} c={p >= 2 ? '#fff' : C.blue} a="middle">{p >= 2 ? 'Confirmed ✓' : 'Waiting…'}</Txt>
        </>
      )}
    />
  );
}

const CALLS = [
  { m: 'POST', path: '/payments', res: '201 · ASSIGNED', tone: 'ok' as const },
  { m: 'GET', path: '/payments/{id}', res: '200 · COMPLETED', tone: 'ok' as const },
  { m: 'GET', path: '/payments/events', res: '200 · 3 changes', tone: 'blue' as const },
  { m: 'POST', path: '/settlements', res: '201 · APPROVED', tone: 'ok' as const },
];

/* "Create a payment, read its state, list events, request a settlement. Idempotent on your own reference id." */
export function RestApiVignette() {
  return (
    <Vignette
      label="One REST API: create a payment, read its state, list events, request a settlement."
      steps={[1300, 1300, 1300, 2000]}
      render={(p) => {
        const c = CALLS[p];
        return (
          <>
            <Card x={8} y={10} w={244} h={34} r={9} fill={C.term} stroke={C.term} shadow={false} />
            <motion.g key={`req-${p}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
              <Txt x={20} y={31} s={9.5} w={800} c={c.m === 'POST' ? '#a3e635' : '#86efac'} mono>{c.m}</Txt>
              <Txt x={56} y={31} s={9.5} w={500} c="#e2e8f0" mono>/api/v1{c.path}</Txt>
            </motion.g>
            <motion.g key={`res-${p}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.35 }}>
              <Chip x={8} y={54} w={124} h={22} tone={c.tone} s={9} mono>{c.res}</Chip>
            </motion.g>
            <Txt x={252} y={69} s={8.5} w={600} c={C.muted} a="end" mono>order-10432</Txt>
            {CALLS.map((_, i) => (
              <circle key={i} cx={210 + i * 12} cy={86} r={2.6} fill={i === p ? C.blue : C.line} />
            ))}
          </>
        );
      }}
    />
  );
}

const MARKERS = [
  ['৳1,142.', '58'],
  ['৳2,856.', '47'],
  ['৳6,213.', '10'],
] as const;

/* "Every payment gets a unique paisa marker, so an incoming payment matches exactly one order on the amount alone." */
export function AutoConfirmVignette() {
  return (
    <Vignette
      label="An incoming payment of Tk 2,856.47 matches exactly one open order, by its unique paisa marker."
      render={(p) => (
        <>
          <path d="M18 14 h76 a8 8 0 0 1 8 8 v22 a8 8 0 0 1 -8 8 h-64 l-9 7 l1 -7 a8 8 0 0 1 -12 -8 v-22 a8 8 0 0 1 8 -8 z" fill={C.takaSoft} stroke="#cfe9b8" />
          <Txt x={18} y={30} s={8} w={600} c={C.text}>received</Txt>
          <Txt x={18} y={45} s={11} w={800}>Tk 2,856.<tspan fill={C.taka}>47</tspan></Txt>
          {p === 1 && (
            <motion.rect x={118} width={134} height={20} rx={7} fill="none" stroke={C.blue} strokeWidth={1.5}
              initial={{ y: 10 }} animate={{ y: [10, 36, 62, 36] }} transition={{ duration: 1.4, times: [0, 0.33, 0.66, 1] }} />
          )}
          {MARKERS.map((m, i) => {
            const hit = i === 1 && p >= 2;
            return (
              <g key={m[0]}>
                <motion.rect x={118} y={10 + i * 26} width={134} height={20} rx={7} initial={false}
                  animate={{ fill: hit ? C.okSoft : C.card, stroke: hit ? '#86d19f' : C.line }} />
                <Txt x={128} y={24 + i * 26} s={9.5} w={700} mono>{m[0]}<tspan fill={C.taka}>{m[1]}</tspan></Txt>
                {i === 1 && <Tick x={240} y={20 + i * 26} r={6} on={hit} />}
              </g>
            );
          })}
          <Show on={p >= 2}>
            <Txt x={18} y={80} s={8.5} w={700} c={C.ok}>exactly one match</Txt>
          </Show>
        </>
      )}
    />
  );
}

/* "Your balance is USD. Withdraw as USDT on TRON to an address you control, or to a Bangladeshi bank in taka." */
export function BalanceSettleVignette() {
  return (
    <Vignette
      label="Your balance is in USD; withdraw it as USDT on TRON to your own address, or to a Bangladeshi bank in taka."
      render={(p) => (
        <>
          <Card x={8} y={24} w={88} h={48} r={11} />
          <Txt x={18} y={41} s={8} w={700} c={C.faint}>USD balance</Txt>
          <Txt x={18} y={60} s={12} w={800}>$12,504</Txt>
          <Wire d="M96 40 C 120 40, 120 24, 150 24" on={p >= 1} color={C.usdt} arrow="teal" />
          <Wire d="M96 56 C 120 56, 120 72, 150 72" on={p >= 2} color={C.taka} arrow="green" />
          <motion.g initial={false} animate={{ opacity: p >= 1 ? 1 : 0.45 }}>
            <Card x={154} y={8} w={98} h={34} r={10} />
            <Coin x={170} y={25} r={8} kind="usdt" />
            <Txt x={183} y={23} s={8.5} w={800}>USDT</Txt>
            <Txt x={183} y={34} s={7.5} w={500} c={C.muted}>your address</Txt>
          </motion.g>
          <motion.g initial={false} animate={{ opacity: p >= 2 ? 1 : 0.45 }}>
            <Card x={154} y={54} w={98} h={34} r={10} />
            <Coin x={170} y={71} r={8} kind="taka" />
            <Txt x={183} y={69} s={8.5} w={800}>BD bank</Txt>
            <Txt x={183} y={80} s={7.5} w={500} c={C.muted}>in taka</Txt>
          </motion.g>
          {p === 1 && <Mover path={[[96, 40], [124, 32], [154, 24]]} dur={0.9}><Coin r={6} kind="usd" /></Mover>}
          {p === 2 && <Mover path={[[96, 56], [124, 64], [154, 72]]} dur={0.9}><Coin r={6} kind="usd" /></Mover>}
        </>
      )}
    />
  );
}

/* "HMAC-signed webhooks on every state change, with a polling feed so a missed delivery never needs support." */
export function WebhooksVignette() {
  return (
    <Vignette
      label="Each state change is sent as an HMAC-signed webhook; if a delivery is missed, the polling events feed returns it."
      steps={[1600, 1500, 2600]}
      render={(p) => (
        <>
          {/* the signed envelope */}
          <rect x={10} y={14} width={58} height={40} rx={6} fill={C.card} stroke={C.blueMid} strokeWidth={1.5} />
          <path d="M10 18 L39 38 L68 18" fill="none" stroke={C.blueMid} strokeWidth={1.5} />
          <circle cx={62} cy={50} r={11} fill={C.blue} stroke="#fff" strokeWidth={1.5} />
          <path d="M57 50 l3.5 3.5 l6.5 -7" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          <Txt x={10} y={72} s={7.5} w={700} c={C.blue}>HMAC-signed</Txt>
          <Txt x={10} y={84} s={7} w={600} c={C.muted} mono>X-FastKesh-Signature</Txt>
          <Wire d="M72 42 H150" on color={p === 1 ? C.red : C.blue} dash={p === 1 ? '4 4' : undefined} arrow={p === 1 ? 'red' : 'blue'} />
          {p === 0 && <Mover path={[[72, 42], [150, 42]]} dur={0.8}><circle r={3.5} fill={C.blue} /></Mover>}
          <Card x={156} y={18} w={96} h={48} r={10} />
          <Txt x={166} y={36} s={8.5} w={700}>your server</Txt>
          <Show on={p === 0}><Tick x={238} y={33} r={7} /><Txt x={166} y={54} s={8} w={600} c={C.ok}>verified, 2xx</Txt></Show>
          <Show on={p === 1}><Cross x={238} y={33} r={7} /><Txt x={166} y={54} s={8} w={600} c={C.red}>missed</Txt></Show>
          <Show on={p === 2}>
            <Tick x={238} y={33} r={7} />
            <Txt x={166} y={54} s={8} w={600} c={C.blue}>via events feed</Txt>
            <Chip x={128} y={72} w={124} h={18} tone="blue" s={7.5} mono>GET /payments/events</Chip>
          </Show>
        </>
      )}
    />
  );
}

const TABS = ['Payments', 'Balance', 'API keys', 'Webhooks'] as const;

/* "Every payment, your balance, withdrawals and disputes — plus API keys, the IP allow-list, and webhook logs." */
export function DashboardVignette() {
  return (
    <Vignette
      label="The merchant dashboard: payments, balance, withdrawals and disputes, plus API keys, the IP allow-list and webhook logs."
      steps={[1500, 1500, 1500, 2200]}
      render={(p) => (
        <>
          <Card x={8} y={6} w={244} h={84} r={10} />
          <rect x={8} y={6} width={66} height={84} rx={10} fill={C.panel} />
          {TABS.map((t, i) => (
            <g key={t}>
              <motion.rect x={13} y={14 + i * 18} width={56} height={14} rx={4} initial={false}
                animate={{ fill: i === p ? C.blueSoft : 'rgba(0,0,0,0)' }} />
              <Txt x={18} y={24 + i * 18} s={7.5} w={i === p ? 800 : 600} c={i === p ? C.blue : C.muted}>{t}</Txt>
            </g>
          ))}
          <motion.g key={p} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}>
            {p === 0 && [['order-10432', 'paid'], ['order-10433', 'open'], ['order-10431', 'paid']].map(([o, s], i) => (
              <g key={o}>
                <Txt x={84} y={24 + i * 20} s={8} w={600} mono>{o}</Txt>
                <Chip x={196} y={14 + i * 20} w={46} h={14} tone={s === 'paid' ? 'ok' : 'slate'} s={7}>{s}</Chip>
              </g>
            ))}
            {p === 1 && (
              <>
                <Txt x={84} y={26} s={8} w={700} c={C.faint}>USD balance</Txt>
                <Txt x={84} y={48} s={15} w={800}>$12,504.95</Txt>
                <Chip x={84} y={58} w={74} h={16} tone="blue" s={7.5}>Withdraw</Chip>
                <Chip x={164} y={58} w={74} h={16} tone="slate" s={7.5}>Disputes</Chip>
              </>
            )}
            {p === 2 && (
              <>
                <Lock x={90} y={22} color={C.blue} />
                <Txt x={100} y={26} s={8} w={600} mono>sk_live_9Qe…  ••••</Txt>
                <Txt x={84} y={50} s={8} w={700} c={C.faint}>IP allow-list</Txt>
                <Txt x={84} y={66} s={8} w={600} mono>203.0.113.7, 198.51.100.4</Txt>
              </>
            )}
            {p === 3 && [['payment.succeeded', '200'], ['payout.completed', '200'], ['payment.pending', '500']].map(([e, s], i) => (
              <g key={e}>
                <Txt x={84} y={24 + i * 20} s={7.5} w={600} mono>{e}</Txt>
                <Chip x={210} y={14 + i * 20} w={32} h={14} tone={s === '200' ? 'ok' : 'red'} s={7} mono>{s}</Chip>
              </g>
            ))}
          </motion.g>
        </>
      )}
    />
  );
}

/* ── How it works · the atomic swap ──────────────────────────────────── */

/* "The agent has pre-funded USD with FastKesh; the customer's taka is paid to the agent locally. No border crossing happens in real time." */
export function LiquidityVignette() {
  return (
    <Vignette
      label="The agent's USD is pre-funded with FastKesh, the customer's taka is paid to the agent locally, and nothing crosses the border."
      render={(p) => (
        <>
          <path d="M130 8 V88" stroke={C.faint} strokeDasharray="3 4" />
          <Txt x={122} y={16} s={7.5} w={700} c={C.taka} a="end">Bangladesh</Txt>
          <Txt x={138} y={16} s={7.5} w={700} c={C.blue}>FastKesh</Txt>
          {/* taka, paid locally */}
          <rect x={22} y={34} width={86} height={50} rx={10} fill={C.takaSoft} stroke="#cfe9b8" />
          <motion.rect x={22} rx={10} width={86} initial={false} animate={{ y: p >= 1 ? 52 : 64, height: p >= 1 ? 32 : 20 }} fill={C.takaBright} />
          <Txt x={65} y={29} s={8} w={700} c={C.text} a="middle">agent’s taka</Txt>
          {p === 1 && <Mover path={[[65, 4], [65, 30], [65, 54]]} dur={0.9}><Coin r={8} kind="taka" /></Mover>}
          {/* USD, pre-funded */}
          <rect x={152} y={34} width={86} height={50} rx={10} fill={C.blueSoft} stroke={C.blueMid} />
          <rect x={152} y={46} width={86} height={38} rx={10} fill={C.blue} opacity={0.85} />
          <Txt x={195} y={29} s={8} w={700} c={C.text} a="middle">pre-funded USD</Txt>
          <Show on={p >= 2}>
            <rect x={104} y={46} width={52} height={16} rx={8} fill={C.card} stroke="#fecaca" />
            <Txt x={130} y={57.5} s={8} w={800} c={C.red} a="middle">0 crossed</Txt>
          </Show>
        </>
      )}
    />
  );
}

/* "The agent debit and your credit post together in a single database transaction — or neither posts. There is no half-settled state." */
export function OneTxnVignette() {
  return (
    <Vignette
      label="The agent debit and your credit are posted together in one transaction, or neither is: there is no half-settled state."
      steps={[1300, 1900, 1300, 2600]}
      render={(p) => {
        // ends on the commit: "post together" is the sentence's main clause
        const rollback = p === 1;
        const commit = p === 3;
        return (
          <>
            <motion.rect x={8} y={8} width={244} height={70} rx={10} fill="none" strokeWidth={1.5} strokeDasharray="4 4" initial={false}
              animate={{ stroke: commit ? C.ok : rollback ? C.red : C.blue }} />
            {[['agent float', '−$25.00', C.red], ['your balance', '+$24.95', C.ok]].map(([l, v, c], i) => (
              <motion.g key={l} initial={false} animate={{ opacity: rollback ? 0.35 : p === 0 || p === 2 ? 0.75 : 1 }}>
                <Txt x={20} y={33 + i * 24} s={9} w={600} c={C.muted}>{l}</Txt>
                <Txt x={170} y={33 + i * 24} s={10} w={800} c={c} a="end">{v}</Txt>
                {commit && <Tick x={232} y={29 + i * 24} r={7} />}
                {rollback && <Cross x={232} y={29 + i * 24} r={7} />}
                {rollback && <Strike x1={18} x2={172} y={29 + i * 24} on />}
              </motion.g>
            ))}
            <Chip x={8} y={74} w={120} h={18} tone={commit ? 'ok' : rollback ? 'red' : 'blue'} s={8}>
              {commit ? 'both posted' : rollback ? 'neither posted' : 'one transaction'}
            </Chip>
          </>
        );
      }}
    />
  );
}

/* "Every balance is the running total of an append-only, double-entry ledger. There are no editable balance columns." */
export function DerivedVignette() {
  return (
    <Vignette
      label="A balance is the running total of ledger entries, which are only ever appended; there is no balance column to edit."
      render={(p) => (
        <>
          {[['+$500.00', C.ok], ['+$54.30', C.ok]].map(([v, c], i) => (
            <g key={v}>
              <rect x={8} y={8 + i * 22} width={128} height={18} rx={5} fill={C.panel} />
              <Lock x={18} y={16 + i * 22} s={0.8} />
              <Txt x={128} y={21 + i * 22} s={9} w={800} c={c} a="end">{v}</Txt>
            </g>
          ))}
          <Show on={p >= 1} dy={-6}>
            <rect x={8} y={52} width={128} height={18} rx={5} fill={C.blueSoft} stroke={C.blueMid} />
            <Txt x={18} y={65} s={8} w={700} c={C.blue}>appended</Txt>
            <Txt x={128} y={65} s={9} w={800} c={C.red} a="end">−$25.00</Txt>
          </Show>
          <Txt x={160} y={30} s={20} w={900} c={C.blue}>Σ</Txt>
          <Txt x={178} y={30} s={8.5} w={700} c={C.muted}>balance</Txt>
          <Txt x={160} y={52} s={13} w={800}>{p >= 1 ? '$529.30' : '$554.30'}</Txt>
          <rect x={150} y={64} width={102} height={20} rx={10} fill={C.card} stroke={C.line} />
          <Txt x={160} y={77.5} s={8} w={600} c={C.faint} mono>balance = 9999</Txt>
          <Strike x1={156} x2={246} y={74} on={p >= 2} />
        </>
      )}
    />
  );
}

/* ── Developers · how the integration behaves ────────────────────────── */

/* "POST a payment with an externalId you've used before and you get the existing payment back. Retries are safe." */
export function IdempotentVignette() {
  return (
    <Vignette
      label="Posting a payment again with the same externalId returns the existing payment instead of creating a second one."
      render={(p) => (
        <>
          {[0, 1].map((i) => (
            <Show key={i} on={i === 0 || p >= 1}>
              <rect x={8} y={10 + i * 34} width={136} height={26} rx={8} fill={C.term} />
              <Txt x={18} y={27 + i * 34} s={8.5} w={600} c="#cbd5e1" mono>{i === 0 ? 'POST' : 'retry'} order-10432</Txt>
              <Wire d={`M144 ${23 + i * 34} H166`} on color={C.blue} arrow="blue" />
              <Chip x={170} y={12 + i * 34} w={82} h={22} tone={i === 1 ? 'ok' : 'blue'} s={8.5} mono>pay_7Hx2</Chip>
            </Show>
          ))}
          <Show on={p >= 2}>
            <Txt x={8} y={88} s={8.5} w={700} c={C.ok}>same payment back — one, not two</Txt>
          </Show>
        </>
      )}
    />
  );
}

/* "Deliveries are unordered and may repeat. Verify the HMAC, de-dupe on (event, id, status), and read the resource for truth." */
export function HintsVignette() {
  return (
    <Vignette
      label="Webhooks can arrive out of order or twice: verify the signature, de-duplicate on event, id and status, then read the payment itself."
      render={(p) => (
        <>
          {[
            ['payment.succeeded', false],
            ['payment.pending', false],
            ['payment.succeeded', true],
          ].map(([e, dup], i) => (
            <g key={i}>
              <rect x={8} y={8 + i * 22} width={122} height={18} rx={6} fill={C.card} stroke={C.line} />
              <Txt x={16} y={20.5 + i * 22} s={7.5} w={600} mono>{e as string}</Txt>
              {dup && <Strike x1={14} x2={124} y={17 + i * 22} on={p >= 1} />}
            </g>
          ))}
          <Show on={p >= 1}><Txt x={8} y={86} s={8} w={700} c={C.muted}>{p >= 2 ? 'hints, de-duped' : 'duplicate dropped'}</Txt></Show>
          <Wire d="M134 40 H152" on={p >= 2} color={C.blue} arrow="blue" />
          <Card x={156} y={18} w={96} h={48} r={10} />
          <Txt x={166} y={36} s={8} w={700} c={C.muted} mono>GET /payments</Txt>
          <Show on={p >= 2}>
            <Txt x={166} y={55} s={9} w={800} c={C.ok} mono>COMPLETED</Txt>
          </Show>
        </>
      )}
    />
  );
}

/* "GET /api/v1/payments/events?since=… returns everything that changed since a timestamp — your safety net for a missed webhook." */
export function FeedVignette() {
  return (
    <Vignette
      label="If a webhook is missed, the events feed returns everything that changed since a timestamp."
      render={(p) => (
        <>
          <path d="M10 22 H250" stroke={C.line} strokeWidth={2} />
          {[30, 90, 150, 210].map((x, i) => (
            <g key={x}>
              <circle cx={x} cy={22} r={5} fill={i === 2 ? (p >= 2 ? C.ok : C.red) : C.blue} />
              <Txt x={x} y={40} s={7.5} w={600} c={C.muted} a="middle" mono>{['10:01', '10:04', '10:09', '10:12'][i]}</Txt>
            </g>
          ))}
          <Show on={p === 0 || p === 1}><Txt x={150} y={12} s={7.5} w={800} c={C.red} a="middle">missed</Txt></Show>
          <Show on={p >= 1}>
            <rect x={8} y={50} width={244} height={20} rx={7} fill={C.term} />
            <Txt x={16} y={63.5} s={8} w={600} c="#cbd5e1" mono>GET /payments/events?since=10:00</Txt>
          </Show>
          <Show on={p >= 2}>
            <Txt x={8} y={86} s={8.5} w={700} c={C.ok}>returns all 4 changes — none lost</Txt>
          </Show>
        </>
      )}
    />
  );
}

/* "Toggling sandbox runs the whole flow against mock rails with no real money. It regenerates your API key so traffic can't mix." */
export function SandboxVignette() {
  return (
    <Vignette
      label="Turning on sandbox mode runs everything on mock rails with no real money and issues a new sk_test key."
      render={(p) => (
        <>
          <motion.rect x={8} y={18} width={46} height={24} rx={12} initial={false} animate={{ fill: p >= 1 ? C.amber : C.line }} />
          <motion.circle cy={30} r={9} fill="#fff" initial={false} animate={{ cx: p >= 1 ? 42 : 20 }} />
          <Txt x={62} y={34} s={9} w={800} c={p >= 1 ? C.amber : C.muted}>{p >= 1 ? 'Sandbox' : 'Live'}</Txt>
          <rect x={120} y={16} width={132} height={28} rx={8} fill={C.term} />
          <motion.text key={p >= 1 ? 'test' : 'live'} x={130} y={34} fontSize={8.5} fontWeight={600} fill="#cbd5e1" fontFamily="ui-monospace, monospace"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {p >= 1 ? 'sk_test_4Fh…  new' : 'sk_live_9Qe…'}
          </motion.text>
          <Show on={p >= 2}>
            <Chip x={8} y={58} w={118} h={20} tone="amber" s={8}>mock rails</Chip>
            <Chip x={134} y={58} w={118} h={20} tone="slate" s={8}>no real money</Chip>
          </Show>
        </>
      )}
    />
  );
}

/* "Show the customer the taka amount to the paisa. The unique marker is what makes automatic confirmation reliable." */
export function ExactAmountVignette() {
  return (
    <Vignette
      label="Show the exact taka amount to the paisa: a rounded amount could match several payments, the exact one matches only one."
      render={(p) => (
        <>
          <Card x={8} y={10} w={112} h={44} r={10} />
          <Txt x={18} y={26} s={7.5} w={600} c={C.muted}>{p === 0 ? 'rounded' : 'to the paisa'}</Txt>
          {p === 0 ? <Txt x={18} y={45} s={14} w={800} c={C.faint}>৳2,856</Txt> : <Amount x={18} y={45} s={14} />}
          {[0, 1, 2].map((i) => {
            const hit = p >= 1 ? i === 1 : true;
            return (
              <motion.rect key={i} x={138} y={10 + i * 15} width={114} height={11} rx={4} initial={false}
                animate={{ fill: p === 0 ? C.amberSoft : hit ? C.okSoft : C.panel, stroke: p === 0 ? '#fcd9a8' : hit ? '#86d19f' : C.line }} />
            );
          })}
          <Txt x={8} y={78} s={8.5} w={700} c={p === 0 ? C.amber : C.ok}>
            {p === 0 ? 'matches 3 payments — ambiguous' : 'matches exactly 1'}
          </Txt>
          {p >= 2 && <Tick x={244} y={74} r={7} />}
        </>
      )}
    />
  );
}

/* "Roughly one request per second per key. Over that you get a 429 — back off and retry." */
export function RateLimitVignette() {
  const bars = [0, 1, 2, 3, 4, 5, 6, 7];
  return (
    <Vignette
      label="Each API key is rate limited; over the limit a request gets 429, and after backing off it succeeds again."
      render={(p) => (
        <>
          {bars.map((i) => {
            const burst = p >= 1 && i >= 3 && i <= 5;
            const status = burst ? '429' : '200';
            const show = p === 0 ? i < 3 : p === 1 ? i < 6 : true;
            return (
              <Show key={i} on={show}>
                <rect x={10 + i * 30} y={burst ? 16 : 30} width={22} height={burst ? 40 : 26} rx={4} fill={burst ? C.amber : p === 2 && i >= 6 ? C.ok : C.blueMid} />
                <Txt x={21 + i * 30} y={70} s={7.5} w={700} c={burst ? C.amber : C.muted} a="middle" mono>{status}</Txt>
              </Show>
            );
          })}
          <Txt x={8} y={88} s={8.5} w={700} c={p === 1 ? C.amber : p === 2 ? C.ok : C.muted}>
            {p === 0 ? 'within the limit' : p === 1 ? 'burst → 429 Too Many Requests' : 'backed off — retried, 200'}
          </Txt>
        </>
      )}
    />
  );
}

/* ── About · what we hold ourselves to ───────────────────────────────── */

/* "One market, done well, beats a shallow footprint across many. Bangladesh is what we operate today." */
export function NarrowVignette() {
  return (
    <Vignette
      label="One market done in depth, rather than a shallow footprint across many: Bangladesh."
      render={(p) => (
        <>
          {Array.from({ length: 12 }).map((_, i) => (
            <motion.circle key={i} cx={14 + (i % 6) * 16} cy={30 + Math.floor(i / 6) * 22} r={5} initial={false}
              animate={{ fill: p >= 1 ? C.line : C.blueMid }} />
          ))}
          <Txt x={8} y={84} s={8} w={600} c={C.faint}>shallow, many</Txt>
          {[0, 1, 2, 3].map((k) => (
            <motion.rect key={k} x={150} width={92} height={13} rx={4} initial={false}
              animate={{ y: 72 - k * 16, opacity: p >= 1 ? 1 : 0.15 }}
              transition={{ delay: p >= 1 ? k * 0.15 : 0 }}
              fill={[C.blue, '#3b6be6', C.takaBright, C.usdt][k]} />
          ))}
          <Show on={p >= 2}><Txt x={196} y={14} s={9} w={800} c={C.ink} a="middle">Bangladesh, deep</Txt></Show>
        </>
      )}
    />
  );
}

/* "Figures on this site are illustrative and labelled. We don't publish performance stats we can't stand behind." */
export function NoInventedVignette() {
  return (
    <Vignette
      label="An unsupported performance claim is struck out; figures on this site carry an illustrative label instead."
      render={(p) => (
        <>
          <Card x={8} y={10} w={118} h={52} r={10} />
          <path d="M18 50 L40 38 L58 44 L82 24 L114 18" fill="none" stroke={C.blueMid} strokeWidth={2} />
          <Txt x={66} y={78} s={9} w={800} c={p >= 1 ? C.faint : C.ink} a="middle">“99.999% uptime!”</Txt>
          <Strike x1={14} x2={118} y={74} on={p >= 1} />
          <Card x={140} y={10} w={112} h={52} r={10} />
          <Txt x={150} y={30} s={8} w={600} c={C.muted}>credited</Txt>
          <Txt x={150} y={50} s={14} w={800}>$24.95</Txt>
          <Show on={p >= 2}>
            <Illustrative x={176} y={66} />
          </Show>
        </>
      )}
    />
  );
}

/* "Every balance is derived from an append-only ledger. Settlement is atomic. Every admin action is audited." */
export function ProvableVignette() {
  return (
    <Vignette
      label="Balances are derived from an append-only ledger, settlement is atomic, and every admin action is written to an audit log."
      steps={[1500, 1500, 1500, 2200]}
      render={(p) => {
        const items = ['Σ ledger', 'atomic', 'audited'];
        return (
          <>
            {items.map((t, i) => (
              <g key={t}>
                <Card x={8 + i * 84} y={10} w={76} h={40} r={10} lift={p === i} />
                <Txt x={46 + i * 84} y={35} s={9.5} w={800} c={p >= i ? C.ink : C.faint} a="middle">{t}</Txt>
                <Tick x={76 + i * 84} y={12} r={6} on={p > i || p === 3} />
              </g>
            ))}
            <Show on={p >= 2}>
              <rect x={8} y={62} width={244} height={22} rx={7} fill={C.panel} stroke={C.line} />
              <Person x={22} y={74} s={0.55} color={C.muted} />
              <Txt x={32} y={77} s={8} w={600} c={C.text} mono>admin@ approved payout 4821 · logged</Txt>
            </Show>
          </>
        );
      }}
    />
  );
}

/* ── How it works · three ways a payment is confirmed ────────────────── */

/* "The customer pays on the bKash / Nagad / Rocket gateway. The provider's callback echoes your reference and the payment settles." */
export function OfficialRailVignette() {
  return (
    <Vignette
      label="The customer pays on the mobile-money gateway; the provider's callback echoes your reference and the payment settles."
      render={(p) => (
        <>
          <Card x={8} y={20} w={52} h={58} r={10} />
          <Person x={34} y={44} s={0.85} color={C.muted} />
          <Txt x={34} y={70} s={7.5} w={600} c={C.muted} a="middle">customer</Txt>
          <Wire d="M62 48 H88" on color={C.line} arrow="slate" />
          <rect x={92} y={24} width={70} height={50} rx={10} fill="#e2136e" />
          <Txt x={127} y={45} s={9} w={800} c="#fff" a="middle">gateway</Txt>
          <Txt x={127} y={60} s={7.5} w={600} c="#fde7f1" a="middle">bKash · Nagad</Txt>
          {p === 0 && <Mover path={[[62, 48], [92, 48]]} dur={0.8}><Coin r={7} kind="taka" /></Mover>}
          <Wire d="M164 48 H186" on={p >= 1} color={C.blue} arrow="blue" />
          <Show on={p >= 1}>
            <Chip x={100} y={80} w={120} h={14} tone="blue" s={7} mono>callback · ref order-10432</Chip>
          </Show>
          <Card x={190} y={20} w={62} h={58} r={10} lift={p >= 2} />
          <Txt x={221} y={44} s={8} w={700} c={C.muted} a="middle">payment</Txt>
          <Show on={p >= 2}><Txt x={221} y={64} s={9.5} w={800} c={C.ok} a="middle">settled</Txt></Show>
          <Show on={p < 2}><Txt x={221} y={64} s={9} w={700} c={C.faint} a="middle">open</Txt></Show>
        </>
      )}
    />
  );
}

/* "The customer sends to an agent wallet; the "you received Tk X" SMS is forwarded and matched on the exact amount. No merchant account needed." */
export function SmsRailVignette() {
  return (
    <Vignette
      label="The customer pays an agent's own wallet; the agent's phone forwards the 'you received' SMS, which FastKesh matches on the exact amount."
      render={(p) => (
        <>
          <rect x={10} y={10} width={58} height={78} rx={12} fill={C.card} stroke={C.line} strokeWidth={1.5} />
          <Txt x={39} y={26} s={7} w={700} c={C.muted} a="middle">agent phone</Txt>
          <rect x={16} y={34} width={46} height={30} rx={6} fill={C.takaSoft} stroke="#cfe9b8" />
          <Txt x={20} y={46} s={6.5} w={600} c={C.text}>received</Txt>
          <Txt x={20} y={58} s={8} w={800}>Tk 2,856.47</Txt>
          <Wire d="M70 48 H120" on={p >= 1} color={C.taka} arrow="green" />
          {p === 1 && (
            <Mover path={[[70, 48], [122, 48]]} dur={0.9}>
              <rect x={-12} y={-7} width={24} height={14} rx={4} fill={C.takaSoft} stroke={C.taka} />
              <Txt x={0} y={3} s={6.5} w={800} c={C.taka} a="middle">SMS</Txt>
            </Mover>
          )}
          <Txt x={95} y={38} s={7.5} w={600} c={C.muted} a="middle">forwarded</Txt>
          <circle cx={142} cy={48} r={18} fill={p >= 2 ? C.blue : C.blueSoft} stroke={C.blue} strokeWidth={1.5} />
          <Txt x={142} y={51} s={7.5} w={800} c={p >= 2 ? '#fff' : C.blue} a="middle">match</Txt>
          <Wire d="M160 48 H176" on={p >= 2} color={C.ok} />
          <motion.rect x={180} y={36} width={72} height={24} rx={7} initial={false}
            animate={{ fill: p >= 2 ? C.okSoft : C.card, stroke: p >= 2 ? '#86d19f' : C.line }} />
          <Txt x={188} y={52} s={8.5} w={700} mono>৳2,856.<tspan fill={C.taka}>47</tspan></Txt>
          <Txt x={130} y={86} s={7.5} w={600} c={C.muted} a="middle">no merchant account needed</Txt>
        </>
      )}
    />
  );
}

/* "'I've paid' moves the payment to pending and asks the matcher to look now — but a real sighting from another rail still has to confirm it." */
export function CustomerRailVignette() {
  return (
    <Vignette
      label="The customer's 'I've paid' moves the payment to pending and asks the matcher to look, but only a real sighting from another rail confirms it."
      steps={[1400, 1800, 2600]}
      render={(p) => (
        <>
          <motion.rect x={8} y={30} width={78} height={28} rx={14} initial={false} animate={{ fill: p === 0 ? C.blueDeep : C.blue, scale: p === 0 ? 0.95 : 1 }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
          <Txt x={47} y={48} s={8.5} w={800} c="#fff" a="middle">I’ve paid</Txt>
          <Wire d="M88 44 H112" on={p >= 1} color={C.amber} dash="3 3" arrow="amber" />
          <Card x={116} y={18} w={70} h={52} r={10} />
          <Txt x={151} y={36} s={7.5} w={600} c={C.muted} a="middle">payment</Txt>
          <Txt x={151} y={56} s={9.5} w={800} c={p >= 2 ? C.ok : p === 1 ? C.amber : C.faint} a="middle">
            {p >= 2 ? 'paid' : p === 1 ? 'pending' : 'open'}
          </Txt>
          {/* the matcher looks — and needs evidence */}
          <Show on={p === 1}>
            <circle cx={214} cy={40} r={9} fill="none" stroke={C.amber} strokeWidth={2} />
            <path d="M221 47 L228 54" stroke={C.amber} strokeWidth={2.4} strokeLinecap="round" />
            <Txt x={190} y={80} s={7.5} w={700} c={C.amber}>no sighting yet</Txt>
          </Show>
          <Show on={p >= 2}>
            <Chip x={192} y={30} w={60} h={20} tone="green" s={7.5}>SMS rail</Chip>
            <Txt x={190} y={80} s={7.5} w={700} c={C.ok}>a real sighting</Txt>
          </Show>
          {p === 2 && <Mover path={[[222, 52], [200, 50], [188, 46]]} dur={0.8}><Coin r={6} kind="taka" /></Mover>}
          <Txt x={8} y={80} s={7.5} w={600} c={C.muted}>never on its own</Txt>
        </>
      )}
    />
  );
}
