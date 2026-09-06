/**
 * Where the public marketing site serves the rendered operator guides
 * (fastkesh-public /docs). Override per environment with VITE_DOCS_URL —
 * a full origin + path, no trailing slash needed.
 */
const DOCS_BASE = (import.meta.env.VITE_DOCS_URL || 'https://fastkesh.com/docs')
  .replace(/\/+$/, '');

export const DOCS_URL = DOCS_BASE;

/**
 * Full URL for one published guide.
 * @param {string} slug  e.g. 'merchant-guide', 'merchant-api', 'agent-guide'
 * @param {string} [hash]  optional in-page anchor, without the '#'
 */
export const docUrl = (slug, hash) =>
  `${DOCS_BASE}/${slug}${hash ? `#${hash}` : ''}`;
