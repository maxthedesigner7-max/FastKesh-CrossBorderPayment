import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { C } from './palette';
import { useStory } from './story';
import { Bar, Caption, Card, Chip, Coin, Count, Cross, Lock, Mover, Person, Pulse, Show, Stage, Tick, Txt, Wire } from './kit';
import type { Tone } from './kit';

/*
 * Documentation heroes. Each one walks through its guide's one-line summary,
 * topic by topic, in the guide's own terms.
 */

/* Fades a panel's contents in whenever the phase changes. */
function Panel({ k, children }: { k: number; children: ReactNode }) {
  return (
    <motion.g key={k} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}>
      {children}
    </motion.g>
  );
}

/* Dims a block while another part of the story is playing. */
function Focus({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: on ? 1 : 0.45 }} transition={{ duration: 0.35 }}>
      {children}
    </motion.g>
  );
}

/* ── Platform map (docs home + platform overview) ─────────────────────────
   Home: "how the platform works, and how merchants, agents and operations use it."
   Overview: "the atomic swap, FX and fees, the transaction lifecycle,
   confirmation rails, settlement, disputes." */
const MAP_STEPS = [
  'FX and fees — $25.00 is quoted at 114.24',
  'A confirmation rail sees the customer pay an agent',
  'The atomic swap: agent −$25.00, merchant +$24.95',
  'Settlement — out in USDT or BDT, approved by Ops',
  'Disputes — resolved, or refunded and the swap reversed',
] as const;

const MAP_STATE: { s: string; tone: Tone }[] = [
  { s: 'INIT', tone: 'slate' },
  { s: 'PENDING_MATCH', tone: 'amber' },
  { s: 'COMPLETED', tone: 'ok' },
  { s: 'COMPLETED', tone: 'ok' },
  { s: 'DISPUTED', tone: 'amber' },
];

function Role({ x, y, t, s, on, color }: { x: number; y: number; t: string; s: string; on: boolean; color: string }) {
  return (
    <Focus on={on}>
      <Card x={x - 58} y={y - 24} w={116} h={48} r={12} lift={on} />
      <circle cx={x - 38} cy={y} r={11} fill={color === C.taka ? C.takaSoft : C.blueSoft} />
      <Person x={x - 38} y={y + 1} color={color} s={0.7} />
      <Txt x={x - 22} y={y - 2} s={9.5} w={800}>{t}</Txt>
      <Txt x={x - 22} y={y + 12} s={8} w={600} c={C.muted}>{s}</Txt>
    </Focus>
  );
}

