import type { ComponentType } from 'react';
import { BookOpen, Settings2, Store, Terminal, Users, Smartphone } from 'lucide-react';
import { getDocMeta } from '../lib/docs';
import { Appear } from './site';
import { PlatformMapArt, AgentFlowArt, OpsQueuesArt, SmsForwardArt } from './docsArt';
import { IntegrationMapArt, PaymentStatesArt } from './developersArt';

type Entry = { icon: ComponentType<{ size?: number }>; Art: ComponentType };

const HERO: Record<string, Entry> = {
  'platform-overview': { icon: BookOpen, Art: PlatformMapArt },
  'admin-guide': { icon: Settings2, Art: OpsQueuesArt },
  'merchant-guide': { icon: Store, Art: IntegrationMapArt },
  'merchant-api': { icon: Terminal, Art: PaymentStatesArt },
  'agent-guide': { icon: Users, Art: AgentFlowArt },
  'agent-sms-forwarder': { icon: Smartphone, Art: SmsForwardArt },
};

export default function DocHero({ slug }: { slug: string }) {
  const meta = getDocMeta(slug);
  const entry = HERO[slug];
  if (!meta || !entry) return null;
  const { icon: Icon, Art } = entry;
  return (
    <Appear className="mb-10 overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-primary-soft/70 to-white">
      <div className="grid items-center gap-6 p-5 sm:grid-cols-[1fr_0.9fr] sm:p-6">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-primary ring-1 ring-slate-200">
              <Icon size={17} />
            </span>
            <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
              {meta.group}
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{meta.blurb}</p>
        </div>
        <div className="rounded-xl bg-white/70 p-2 ring-1 ring-slate-100">
          <Art />
        </div>
      </div>
    </Appear>
  );
}
