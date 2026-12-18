/**
 * Public contact details for the Worker's own pages and messages. Generated from
 * src/content/settings/site.yaml by scripts/worker-settings.mjs (wrangler build step and
 * vitest.config.ts), so the CMS stays the single place to edit them.
 */
import data from './generated/settings.json';

export interface WorkerSettings {
  zalo: string;
  phones: string[];
  messenger: string;
  replyPromise: { vi: string; en: string };
}

export const settings: WorkerSettings = data;
