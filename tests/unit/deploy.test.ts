/**
 * The deploy pipeline (plan Task 10): main is checked, migrated and deployed in that order; other
 * branches get a preview; with no Cloudflare secrets everything is skipped with a notice, never
 * failed; the Worker is attached to linglot.vn itself.
 */
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';

const deploy = parse(readFileSync('.github/workflows/deploy.yml', 'utf8'));
const uptime = parse(readFileSync('.github/workflows/uptime.yml', 'utf8'));
/** wrangler.jsonc without its // comments (none of its strings contain "//" after a quote-free run). */
const wrangler = JSON.parse(
  readFileSync('wrangler.jsonc', 'utf8')
    .split('\n')
    .map((l) => l.replace(/^\s*\/\/.*$/, ''))
    .join('\n'),
);
const runs = (job: { steps: Array<{ run?: string }> }) => job.steps.map((s) => s.run ?? '').join('\n');

describe('deploy workflow', () => {
  it('skips with a notice when the Cloudflare secrets are missing', () => {
    const check = runs(deploy.jobs.secrets);
    expect(check).toContain('::notice');
    expect(check).not.toMatch(/exit 1/);
    for (const job of ['production', 'preview']) {
      expect(deploy.jobs[job].needs).toBe('secrets');
      expect(deploy.jobs[job].if).toContain("needs.secrets.outputs.ready == 'true'");
    }
  });

  it('on main: verify, then migrate D1 remotely, then deploy, then check the live site', () => {
    const job = deploy.jobs.production;
    expect(job.if).toContain("github.ref == 'refs/heads/main'");
    const all = runs(job);
    const order = ['npm ci', 'npm run verify', 'd1 migrations apply linglot-leads --remote', 'wrangler deploy', 'https://linglot.vn/api/lead'].map((s) =>
      all.indexOf(s),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('on other branches: uploads a preview version and never migrates or deploys', () => {
    const job = deploy.jobs.preview;
    expect(job.if).toContain("github.ref != 'refs/heads/main'");
    const all = runs(job);
    expect(all).toContain('wrangler versions upload --preview-alias');
    expect(all).not.toMatch(/migrations apply|wrangler deploy/);
  });

  it('keeps the secrets out of the logs and out of the repository', () => {
    const text = readFileSync('.github/workflows/deploy.yml', 'utf8');
    expect(text).not.toMatch(/echo\s+"?\$\{?\{?\s*secrets/);
    expect(text).toContain('${{ secrets.CLOUDFLARE_API_TOKEN }}');
  });
});

describe('uptime workflow', () => {
  it('stays quiet until UPTIME_CHECK is on, and checks the form target and the staff gate', () => {
    expect(uptime.jobs.check.if).toContain("vars.UPTIME_CHECK == 'on'");
    const all = runs(uptime.jobs.check);
    expect(all).toContain('https://linglot.vn/api/lead 303');
    expect(all).toContain('https://linglot.vn/staff/leads');
  });
});

describe('wrangler.jsonc', () => {
  it('serves linglot.vn itself as a custom domain; www is redirected by a zone rule, not served', () => {
    expect(wrangler.routes).toEqual([{ pattern: 'linglot.vn', custom_domain: true }]);
    expect(wrangler.workers_dev).toBe(false);
    expect(wrangler.preview_urls).toBe(true);
  });

  it('holds no secret values', () => {
    const text = readFileSync('wrangler.jsonc', 'utf8');
    for (const name of ['IP_SALT', 'TELEGRAM_TOKEN', 'TELEGRAM_CHAT']) expect(wrangler.vars[name]).toBeUndefined();
    expect(text).not.toMatch(/api[_-]?token\s*"\s*:/i);
  });
});
