import { Link } from 'react-router-dom';
import LegalPage, { List, P, Term } from '../components/LegalPage';
import type { LegalSection } from '../components/LegalPage';
import { CTA } from '../components/site';

const UPDATED = '11 November 2026';

const SECTIONS: LegalSection[] = [
  {
    id: 'who-we-are',
    title: 'Who we are',
    short: 'FastKesh Ltd. runs this website and the FastKesh payment platform, and is responsible for the data described here.',
    body: (
      <>
        <P>
          This policy explains what personal data <Term>FastKesh Ltd.</Term> (“FastKesh”, “we”) collects, why, and
          what we do with it. It covers this website, the merchant, agent and operations portals, the FastKesh API,
          the hosted checkout page and the agent SMS forwarder app.
        </P>
        <P>
          When a merchant uses FastKesh to collect from its customers, the merchant decides why that customer’s payment
          is taken. For the data we process to move and confirm that payment, we act on the merchant’s behalf as well as
          for our own legal and security obligations.
        </P>
      </>
    ),
  },
  {
    id: 'what-we-collect',
    title: 'What we collect',
    short: 'Business and identity details from merchants and agents, the payment details needed to match and settle payments, and security logs.',
    body: (
      <>
        <P>
          <Term>If you apply as a merchant:</Term>
        </P>
        <List
          items={[
            'Business name, work email, website, business category, expected monthly volume and your description of what you’re building.',
            'Know-your-business (KYB) details and documents we ask for during review — for example a business registration, an owner’s national ID, proof of address and proof of a bank account.',
          ]}
        />
        <P>
          <Term>If you use a portal (merchants, agents, our staff):</Term>
        </P>
        <List
          items={[
            'Your name, email and phone number, and your password (stored only as a one-way hash).',
            'Two-factor authentication settings, and session records such as the device you signed in from.',
            'An audit trail of actions taken in the portal, including the IP address they came from.',
            'Settlement details you give us: a USDT wallet address, or bank account name, number and bank.',
          ]}
        />
        <P>
          <Term>When a customer pays a merchant:</Term>
        </P>
        <List
          items={[
            'The amount, the mobile-money provider (bKash, Nagad or Rocket), the provider’s transaction ID and the paying wallet number.',
            'Any customer details the merchant chooses to send with the payment.',
            'For payments confirmed through an agent’s SMS forwarder: the text of the payment notification SMS. The app only forwards messages from allow-listed mobile-money senders — never anything else on the phone.',
          ]}
        />
        <P>
          <Term>When you visit this website:</Term> we don’t run analytics or advertising trackers and don’t set
          tracking cookies. Your browser remembers, on your device only, whether you closed the announcement bar. Our
          hosting provider may keep standard server logs (such as IP address and time of request) for security.
        </P>
      </>
    ),
  },
  {
    id: 'how-we-use',
    title: 'How we use it',
    short: 'To run the service, confirm and settle payments, keep accounts secure, prevent fraud and meet our legal duties. We don’t sell personal data.',
    body: (
      <>
        <List
          items={[
            <><Term>Providing the service</Term> — creating payments, matching each incoming payment to the right order, crediting balances and paying out settlements.</>,
            <><Term>Onboarding and compliance</Term> — reviewing applications, verifying businesses, and refusing prohibited activity.</>,
            <><Term>Security and fraud prevention</Term> — protecting accounts, investigating unusual activity and keeping an audit trail.</>,
            <><Term>Support and disputes</Term> — answering questions and resolving payment disputes.</>,
            <><Term>Legal obligations</Term> — keeping financial records and responding to lawful requests from authorities.</>,
            <><Term>Service messages</Term> — notifications about your account, payments and settlements.</>,
          ]}
        />
        <P>We don’t sell personal data, and we don’t use it for third-party advertising.</P>
      </>
    ),
  },
  {
    id: 'sharing',
    title: 'Who we share it with',
    short: 'Only the parties needed to move the money — providers, agents, banks — plus service providers that host our systems, and authorities when the law requires.',
    body: (
      <List
        items={[
          <><Term>Mobile-money providers</Term> (bKash, Nagad, Rocket) — to take and confirm payments made through their gateways.</>,
          <><Term>Local agents</Term> — the agent handling a payment sees its amount and reference; for a bank payout, the agent sees the recipient’s name, account number and bank so they can deliver it.</>,
          <><Term>Banks and blockchain networks</Term> — to complete settlements. USDT transfers on TRON are recorded on a public blockchain.</>,
          <><Term>Merchants</Term> — a merchant sees the payments made to it, including the paying wallet number where we have it.</>,
          <><Term>Service providers</Term> who host and operate our infrastructure, under contracts that limit their use of the data.</>,
          <><Term>Authorities and advisers</Term> — when required by law, to prevent fraud, or to protect our rights.</>,
        ]}
      />
    ),
  },
  {
    id: 'retention',
    title: 'How long we keep it',
    short: 'For as long as your account is open, and afterwards for as long as financial-record and anti-fraud rules require.',
    body: (
      <>
        <P>
          We keep account and payment data while your account is active. Our ledger is append-only, so financial records
          are not edited after the fact; we keep them, and the documents behind them, for as long as the law and our
          compliance obligations require after an account closes.
        </P>
        <P>Data we no longer need is deleted or anonymised.</P>
      </>
    ),
  },
  {
    id: 'security',
    title: 'How we protect it',
    short: 'Hashed passwords, two-factor sign-in, signed webhooks, strict access controls and a full audit trail.',
    body: (
      <List
        items={[
          'Passwords are stored as one-way hashes; portal accounts support two-factor authentication.',
          'API keys are shown once and can be revoked and replaced at any time; merchants can restrict API access to an IP allowlist.',
          'Webhooks are signed (HMAC-SHA256) so merchants can verify they came from us.',
          'Access to personal data is limited to people who need it, and sensitive actions are logged.',
        ]}
      />
    ),
  },
  {
    id: 'your-rights',
    title: 'Your choices and rights',
    short: 'You can ask to see, correct or delete your data — we’ll do it unless the law requires us to keep it.',
    body: (
      <>
        <P>
          Depending on where you live, you may have the right to access the personal data we hold about you, correct it,
          ask us to delete it, object to or restrict certain uses, and receive a copy of it. Email us at{' '}
          <a href="mailto:hello@fastkesh.com" className="font-semibold text-primary-dark underline decoration-primary/30 underline-offset-2">
            hello@fastkesh.com
          </a>{' '}
          and we’ll respond. We may need to confirm your identity first.
        </P>
        <P>
          Some data — such as completed payment records — must be kept for legal reasons even if you ask us to delete it.
          If you paid a merchant through FastKesh, you can also contact that merchant directly.
        </P>
      </>
    ),
  },
  {
    id: 'international',
    title: 'International transfers',
    short: 'FastKesh connects Bangladesh with businesses abroad, so data may be processed in more than one country.',
    body: (
      <P>
        Because payments start in Bangladesh and merchants are elsewhere, personal data may be processed in countries
        other than the one you live in. When it is, we protect it as this policy describes.
      </P>
    ),
  },
  {
    id: 'children',
    title: 'Children',
    short: 'Our services are for businesses and adults, not children.',
    body: (
      <P>
        FastKesh accounts are for businesses and the adults who run them. We don’t knowingly collect personal data from
        children through our website or portals.
      </P>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    short: 'If we change this policy we’ll update the date above, and tell account holders about important changes.',
    body: (
      <P>
        We may update this policy as the service changes. The effective date at the top always shows the latest version,
        and we’ll notify account holders of material changes. See also our{' '}
        <Link to="/terms" className="font-semibold text-primary-dark underline decoration-primary/30 underline-offset-2">
          Terms of Service
        </Link>
        .
      </P>
    ),
  },
];

export default function Privacy() {
  return (
    <>
      <LegalPage
        eyebrow="Legal"
        title={<>Privacy <span className="text-gradient">Policy</span></>}
        lede="What we collect, why we collect it, and what we do with it — in plain language."
        updated={UPDATED}
        sections={SECTIONS}
        other={{ to: '/terms', label: 'Terms of Service' }}
      />
      <CTA />
    </>
  );
}
