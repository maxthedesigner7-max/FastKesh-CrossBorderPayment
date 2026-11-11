import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';

/* Answers follow docs/merchant-guide.md. */
const QA = [
  {
    q: 'Who can use FastKesh?',
    a: 'Businesses abroad that sell to customers in Bangladesh. We don’t onboard gambling, betting, adult content, unlicensed forex, crypto exchanges or unlicensed lending.',
  },
  {
    q: 'Do I need a company or bank account in Bangladesh?',
    a: 'No. You price in USD and hold a USD balance. You never touch taka, mobile-money APIs or FX yourself.',
  },
  {
    q: 'What does it cost?',
    a: 'A small spread on the exchange rate, most of which is rebated to you at settlement — about $0.05 net on a $25 payment. No per-transaction card fees, no setup or monthly fees.',
  },
  {
    q: 'How fast do I get the money?',
    a: 'Your USD balance is credited seconds after the customer pays. Withdrawing to USDT takes minutes; a taka bank withdrawal is slower.',
  },
  {
    q: 'What if a customer pays the wrong amount?',
    a: 'It won’t auto-confirm. It waits in the confirmation queue, where our operations team matches it or fails it.',
  },
  {
    q: 'What if my server misses a webhook?',
    a: 'Deliveries retry with backoff, and the events feed lists every change since any time you choose — so you can always reconcile.',
  },
];

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-mist">
      {QA.map((item, i) => {
        const on = open === i;
        return (
          <div key={item.q}>
            <button
              onClick={() => setOpen(on ? null : i)}
              aria-expanded={on}
              className="flex w-full items-center justify-between gap-6 px-5 py-5 text-left md:px-7"
            >
              <span className={`font-semibold transition-colors ${on ? 'text-ink' : 'text-slate-700'}`}>{item.q}</span>
              <motion.span
                animate={{ rotate: on ? 45 : 0 }}
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border ${
                  on ? 'border-primary/40 bg-primary/10 text-primary-dark' : 'border-line text-slate-600'
                }`}
              >
                <Plus size={15} />
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <p className="px-5 pb-5 pr-16 text-sm leading-relaxed text-slate-600 md:px-7">{item.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
