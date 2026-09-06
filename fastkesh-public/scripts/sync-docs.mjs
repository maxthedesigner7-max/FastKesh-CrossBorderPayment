/**
 * Copies the operator guides from the repo's /docs folder into
 * src/content/docs/ so Vite can bundle them.
 *
 * The canonical source is /docs/*.md — edit those, never the copies.
 * The copies are git-ignored and refreshed by `predev` / `prebuild`.
 */
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const SRC = join(here, '..', '..', 'docs');
const DEST = join(here, '..', 'src', 'content', 'docs');

// Which docs are published on the public site.
const FILES = [
  'platform-overview.md',
  'admin-guide.md',
  'merchant-guide.md',
  'agent-guide.md',
  'merchant-api.md',
  'agent-sms-forwarder.md',
];

rmSync(DEST, { recursive: true, force: true });
mkdirSync(DEST, { recursive: true });

const available = new Set(readdirSync(SRC));
let copied = 0;
for (const name of FILES) {
  if (!available.has(name)) {
    console.warn(`[sync-docs] skipped missing ${name}`);
    continue;
  }
  cpSync(join(SRC, name), join(DEST, name));
  copied++;
}
console.log(`[sync-docs] copied ${copied}/${FILES.length} docs -> src/content/docs/`);
