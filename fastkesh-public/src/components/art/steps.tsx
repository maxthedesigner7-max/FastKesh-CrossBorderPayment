import type { ComponentType } from 'react';
import { motion } from 'framer-motion';
import { C } from './palette';
import { useSteps, useStory } from './story';
import { Card, Chip, Coin, Count, Mover, Person, Phone, Pulse, Show, Stage, Tick, Txt, Wire } from './kit';

type Scene = ComponentType<{ phase: number }>;

const LOOP = [1000, 1500, 1500, 3200] as const;
const ONCE = [600, 1100, 1100] as const;

/* Loops a scene while it is on screen. */
export function StepStory({ Scene }: { Scene: Scene }) {
  const { ref, phase } = useStory<HTMLDivElement>(LOOP);
  return (
    <div ref={ref}>
      <Scene phase={phase} />
    </div>
  );
}

/* Plays a scene once from its first phase — mount it with a fresh key to replay. */
export function PlayOnce({ Scene }: { Scene: Scene }) {
  const phase = useSteps(ONCE);
  return <Scene phase={phase} />;
}

/*
 * The four steps of one payment, each a small scene drawn as a pure function
 * of `phase` (0 → 3). The home page's "three moves" and the How-it-works
 * timeline both play them; with reduced motion they sit at phase 3, the
 * complete picture.
 *
 * Figures match the worked example used across the site: $25.00 at 114.24
 * BDT/USD → ৳2,856.47 (the .47 is the payment's unique paisa marker), 2%
 * spread, $24.95 credited.
 */

const W = 300;
const H = 150;

/* ৳2,856.47 with the paisa marker picked out. */
function Taka({ x, y, s = 16, marker = true, a = 'start' }: { x: number; y: number; s?: number; marker?: boolean; a?: 'start' | 'middle' }) {
  return (
    <Txt x={x} y={y} s={s} w={800} a={a}>
      ৳2,856.<tspan fill={marker ? C.taka : C.ink}>47</tspan>
    </Txt>
  );
}

/* 1 · You create a payment — one API call, an exact taka amount, an agent reserved; the same id returns the same payment. */
export function CreateScene({ phase }: { phase: number }) {
  return (
    <Stage w={W} h={H} label="You create a payment with one API call; FastKesh answers with an exact, unique taka amount and reserves an agent. Repeating the same reference id returns the same payment." maxW={340}>
      {/* request */}
      <Card x={8} y={8} w={168} h={50} r={10} fill={C.term} stroke={C.term} />
      <Txt x={20} y={28} s={10} w={700} c="#a3e635" mono>POST /payments</Txt>
      <Txt x={20} y={45} s={9} w={500} c="#cbd5e1" mono>order-10432 · $25.00</Txt>
      {phase === 0 && (
        <motion.rect x={132} y={37} width={6} height={10} fill="#a3e635" animate={{ opacity: [1, 0, 1] }} transition={{ duration: 0.9, repeat: Infinity }} />
      )}

      <Wire d="M92 60 V78" on={phase >= 1} color={C.blue} arrow="blue" />

      {/* response */}
      <Show on={phase >= 1}>
        <Card x={8} y={84} w={168} h={58} r={10} />
        <Chip x={18} y={92} w={58} h={15} tone="ok" s={8}>201</Chip>
        <Txt x={84} y={103} s={8.5} w={600} c={C.muted}>exact, unique</Txt>
        <Taka x={18} y={132} s={18} />
      </Show>

      {/* agent reserved */}
      <Show on={phase >= 2} dy={6}>
        <Card x={190} y={8} w={102} h={50} r={10} />
        <circle cx={208} cy={33} r={11} fill={C.blueSoft} />
        <Person x={208} y={35} s={0.8} />
        <Txt x={224} y={30} s={9.5} w={700}>Agent</Txt>
        <Txt x={224} y={44} s={8.5} w={600} c={C.muted}>reserved</Txt>
      </Show>

      {/* idempotent replay */}
      <Show on={phase >= 3} dy={6}>
        <Card x={190} y={84} w={102} h={58} r={10} fill={C.okSoft} stroke="#bbe5c8" shadow={false} />
        <Txt x={202} y={104} s={8.5} w={600} c={C.muted}>same id again</Txt>
        <Txt x={202} y={124} s={10} w={800} c={C.ok}>same payment</Txt>
        <Tick x={276} y={100} r={8} on={phase >= 3} />
      </Show>
      {phase === 3 && (
        <Mover path={[[92, 60], [140, 70], [190, 104]]} dur={0.9}>
          <circle r={4} fill={C.blue} />
        </Mover>
      )}
    </Stage>
  );
}

const WALLETS = ['bKash', 'Nagad', 'Rocket'] as const;

