import React from 'react';
import { BookOpen, Terminal, Activity } from 'lucide-react';
import GuidesPage from '@fastkesh/shared/GuidesPage.jsx';

export default function Documentation() {
  return (
    <GuidesPage
      subtitle="The full merchant guides, on the FastKesh site. They open in a new tab."
      cards={[
        {
          title: 'Merchant guide',
          desc: 'Onboarding, taking payments, balances, settlement, webhooks, disputes and security.',
          slug: 'merchant-guide',
          icon: BookOpen,
        },
        {
          title: 'API reference',
          desc: 'Every endpoint, field, error and webhook signature, with code samples.',
          slug: 'merchant-api',
          icon: Terminal,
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
          term: 'Taking a payment',
          detail:
            'Create a payment, send the customer the checkout link, wait for the payment.succeeded webhook, then fulfil. Retrying with the same externalId returns the existing payment.',
        },
        {
          term: 'The exact amount',
          detail:
            'Show the customer the taka amount to the paisa and tell them to pay exactly that. It is what makes confirmation automatic.',
        },
        {
          term: 'Getting paid out',
          detail:
            'Withdraw your USD balance as USDT on TRON to an address you control, or as a BDT bank transfer from the Withdrawals page.',
        },
        {
          term: 'Webhooks',
          detail:
            'Verify the X-FastKesh-Signature HMAC on every webhook before trusting it. Deliveries are unordered and may repeat — treat each as a hint to read the resource.',
        },
        {
          term: 'Sandbox',
          detail:
            'Sandbox mode runs the whole flow with mock rails and no real money. Toggling it regenerates your API key.',
        },
      ]}
      supportEmail="dev@fastkesh.com"
    />
  );
}
