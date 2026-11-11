import { Link } from 'react-router-dom';
import LegalPage, { List, P, Term } from '../components/LegalPage';
import type { LegalSection } from '../components/LegalPage';
import { CTA } from '../components/site';

const UPDATED = '11 November 2026';

const link = 'font-semibold text-primary-dark underline decoration-primary/30 underline-offset-2';

const SECTIONS: LegalSection[] = [
  {
    id: 'agreement',
    title: 'The agreement',
    short: 'By applying for or using FastKesh, your business agrees to these terms.',
    body: (
      <>
        <P>
          These terms are an agreement between <Term>FastKesh Ltd.</Term> (“FastKesh”, “we”) and the business that
          applies for or uses a FastKesh account (“you”, the “merchant”). They cover the merchant portal, the API, the
          hosted checkout and settlement. The person accepting them confirms they can bind the business.
        </P>
        <P>
          Our{' '}
          <Link to="/privacy" className={link}>
            Privacy Policy
          </Link>{' '}
          explains how we handle personal data. The{' '}
          <Link to="/docs/merchant-guide" className={link}>
            merchant guide
          </Link>{' '}
          and{' '}
          <Link to="/docs/merchant-api" className={link}>
            API reference
          </Link>{' '}
          describe how the service works in practice.
        </P>
      </>
    ),
  },
  {
    id: 'eligibility',
    title: 'Who can use FastKesh',
    short: 'Legitimate businesses that pass our review. Some categories are never accepted.',
    body: (
      <>
        <P>
          Every account is reviewed before it goes live. We may ask for documents, and we may decline or close an
          application at our discretion. You agree that the information you give us is accurate and you’ll keep it up to
          date.
        </P>
        <P>We don’t accept businesses in, or payments for:</P>
        <List
          items={[
            'Gambling, betting, casinos or lotteries',
            'Adult content',
            'Unlicensed forex trading or binary options',
            'Crypto exchanges',
            'Unlicensed lending',
            'Anything illegal where you or your customers are',
          ]}
        />
      </>
    ),
  },
  {
    id: 'service',
    title: 'What FastKesh does',
    short: 'Your customers in Bangladesh pay in taka with mobile money; you receive a USD balance you can settle as USDT or BDT.',
    body: (
      <>
        <P>
          You create a payment with a USD amount. We quote your customer an exact taka amount, which they pay from
          bKash, Nagad or Rocket. When the payment is confirmed, your FastKesh balance is credited in USD. You can then
          request settlement as USDT on TRON to a wallet you control, or in taka to a Bangladeshi bank account.
        </P>
        <P>
          Your balance is a record of what FastKesh owes you, kept in an append-only ledger. FastKesh is a payments
          platform, not a bank, and your balance is not a bank deposit.
        </P>
      </>
    ),
  },
  {
    id: 'payments',
    title: 'Payments and confirmation',
    short: 'Customers must pay the exact amount shown, within 30 minutes. Payments that don’t match are reviewed by hand.',
    body: (
      <List
        items={[
          'Each payment has a unique taka amount, accurate to the paisa. Show it to your customer exactly — rounding it can stop the payment confirming automatically.',
          'A payment stays open for 30 minutes. If it isn’t confirmed in that window it expires and you receive a payment.failed notification.',
          'A payment for a different amount won’t confirm automatically; our operations team will review it and match or fail it.',
          'Treat a payment as paid only when it’s confirmed — via a signed webhook or by checking its status through the API.',
        ]}
      />
    ),
  },
  {
    id: 'fees',
    title: 'Pricing',
    short: 'Our margin is a spread on the exchange rate, most of which is rebated to you. Your exact terms are set when your account goes live.',
    body: (
      <>
        <P>
          We earn a spread built into the exchange rate quoted to your customer. Most of that spread is rebated to your
          balance; your exact spread and rebate are agreed when your account is activated. Bank withdrawals in taka may
          carry a payout fee, which is zero unless we’ve agreed otherwise. The rate that applies to a payment is the one
          quoted when it was created.
        </P>
        <P>
          We’ll give you notice before changing your pricing. You’re responsible for your own taxes. See{' '}
          <Link to="/pricing" className={link}>
            Pricing
          </Link>{' '}
          for a worked example.
        </P>
      </>
    ),
  },
  {
    id: 'settlement',
    title: 'Settlement',
    short: 'You can withdraw your balance once it meets the minimum. Check wallet and bank details carefully — blockchain transfers can’t be reversed.',
    body: (
      <List
        items={[
          'A settlement must be at least the greater of your configured minimum and $10.',
          'The amount is reserved from your balance when you request it, and returned if the settlement is rejected or fails.',
          'Small USDT settlements may be approved automatically; others are reviewed by our operations team.',
          <>You’re responsible for the wallet address and bank details you give us. <Term>USDT transfers can’t be reversed</Term> once sent.</>,
          'Taka bank payouts are delivered through a local agent and marked complete once delivery is confirmed.',
        ]}
      />
    ),
  },
  {
    id: 'disputes',
    title: 'Disputes and refunds',
    short: 'Raise disputes from your dashboard. If a payment is refunded, the credit is reversed from your balance.',
    body: (
      <P>
        You can raise a dispute on a completed payment from the dashboard. If we refund it, the payment is reversed in
        the ledger and the amount credited to you is taken back from your balance. Because customers don’t hold FastKesh
        accounts, any refund to the customer is between you and them.
      </P>
    ),
  },
  {
    id: 'your-responsibilities',
    title: 'Your responsibilities',
    short: 'Keep your keys secret, verify our webhooks, describe your products honestly and follow the law.',
    body: (
      <List
        items={[
          'Keep your API key and webhook secret confidential and on your servers — never in a browser or app. Replace them straight away if they may have leaked.',
          'Verify the signature on every webhook before acting on it.',
          'Describe what you sell accurately, deliver what customers pay for, and handle their complaints.',
          'Follow the laws that apply to your business and your customers, including consumer, tax and sanctions rules.',
          'Don’t use FastKesh for anything prohibited in these terms, or to disguise who is really being paid.',
        ]}
      />
    ),
  },
  {
    id: 'api',
    title: 'API and sandbox',
    short: 'Use the API as documented and within its rate limits. Sandbox mode uses no real money.',
    body: (
      <P>
        Use the API as described in the{' '}
        <Link to="/docs/merchant-api" className={link}>
          API reference
        </Link>{' '}
        and within its rate limits; requests over the limit are refused. Sandbox mode runs on simulated rails and moves no
        real money — sandbox balances have no value. We may change the API, and we’ll give reasonable notice of changes
        that break existing integrations.
      </P>
    ),
  },
  {
    id: 'suspension',
    title: 'Suspension and closing an account',
    short: 'You can close your account at any time. We can suspend or close accounts that break these terms or put people at risk.',
    body: (
      <>
        <P>
          You can stop using FastKesh and ask us to close your account at any time. We’ll pay out your remaining balance,
          less any amounts owed, once open payments, disputes and checks are complete.
        </P>
        <P>
          We may suspend or close an account, or hold funds while we investigate, if we reasonably believe these terms
          have been broken, the account is being used for fraud or prohibited activity, or the law requires it.
        </P>
      </>
    ),
  },
  {
    id: 'liability',
    title: 'Liability',
    short: 'We stand behind the service, but we aren’t liable for indirect losses or for things outside our control.',
    body: (
      <>
        <P>
          We provide FastKesh with reasonable care and skill. Mobile-money providers, banks and blockchain networks are
          outside our control, and we aren’t responsible for their outages or delays.
        </P>
        <P>
          As far as the law allows, we aren’t liable for indirect or consequential losses, such as lost profits or lost
          data. Nothing in these terms limits liability that can’t be limited by law.
        </P>
      </>
    ),
  },
  {
    id: 'general',
    title: 'Changes and general terms',
    short: 'We’ll tell you before important changes take effect. These terms are governed by the law of the place where FastKesh Ltd. is incorporated.',
    body: (
      <>
        <P>
          We may update these terms. The effective date at the top shows the current version, and we’ll give account
          holders notice before material changes take effect. If you keep using FastKesh after that, the new terms apply.
        </P>
        <P>
          These terms are governed by the laws of the jurisdiction in which FastKesh Ltd. is incorporated. If any part of
          them can’t be enforced, the rest still applies.
        </P>
      </>
    ),
  },
];

export default function Terms() {
  return (
    <>
      <LegalPage
        eyebrow="Legal"
        title={<>Terms of <span className="text-gradient">Service</span></>}
        lede="The agreement between FastKesh and the businesses that use it — with a plain-language summary at the top of every section."
        updated={UPDATED}
        sections={SECTIONS}
        other={{ to: '/privacy', label: 'Privacy Policy' }}
      />
      <CTA />
    </>
  );
}