/* 2 · The customer pays — the checkout shows the exact amount, they pay from their own wallet app, the amount is held 30 minutes. */
export function PayScene({ phase }: { phase: number }) {
  const picked = phase >= 2 ? 0 : -1;
  const clock = ['30:00', '29:52', '29:41', '29:33'][Math.min(phase, 3)];
  return (
    <Stage w={W} h={H} label="The customer opens the checkout link, sees the exact taka amount to the paisa, pays from their bKash, Nagad or Rocket app, and the amount is held for 30 minutes." maxW={340}>
      <Phone x={14} y={4} w={100} h={142}>
        <Txt x={50} y={30} s={7.5} w={700} c={C.blue} a="middle">FastKesh checkout</Txt>
        <Txt x={12} y={46} s={7.5} w={500} c={C.muted}>Pay exactly</Txt>
        <Taka x={12} y={62} s={13} />
        {WALLETS.map((wlt, i) => {
          const hot = phase === 1 ? true : i === picked;
          return (
            <g key={wlt}>
              <motion.rect
                x={12}
                y={70 + i * 19}
                width={76}
                height={15}
                rx={5}
                initial={false}
                animate={{ fill: hot && i === picked ? C.blueSoft : C.panel, stroke: hot && i === picked ? C.blue : C.line }}
              />
              <Txt x={22} y={81 + i * 19} s={8} w={600}>{wlt}</Txt>
            </g>
          );
        })}
        <Show on={phase >= 3}>
          <rect x={12} y={128} width={76} height={11} rx={5} fill={C.ok} />
          <Txt x={50} y={136.5} s={7} w={800} c="#fff" a="middle">Paid</Txt>
        </Show>
      </Phone>

      {/* their own app, cycling during phase 1 */}
      {phase === 1 && (
        <motion.rect
          x={26}
          width={76}
          height={15}
          rx={5}
          fill="none"
          stroke={C.blue}
          strokeWidth={1.5}
          initial={{ y: 74 }}
          animate={{ y: [74, 93, 112, 74] }}
          transition={{ duration: 1.3, times: [0, 0.33, 0.66, 1] }}
        />
      )}

      {/* held for 30 minutes */}
      <Card x={134} y={12} w={156} h={42} r={10} />
      <circle cx={152} cy={33} r={9} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.8} />
      <path d="M152 27.5 V33 L156 35.5" fill="none" stroke={C.amber} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <Txt x={168} y={30} s={8.5} w={600} c={C.muted}>amount held for</Txt>
      <Txt x={168} y={45} s={11} w={800} c={C.amber} mono>{clock}</Txt>

      {/* paid into the agent's wallet */}
      <Wire d="M116 112 H196" on={phase >= 2} color={C.takaBright} arrow="green" />
      <Card x={198} y={86} w={92} h={52} r={10} />
      <Txt x={208} y={104} s={8.5} w={600} c={C.muted}>{phase >= 3 ? 'received' : 'agent wallet'}</Txt>
      <Show on={phase >= 3}>
        <Taka x={208} y={127} s={12} />
      </Show>
      {phase === 2 && (
        <Mover path={[[118, 112], [160, 112], [206, 112]]} dur={1.2}>
          <Coin r={9} kind="taka" />
        </Mover>
      )}
      <Show on={phase === 1}>
        <Txt x={134} y={74} s={9} w={600} c={C.text}>from the app they already use</Txt>
      </Show>
    </Stage>
  );
}

const OPEN = [
  { amt: '৳1,142.58', hit: false },
  { amt: '৳2,856.47', hit: true },
  { amt: '৳6,213.10', hit: false },
];

