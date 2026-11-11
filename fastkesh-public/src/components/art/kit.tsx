import { useEffect, useId } from 'react';
import type { ReactNode, Ref, SVGProps } from 'react';
import { motion, useMotionValue, useTransform, animate, useReducedMotion } from 'framer-motion';
import { C, EASE, MONO, SANS, money } from './palette';
import { ArtIds, useArtUrl } from './story';

/* ── The canvas ─────────────────────────────────────────────────────────── */

export function Stage({
  svgRef,
  w,
  h,
  label,
  maxW = 480,
  className = '',
  children,
}: {
  svgRef?: Ref<SVGSVGElement>;
  w: number;
  h: number;
  label: string;
  maxW?: number;
  className?: string;
  children: ReactNode;
}) {
  const p = 'fk' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const marker = (name: string, color: string) => (
    <marker id={`${p}-${name}`} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
      <path d="M0 0 L6 3 L0 6 z" fill={color} />
    </marker>
  );
  return (
    <ArtIds.Provider value={p}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={label}
        className={`mx-auto block h-auto w-full ${className}`}
        style={{ maxWidth: maxW, fontFamily: SANS }}
      >
        <defs>
          <linearGradient id={`${p}-blue`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#22c55e" />
            <stop offset="1" stopColor={C.blueDeep} />
          </linearGradient>
          <linearGradient id={`${p}-taka`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#84cc16" />
            <stop offset="1" stopColor="#bef264" />
          </linearGradient>
          <linearGradient id={`${p}-usdt`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2bb5a3" />
            <stop offset="1" stopColor="#0f7f73" />
          </linearGradient>
          <linearGradient id={`${p}-sheen`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#f6faf7" />
          </linearGradient>
          <filter id={`${p}-shadow`} x="-30%" y="-30%" width="160%" height="170%">
            <feDropShadow dx="0" dy="8" stdDeviation="9" floodColor="#0c3b28" floodOpacity="0.10" />
          </filter>
          <filter id={`${p}-lift`} x="-30%" y="-30%" width="160%" height="170%">
            <feDropShadow dx="0" dy="12" stdDeviation="12" floodColor="#16a34a" floodOpacity="0.22" />
          </filter>
          {marker('a-blue', C.blue)}
          {marker('a-slate', C.faint)}
          {marker('a-green', C.taka)}
          {marker('a-amber', C.amber)}
          {marker('a-red', C.red)}
          {marker('a-teal', C.usdt)}
        </defs>
        {children}
      </svg>
    </ArtIds.Provider>
  );
}

/* ── Shapes ─────────────────────────────────────────────────────────────── */

export function Card({
  x,
  y,
  w,
  h,
  r = 16,
  fill = C.card,
  stroke = C.line,
  shadow = true,
  lift = false,
  strokeWidth = 1,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  fill?: string;
  stroke?: string;
  shadow?: boolean;
  lift?: boolean;
  strokeWidth?: number;
}) {
  const url = useArtUrl();
  return (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx={r}
      fill={fill === 'sheen' ? url('sheen') : fill}
      stroke={stroke}
      strokeWidth={strokeWidth}
      filter={lift ? url('lift') : shadow ? url('shadow') : undefined}
    />
  );
}

type TxtProps = Omit<SVGProps<SVGTextElement>, 'ref'> & {
  s?: number;
  w?: number;
  c?: string;
  a?: 'start' | 'middle' | 'end';
  mono?: boolean;
};

export function Txt({ s = 11, w = 600, c = C.ink, a = 'start', mono = false, children, ...rest }: TxtProps) {
  return (
    <text
      fontSize={s}
      fontWeight={w}
      fill={c}
      textAnchor={a}
      fontFamily={mono ? MONO : undefined}
      style={{ fontVariantNumeric: 'tabular-nums' }}
      {...rest}
    >
      {children}
    </text>
  );
}

/* A coin: ৳ taka, $ USD, ₮ USDT. Drawn centred on (x, y). */
export function Coin({ x = 0, y = 0, r = 11, kind }: { x?: number; y?: number; r?: number; kind: 'taka' | 'usd' | 'usdt' }) {
  const url = useArtUrl();
  const fill = kind === 'taka' ? url('taka') : kind === 'usdt' ? url('usdt') : url('blue');
  const glyph = kind === 'taka' ? '৳' : kind === 'usdt' ? '₮' : '$';
  const ink = kind === 'taka' ? '#14532d' : '#fff';
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={fill} stroke={C.card} strokeWidth={1.5} />
      <text x={x} y={y + r * 0.38} fontSize={r * 1.05} fontWeight={800} fill={ink} textAnchor="middle">
        {glyph}
      </text>
    </g>
  );
}

const TONES = {
  blue: { bg: C.blueSoft, fg: C.blue, line: C.blueMid },
  green: { bg: C.takaSoft, fg: C.taka, line: '#d9efb5' },
  teal: { bg: C.usdtSoft, fg: C.usdt, line: '#b5e5df' },
  ok: { bg: C.okSoft, fg: C.ok, line: '#bbe5c8' },
  amber: { bg: C.amberSoft, fg: C.amber, line: '#fcd9a8' },
  red: { bg: C.redSoft, fg: C.red, line: '#fecaca' },
  slate: { bg: '#eef4f0', fg: C.muted, line: C.line },
  ink: { bg: C.term, fg: '#fff', line: C.term },
} as const;
export type Tone = keyof typeof TONES;

/* A rounded label. Colours animate when `tone` changes. */
export function Chip({
  x,
  y,
  w,
  h = 22,
  tone = 'slate',
  children,
  mono = false,
  s = 10,
  bold = 700,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  tone?: Tone;
  children: ReactNode;
  mono?: boolean;
  s?: number;
  bold?: number;
}) {
  const t = TONES[tone];
  return (
    <g>
      <motion.rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={h / 2}
        initial={false}
        animate={{ fill: t.bg, stroke: t.line }}
        transition={{ duration: 0.35 }}
      />
      <motion.text
        x={x + w / 2}
        y={y + h / 2 + s * 0.36}
        fontSize={s}
        fontWeight={bold}
        textAnchor="middle"
        fontFamily={mono ? MONO : undefined}
        initial={false}
        animate={{ fill: t.fg }}
        transition={{ duration: 0.35 }}
      >
        {children}
      </motion.text>
    </g>
  );
}

/* A check mark in a disc that draws itself when `on`. */
export function Tick({ x, y, r = 10, on = true, color = C.ok }: { x: number; y: number; r?: number; on?: boolean; color?: string }) {
  return (
    <g>
      <motion.circle
        cx={x}
        cy={y}
        r={r}
        initial={false}
        animate={{ fill: on ? color : C.card, stroke: on ? color : C.line }}
        strokeWidth={1.5}
        transition={{ duration: 0.3 }}
      />
      <motion.path
        d={`M${x - r * 0.42} ${y + r * 0.02} l${r * 0.3} ${r * 0.3} l${r * 0.55} ${-r * 0.62}`}
        stroke="#fff"
        strokeWidth={Math.max(1.8, r * 0.22)}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={false}
        animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
        transition={{ duration: 0.4, ease: EASE }}
      />
    </g>
  );
}

/* A cross in a disc (refused / rolled back / not charged). */
export function Cross({ x, y, r = 10, on = true, color = C.red }: { x: number; y: number; r?: number; on?: boolean; color?: string }) {
  const k = r * 0.38;
  return (
    <motion.g initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.3 }}>
      <circle cx={x} cy={y} r={r} fill={color} />
      <path d={`M${x - k} ${y - k} L${x + k} ${y + k} M${x + k} ${y - k} L${x - k} ${y + k}`} stroke="#fff" strokeWidth={Math.max(1.8, r * 0.22)} strokeLinecap="round" />
    </motion.g>
  );
}

/* A strike-through line that draws across (x1→x2) when `on`. */
export function Strike({ x1, x2, y, on, color = C.red }: { x1: number; x2: number; y: number; on: boolean; color?: string }) {
  return (
    <motion.path
      d={`M${x1} ${y} L${x2} ${y}`}
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      initial={false}
      animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
      transition={{ duration: 0.45, ease: EASE }}
    />
  );
}

/* A connector that draws itself when `on` (and stays drawn). */
export function Wire({
  d,
  on = true,
  color = C.line,
  width = 2,
  dash,
  arrow,
}: {
  d: string;
  on?: boolean;
  color?: string;
  width?: number;
  dash?: string;
  arrow?: 'blue' | 'slate' | 'green' | 'amber' | 'red' | 'teal';
}) {
  const url = useArtUrl();
  /* An "off" wire must vanish completely: at pathLength 0 its arrowhead marker
     and round cap would otherwise still paint. Dashed wires fade rather than
     draw, because animating pathLength overwrites strokeDasharray. */
  const animate = dash ? { opacity: on ? 1 : 0 } : { pathLength: on ? 1 : 0, opacity: on ? 1 : 0 };
  return (
    <motion.path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeLinecap="round"
      markerEnd={arrow ? url(`a-${arrow}`) : undefined}
      initial={false}
      animate={animate}
      transition={{ duration: 0.6, ease: EASE }}
    />
  );
}

/* A horizontal meter whose fill animates to `value` (0..1). */
export function Bar({
  x,
  y,
  w,
  h = 10,
  value,
  fill,
  track = C.blueSoft,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  value: number;
  fill: 'blue' | 'taka' | 'usdt' | string;
  track?: string;
}) {
  const url = useArtUrl();
  const paint = fill === 'blue' || fill === 'taka' || fill === 'usdt' ? url(fill) : fill;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={track} />
      <motion.rect
        x={x}
        y={y}
        height={h}
        rx={h / 2}
        fill={paint}
        initial={false}
        animate={{ width: Math.max(h, w * Math.min(1, Math.max(0, value))) }}
        transition={{ duration: 0.9, ease: EASE }}
      />
    </g>
  );
}

