/*
 * Illustration palette. One colour per kind of thing, used the same way in
 * every picture on the site:
 *   blue  — USD and FastKesh (brand green) green — taka (৳, olive lime)
 *   teal  — USDT on TRON                 amber — pending / waiting
 *   red   — failed / refused             ok    — confirmed / complete
 */
export const C = {
  /* text, lines and surfaces — white ground, green-tinted neutrals */
  ink: '#0f2a1d',
  text: '#334a3e',
  muted: '#64786c',
  faint: '#9aada1',
  line: '#dde8e0',
  panel: '#f4f9f5',
  card: '#ffffff',
  term: '#0c1f16',
  white: '#ffffff',

  /* "blue" is the FastKesh / USD colour — the brand green on this site */
  blue: '#16a34a',
  blueDeep: '#15803d',
  blueSoft: '#ecfdf3',
  blueMid: '#b7ebc8',

  /* taka — an olive lime, kept distinct from the brand green */
  taka: '#65a30d',
  takaBright: '#a3e635',
  takaSoft: '#f4fbe6',

  usdt: '#0d9488',
  usdtSoft: '#e6f7f5',

  ok: '#059669',
  okSoft: '#ecfdf5',
  amber: '#d97706',
  amberSoft: '#fff7ed',
  red: '#dc2626',
  redSoft: '#fef2f2',
} as const;

export const EASE = [0.22, 1, 0.36, 1] as const;

export const SANS = 'Inter, system-ui, -apple-system, sans-serif';
export const MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

/** Money as the site prints it: $24.95, ৳2,856.47, ₮150.00. */
export function money(v: number, symbol = '$', decimals = 2): string {
  const s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return `${v < 0 ? '−' : ''}${symbol}${s}`;
}
