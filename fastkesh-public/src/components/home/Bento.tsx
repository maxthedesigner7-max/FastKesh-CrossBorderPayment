import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { useStory } from '../art/story';
import { RailsArt } from '../art/home';

const SPEED = ['Customer pays', 'Matched', 'Credited'] as const;

function SpeedSteps() {
  const { ref, phase } = useStory<HTMLDivElement>([1100, 1100, 2200, 900]);
  return (
    <div ref={ref} className="mt-6 space-y-2.5" aria-label="Customer pays, the payment is matched, your balance is credited.">
      {SPEED.map((s, i) => {
        const done = phase > i || phase === 3;
        const now = phase === i;
        return (
          <div key={s} className="flex items-center gap-3">
            <motion.span
              initial={false}
              animate={{
                backgroundColor: done ? 'rgba(22,163,74,1)' : now ? 'rgba(22,163,74,0.12)' : 'rgba(244,249,245,1)',
                borderColor: done || now ? 'rgba(22,163,74,0.6)' : 'rgba(226,235,229,1)',
              }}
              className="grid h-6 w-6 place-items-center rounded-full border"
            >
              {done && <Check size={13} strokeWidth={3} className="text-white" />}
            </motion.span>
            <span className={`text-sm font-medium ${done || now ? 'text-ink' : 'text-slate-500'}`}>{s}</span>
            {i === 2 && (
              <motion.span
                initial={false}
                animate={{ opacity: done ? 1 : 0 }}
                className="ml-auto font-mono text-sm font-bold text-emerald-600"
              >
                +$24.95
              </motion.span>
            )}
          </div>
        );
      })}
    </div>
  );
}

const NOT_NEEDED = ['A Bangladeshi company', 'Card rails', 'A treasury team', 'Mobile-money contracts'];

export default function Bento() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* matching */}
      <div className="panel relative overflow-hidden p-6 md:p-8 lg:col-span-2 lg:row-span-2">
        <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-600">
          <span className="live-dot" /> Confirmation engine
        </span>
        <h3 className="mt-3 max-w-md text-2xl leading-tight md:text-3xl">Every payment, matched to the paisa</h3>
        <p className="mt-2 max-w-md text-sm text-slate-600">
          Each open payment gets a unique paisa marker. Whichever rail sees the money, it matches exactly one order.
        </p>
        <div className="mt-6 rounded-xl border border-line bg-mist p-2 sm:p-4">
          <RailsArt />
        </div>
      </div>

      {/* net cost */}
      <div className="panel p-6 md:p-7">
        <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Net cost</div>
        <div className="mt-3 font-display text-5xl font-extrabold text-ink">
          $0.05
        </div>
        <div className="mt-1 text-sm text-slate-600">on a $25.00 payment</div>
        <div className="mt-6 space-y-2.5">
          <div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>Price</span>
              <span className="font-mono text-slate-600">$25.00</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-slate-300" />
          </div>
          <div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>You’re credited</span>
              <span className="font-mono text-primary-dark">$24.95</span>
            </div>
            <motion.div
              initial={{ width: '0%' }}
              whileInView={{ width: '99.8%' }}
              viewport={{ once: true }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
              className="mt-1 h-2 rounded-full bg-primary"
            />
          </div>
        </div>
        <div className="tag mt-5 border-primary/25 text-primary-dark">Most of the spread rebated</div>
      </div>

      {/* speed */}
      <div className="panel p-6 md:p-7">
        <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Speed</div>
        <div className="mt-3 font-display text-5xl font-extrabold text-ink">Seconds</div>
        <div className="mt-1 text-sm text-slate-600">from payment to USD balance</div>
        <SpeedSteps />
      </div>

      {/* settlement */}
      <div className="panel p-6 md:p-7">
        <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Payout</div>
        <h3 className="mt-3 text-xl">USDT or taka — your call</h3>
        <div className="mt-5 space-y-2.5">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-mist p-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-teal/15 font-bold text-teal">₮</span>
            <div>
              <div className="text-sm font-semibold text-ink">USDT on TRON</div>
              <div className="text-xs text-slate-500">To your own wallet · minutes</div>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-line bg-mist p-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-500/10 font-bold text-emerald-700">৳</span>
            <div>
              <div className="text-sm font-semibold text-ink">Bangladeshi bank</div>
              <div className="text-xs text-slate-500">In taka, from the dashboard</div>
            </div>
          </div>
        </div>
      </div>

      {/* what you don't need */}
      <div className="panel flex flex-col gap-5 p-6 md:flex-row md:items-center md:p-7 lg:col-span-2">
        <div className="shrink-0">
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">What you don’t need</div>
          <div className="mt-1 text-lg font-bold text-ink">Just one API key</div>
        </div>
        <div className="flex flex-wrap gap-2 md:ml-auto">
          {NOT_NEEDED.map((n) => (
            <span
              key={n}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-mist px-3 py-1.5 text-sm text-slate-600"
            >
              <X size={13} className="text-red-600" />
              <span className="line-through decoration-red-400/60">{n}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