/*
 * A number that counts to `value` whenever it changes (instantly under reduced
 * motion, or when `instant` — use that for a story's reset back to phase 0).
 * `from` makes it count up from that value when it mounts.
 */
export function Count({
  value,
  from,
  instant = false,
  symbol = '$',
  decimals = 2,
  plus = false,
  ...t
}: { value: number; from?: number; instant?: boolean; symbol?: string; decimals?: number; plus?: boolean } & Omit<TxtProps, 'children'>) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(from ?? value);
  const text = useTransform(mv, (v) => (plus && v > 0 ? '+' : '') + money(v, symbol, decimals));
  useEffect(() => {
    const c = animate(mv, value, { duration: reduce || instant ? 0 : 0.9, ease: EASE });
    return () => c.stop();
  }, [value, mv, reduce, instant]);
  const { s = 11, w = 700, c = C.ink, a = 'start', mono, ...rest } = t;
  return (
    <motion.text
      fontSize={s}
      fontWeight={w}
      fill={c}
      textAnchor={a}
      fontFamily={mono ? MONO : undefined}
      style={{ fontVariantNumeric: 'tabular-nums' }}
      {...(rest as object)}
    >
      {text}
    </motion.text>
  );
}

/*
 * Something that travels along a list of points once, from the moment it
 * mounts — mount it in the phase it belongs to. Its children are drawn
 * around (0, 0).
 */
