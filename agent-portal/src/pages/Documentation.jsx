import React from 'react';
import { BookOpen, Smartphone, Activity } from 'lucide-react';
import GuidesPage from '@fastkesh/shared/GuidesPage.jsx';

export default function Documentation() {
  return (
    <GuidesPage
      subtitle="The full agent guides, on the FastKesh site. They open in a new tab."
      cards={[
        {
          title: 'Agent guide',
          desc: 'Float, matching, fulfilling deposits and payouts, earnings and trust score.',
          slug: 'agent-guide',
          icon: BookOpen,
        },
        {
          title: 'SMS forwarder setup',
          desc: 'Pair the forwarder app with a device token so deposits confirm automatically.',
          slug: 'agent-sms-forwarder',
          icon: Smartphone,
        },
        {
          title: 'How the platform works',
          desc: 'The atomic swap, FX and fees, and the transaction lifecycle end to end.',
          slug: 'platform-overview',
          icon: Activity,
        },
      ]}
      quickRef={[
        {
          term: 'Float',
          detail:
            'Your pre-funded USD balance. It backs every customer deposit. Request a top-up from Float Top-up; an admin approves it. You cannot hold more than your float limit.',
        },
        {
          term: 'Getting matched',
          detail:
            'You must be active with USD float at least the payment amount. Among eligible agents FastKesh prefers a live SMS forwarder, then a higher trust score, then more float.',
        },
        {
          term: 'Confirming a deposit',
          detail:
            'The official rail and the SMS forwarder confirm automatically. Otherwise open the deposit in Customer Deposits and enter the provider reference — before the 30-minute window closes.',
        },
        {
          term: 'Trust score',
          detail:
            'Starts at 1.00. +0.01 for every completed payment; −0.05 when a payment assigned to you expires unconfirmed. A higher score gets you more volume.',
        },
        {
          term: 'Earnings',
          detail:
            'A share of the FX spread (3% by default), credited to your USD float as you earn it. Withdraw it from Float Cashout once an admin approves.',
        },
      ]}
      supportEmail="agents@fastkesh.com"
    />
  );
}
