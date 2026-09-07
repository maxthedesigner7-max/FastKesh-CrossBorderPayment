import { ArrowRight, Smartphone, Users, Wallet } from 'lucide-react';

const NODES = [
  {
    icon: Smartphone,
    title: 'Customer pays',
    detail: 'The exact taka amount, from their bKash, Nagad or Rocket app.',
  },
  {
    icon: Users,
    title: 'Agent absorbs it',
    detail: 'A local agent holding pre-funded USD float takes the payment.',
  },
  {
    icon: Wallet,
    title: 'You hold USD',
    detail: 'The ledger moves USD from the agent to you in one transaction.',
  },
];

export default function FlowDiagram({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? '' : 'card-soft'}>
      <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-stretch">
        {NODES.map((n, i) => (
          <div key={n.title} className="contents">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <n.icon size={16} />
              </span>
              <div className="mt-3 text-sm font-bold text-slate-900">{n.title}</div>
              <div className="mt-1 text-xs text-slate-500 leading-relaxed">{n.detail}</div>
            </div>
            {i < NODES.length - 1 && (
              <div className="flex items-center justify-center py-1 md:py-0">
                <ArrowRight size={18} className="text-slate-300 rotate-90 md:rotate-0" />
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-slate-500">
        Nothing crosses a border in real time — the money is pre-positioned on both sides, and
        only a ledger entry moves. A <span className="font-semibold text-slate-700">payment.succeeded</span>{' '}
        webhook confirms it.
      </p>
    </div>
  );
}