export function Mover({
  path,
  dur = 1.1,
  delay = 0,
  fade = true,
  children,
}: {
  path: [number, number][];
  dur?: number;
  delay?: number;
  fade?: boolean;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  const xs = path.map((p) => p[0]);
  const ys = path.map((p) => p[1]);
  return (
    <motion.g
      initial={{ x: xs[0], y: ys[0], opacity: 0 }}
      animate={{ x: xs, y: ys, opacity: fade ? [0, 1, 1, 0] : [0, 1, 1, 1] }}
      transition={{
        duration: dur,
        delay,
        ease: 'easeInOut',
        opacity: { duration: dur, delay, times: [0, 0.12, 0.85, 1] },
      }}
    >
      {children}
    </motion.g>
  );
}

/* Expanding ring, looping, while `on`. */
export function Pulse({ x, y, r = 8, on = true, color = C.blue }: { x: number; y: number; r?: number; on?: boolean; color?: string }) {
  const reduce = useReducedMotion();
  if (reduce || !on) return null;
  return (
    <motion.circle
      cx={x}
      cy={y}
      r={r}
      fill="none"
      stroke={color}
      strokeWidth={2}
      initial={{ scale: 1, opacity: 0.7 }}
      animate={{ scale: 2.4, opacity: 0 }}
      transition={{ duration: 1.3, repeat: Infinity, ease: 'easeOut' }}
      style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
    />
  );
}

/* Fades its children in when `on` (and out when not). */
export function Show({ on, children, dy = 0, dur = 0.4 }: { on: boolean; children: ReactNode; dy?: number; dur?: number }) {
  return (
    <motion.g
      initial={false}
      animate={{ opacity: on ? 1 : 0, y: on ? 0 : dy }}
      transition={{ duration: dur, ease: EASE }}
      style={{ pointerEvents: 'none' }}
    >
      {children}
    </motion.g>
  );
}

/*
 * The caption strip: one dot per phase and the words of the current one — the
 * clause of the copy the picture is acting out at that moment.
 */
export function Caption({
  x,
  y,
  w,
  steps,
  phase,
  dark = false,
}: {
  x: number;
  y: number;
  w: number;
  steps: readonly string[];
  phase: number;
  dark?: boolean;
}) {
  const i = Math.min(phase, steps.length - 1);
  const dotsW = steps.length * 11;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={30}
        rx={15}
        fill={dark ? 'rgba(255,255,255,0.06)' : C.card}
        stroke={dark ? 'rgba(255,255,255,0.12)' : C.line}
      />
      {steps.map((_, k) => (
        <motion.circle
          key={k}
          cx={x + 17 + k * 11}
          cy={y + 15}
          r={3.2}
          initial={false}
          animate={{ fill: k === i ? C.blue : k < i ? (dark ? '#86d19f' : C.blueMid) : dark ? 'rgba(255,255,255,0.18)' : C.line }}
          transition={{ duration: 0.3 }}
        />
      ))}
      <motion.text
        key={i}
        x={x + 17 + dotsW + 6}
        y={y + 19}
        fontSize={10.5}
        fontWeight={600}
        fill={dark ? '#e2e8f0' : C.ink}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        {steps[i]}
      </motion.text>
    </g>
  );
}

