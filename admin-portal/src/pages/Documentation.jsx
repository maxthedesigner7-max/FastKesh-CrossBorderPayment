import React from 'react';
import { BookOpen, Store, Users, Terminal, Settings2 } from 'lucide-react';
import GuidesPage from '@fastkesh/shared/GuidesPage.jsx';

export default function Documentation() {
  return (
    <GuidesPage
      subtitle="Reference guides for the platform. They open on the FastKesh site in a new tab."
      cards={[
        {
          title: 'How the platform works',
          desc: 'The atomic swap, ledger, FX and fees, confirmation rails, settlement and disputes.',
          slug: 'platform-overview',
          icon: BookOpen,
        },
        {
          title: 'Operations guide',
          desc: 'Onboarding, the money-movement approval queues, FX & maker-checker, disputes, engine health.',
          slug: 'admin-guide',
          icon: Settings2,
        },
        {
          title: 'Merchant guide',
          desc: 'What merchants see and do — onboarding, payments, settlement, webhooks.',
          slug: 'merchant-guide',
          icon: Store,
        },
        {
          title: 'Agent guide',
          desc: 'What agents see and do — float, matching, fulfilment, earnings, trust score.',
          slug: 'agent-guide',
          icon: Users,
        },
        {
          title: 'API reference',
          desc: 'The merchant-facing REST API — endpoints, errors, webhook signatures.',
          slug: 'merchant-api',
          icon: Terminal,
        },
      ]}
      quickRef={[
        {
          term: 'Merchant onboarding',
          detail:
            'Applications land under Merchants as pending. Review the business, verify KYB and activate — the merchant then generates their own API key.',
        },
        {
          term: 'Agent float',
          detail:
            'Approve top-up requests on Agent deposits to raise an agent’s float. The trust score adjusts automatically per transaction.',
        },
        {
          term: 'Rates & spreads',
          detail:
            'FX & spreads changes are maker-checker — one admin proposes, a different admin approves.',
        },
        {
          term: 'Disputes',
          detail:
            'Work merchant disputes from Disputes. A refund reverses the swap: the merchant payout is clawed back and the agent float reinstated.',
        },
        {
          term: 'Engine health',
          detail:
            'The Dashboard “Ops health” panel shows match latency, unmatched sightings and the settlement pipeline.',
        },
      ]}
      supportEmail="support@fastkesh.com"
    />
  );
}
