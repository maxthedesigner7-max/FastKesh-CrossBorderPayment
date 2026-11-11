import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

/*
 * Sample data for the home page's dashboard mock-up. Every row follows the
 * site's worked example: USD price × 114.24 plus a 1–99 paisa marker is what
 * the customer pays; the merchant is credited 99.8% of the USD price.
 */
export type Wallet = 'bKash' | 'Nagad' | 'Rocket';
export type Stage = 'ASSIGNED' | 'PENDING_MATCH' | 'COMPLETED';

const POOL: { wallet: Wallet; usd: number; bdt: number; credited: number }[] = [
  { wallet: 'bKash', usd: 25, bdt: 2856.47, credited: 24.95 },
  { wallet: 'Nagad', usd: 10, bdt: 1142.58, credited: 9.98 },
  { wallet: 'Rocket', usd: 54.38, bdt: 6213.1, credited: 54.27 },
  { wallet: 'bKash', usd: 30, bdt: 3427.91, credited: 29.94 },
  { wallet: 'Nagad', usd: 50, bdt: 5712.83, credited: 49.9 },
  { wallet: 'Rocket', usd: 15, bdt: 1713.66, credited: 14.97 },
];

export const WALLET_COLOR: Record<Wallet, string> = {
  bKash: '#e2136e',
  Nagad: '#f7941d',
  Rocket: '#8c3494',
};

export type FeedRow = {
  key: number;
  order: string;
  wallet: Wallet;
  usd: number;
  bdt: number;
  credited: number;
  stage: Stage;
};

const START = 2;
const BASE_BALANCE = 12480;

/* Payment n's row, given how many ticks old it is. */
function row(n: number, age: number): FeedRow {
  const p = POOL[n % POOL.length];
  return {
    key: n,
    order: `order-${10432 + n}`,
    ...p,
    stage: age === 0 ? 'ASSIGNED' : age === 1 ? 'PENDING_MATCH' : 'COMPLETED',
  };
}

/*
 * Advances the feed every `every` ms while the element is on screen. Each tick
 * a new payment opens, the previous one starts confirming, and the one before
 * completes and is credited to the balance.
 */
export function useFeed<T extends Element = HTMLDivElement>(every = 2200, rows = 5) {
  const ref = useRef<T>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduce = !!useReducedMotion();
  const [t, setT] = useState(START + 3);

  useEffect(() => {
    if (!inView || reduce) return;
    const id = window.setTimeout(() => setT((v) => v + 1), every);
    return () => window.clearTimeout(id);
  }, [t, inView, reduce, every]);

  const list: FeedRow[] = [];
  for (let age = 0; age < rows && t - age >= 0; age++) list.push(row(t - age, age));

  let balance = BASE_BALANCE;
  for (let n = 0; n <= t - 2; n++) balance += POOL[n % POOL.length].credited;
  const last = row(t - 2, 2);

  return {
    ref,
    rows: list,
    balance: Math.round(balance * 100) / 100,
    lastCredit: last.credited,
    count: 36 + t,
    tick: t,
  };
}

export function fmtUsd(v: number) {
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function fmtBdt(v: number) {
  return `৳${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