/* A phone outline; children are drawn in phone-local coordinates (0,0 = top-left). */
export function Phone({ x, y, w = 112, h = 196, children }: { x: number; y: number; w?: number; h?: number; children?: ReactNode }) {
  const url = useArtUrl();
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx={20} fill={C.card} stroke={C.line} strokeWidth={1.5} filter={url('shadow')} />
      <rect x={w / 2 - 16} y={7} width={32} height={5} rx={2.5} fill={C.line} />
      {children}
    </g>
  );
}

/* Small person glyph, centred on (x, y). */
export function Person({ x, y, color = C.blue, s = 1 }: { x: number; y: number; color?: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={-5} r={4.5} fill={color} />
      <path d="M-8 9 a8 8 0 0 1 16 0 z" fill={color} />
    </g>
  );
}

/* Small padlock, centred on (x, y). */
export function Lock({ x, y, color = C.faint, s = 1 }: { x: number; y: number; color?: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-3.2 -1 v-2.4 a3.2 3.2 0 0 1 6.4 0 v2.4" fill="none" stroke={color} strokeWidth={1.4} />
      <rect x={-4.6} y={-1.2} width={9.2} height={7} rx={1.6} fill={color} />
    </g>
  );
}

/* A border line between Bangladesh and abroad, with its two labels. */
export function Border({ x, y1, y2, left = 'Bangladesh', right = 'Abroad', on = true }: {
  x: number;
  y1: number;
  y2: number;
  left?: string;
  right?: string;
  on?: boolean;
}) {
  return (
    <g>
      <motion.path
        d={`M${x} ${y1} V${y2}`}
        stroke={C.faint}
        strokeWidth={1.5}
        strokeDasharray="3 5"
        initial={false}
        animate={{ opacity: on ? 1 : 0.35 }}
      />
      <Txt x={x - 8} y={y1 + 4} s={9} w={700} c={C.taka} a="end">{left}</Txt>
      <Txt x={x + 8} y={y1 + 4} s={9} w={700} c={C.blue}>{right}</Txt>
    </g>
  );
}

/* A labelled "Illustrative" tag: the site never shows a figure without one. */
export function Illustrative({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={66} height={16} rx={8} fill={C.blueSoft} />
      <Txt x={x + 33} y={y + 11} s={7.5} w={800} c={C.blue} a="middle" letterSpacing="0.06em">ILLUSTRATIVE</Txt>
    </g>
  );
}
