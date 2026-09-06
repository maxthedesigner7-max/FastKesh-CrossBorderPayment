// Registry of the docs published at /docs.
//
// The Markdown files are synced from the repo's /docs folder by
// scripts/sync-docs.mjs (run automatically on predev / prebuild). Edit the
// originals in /docs, never the copies in src/content/docs.

const raw = import.meta.glob('../content/docs/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function bySlug(slug: string): string {
  const hit = Object.entries(raw).find(([path]) => path.endsWith(`/${slug}.md`));
  return hit ? hit[1] : '';
}

export interface DocMeta {
  slug: string;
  /** Sidebar label. */
  title: string;
  /** One-line summary for cards / meta. */
  blurb: string;
  /** Grouping in the sidebar. */
  group: 'Platform' | 'Merchants' | 'Agents';
}

export const DOC_ORDER: DocMeta[] = [
  {
    slug: 'platform-overview',
    title: 'Platform overview',
    blurb: 'How FastKesh works end to end — the atomic swap, FX and fees, the transaction lifecycle, confirmation rails, settlement, disputes.',
    group: 'Platform',
  },
  {
    slug: 'admin-guide',
    title: 'Operations guide',
    blurb: 'For FastKesh Operations — onboarding, money-movement approvals, FX rates, disputes, and keeping the confirmation engine healthy.',
    group: 'Platform',
  },
  {
    slug: 'merchant-guide',
    title: 'Merchant guide',
    blurb: 'Onboarding and KYB, taking payments, balances, settlement in USDT or BDT, webhooks, disputes, and security.',
    group: 'Merchants',
  },
  {
    slug: 'merchant-api',
    title: 'API reference',
    blurb: 'REST endpoints, fields, errors, webhook signatures, and code samples for the payment and settlement API.',
    group: 'Merchants',
  },
  {
    slug: 'agent-guide',
    title: 'Agent guide',
    blurb: 'The agent role, float, matching, fulfilling deposits and payouts, the SMS forwarder, earnings, and trust score.',
    group: 'Agents',
  },
  {
    slug: 'agent-sms-forwarder',
    title: 'SMS forwarder',
    blurb: 'The forwarder app spec — API contract, delivery guarantees, and device pairing.',
    group: 'Agents',
  },
];

export const DEFAULT_DOC = DOC_ORDER[0].slug;

export function getDocMeta(slug: string): DocMeta | undefined {
  return DOC_ORDER.find((d) => d.slug === slug);
}

export function getDocContent(slug: string): string {
  return bySlug(slug);
}

export function hasDoc(slug: string): boolean {
  return DOC_ORDER.some((d) => d.slug === slug) && bySlug(slug).length > 0;
}