/* 3 · FastKesh confirms it — the incoming payment is matched by exact amount (and trx id); the customer is never blocked. */
export function ConfirmScene({ phase }: { phase: number }) {
  return (
    <Stage w={W} h={H} label="An incoming mobile-money payment is matched to your payment automatically by its exact amount and transaction id, while the customer's page keeps confirming." maxW={340}>
      {/* the evidence */}
      <Show on={phase >= 1} dy={-6}>
        <path d="M24 12 h110 a10 10 0 0 1 10 10 v22 a10 10 0 0 1 -10 10 h-104 l-12 9 l2 -9 a10 10 0 0 1 -6 -10 v-22 a10 10 0 0 1 10 -10 z" fill={C.takaSoft} stroke="#cfe9b8" />
        <Txt x={22} y={30} s={8.5} w={600} c={C.text}>You received</Txt>
        <Txt x={22} y={46} s={11} w={800}>Tk 2,856.47</Txt>
        <Txt x={92} y={30} s={7.5} w={600} c={C.muted} mono>8N7A6D</Txt>
      </Show>

      {/* the matcher */}
      <circle cx={166} cy={74} r={20} fill={phase >= 2 ? C.blue : C.blueSoft} stroke={C.blue} strokeWidth={1.5} />
      <Txt x={166} y={77.5} s={8.5} w={800} c={phase >= 2 ? '#fff' : C.blue} a="middle">match</Txt>
      <Pulse x={166} y={74} r={20} on={phase === 1} />
      {phase === 1 && (
        <Mover path={[[100, 56], [130, 66], [150, 72]]} dur={0.9}>
          <Coin r={7} kind="taka" />
        </Mover>
      )}

      {/* open payments, matched on the amount */}
      <Txt x={198} y={20} s={8} w={700} c={C.faint} letterSpacing="0.05em">OPEN PAYMENTS</Txt>
      {OPEN.map((o, i) => {
        const done = o.hit && phase >= 2;
        return (
          <g key={o.amt}>
            <motion.rect
              x={196}
              y={28 + i * 28}
              width={98}
              height={22}
              rx={7}
              initial={false}
              animate={{ fill: done ? C.okSoft : C.card, stroke: done ? '#86d19f' : C.line }}
            />
            <Txt x={205} y={43 + i * 28} s={9.5} w={700} mono>{o.amt}</Txt>
            {o.hit && <Tick x={282} y={39 + i * 28} r={7} on={done} />}
          </g>
        );
      })}
      <Wire d="M186 74 C 192 74, 190 67, 196 67" on={phase >= 2} color={C.ok} width={2} />

      {/* the customer is never blocked */}
      <Card x={12} y={104} w={146} h={36} r={10} />
      <Person x={30} y={124} color={C.muted} s={0.75} />
      <Txt x={44} y={119} s={8} w={600} c={C.muted}>customer's page</Txt>
      <Txt x={44} y={132} s={9.5} w={800} c={phase >= 3 ? C.ok : C.amber}>{phase >= 3 ? 'Paid ✓' : 'Confirming…'}</Txt>
      <Show on={phase >= 3}>
        <Txt x={196} y={128} s={8.5} w={600} c={C.muted}>by amount + trx id</Txt>
      </Show>
    </Stage>
  );
}

/* 4 · The swap settles — agent float down, your balance up, one ledger transaction; the agent keeps the taka; a webhook fires. */
export function SettleScene({ phase }: { phase: number }) {
  const moved = phase >= 1;
  return (
    <Stage w={W} h={H} label="In one ledger transaction the agent's USD float goes down by $25.00 and your USD balance goes up by $24.95; the agent keeps the taka, and you get a payment.succeeded webhook." maxW={340}>
      {/* one ledger transaction bracket */}
      <Show on={moved}>
        <rect x={6} y={6} width={190} height={92} rx={12} fill="none" stroke={C.blue} strokeWidth={1.5} strokeDasharray="4 4" />
        <rect x={60} y={0} width={82} height={13} rx={6.5} fill={C.blue} />
        <Txt x={101} y={9.5} s={7.5} w={800} c="#fff" a="middle">ONE LEDGER TXN</Txt>
      </Show>

      <Txt x={16} y={27} s={8.5} w={700} c={C.muted}>Agent USD float</Txt>
      <Count x={186} y={27} value={moved ? 8215 : 8240} s={10} a="end" />
      <rect x={16} y={33} width={170} height={8} rx={4} fill={C.blueSoft} />
      <motion.rect x={16} y={33} height={8} rx={4} fill={C.blue} initial={false} animate={{ width: moved ? 112 : 132 }} transition={{ duration: 0.9 }} />
      <Show on={moved}>
        <Txt x={186} y={53} s={8.5} w={800} c={C.red} a="end">−$25.00</Txt>
      </Show>

      <Txt x={16} y={67} s={8.5} w={700} c={C.muted}>Your USD balance</Txt>
      <Count x={186} y={67} value={moved ? 12504.95 : 12480} s={10} a="end" />
      <rect x={16} y={73} width={170} height={8} rx={4} fill={C.okSoft} />
      <motion.rect x={16} y={73} height={8} rx={4} fill={C.ok} initial={false} animate={{ width: moved ? 150 : 128 }} transition={{ duration: 0.9 }} />
      <Show on={moved}>
        <Txt x={186} y={93} s={8.5} w={800} c={C.ok} a="end">+$24.95</Txt>
      </Show>

      {/* the agent keeps the taka */}
      <Card x={206} y={8} w={88} h={58} r={10} />
      <Coin x={226} y={30} r={10} kind="taka" />
      <Txt x={242} y={28} s={8} w={600} c={C.muted}>agent</Txt>
      <Txt x={242} y={40} s={8} w={600} c={C.muted}>keeps</Txt>
      <Show on={phase >= 2}>
        <Taka x={214} y={58} s={11} />
      </Show>

      {/* the webhook */}
      <Wire d="M150 118 H210" on={phase >= 3} color={C.blue} arrow="blue" />
      <Show on={phase >= 3}>
        <Chip x={10} y={108} w={140} h={22} tone="blue" mono s={8.5}>payment.succeeded</Chip>
        <Card x={214} y={104} w={80} h={30} r={8} />
        <Txt x={224} y={123} s={8.5} w={700}>your server</Txt>
      </Show>
      {phase === 3 && (
        <Mover path={[[150, 118], [212, 118]]} dur={0.8}>
          <circle r={3.5} fill={C.blue} />
        </Mover>
      )}
    </Stage>
  );
}
