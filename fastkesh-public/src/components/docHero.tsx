import type { ComponentType } from 'react';
import { BookOpen, Settings2, Store, Terminal, Users, Smartphone } from 'lucide-react';
import { getDocMeta } from '../lib/docs';
import { Appear } from './site';
import {
  AgentFlowArt,
  ApiReferenceArt,
  MerchantJourneyArt,
  OpsQueuesArt,
  PlatformMapArt,
  SmsForwardArt,
} from './art/docs';

type Entry = { icon: ComponentType<{ size?: number }>; Art: ComponentType };

const HERO: Record<string, Entry> = {
  'platform-overview': { icon: BookOpen, Art: PlatformMapArt },
  'admin-guide': { icon: Settings2, Art: OpsQueuesArt },
  'merchant-guide': { icon: Store, Art: MerchantJourneyArt },
  'merchant-api': { icon: Terminal, Art: ApiReferenceArt },
  'agent-guide': { icon: Users, Art: AgentFlowArt },
  'agent-sms-forwarder': { icon: Smartphone, Art: SmsForwardArt },
};

export default function DocHero({ slug }: { slug: string }) {
  const meta = getDocMeta(slug);
  const entry = HERO[slug];
  if (!meta || !entry) return null;
  const { icon: Icon, Art } = entry;
  return (
    <Appear className="mb-10 overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-primary-soft/70 to-transparent">
      <div className="grid items-center gap-6 p-5 sm:grid-cols-[1fr_0.9fr] sm:p-6">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="icon-tile-sm">
              <Icon size={17} />
            </span>
            <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
              {meta.group}
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{meta.blurb}</p>
        </div>
        <div className="rounded-xl bg-mist p-2 ring-1 ring-line">
          <Art />
        </div>
      </div>
    </Appear>
  );
}
