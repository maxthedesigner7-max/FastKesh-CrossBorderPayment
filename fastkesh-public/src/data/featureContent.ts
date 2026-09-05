import { 
  CreditCard, Link as LinkIcon, QrCode, Repeat, Layers, 
  Users, ExternalLink, Activity, Building2, Wallet, 
  Briefcase, Landmark, FileText, LifeBuoy
} from 'lucide-react';

export const featureContent = {
  // ACCEPT PAYMENTS
  'payment-gateway': {
    title: 'Payment Gateway',
    subtitle: 'Built for Performance',
    description: 'Accept payments from Bangladesh with a single integration. bKash, Nagad, Rocket and local bank transfer, with USD settlement for the merchant.',
    icon: CreditCard,
    benefits: [
      { title: 'Intelligent Routing', desc: 'Automatically routes transactions to the best-performing acquirer to boost approval rates.' },
      { title: 'Dynamic 3DS 2.0', desc: 'Apply authentication only when necessary to reduce friction while keeping fraud low.' },
      { title: 'Unified Reconciliation', desc: 'Settle all global payments into a single dashboard and export clean accounting reports.' }
    ],
    useCases: ['E-commerce checkouts', 'SaaS billing', 'Mobile app payments']
  },
  'payment-links': {
    title: 'Payment Links',
    subtitle: 'Get Paid Instantly',
    description: 'Create and share secure payment links via SMS, WhatsApp, or Email in seconds. No coding required to start accepting payments.',
    icon: LinkIcon,
    benefits: [
      { title: 'No-Code Setup', desc: 'Generate links directly from your dashboard without writing a single line of code.' },
      { title: 'Custom Branding', desc: 'Add your logo and brand colors to the payment page to maintain trust.' },
      { title: 'Automated Reminders', desc: 'Set up automatic follow-ups for unpaid links to reduce your accounts receivable.' }
    ],
    useCases: ['Freelancer invoicing', 'Social media selling', 'Custom order payments']
  },
  'qr-codes': {
    title: 'Dynamic QR Codes',
    subtitle: 'Touch-free Payments',
    description: 'Generate static or dynamic QR codes for physical stores, delivery agents, or print materials. Customers simply scan and pay using their preferred mobile wallet.',
    icon: QrCode,
    benefits: [
      { title: 'Instant Generation', desc: 'Create unique QR codes per transaction via API or dashboard.' },
      { title: 'Broad Compatibility', desc: 'Supports major local wallets like bKash, Nagad, and Rocket.' },
      { title: 'Real-time Confirmation', desc: 'Get instant webhooks and dashboard notifications when a scan is successful.' }
    ],
    useCases: ['Retail point-of-sale', 'Cash-on-delivery alternatives', 'Event ticketing']
  },
  'subscriptions': {
    title: 'Subscriptions',
    subtitle: 'Recurring Revenue Engine',
    description: 'Automate your recurring billing with flexible plans. Handle upgrades, downgrades, prorations, and failed payment retries effortlessly.',
    icon: Repeat,
    benefits: [
      { title: 'Smart Retries', desc: 'Machine-learning powered retry logic recovers up to 30% of failed recurring charges.' },
      { title: 'Flexible Billing Cycles', desc: 'Charge daily, weekly, monthly, or annually. Support for trial periods and setup fees.' },
      { title: 'Customer Portal', desc: 'Provide a secure, hosted page where customers can update their card details.' }
    ],
    useCases: ['SaaS platforms', 'Content memberships', 'Box subscriptions']
  },
  'smart-collect': {
    title: 'Smart Collect',
    subtitle: 'Virtual Accounts & Wallets',
    description: 'Automate reconciliation for bank transfers. Assign unique virtual bank accounts and mobile wallet IDs to every customer for instant tracking.',
    icon: Layers,
    benefits: [
      { title: 'Zero Manual Reconciliation', desc: 'Stop matching reference numbers manually. Know exactly who paid and when.' },
      { title: 'Instant Settlement', desc: 'Funds received via virtual accounts are settled instantly to your main ledger.' },
      { title: 'Global Coverage', desc: 'Issue local virtual accounts in USD, EUR, GBP, and emerging market currencies.' }
    ],
    useCases: ['B2B invoicing', 'Education fee collection', 'Lending repayments']
  },

  // MAKE PAYOUTS
  'vendor-payments': {
    title: 'Vendor Payments',
    subtitle: 'Automated Disbursements',
    description: 'Manage your entire vendor ecosystem. Onboard vendors, collect their bank details securely, and automate bulk payouts globally.',
    icon: Users,
    benefits: [
      { title: 'Bulk Processing', desc: 'Upload a CSV or use our API to process up to 10,000 payouts in a single batch.' },
      { title: 'Compliance Built-in', desc: 'Automated AML checks and sanction screening before any funds are disbursed.' },
      { title: 'Transparent Tracking', desc: 'Track the status of every payout from initiation to settlement in real-time.' }
    ],
    useCases: ['Marketplace sellers', 'Gig economy workers', 'Supplier invoices']
  },
  'payout-links': {
    title: 'Payout Links',
    subtitle: 'Pay Without Bank Details',
    description: 'Send money instantly using just a phone number or email. The recipient clicks the link, enters their preferred bank/wallet details, and gets paid.',
    icon: ExternalLink,
    benefits: [
      { title: 'Frictionless Experience', desc: 'No need to securely store sensitive bank account details on your servers.' },
      { title: 'Instant Transfers', desc: 'Once details are entered, funds are moved instantly using fast payment rails.' },
      { title: 'Custom Expiry', desc: 'Set expiration times on links and automatically recall funds if unclaimed.' }
    ],
    useCases: ['Customer refunds', 'Gaming payouts', 'Survey rewards']
  },
  'cashfree': {
    title: 'Cashfree Routing',
    subtitle: 'Fee-Free Internal Transfers',
    description: 'Transfer funds between different FastKesh accounts instantly and with zero routing fees. Perfect for complex organizational structures.',
    icon: Activity,
    benefits: [
      { title: 'Zero Fees', desc: 'Intra-network transfers are completely free, regardless of volume.' },
      { title: 'Instant Availability', desc: 'Funds transferred within the FastKesh ecosystem are available for use immediately.' },
      { title: 'Ledger Accuracy', desc: 'Internal movements are perfectly logged for strict accounting and audit trails.' }
    ],
    useCases: ['Franchise distributions', 'Holding company allocations', 'Inter-department budgets']
  },
  'bank-transfers': {
    title: 'Bank Transfers',
    subtitle: 'Direct to Account',
    description: 'Send funds directly to any local bank account in over 80 countries using our optimized network of banking partners.',
    icon: Building2,
    benefits: [
      { title: 'Local Rails', desc: 'We use local clearing systems (like SEPA, ACH, NEFT) to avoid expensive SWIFT fees.' },
      { title: 'Real-time Tracking', desc: 'Know exactly when the funds hit the recipient\'s account.' },
      { title: 'Automated Retries', desc: 'Intelligent correction of minor account detail errors to ensure successful delivery.' }
    ],
    useCases: ['Corporate payroll', 'Cross-border B2B payments', 'Real estate disbursements']
  },

  // BANKING
  'current-account': {
    title: 'Business Current Account',
    subtitle: 'Banking without the Bank',
    description: 'Open a fully functional corporate current account directly from your dashboard. Hold multiple currencies and manage cash flow in one place.',
    icon: Landmark,
    benefits: [
      { title: 'Instant Setup', desc: 'Get your account number and routing details in minutes, not weeks.' },
      { title: 'Multi-Currency', desc: 'Hold balances in USD, EUR, GBP, and local emerging market currencies.' },
      { title: 'Unified Dashboard', desc: 'See your acquired funds and your spent funds in a single, unified view.' }
    ],
    useCases: ['Startup operations', 'Treasury management', 'Cross-border commerce']
  },
  'corporate-cards': {
    title: 'Corporate Cards',
    subtitle: 'Empower Your Team',
    description: 'Issue physical and virtual Visa/Mastercard corporate cards to your employees. Set limits, track expenses, and automate accounting.',
    icon: Wallet,
    benefits: [
      { title: 'Spend Controls', desc: 'Set daily, weekly, or monthly limits and restrict usage to specific merchant categories.' },
      { title: 'Instant Virtual Cards', desc: 'Generate virtual cards instantly for online software subscriptions and ad spend.' },
      { title: 'Automated Receipt Matching', desc: 'Employees snap a photo of the receipt; we match it to the transaction.' }
    ],
    useCases: ['Travel and entertainment', 'Marketing ad spend', 'Software subscriptions']
  },
  'tax-payments': {
    title: 'Tax Payments',
    subtitle: 'Automated Compliance',
    description: 'Calculate, withhold, and remit local taxes automatically. Keep your business compliant without the administrative headache.',
    icon: FileText,
    benefits: [
      { title: 'Automated Calculation', desc: 'Real-time calculation of VAT, GST, and local sales taxes during checkout.' },
      { title: 'Direct Remittance', desc: 'Automatically push tax withholdings to local government tax portals.' },
      { title: 'Audit-Ready Reports', desc: 'Generate comprehensive tax reports with one click.' }
    ],
    useCases: ['Global e-commerce', 'Digital goods marketplaces', 'SaaS companies']
  },
  'payroll': {
    title: 'Global Payroll',
    subtitle: 'Pay Anyone, Anywhere',
    description: 'Run your entire global payroll from FastKesh. Ensure employees and contractors are paid accurately, on time, and in their local currency.',
    icon: Briefcase,
    benefits: [
      { title: 'One-Click Execution', desc: 'Run payroll for thousands of employees globally with a single click.' },
      { title: 'Local Compliance', desc: 'Automatically handle local tax withholdings and labor law compliance.' },
      { title: 'Employee Portal', desc: 'Employees get a dedicated portal to view payslips and update banking details.' }
    ],
    useCases: ['Remote-first teams', 'Distributed contractors', 'International branch offices']
  },

  // RESOURCES
  'support': {
    title: 'Global Support',
    subtitle: '24/7 Expert Assistance',
    description: 'Get help when you need it. Our team of payment experts and integration engineers are available around the clock to ensure your success.',
    icon: LifeBuoy,
    benefits: [
      { title: 'Dedicated Account Managers', desc: 'Enterprise clients receive a dedicated Slack channel and account manager.' },
      { title: 'Technical Integration Support', desc: 'Direct access to the engineers who built the API.' },
      { title: '99% Resolution Rate', desc: 'Industry-leading first-contact resolution metrics.' }
    ],
    useCases: ['Integration troubleshooting', 'Chargeback disputes', 'Custom routing setup']
  },
  'legal': {
    title: 'Legal & Compliance',
    subtitle: 'Trust and Transparency',
    description: 'Review our terms of service, privacy policies, and compliance documentation. We operate with absolute transparency.',
    icon: FileText,
    benefits: [
      { title: 'Data Privacy', desc: 'Customer data is handled in line with Bangladesh data-protection norms and disclosed in our privacy policy.' },
      { title: 'Local Partnerships', desc: 'Fund movement in Bangladesh runs through licensed local financial institutions and mobile-money operators.' },
      { title: 'Clear Terms', desc: 'No hidden clauses. Our agreements are straightforward and merchant-friendly.' }
    ],
    useCases: ['Compliance auditing', 'Legal review', 'Due diligence']
  },
  'careers': {
    title: 'Careers',
    subtitle: 'Build the Future of Money',
    description: 'Join a team of ambitious engineers, designers, and thinkers building the financial infrastructure for the next billion internet users.',
    icon: Users,
    benefits: [
      { title: 'Remote-First', desc: 'Work from anywhere. We care about output, not your location.' },
      { title: 'Competitive Equity', desc: 'Everyone gets a stake in the success of FastKesh.' },
      { title: 'Continuous Learning', desc: 'Generous stipends for courses, conferences, and books.' }
    ],
    useCases: ['Engineering roles', 'Product management', 'Global sales']
  }
};