export function PlatformMapArt() {
  const { ref, phase } = useStory([2600, 2600, 2800, 2600, 3200]);
  const state = MAP_STATE[phase];
  return (
    <Stage svgRef={ref} w={480} h={330} maxW={520} label="How the platform fits together: a merchant's USD price is quoted to the customer in taka; the customer pays an agent and a confirmation rail sees it; the ledger's atomic swap moves USD from the agent's float to the merchant; the merchant settles out in USDT or BDT with Operations' approval; and Operations resolves disputes, refunding by reversing the swap.">
      {/* the ledger, with the transaction's state under it */}
      <motion.circle cx={240} cy={140} r={44} stroke={C.blue} strokeWidth={2} initial={false}
        animate={{ fill: phase === 2 ? C.blue : C.blueSoft }} />
      <Txt x={240} y={137} s={11} w={800} c={phase === 2 ? '#fff' : C.blue} a="middle">Ledger</Txt>
      <Txt x={240} y={152} s={8} w={600} c={phase === 2 ? '#dcfce7' : C.muted} a="middle">append-only</Txt>
      <Pulse x={240} y={140} r={44} on={phase === 2} />
      <Chip x={182} y={190} w={116} h={20} tone={state.tone} s={8.5} mono>{state.s}</Chip>

      <Role x={86} y={48} t="Merchant" s="prices in USD" on={phase !== 1} color={C.blue} />
      <Role x={86} y={234} t="Customer" s="pays in taka" on={phase <= 1} color={C.taka} />
      <Role x={394} y={234} t="Agent" s="USD float" on={phase === 1 || phase === 2} color={C.taka} />
      <Role x={394} y={48} t="Operations" s="rates · approvals" on={phase >= 3} color={C.blue} />

      {/* 0 · FX and fees: the USD price becomes a taka quote */}
      <Wire d="M86 72 V206" on={phase === 0} color={C.amber} dash="4 4" arrow="amber" />
      <Show on={phase === 0}>
        <Chip x={30} y={118} w={112} h={20} tone="amber" s={8.5}>$25.00 @ 114.24</Chip>
        <Chip x={30} y={146} w={112} h={20} tone="green" s={8.5}>৳2,856.47</Chip>
      </Show>

      {/* 1 · the customer pays an agent; a rail confirms it */}
      <Wire d="M146 234 H332" on={phase === 1} color={C.taka} arrow="green" />
      <Show on={phase === 1}>
        <Txt x={240} y={226} s={8.5} w={700} c={C.taka} a="middle">pays ৳2,856.47</Txt>
        <Chip x={186} y={242} w={108} h={18} tone="ok" s={8}>rail confirms ✓</Chip>
      </Show>
      {phase === 1 && <Mover path={[[146, 234], [240, 234], [332, 234]]} dur={1.3}><Coin r={8} kind="taka" /></Mover>}

      {/* 2 · the swap: agent's USD → merchant */}
      <Wire d="M362 210 C 330 196, 300 180, 278 164" on={phase === 2} color={C.blue} arrow="blue" />
      <Wire d="M204 116 C 176 100, 156 88, 132 74" on={phase === 2} color={C.blue} arrow="blue" />
      <Show on={phase === 2}>
        <Txt x={322} y={180} s={9} w={800} c={C.red}>−$25.00</Txt>
        <Txt x={150} y={112} s={9} w={800} c={C.ok}>+$24.95</Txt>
      </Show>

      {/* 3 · settlement, 4 · disputes — both go through Operations */}
      <Wire d="M146 48 H334" on={phase >= 3} color={phase === 4 ? C.amber : C.usdt} dash={phase === 4 ? '4 4' : undefined} arrow={phase === 4 ? 'amber' : 'teal'} />
      <Show on={phase === 3}>
        <Chip x={186} y={38} w={108} h={20} tone="teal" s={8.5}>USDT · BDT</Chip>
        <Txt x={240} y={76} s={8.5} w={600} c={C.muted} a="middle">settlement request → approved</Txt>
      </Show>
      <Show on={phase === 4}>
        <Chip x={196} y={38} w={88} h={20} tone="amber" s={8.5}>dispute</Chip>
        <Txt x={240} y={76} s={8.5} w={600} c={C.muted} a="middle">resolved — or refunded</Txt>
      </Show>
      <Wire d="M360 72 C 330 96, 304 110, 282 124" on={phase === 4} color={C.red} dash="3 3" arrow="red" />
      <Show on={phase === 4}><Txt x={322} y={112} s={8.5} w={700} c={C.red}>swap reversed</Txt></Show>

      <Caption x={16} y={288} w={448} steps={MAP_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Operations guide ─────────────────────────────────────────────────────
   "For FastKesh Operations — onboarding, money-movement approvals, FX rates,
   disputes, and keeping the confirmation engine healthy." */
const OPS_STEPS = [
  'Onboarding — verify KYB, then activate',
  'Money-movement approvals — four queues',
  'FX rates — one admin proposes, a different one approves',
  'Disputes — resolve, reject, or refund',
  'Keeping the confirmation engine healthy',
] as const;

const OPS_TILES = [
  { t: 'Onboarding', s: 'KYB review' },
  { t: 'Approvals', s: '4 queues' },
  { t: 'FX rates', s: 'maker-checker' },
  { t: 'Disputes', s: 'resolve · refund' },
  { t: 'Engine', s: 'ops health' },
] as const;

const QUEUES = [
  { q: 'Agent deposits', d: 'verify the transfer → approve', n: 3 },
  { q: 'Agent withdrawals', d: 'approve → mark sent', n: 1 },
  { q: 'Crypto Settlements', d: 'approve, reject, mark as paid', n: 2 },
  { q: 'Merchant Payouts', d: 'approve → agent delivers', n: 1 },
] as const;

export function OpsQueuesArt() {
  const { ref, phase } = useStory([2200, 2600, 2800, 2400, 2800]);
  return (
    <Stage svgRef={ref} w={480} h={320} maxW={520} label="FastKesh Operations: verifying KYB and activating merchants, four approval queues for money movement, FX rate changes that one admin proposes and a different admin approves, resolving or refunding disputes, and watching the confirmation engine's health.">
      {OPS_TILES.map((tile, i) => {
        const on = phase === i;
        return (
          <g key={tile.t}>
            <Card x={14 + i * 92} y={14} w={84} h={58} r={12} lift={on} stroke={on ? C.blueMid : C.line} />
            <Txt x={56 + i * 92} y={40} s={9.5} w={800} a="middle" c={on ? C.blue : C.ink}>{tile.t}</Txt>
            <Txt x={56 + i * 92} y={56} s={8} w={600} a="middle" c={C.muted}>{tile.s}</Txt>
            <Tick x={90 + i * 92} y={22} r={6} on={phase > i} />
          </g>
        );
      })}

      <rect x={14} y={86} width={452} height={174} rx={14} fill={C.card} stroke={C.line} />
      <Panel k={phase}>
        {phase === 0 && (
          <>
            <Txt x={30} y={112} s={10} w={800}>New application · Acme Ltd</Txt>
            <Chip x={350} y={98} w={100} h={20} tone="amber" s={8.5} mono>PENDING</Chip>
            {['Business registration', 'Owner ID', 'Website & business category'].map((d, i) => (
              <g key={d}>
                <Tick x={38} y={138 + i * 26} r={7} />
                <Txt x={52} y={142 + i * 26} s={9} w={600}>{d}</Txt>
              </g>
            ))}
            <Wire d="M300 188 H344" on color={C.ok} arrow="green" />
            <Chip x={350} y={178} w={100} h={22} tone="ok" s={8.5} mono>ACTIVE</Chip>
            <Txt x={30} y={244} s={8.5} w={600} c={C.muted}>Prohibited categories are refused before you ever see them.</Txt>
          </>
        )}
        {phase === 1 && QUEUES.map((q, i) => {
          const x = 30 + (i % 2) * 218;
          const y = 102 + Math.floor(i / 2) * 76;
          return (
            <g key={q.q}>
              <rect x={x} y={y} width={202} height={64} rx={10} fill={C.panel} stroke={C.line} />
              <Txt x={x + 14} y={y + 27} s={9.5} w={700}>{q.q}</Txt>
              <Txt x={x + 14} y={y + 45} s={8} w={600} c={C.muted}>{q.d}</Txt>
              <circle cx={x + 180} cy={y + 24} r={12} fill={C.blueSoft} />
              <Txt x={x + 180} y={y + 28} s={10} w={800} c={C.blue} a="middle">{q.n}</Txt>
            </g>
          );
        })}
        {phase === 2 && (
          <>
            <Txt x={30} y={114} s={10} w={800}>BDT rate change</Txt>
            <Txt x={30} y={138} s={9} w={600} c={C.muted}>base rate</Txt>
            <Txt x={90} y={138} s={11} w={800} mono>112.00 → 112.40</Txt>
            <Card x={30} y={154} w={180} h={56} r={10} />
            <circle cx={52} cy={182} r={11} fill={C.blueSoft} />
            <Person x={52} y={183} color={C.blue} s={0.75} />
            <Txt x={70} y={178} s={9} w={700}>Admin A</Txt>
            <Txt x={70} y={194} s={8.5} w={600} c={C.muted}>proposes</Txt>
            <Wire d="M214 182 H250" on color={C.blue} arrow="blue" />
            <Card x={256} y={154} w={194} h={56} r={10} lift />
            <circle cx={278} cy={182} r={11} fill={C.okSoft} />
            <Person x={278} y={183} color={C.ok} s={0.75} />
            <Txt x={296} y={178} s={9} w={700}>Admin B</Txt>
            <Txt x={296} y={194} s={8.5} w={700} c={C.ok}>approves ✓</Txt>
            <Txt x={30} y={240} s={8.5} w={600} c={C.muted}>The same admin can’t approve their own change — the backend refuses it.</Txt>
          </>
        )}
        {phase === 3 && (
          <>
            <Txt x={30} y={114} s={10} w={800}>Dispute · order-10431</Txt>
            <Chip x={350} y={100} w={100} h={20} tone="amber" s={8.5} mono>DISPUTED</Chip>
            <Txt x={30} y={134} s={9} w={500} c={C.muted}>“amount received didn’t match”</Txt>
            <Chip x={30} y={152} w={92} h={26} tone="slate" s={9}>Reject</Chip>
            <Chip x={130} y={152} w={92} h={26} tone="ok" s={9}>Resolve</Chip>
            <Chip x={230} y={152} w={220} h={26} tone="red" s={9}>Refund — the swap is reversed</Chip>
            <Txt x={30} y={206} s={9} w={600} c={C.text}>Reject or resolve: the transaction stands, no money moves.</Txt>
            <Txt x={30} y={224} s={9} w={600} c={C.text}>Refund: the merchant’s payout is clawed back, the agent’s float reinstated.</Txt>
          </>
        )}
        {phase === 4 && (
          <>
            <Txt x={30} y={114} s={10} w={800}>Ops health · refreshes every 30 s</Txt>
            {[['Match latency (max)', '2.4 s'], ['Unmatched sightings', '0'], ['Failed settlements (24h)', '0']].map(([k, v], i) => (
              <g key={k}>
                <Txt x={30} y={144 + i * 28} s={9.5} w={600} c={C.muted}>{k}</Txt>
                <Txt x={300} y={144 + i * 28} s={10} w={800} a="end" mono>{v}</Txt>
                <line x1={30} y1={152 + i * 28} x2={300} y2={152 + i * 28} stroke={C.line} />
              </g>
            ))}
            <circle cx={390} cy={170} r={24} fill={C.okSoft} stroke={C.ok} strokeWidth={2} />
            <Txt x={390} y={174} s={10} w={800} c={C.ok} a="middle">OK</Txt>
            <Pulse x={390} y={170} r={24} on color={C.ok} />
          </>
        )}
      </Panel>

      <Caption x={14} y={276} w={452} steps={OPS_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Merchant guide ───────────────────────────────────────────────────────
   "Onboarding and KYB, taking payments, balances, settlement in USDT or BDT,
   webhooks, disputes, and security." */
const JOURNEY = [
  { t: 'KYB', s: 'verified' },
  { t: 'Payments', s: 'taken in ৳' },
  { t: 'Balance', s: 'in USD' },
  { t: 'Settlement', s: 'USDT or BDT' },
  { t: 'Webhooks', s: 'signed' },
  { t: 'Disputes', s: 'raised here' },
  { t: 'Security', s: 'keys · IP allowlist' },
] as const;

const JOURNEY_STEPS = [
  'Onboarding and KYB',
  'Taking payments',
  'Your balance, in USD',
  'Settlement in USDT or BDT',
  'Webhooks, signed by FastKesh',
  'Disputes',
  'Security: keys stay server-side, plus an IP allowlist',
] as const;

export function MerchantJourneyArt() {
  const { ref, phase } = useStory([1700, 1700, 1700, 1900, 1700, 1700, 2800]);
  const pos = (i: number): [number, number] => (i < 4 ? [56 + i * 122, 64] : [56 + (6 - i) * 122 + 61, 168]);
  return (
    <Stage svgRef={ref} w={480} h={280} maxW={520} label="The merchant guide in order: onboarding and KYB, taking payments, the USD balance, settlement in USDT or BDT, webhooks, disputes and security.">
      <path d="M56 64 H422 C 470 64, 470 168, 422 168 H117" fill="none" stroke={C.line} strokeWidth={3} strokeLinecap="round" />
      {JOURNEY.map((j, i) => {
        const [x, y] = pos(i);
        const on = phase >= i;
        const now = phase === i;
        const ink = now ? '#fff' : C.blue;
        return (
          <g key={j.t}>
            <motion.circle cx={x} cy={y} r={20} strokeWidth={2} initial={false}
              animate={{ fill: now ? C.blue : on ? C.blueSoft : C.card, stroke: on ? C.blue : C.line }} />
            {now && <Pulse x={x} y={y} r={20} />}
            <g transform={`translate(${x} ${y})`}>
              {i === 0 && <Tick x={0} y={0} r={9} on color={C.ok} />}
              {i === 1 && <Coin r={9} kind="taka" />}
              {i === 2 && <Coin r={9} kind="usd" />}
              {i === 3 && <Coin r={9} kind="usdt" />}
              {i === 4 && <path d="M-7 -5 h14 v10 h-14 z M-7 -5 l7 5.5 l7 -5.5" fill="none" stroke={ink} strokeWidth={1.5} strokeLinejoin="round" />}
              {i === 5 && <Txt x={0} y={4.5} s={13} w={900} c={now ? '#fff' : C.amber} a="middle">!</Txt>}
              {i === 6 && <Lock x={0} y={-1} color={ink} s={1.4} />}
            </g>
            <Txt x={x} y={y + 36} s={9.5} w={800} a="middle" c={on ? C.ink : C.faint}>{j.t}</Txt>
            <Txt x={x} y={y + 49} s={8} w={600} a="middle" c={C.muted}>{j.s}</Txt>
          </g>
        );
      })}
      <Caption x={14} y={238} w={452} steps={JOURNEY_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── API reference ────────────────────────────────────────────────────────
   "REST endpoints, fields, errors, webhook signatures, and code samples for
   the payment and settlement API." */
const REF_STEPS = ['REST endpoints', 'Fields', 'Errors', 'Webhook signatures', 'Code samples'] as const;

const ENDPOINTS = [
  ['POST', '/payments'],
  ['GET', '/payments/{id}'],
  ['GET', '/payments/events'],
  ['GET', '/balance'],
  ['POST', '/settlements'],
] as const;

const FIELDS = [
  ['externalId', 'string', 'yes'],
  ['amount', 'decimal', 'yes'],
  ['targetCurrency', 'string', 'yes'],
  ['redirectUrl', 'string', 'no'],
  ['callbackUrl', 'string', 'no'],
] as const;

const ERRORS: [string, string, Tone][] = [
  ['400', 'validation failed', 'amber'],
  ['401', 'missing or unknown API key', 'red'],
  ['403', 'not active, or IP not allowlisted', 'red'],
  ['404', 'unknown id', 'amber'],
  ['429', 'rate limit — slow down', 'amber'],
];

export function ApiReferenceArt() {
  const { ref, phase } = useStory([2200, 2400, 2400, 2800, 3000]);
  const mono = (y: number, text: string, color: string) => <Txt x={198} y={y} s={8.5} w={500} c={color} mono>{text}</Txt>;
  return (
    <Stage svgRef={ref} w={480} h={300} maxW={520} label="The API reference covers the REST endpoints under /api/v1, the request fields, the error codes, how to verify webhook signatures, and code samples.">
      <rect x={14} y={14} width={156} height={232} rx={12} fill={C.panel} stroke={C.line} />
      <Txt x={26} y={36} s={8.5} w={800} c={C.faint} letterSpacing="0.05em">/api/v1</Txt>
      {ENDPOINTS.map(([m, p], i) => {
        const lit = phase === 0 || (i === 0 && phase !== 3);
        return (
          <g key={p}>
            <motion.rect x={20} y={46 + i * 38} width={144} height={30} rx={8} initial={false}
              animate={{ fill: lit ? C.card : C.panel, stroke: lit ? C.line : 'rgba(0,0,0,0)', opacity: lit ? 1 : 0.6 }} />
            <Txt x={28} y={65 + i * 38} s={8} w={800} c={m === 'GET' ? C.ok : C.blue} mono>{m}</Txt>
            <Txt x={64} y={65 + i * 38} s={8.5} w={600} mono>{p}</Txt>
          </g>
        );
      })}

      <motion.rect x={182} y={14} width={284} height={232} rx={12} stroke={C.line} initial={false}
        animate={{ fill: phase === 4 ? C.term : C.card }} transition={{ duration: 0.35 }} />
      <Panel k={phase}>
        {phase === 0 && (
          <>
            <Txt x={198} y={40} s={10} w={800}>Every /api/v1 call</Txt>
            <rect x={198} y={52} width={252} height={26} rx={7} fill={C.panel} stroke={C.line} />
            <Txt x={208} y={69} s={8.5} w={600} mono>Authorization: Bearer sk_live_…</Txt>
            <Txt x={198} y={100} s={9} w={600} c={C.text}>Payments: create, read, and an events feed.</Txt>
            <Txt x={198} y={118} s={9} w={600} c={C.text}>Settlement: balance, then a request.</Txt>
            <Txt x={198} y={146} s={8.5} w={600} c={C.muted}>Keys stay on your server — never in a browser.</Txt>
          </>
        )}
        {phase === 1 && (
          <>
            <Txt x={198} y={36} s={8.5} w={800} c={C.faint} letterSpacing="0.05em">POST /payments · body</Txt>
            {FIELDS.map(([f, t, r], i) => (
              <g key={f}>
                <Txt x={198} y={62 + i * 30} s={9} w={700} mono>{f}</Txt>
                <Txt x={334} y={62 + i * 30} s={8.5} w={600} c={C.muted} mono>{t}</Txt>
                <Txt x={450} y={62 + i * 30} s={8.5} w={700} c={r === 'yes' ? C.blue : C.faint} a="end">{r === 'yes' ? 'required' : 'optional'}</Txt>
                <line x1={198} y1={70 + i * 30} x2={450} y2={70 + i * 30} stroke={C.line} />
              </g>
            ))}
          </>
        )}
        {phase === 2 && ERRORS.map(([code, d, tone], i) => (
          <g key={code}>
            <Chip x={198} y={30 + i * 38} w={48} h={22} tone={tone} s={9} mono>{code}</Chip>
            <Txt x={256} y={45 + i * 38} s={9} w={600} c={C.text}>{d}</Txt>
          </g>
        ))}
        {phase === 3 && (
          <>
            <Txt x={198} y={40} s={10} w={800}>Verify every webhook</Txt>
            <rect x={198} y={52} width={252} height={44} rx={7} fill={C.panel} stroke={C.line} />
            <Txt x={208} y={70} s={8.5} w={600} mono>X-FastKesh-Timestamp: 1767225600</Txt>
            <Txt x={208} y={86} s={8.5} w={600} mono>X-FastKesh-Signature: 9c1f…e07</Txt>
            <Txt x={198} y={120} s={9} w={600} c={C.text} mono>HMAC-SHA256(whsec_…, ts + "." + body)</Txt>
            <Tick x={206} y={143} r={8} />
            <Txt x={220} y={147} s={9} w={700} c={C.ok}>matches the signature → trust it</Txt>
            <Cross x={206} y={169} r={8} />
            <Txt x={220} y={173} s={9} w={700} c={C.red}>doesn’t match, or minutes old → reject</Txt>
          </>
        )}
        {phase === 4 && (
          <>
            {mono(40, '$ curl -X POST …/api/v1/payments \\', '#a3e635')}
            {mono(58, '    -H "Authorization: Bearer sk_live_…" \\', '#cbd5e1')}
            {mono(76, `    -d '{"externalId":"order-10432",`, '#cbd5e1')}
            {mono(94, `         "amount":25.00,"targetCurrency":"BDT"}'`, '#cbd5e1')}
            {mono(122, '← 201 Created', '#86efac')}
            {mono(140, '  { "paymentId": "6b1c…", "externalId": … }', '#86efac')}
            {mono(176, '# signature check: Node and Python', '#64748b')}
          </>
        )}
      </Panel>
      <Caption x={14} y={258} w={452} steps={REF_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── Agent guide ──────────────────────────────────────────────────────────
   "The agent role, float, matching, fulfilling deposits and payouts, the SMS
   forwarder, earnings, and trust score." */
const AGENT_STEPS = [
  'Your float: USD backs deposits, taka backs payouts',
  'Matching: enough float, a live forwarder, then trust',
  'A deposit confirms by your forwarder’s SMS — you keep the taka',
  'Earnings: 3% of the spread (+$0.015); trust score +0.01',
  'A merchant payout: send the taka, your USD float refills',
] as const;

type Delta = { t: string; tone: Tone } | null;
const USD_DELTA: Delta[] = [null, null, { t: '−$25.00', tone: 'red' }, { t: '+$0.015', tone: 'ok' }, { t: '+ USD equiv.', tone: 'ok' }];
const TAKA_DELTA: Delta[] = [null, null, { t: '+৳2,856.47', tone: 'green' }, null, { t: '−৳2,800.00', tone: 'red' }];
/* Bar lengths are schematic — they show the direction of each move, not its scale. */
const USD_BAR = [0.72, 0.72, 0.62, 0.63, 0.72];
const TAKA_BAR = [0.48, 0.48, 0.6, 0.6, 0.48];

function DeltaChip({ d, x, y }: { d: Delta; x: number; y: number }) {
  if (!d) return null;
  return (
    <motion.g initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <Chip x={x} y={y} w={66} h={18} tone={d.tone} s={8}>{d.t}</Chip>
    </motion.g>
  );
}

export function AgentFlowArt() {
  const { ref, phase } = useStory([2400, 2600, 2800, 2800, 3200]);
  return (
    <Stage svgRef={ref} w={480} h={340} maxW={520} label="An agent's USD float backs customer deposits and their taka float backs merchant payouts. Matching needs enough float and prefers a live SMS forwarder, then trust score. A deposit confirmed by the forwarder moves $25.00 of USD float and the agent keeps the taka; the agent earns 3% of the spread and their trust score rises by 0.01. For a merchant payout the agent sends taka to a bank account and their USD float is refilled.">
      {/* float — always in view, it moves with everything else */}
      <Card x={14} y={14} w={210} h={104} r={14} lift={phase === 0} />
      <Txt x={30} y={34} s={8.5} w={800} c={C.faint} letterSpacing="0.05em">YOUR FLOAT</Txt>
      <Txt x={30} y={54} s={8.5} w={700}>USD · backs deposits</Txt>
      <Bar x={30} y={60} w={120} h={8} value={USD_BAR[phase]} fill="blue" />
      <Txt x={30} y={88} s={8.5} w={700}>Taka · backs payouts</Txt>
      <Bar x={30} y={94} w={120} h={8} value={TAKA_BAR[phase]} fill="taka" track={C.takaSoft} />
      <DeltaChip key={`u${phase}`} d={USD_DELTA[phase]} x={154} y={52} />
      <DeltaChip key={`t${phase}`} d={TAKA_DELTA[phase]} x={154} y={86} />

      {/* matching */}
      <Focus on={phase === 1}>
        <Card x={240} y={14} w={226} h={104} r={14} lift={phase === 1} />
        <Txt x={256} y={34} s={8.5} w={800} c={C.faint} letterSpacing="0.05em">MATCHING</Txt>
        <Show on={phase >= 1}><Chip x={364} y={22} w={92} h={18} tone="ok" s={8}>assigned to you</Chip></Show>
        {[['float ≥ $25.00', 'required'], ['forwarder live', 'preferred'], ['then trust, then float', 'tie-break']].map(([t, s], i) => (
          <g key={t}>
            <Txt x={256} y={60 + i * 20} s={9} w={600}>{t}</Txt>
            <Txt x={432} y={60 + i * 20} s={8} w={600} c={C.muted} a="end">{s}</Txt>
            <Tick x={448} y={57 + i * 20} r={6} on={phase >= 1} />
          </g>
        ))}
      </Focus>

      {/* a deposit, confirmed by the forwarder */}
      <Focus on={phase === 2}>
        <Card x={14} y={130} w={210} h={104} r={14} lift={phase === 2} />
        <Txt x={30} y={150} s={8.5} w={800} c={C.faint} letterSpacing="0.05em">DEPOSIT · YOUR FORWARDER</Txt>
        <rect x={30} y={160} width={32} height={62} rx={7} fill={C.card} stroke={C.line} strokeWidth={1.5} />
        <rect x={35} y={176} width={22} height={15} rx={3} fill={C.takaSoft} stroke="#cfe9b8" />
        <Txt x={46} y={186.5} s={6.5} w={800} c={C.taka} a="middle">SMS</Txt>
        <Txt x={74} y={172} s={8} w={600} c={C.muted}>bKash: received</Txt>
        <Txt x={74} y={188} s={10.5} w={800}>Tk 2,856.47</Txt>
        <Show on={phase >= 2}><Chip x={74} y={196} w={82} h={18} tone="ok" s={8}>matched ✓</Chip></Show>
        <Txt x={74} y={228} s={7.5} w={600} c={C.muted}>within the 30-minute window</Txt>
        <Pulse x={46} y={183} r={10} color={C.taka} on={phase === 2} />
      </Focus>

      {/* a merchant payout */}
      <Focus on={phase === 4}>
        <Card x={240} y={130} w={226} h={104} r={14} lift={phase === 4} />
        <Txt x={256} y={150} s={8.5} w={800} c={C.faint} letterSpacing="0.05em">MERCHANT PAYOUT</Txt>
        <Txt x={256} y={174} s={10.5} w={800}>Send ৳2,800.00</Txt>
        <Txt x={256} y={190} s={8.5} w={600} c={C.muted}>to the merchant’s bank ••4821</Txt>
        <rect x={426} y={160} width={24} height={24} rx={3} fill={C.blueSoft} stroke={C.blue} />
        <path d="M426 167 h24 M434 160 v24 M442 160 v24" stroke={C.blue} strokeWidth={1.3} />
        <Show on={phase === 4}><Chip x={256} y={202} w={150} h={18} tone="ok" s={8}>sent · reference confirmed ✓</Chip></Show>
        {phase === 4 && <Mover path={[[372, 176], [400, 174], [426, 172]]} dur={0.9}><Coin r={6} kind="taka" /></Mover>}
      </Focus>

      {/* earnings and trust */}
      <Focus on={phase === 3}>
        <Card x={14} y={246} w={452} h={44} r={12} lift={phase === 3} />
        <Txt x={30} y={272} s={8.5} w={800} c={C.faint} letterSpacing="0.05em">EARNINGS</Txt>
        <Count x={96} y={273} value={phase >= 3 ? 41.535 : 41.52} decimals={3} instant={phase === 0} s={12} w={800} />
        <Show on={phase >= 3}><Chip x={160} y={259} w={56} h={18} tone="ok" s={8}>+$0.015</Chip></Show>
        <Txt x={256} y={272} s={8.5} w={800} c={C.faint} letterSpacing="0.05em">TRUST SCORE</Txt>
        <Txt x={342} y={273} s={12} w={800} c={phase >= 3 ? C.ok : C.ink}>{phase >= 3 ? '0.98' : '0.97'}</Txt>
        <Show on={phase >= 3}><Chip x={378} y={259} w={44} h={18} tone="ok" s={8}>+0.01</Chip></Show>
      </Focus>

      <Caption x={14} y={302} w={452} steps={AGENT_STEPS} phase={phase} />
    </Stage>
  );
}

/* ── SMS forwarder spec ───────────────────────────────────────────────────
   "The forwarder app spec — API contract, delivery guarantees, and device
   pairing." */
const FWD_STEPS = [
  'Device pairing — paste the sk_agtdev_… token once',
  'API contract — POST the raw SMS with X-Agent-Token',
  'Delivery — queued on the phone first, retried with backoff',
  'Sent twice? Deduped on its TrxID — counted once',
] as const;

export function SmsForwardArt() {
  const { ref, phase } = useStory([2600, 2600, 3000, 3200]);
  const offline = phase === 2;
  return (
    <Stage svgRef={ref} w={480} h={300} maxW={520} label="The SMS forwarder: the phone is paired once by pasting a device token from the agent portal; each payment SMS is POSTed raw to FastKesh with the X-Agent-Token header; every message is queued on the phone before sending and retried with backoff while offline; a message sent twice is deduplicated on its transaction id and counted once.">
      {/* the agent's phone */}
      <rect x={20} y={20} width={110} height={196} rx={20} fill={C.card} stroke={C.line} strokeWidth={1.5} />
      <rect x={59} y={28} width={32} height={5} rx={2.5} fill={C.line} />
      <Txt x={75} y={52} s={8.5} w={800} a="middle" c={C.blue}>Forwarder</Txt>
      <Panel k={phase}>
        {phase === 0 && (
          <>
            <Txt x={32} y={76} s={7.5} w={700} c={C.muted}>Device token</Txt>
            <rect x={30} y={82} width={90} height={22} rx={6} fill={C.panel} stroke={C.blueMid} />
            <Txt x={38} y={96.5} s={7.5} w={600} mono>sk_agtdev_…</Txt>
            <rect x={30} y={112} width={90} height={22} rx={6} fill={C.blue} />
            <Txt x={75} y={126.5} s={8} w={700} c="#fff" a="middle">Send test</Txt>
            <Chip x={30} y={146} w={90} h={18} tone="ok" s={8}>paired ✓</Chip>
          </>
        )}
        {phase >= 1 && (
          <>
            {[0, 1].map((k) => (
              <motion.g key={k} initial={false} animate={{ opacity: k === 1 && phase < 2 ? 0 : 1 }}>
                <rect x={30} y={66 + k * 54} width={90} height={46} rx={8} fill={C.takaSoft} stroke="#cfe9b8" />
                <Txt x={38} y={80 + k * 54} s={7} w={600} c={C.text}>bKash: received</Txt>
                <Txt x={38} y={94 + k * 54} s={9} w={800}>{k === 0 ? 'Tk 2,856.47' : 'Tk 1,142.58'}</Txt>
                <Txt x={38} y={106 + k * 54} s={6.5} w={600} c={C.muted} mono>{k === 0 ? 'TrxID 8N7A6D' : 'TrxID 9K2B1C'}</Txt>
              </motion.g>
            ))}
            {phase === 2 && <Chip x={30} y={180} w={90} h={18} tone="amber" s={7.5}>offline · 1 queued</Chip>}
            {phase === 3 && <Chip x={30} y={180} w={90} h={18} tone="ok" s={7.5}>all delivered</Chip>}
          </>
        )}
      </Panel>
      <Txt x={75} y={232} s={7.5} w={600} c={C.muted} a="middle">your phone · your SIM</Txt>

      {/* FastKesh */}
      <Card x={316} y={20} w={150} h={196} r={16} />
      <Txt x={332} y={44} s={10} w={800}>FastKesh</Txt>
      <Panel k={phase}>
        {phase === 0 && (
          <>
            <Txt x={332} y={66} s={8} w={600} c={C.muted}>Agent portal →</Txt>
            <Txt x={332} y={80} s={9} w={700}>SMS Forwarder</Txt>
            <Chip x={332} y={90} w={120} h={20} tone="ok" s={8} mono>token issued ✓</Chip>
            <Txt x={332} y={128} s={8} w={600} c={C.muted}>revocable per device</Txt>
            <Txt x={332} y={142} s={8} w={600} c={C.muted}>up to 5 devices</Txt>
          </>
        )}
        {phase === 1 && (
          <>
            <Txt x={332} y={66} s={7.5} w={600} c={C.text} mono>POST …/sms-gateway/forward</Txt>
            <Txt x={332} y={82} s={7.5} w={600} c={C.text} mono>X-Agent-Token ✓</Txt>
            <Txt x={332} y={98} s={7.5} w={600} c={C.muted} mono>{'{ sender, message }'}</Txt>
            <Chip x={332} y={110} w={104} h={20} tone="ok" s={8} mono>200 · matched</Chip>
            <Txt x={332} y={150} s={8} w={600} c={C.muted}>FastKesh parses it;</Txt>
            <Txt x={332} y={164} s={8} w={600} c={C.muted}>the app only delivers.</Txt>
          </>
        )}
        {phase === 2 && (
          <>
            <Txt x={332} y={66} s={8.5} w={700} c={C.amber}>No network yet</Txt>
            <Txt x={332} y={84} s={8} w={600} c={C.muted}>retries at</Txt>
            <Txt x={332} y={100} s={8} w={700} mono>5s · 30s · 2m</Txt>
            <Txt x={332} y={114} s={8} w={700} mono>10m · 30m · hourly</Txt>
            <Txt x={332} y={140} s={8} w={600} c={C.muted}>survives a reboot —</Txt>
            <Txt x={332} y={154} s={8} w={600} c={C.muted}>queued before sending</Txt>
          </>
        )}
        {phase === 3 && (
          <>
            <Txt x={332} y={66} s={8} w={600} c={C.muted}>TrxID 8N7A6D, again</Txt>
            <Chip x={332} y={76} w={120} h={20} tone="slate" s={8}>same sightingId</Chip>
            <Txt x={332} y={118} s={9} w={800} c={C.ok}>counted once ✓</Txt>
            <Txt x={332} y={140} s={8} w={600} c={C.muted}>re-sending is harmless</Txt>
          </>
        )}
      </Panel>

      {/* the link between them */}
      <Wire d="M132 110 H312" on={!offline} color={phase === 0 ? C.faint : C.taka} dash={phase === 0 ? '4 4' : undefined} arrow={phase === 0 ? undefined : 'green'} />
      <Show on={offline}>
        <path d="M132 110 H312" stroke={C.red} strokeWidth={2} strokeDasharray="4 4" />
        <Cross x={222} y={110} r={9} />
      </Show>
      {phase === 0 && <Mover path={[[312, 110], [222, 110], [132, 110]]} dur={1.2}><Chip x={-30} y={-9} w={60} h={18} tone="blue" s={7} mono>token</Chip></Mover>}
      {phase === 1 && <Mover path={[[132, 110], [222, 110], [312, 110]]} dur={1}><circle r={4} fill={C.taka} /></Mover>}
      {phase === 3 && (
        <>
          <Mover path={[[132, 110], [222, 110], [312, 110]]} dur={1}><circle r={4} fill={C.taka} /></Mover>
          <Mover path={[[132, 110], [222, 110], [312, 110]]} dur={1} delay={1.1}><circle r={4} fill={C.faint} /></Mover>
        </>
      )}

      <Caption x={14} y={256} w={452} steps={FWD_STEPS} phase={phase} />
    </Stage>
  );
}
