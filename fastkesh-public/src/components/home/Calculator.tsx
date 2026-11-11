import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, Clock, Info } from 'lucide-react';
import { WALLET_COLOR } from './feed';
import type { Wallet } from './feed';

/*
 * "What would I receive?" — the site's worked example made interactive.
 * Illustrative rate: base 112.00 + 2% spread = 114.24 BDT per USD. Each
 * payment also carries a unique 1–99 paisa marker (shown as ৳0.47).
 * Of the 2% spread, 90% is rebated to the merchant, so the merchant is
 * credited 99.8% of the price ($24.95 on $25.00).
 */
const RATE = 114.24;
const MARKER = 0.47;
const CREDIT = 0.998;
const PRESETS = [10, 25, 100, 500];
const WALLETS: Wallet[] = ['bKash', 'Nagad', 'Rocket'];

const money = (v: number, d = 2) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

export default function Calculator({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const [raw, setRaw] = useState('25.00');
  const [wallet, setWallet] = useState<Wallet>('bKash');

  const parsed = Number(raw.replace(/,/g, ''));
  const usd = Number.isFinite(parsed) ? Math.min(Math.max(parsed, 0), 100000) : 0;
  const valid = usd >= 0.01;
  const pays = Math.round(usd * RATE * 100) / 100 + MARKER;
  const credited = Math.round(usd * CREDIT * 100) / 100;
  const net = Math.round((usd - credited) * 100) / 100;

  const dark = tone === 'dark';
  const shell = dark
    ? 'border-white/10 bg-white text-ink shadow-2xl shadow-black/30'
    : 'border-line bg-white text-ink shadow-[0_30px_60px_-32px_rgba(12,59,40,0.35)]';

  return (
    <div className={`rounded-3xl border p-5 sm:p-7 ${shell}`}>
      {/* you charge */}
      <label htmlFor="calc-usd" className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
        You charge
      </label>
      <div className="mt-2 flex items-center gap-3 rounded-2xl border border-line bg-mist px-4 py-3 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15">
        <span className="font-display text-3xl font-extrabold text-slate-400">$</span>
        <input
          id="calc-usd"
          inputMode="decimal"
          value={raw}
          onChange={(e) => setRaw(e.target.value.replace(/[^0-9.,]/g, ''))}
          onBlur={() => valid && setRaw(money(usd))}
          className="w-full min-w-0 bg-transparent font-display text-3xl font-extrabold tabular-nums text-ink outline-none"
          aria-describedby="calc-note"
        />
        <span className="rounded-lg bg-white px-2.5 py-1 text-sm font-bold text-slate-600 ring-1 ring-line">USD</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p}
            onClick={() => setRaw(money(p))}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              usd === p ? 'bg-primary text-white' : 'bg-mist text-slate-600 ring-1 ring-line hover:text-ink'
            }`}
          >
            ${p}
          </button>
        ))}
      </div>

      <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
        <span className="h-px flex-1 bg-line" />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 font-semibold text-primary-dark">
          <ArrowDown size={13} /> 1 USD = {RATE.toFixed(2)} BDT
        </span>
        <span className="h-px flex-1 bg-line" />
      </div>

      {/* customer pays */}
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Customer pays</span>
        <div className="flex gap-1">
          {WALLETS.map((w) => (
            <button
              key={w}
              onClick={() => setWallet(w)}
              aria-pressed={wallet === w}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                wallet === w ? 'bg-ink text-white' : 'text-slate-500 hover:text-ink'
              }`}
            >
              <i className="h-1.5 w-1.5 rounded-full" style={{ background: WALLET_COLOR[w] }} /> {w}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-3 rounded-2xl border border-line px-4 py-3">
        <motion.span
          key={valid ? pays.toFixed(2) : 'x'}
          initial={{ opacity: 0.4, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-display text-3xl font-extrabold tabular-nums text-ink"
        >
          {valid ? (
            <>
              ৳{money(pays).slice(0, -2)}
              <span className="text-lime">{money(pays).slice(-2)}</span>
            </>
          ) : (
            '—'
          )}
        </motion.span>
        <span className="text-xs text-slate-500">in {wallet}</span>
      </div>

      {/* you get */}
      <div className="mt-5 rounded-2xl bg-gradient-to-br from-primary to-primary-dark p-4 text-white">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.14em] text-white/75">
          <span>You’re credited</span>
          <span className="inline-flex items-center gap-1 normal-case tracking-normal">
            <Clock size={12} /> in seconds
          </span>
        </div>
        <motion.div
          key={valid ? credited.toFixed(2) : 'x'}
          initial={{ opacity: 0.4, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-1 font-display text-4xl font-extrabold tabular-nums"
        >
          {valid ? `$${money(credited)}` : '—'}
        </motion.div>
        <div className="mt-1 text-xs text-white/80">
          Net cost {valid ? `$${money(net)}` : '—'} · no card fees, no monthly fee
        </div>
      </div>

      <p id="calc-note" className="mt-4 flex gap-1.5 text-[11px] leading-relaxed text-slate-500">
        <Info size={13} className="mt-px shrink-0" />
        Illustrative: base rate 112.00 + a 2% spread, 90% of it rebated. The .{String(MARKER).split('.')[1]} is the
        payment’s unique paisa marker. Your live rate is set by FastKesh.
      </p>
    </div>
  );
}
