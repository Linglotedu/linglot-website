/**
 * The deploy pipeline (plan Task 10, D-015, D-016): main is checked, migrated and deployed in that
 * order; a push that changes only content deploys at once, anything else waits for a reviewer; the
 * Cloudflare token is only in the steps that need it and never in a job that runs unreviewed code
 * from another branch; on main a missing secret fails the run (final review DEPLOY-2), the run stops
 * unless the environments require a reviewer (DEPLOY-1), and a failure opens an issue (DEPLOY-3).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { forms } from '../cms';

const deployText = readFileSync('.github/workflows/deploy.yml', 'utf8');
const deploy = parse(deployText);
const uptime = parse(readFileSync('.github/workflows/uptime.yml', 'utf8'));
const ci = parse(readFileSync('.github/workflows/ci.yml', 'utf8'));
/** wrangler.jsonc without its // comment lines. */
const wrangler = JSON.parse(
  readFileSync('wrangler.jsonc', 'utf8')
    .split('\n')
    .map((l) => l.replace(/^\s*\/\/.*$/, ''))
    .join('\n'),
);
type Step = { run?: string; uses?: string; env?: Record<string, string>; if?: string; name?: string };
const runs = (job: { steps: Step[] }) => job.steps.map((s) => s.run ?? '').join('\n');

// These tests run the workflows' bash steps, which GitHub runs on Linux. CI checks them there; on a
// Windows laptop Git Bash behaves differently, so they are skipped and `npm run verify` still works.
const posix = process.platform === 'win32' ? it.skip : it;

describe('deploy workflow', () => {
  it('runs on pushes to main and by hand only, with read-only repository access', () => {
    expect(deploy.on.push.branches).toEqual(['main']);
    expect(deploy.on).toHaveProperty('workflow_dispatch');
    for (const wf of [deploy, uptime, ci]) expect(wf.permissions).toEqual({ contents: 'read' });
  });

  it('sends content-only pushes to production-content and everything else to the reviewed production environment', () => {
    expect(deploy.jobs.production.needs).toBe('classify');
    expect(deploy.jobs.production.environment.name).toBe(
      "${{ needs.classify.outputs.content_only == 'true' && 'production-content' || 'production' }}",
    );
  });

  describe('the content-only classifier', () => {
    const step = deploy.jobs.classify.steps.find((s: Step) => s.env?.CONTENT_PATHS) as Step;
    const re = new RegExp(step.env!.CONTENT_PATHS);
    it.each([
      'src/content/results/hsg-toan-nguyen-van-a.yaml',
      'src/content/teachers/co-ha.yaml',
      'src/content/quotes/mai-chi.yaml',
      'src/content/settings/contact.yaml',
      'src/content/pages/home.yaml',
      'src/assets/uploads/anh-lop.webp',
      'docs/huong-dan/sua-noi-dung.md',
      'AGENTS.md',
    ])('treats %s as content', (p) => expect(re.test(p)).toBe(true));
    it('treats every file the editor can save as content, so no save waits for an approval (D-060)', () => {
      const saved = forms.map((f) => (/\.yaml$/.test(f.path) ? f.path : `${f.path}/a-new-one.yaml`));
      expect(saved.length).toBeGreaterThan(20);
      expect(saved.filter((p) => !re.test(p))).toEqual([]);
    });
    it.each([
      'src/content/totals.ts',
      'src/content/schemas.ts',
      'src/content.config.ts',
      'worker/lead.ts',
      'package.json',
      'package-lock.json',
      'scripts/check-claims.ts',
      'public/admin/cms/config.yml',
      'src/pages/index.astro',
      'wrangler.jsonc',
      'src/content/results/../../../worker/x.yaml',
      'src/content/junk/x.yaml',
      'src/content/faq/x.md',
      // Only raster images deploy unreviewed: an SVG can carry script (final review SEC2-1).
      'src/assets/uploads/anh.svg',
      'src/assets/uploads/anh.svgz',
      'src/assets/uploads/x.html',
      'src/assets/uploads/x.webp.svg',
      'src/assets/uploads/.gitkeep',
    ])('treats %s as code', (p) => expect(re.test(p)).toBe(false));
    it.each(['src/assets/uploads/a.jpg', 'src/assets/uploads/a.jpeg', 'src/assets/uploads/a.png', 'src/assets/uploads/a.avif'])(
      'treats the raster upload %s as content',
      (p) => expect(re.test(p)).toBe(true),
    );

    /**
     * Runs the real classify step in a temporary git repository. `gh` is a stand-in that reports
     * `deployed` as the last successful deployment (or none). Returns content_only.
     */
    let lastSummary = '';
    function classify(setup: (git: (...a: string[]) => string) => { deployed: string | null; event?: string }) {
      const dir = mkdtempSync(join(tmpdir(), 'classify-'));
      const git = (...a: string[]) =>
        execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...a], { cwd: dir }).toString().trim();
      git('init', '-q', '-b', 'main');
      const { deployed, event = 'push' } = setup(git);
      const head = git('rev-parse', 'HEAD');
      const gh = deployed
        ? `gh(){ case "$2" in *statuses*) echo success;; *deployments/1) echo ${deployed};; *'environment=production&'*) echo 1;; *) ;; esac; }`
        : 'gh(){ :; }';
      const output = join(dir, '.out');
      const summary = join(dir, '.summary');
      writeFileSync(output, '');
      writeFileSync(summary, '');
      // GitHub runs `run` steps with bash -e -o pipefail.
      execFileSync('bash', ['-eo', 'pipefail', '-c', `${gh}\n${step.run}`], {
        cwd: dir,
        env: { ...process.env, EVENT: event, GITHUB_SHA: head, GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary, GITHUB_REPOSITORY: 'o/r', CONTENT_PATHS: step.env!.CONTENT_PATHS },
        stdio: ['ignore', 'ignore', 'pipe'],
      });
      lastSummary = readFileSync(summary, 'utf8');
      return readFileSync(output, 'utf8').match(/content_only=(true|false)/)![1];
    }
    const commit = (git: (...a: string[]) => string, files: Record<string, string>, msg: string) => {
      for (const [f, body] of Object.entries(files)) {
        mkdirSync(join(git('rev-parse', '--show-toplevel'), f, '..'), { recursive: true });
        writeFileSync(join(git('rev-parse', '--show-toplevel'), f), body);
        git('add', f);
      }
      git('commit', '-q', '-m', msg);
      return git('rev-parse', 'HEAD');
    };

    posix('deploys a content-only change since the last deployed commit at once', () => {
      expect(
        classify((git) => {
          const base = commit(git, { 'worker/lead.ts': 'x' }, 'code');
          commit(git, { 'src/content/results/a.yaml': 'a: 1', 'src/assets/uploads/b.webp': 'b' }, 'content');
          return { deployed: base };
        }),
      ).toBe('true');
    });

    posix('a rejected code commit followed by a content edit still needs approval', () => {
      expect(
        classify((git) => {
          const base = commit(git, { 'worker/lead.ts': 'x' }, 'deployed');
          commit(git, { 'worker/lead.ts': 'evil' }, 'code, rejected');
          commit(git, { 'src/content/faq/q.yaml': 'q: 1' }, 'content');
          return { deployed: base };
        }),
      ).toBe('false');
    });

    posix('says on the run page which code an approval ships, including a rejected commit still on main (DEPLOY2-2)', () => {
      expect(
        classify((git) => {
          const base = commit(git, { 'worker/lead.ts': 'x' }, 'deployed');
          commit(git, { 'worker/lead.ts': 'evil' }, 'code, rejected');
          commit(git, { 'src/content/faq/q.yaml': 'q: 1' }, 'content');
          return { deployed: base };
        }),
      ).toBe('false');
      expect(lastSummary).toContain('- worker/lead.ts');
      expect(lastSummary).not.toContain('src/content/faq/q.yaml');
      expect(lastSummary).toMatch(/revert/);
      classify((git) => {
        const base = commit(git, { 'worker/lead.ts': 'x' }, 'deployed');
        commit(git, { 'src/content/faq/q.yaml': 'q: 1' }, 'content');
        return { deployed: base };
      });
      expect(lastSummary).toBe('');
    });

    posix('reverting a rejected code commit leaves the live tree, so it deploys at once with no approval list (DEPLOY3-2)', () => {
      expect(
        classify((git) => {
          const base = commit(git, { 'worker/lead.ts': 'x' }, 'deployed');
          commit(git, { 'worker/lead.ts': 'evil' }, 'code, rejected');
          git('revert', '--no-edit', 'HEAD');
          return { deployed: base };
        }),
      ).toBe('true');
      expect(lastSummary).toBe('');
    });

    posix('says "the whole main branch" only when there is no live commit to compare with or the run is manual', () => {
      classify((git) => {
        const base = commit(git, { 'worker/lead.ts': 'x' }, 'deployed');
        commit(git, { 'src/content/faq/q.yaml': 'q' }, 'content');
        return { deployed: base, event: 'workflow_dispatch' };
      });
      expect(lastSummary).toContain('toàn bộ nhánh main');
      classify((git) => (commit(git, { 'src/content/faq/q.yaml': 'q' }, 'c'), { deployed: null }));
      expect(lastSummary).toContain('toàn bộ nhánh main');
    });

    posix('a code file moved into src/content counts as code (renames are split)', () => {
      expect(
        classify((git) => {
          const base = commit(git, { 'public/_headers': 'h', 'src/content/faq/keep.yaml': 'k' }, 'deployed');
          git('mv', 'public/_headers', 'src/content/faq/x.yaml');
          git('commit', '-q', '-m', 'move');
          return { deployed: base };
        }),
      ).toBe('false');
    });

    posix('no deployment yet, a manual run, or a deployed commit that is not an ancestor: approval needed', () => {
      expect(classify((git) => (commit(git, { 'src/content/faq/q.yaml': 'q' }, 'c'), { deployed: null }))).toBe('false');
      expect(
        classify((git) => {
          const base = commit(git, { 'a.md': 'a' }, 'deployed');
          commit(git, { 'src/content/faq/q.yaml': 'q' }, 'content');
          return { deployed: base, event: 'workflow_dispatch' };
        }),
      ).toBe('false');
      expect(classify((git) => (commit(git, { 'src/content/faq/q.yaml': 'q' }, 'c'), { deployed: 'f'.repeat(40) }))).toBe('false');
    });
  });

  describe('the production job never deploys a commit older than the live one (DEPLOY3-3)', () => {
    const job = deploy.jobs.production;
    const guard = job.steps.find((s: Step) => /older than the live/.test(s.name ?? '')) as Step;
    it('checks before migrating or deploying, with the full history and read access to deployments', () => {
      const names = job.steps.map((s: Step) => s.name ?? s.run ?? s.uses ?? '');
      const at = job.steps.indexOf(guard);
      expect(at).toBeGreaterThan(0);
      expect(at).toBeLessThan(names.findIndex((n: string) => /Apply D1 migrations/.test(n)));
      const checkout = job.steps.find((s: Step & { with?: Record<string, unknown> }) => s.uses?.startsWith('actions/checkout')) as Step & { with?: Record<string, unknown> };
      expect(checkout.with?.['fetch-depth']).toBe(0);
      expect(job.permissions).toMatchObject({ contents: 'read', deployments: 'read' });
    });
    function runGuard(setup: (git: (...a: string[]) => string) => { deployed: string | null; event?: string }) {
      const dir = mkdtempSync(join(tmpdir(), 'guard-'));
      const git = (...a: string[]) =>
        execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...a], { cwd: dir }).toString().trim();
      git('init', '-q', '-b', 'main');
      const { deployed, event = 'push' } = setup(git);
      const gh = deployed
        ? `gh(){ case "$2" in *statuses*) echo success;; *deployments/1) echo ${deployed};; *'environment=production&'*) echo 1;; *) ;; esac; }`
        : 'gh(){ :; }';
      return spawnSync('bash', ['-eo', 'pipefail', '-c', `${gh}\n${guard.run}`], {
        cwd: dir,
        env: { ...process.env, EVENT: event, GITHUB_REPOSITORY: 'o/r', GITHUB_SHA: git('rev-parse', 'HEAD') },
        encoding: 'utf8',
      }).status;
    }
    const c = (git: (...a: string[]) => string, f: string, msg: string) => {
      writeFileSync(join(git('rev-parse', '--show-toplevel'), f), msg);
      git('add', f);
      git('commit', '-q', '-m', msg);
      return git('rev-parse', 'HEAD');
    };
    posix('fails a re-run of an old run once a newer commit is live', () => {
      expect(
        runGuard((git) => {
          const old = c(git, 'a.md', 'old');
          const live = c(git, 'a.md', 'newer, live');
          git('checkout', '-q', old);
          return { deployed: live };
        }),
      ).not.toBe(0);
    });
    posix('passes for a newer commit, the first deploy, and a manual run', () => {
      expect(runGuard((git) => ({ deployed: (c(git, 'a.md', 'live'), c(git, 'a.md', 'new'), git('rev-parse', 'HEAD~1')) }))).toBe(0);
      expect(runGuard((git) => (c(git, 'a.md', 'first'), { deployed: null }))).toBe(0);
      expect(
        runGuard((git) => {
          const old = c(git, 'a.md', 'old');
          const live = c(git, 'a.md', 'live');
          git('checkout', '-q', old);
          return { deployed: live, event: 'workflow_dispatch' };
        }),
      ).toBe(0);
    });
  });

  it('on main: verify, then migrate D1 remotely, then deploy, then check the live site with retries', () => {
    const all = runs(deploy.jobs.production);
    const order = ['npm ci', 'npm run verify', 'd1 migrations apply linglot-leads --remote', 'wrangler deploy', 'https://linglot.vn/api/lead'].map((s) =>
      all.indexOf(s),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(all).toMatch(/for i in \$\(seq 1 30\)/);
  });

  /** Runs a step under bash -e, as GitHub does, with curl and sleep stand-ins; curl answers from `answers` in turn. */
  const runWithCurl = (run: string, answers: string[]) => {
    const dir = mkdtempSync(join(tmpdir(), 'curl-'));
    writeFileSync(join(dir, 'answers'), answers.join('\n') + '\n');
    // A number answers as the HTTP status; "fail" exits 7 the way curl does when it cannot connect.
    const stub = `curl(){ a=$(head -n1 ${dir}/answers); sed -i 1d ${dir}/answers; if [ "$a" = fail ] || [ -z "$a" ]; then printf 000; return 7; fi; printf %s "$a"; }\nsleep(){ :; }`;
    return spawnSync('bash', ['-e', '-c', `${stub}\n${run}`], { encoding: 'utf8' });
  };

  posix('retries the live check after a connection error instead of ending on the first one (DEPLOY4-1)', () => {
    const step = deploy.jobs.production.steps.find((s: Step) => s.name === 'Check the live site') as Step;
    const ok = runWithCurl(step.run!, ['fail', 'fail', 'fail', '000', '200', '303']);
    expect(ok.stdout).toContain('try 1: home 000, /api/lead 000');
    expect(ok.status).toBe(0);
    const never = runWithCurl(step.run!, Array(60).fill('fail'));
    expect(never.stdout).toContain('try 30');
    expect(never.stdout).toContain('::error::');
    expect(never.status).toBe(1);
  });

  posix('the uptime check runs every check and its error line even when one cannot connect (DEPLOY4-1)', () => {
    const r = runWithCurl(uptime.jobs.check.steps[0].run, ['fail', '200', '200', '303', '403']);
    expect(r.stdout).toContain('https://linglot.vn/staff/leads -> 403');
    expect(r.stdout).toContain('::error::');
    expect(r.status).toBe(1);
  });

  it('the deploy alert says whether the new version went live (DEPLOY4-2)', () => {
    const step = deploy.jobs.production.steps.find((s: Step) => s.name === 'Deploy') as Step & { id?: string };
    expect(step.id).toBe('deploy');
    expect(deploy.jobs.production.outputs.deploy).toBe('${{ steps.deploy.outcome }}');
    const what = deploy.jobs.alert.steps[0].env.WHAT as string;
    expect(what).toContain("needs.production.outputs.deploy == 'success'");
    expect(what).toContain('ĐÃ lên website');
    expect(what).toContain('vẫn chạy bản cũ');
    expect(readFileSync('docs/huong-dan/trien-khai.md', 'utf8')).toContain('Website hỏng sau một lần triển khai');
  });

  it('gives the Cloudflare token only to the wrangler steps and the readiness check', () => {
    for (const [name, job] of Object.entries(deploy.jobs) as Array<[string, { env?: object; steps: Step[] }]>) {
      expect(job.env, `${name} has job-level env`).toBeUndefined();
      for (const s of job.steps) {
        const usesToken = JSON.stringify(s.env ?? {}).includes('CLOUDFLARE_API_TOKEN');
        if (usesToken) expect(s.run ?? '', `${name}: ${s.name ?? s.run}`).toMatch(/wrangler|TOKEN/);
      }
    }
  });

  posix('fails, not skips, on main when the secrets are missing: a green job would record a deployment that never happened', () => {
    const ready = deploy.jobs.production.steps[0] as Step;
    expect(ready.run).toContain('::error');
    expect(ready.run).toMatch(/exit 1/);
    for (const s of deploy.jobs.production.steps.slice(1) as Step[]) expect(s.if).toBe("steps.ready.outputs.ready == 'true'");
    const run = (token: string) => {
      try {
        execFileSync('bash', ['-c', ready.run!.replace(/\$\{\{[^}]*\}\}/g, 'production')], {
          env: { ...process.env, TOKEN: token, ACCOUNT: token, GITHUB_OUTPUT: '/dev/null' },
          stdio: 'ignore',
        });
        return 0;
      } catch (e) {
        return (e as { status: number }).status;
      }
    };
    expect(run('x')).toBe(0);
    expect(run('')).toBe(1);
  });

  describe('the environment guard (DEPLOY-1)', () => {
    const classifyGuard = deploy.jobs.classify.steps[0] as Step;
    const guard = (env: string, gh: string) => {
      try {
        execFileSync('bash', ['-c', `${gh}\n${classifyGuard.run}`], { env: { ...process.env, ENV_NAME: env, GITHUB_REPOSITORY: 'o/r' }, stdio: 'ignore' });
        return 0;
      } catch (e) {
        return (e as { status: number }).status;
      }
    };
    it('runs first in classify, before checkout', () => {
      expect(classifyGuard.env!.ENV_NAME).toBe('production');
      expect(deploy.jobs.classify.permissions.actions).toBe('read');
    });
    posix('passes only when the environment requires a reviewer; an unreadable or unprotected one stops the run', () => {
      expect(guard('production', 'gh(){ echo "required_reviewers,branch_policy"; }')).toBe(0);
      expect(guard('production', 'gh(){ echo "branch_policy"; }')).toBe(1);
      expect(guard('production', 'gh(){ echo ""; }')).toBe(1);
      expect(guard('production', 'gh(){ return 1; }')).toBe(1);
    });
  });

  describe('failure alerts (DEPLOY-3)', () => {
    const jobs: Array<[string, { needs: unknown; if: string; permissions: unknown; steps: Step[] }]> = [
      ['deploy', deploy.jobs.alert],
      ['uptime', uptime.jobs.alert],
    ];
    it.each(jobs)('%s: an alert job runs on failure with issues: write only and no secret', (_, job) => {
      // The uptime alert also runs when the check was cancelled by its time limit (DEPLOY5-1).
      expect(job.if).toMatch(/^failure\(\)|^always\(\) && needs\.check\.result != 'success'/);
      expect(job.permissions).toEqual({ issues: 'write' });
      expect(JSON.stringify(job)).not.toMatch(/secrets\./);
    });
    it('the deploy alert covers classify and production, on main only', () => {
      expect(deploy.jobs.alert.needs).toEqual(['classify', 'production']);
      expect(deploy.jobs.alert.if).toContain("github.ref == 'refs/heads/main'");
    });
    /** Runs an alert step with a `gh` stand-in; returns the gh calls it made. */
    const alert = (step: Step, existing: string, assignee: string) => {
      const dir = mkdtempSync(join(tmpdir(), 'alert-'));
      const log = join(dir, 'log');
      // The log path goes in as an environment variable: a Windows path pasted into the script
      // would lose its backslashes and write a stray file into the current folder.
      const gh = `gh(){ echo "$*" >> "$GH_LOG"; case "$2" in *state=open*) echo "${existing}";; esac; }`;
      execFileSync('bash', ['-c', `${gh}\n${step.run}`], {
        env: { ...process.env, ...step.env, GH_LOG: log, ASSIGNEE: assignee, GITHUB_REPOSITORY: 'o/r', GITHUB_SERVER_URL: 'https://github.com', GITHUB_RUN_ID: '9', GITHUB_SHA: 'a'.repeat(40), GITHUB_ACTOR: 'cms' },
        stdio: 'ignore',
      });
      return readFileSync(log, 'utf8');
    };
    posix.each(jobs)('%s: opens an issue assigned to ALERT_ASSIGNEE, or comments on the open one', (_, job) => {
      const step = job.steps[0];
      expect(step.env!.ASSIGNEE).toBe('${{ vars.ALERT_ASSIGNEE }}');
      const first = alert(step, '', 'tri');
      expect(first).toMatch(/repos\/o\/r\/issues -f title=.* -f assignees\[\]=tri/);
      expect(first).toContain('actions/runs/9');
      const again = alert(step, '7', 'tri');
      expect(again).toMatch(/repos\/o\/r\/issues\/7\/comments -f body=/);
      expect(again).not.toMatch(/-f title=/);
      // Commenting re-assigns, so the assignee's email is sent even if someone unassigned the issue.
      expect(again).toMatch(/repos\/o\/r\/issues\/7\/assignees -f assignees\[\]=tri/);
    });
    // The filter runs through the jq program (on every GitHub runner); skipped where it is not installed.
    const hasJq = spawnSync('jq', ['--version']).status === 0;
    it.skipIf(!hasJq).each(jobs)('%s: looks only at issues the workflow opened, not one a stranger titled the same (DEPLOY2-3)', (_, job) => {
      const run = job.steps[0].run!;
      expect(run).toContain('creator=github-actions%5Bbot%5D');
      expect(run).toContain('.user.login == \\"github-actions[bot]\\"');
      // The jq filter itself: a same-titled issue by another user is skipped.
      const jq = run.match(/--jq "([^\n]*)"\)/)![1].replace(/\\"/g, '"').replace('$TITLE', job.steps[0].env!.TITLE);
      const issues = JSON.stringify([
        { number: 3, title: job.steps[0].env!.TITLE, user: { login: 'stranger' } },
        { number: 5, title: job.steps[0].env!.TITLE, user: { login: 'github-actions[bot]' } },
      ]);
      const picked = execFileSync('jq', ['-r', jq], { input: issues }).toString().trim();
      expect(picked).toBe('5');
    });
  });

  it('uploads to Cloudflare from main only: every job that holds the token refuses other branches (D-061)', () => {
    const withToken = Object.entries(deploy.jobs as Record<string, { if?: string }>).filter(([, job]) => /secrets\./.test(JSON.stringify(job)));
    expect(withToken.map(([name]) => name)).toEqual(['production']);
    expect(deploy.jobs.production.if).toBe("github.ref == 'refs/heads/main'");
    for (const wf of [uptime, ci]) expect(JSON.stringify(wf)).not.toMatch(/secrets\./);
  });

  it('never echoes a secret', () => {
    expect(deployText).not.toMatch(/echo[^\n]*secrets\./);
  });
});

describe('uptime workflow', () => {
  it('stays quiet until UPTIME_CHECK is on, and checks the form target and the staff gate', () => {
    expect(uptime.jobs.check.if).toContain("vars.UPTIME_CHECK == 'on'");
    const all = runs(uptime.jobs.check);
    expect(all).toContain('https://linglot.vn/api/lead 303');
    expect(all).toContain('https://linglot.vn/staff/leads');
  });

  it('finishes well inside its own time limit when every address hangs (final review DEPLOY5-1)', () => {
    const script: string = uptime.jobs.check.steps[0].run;
    const perCall = (line: string) => {
      const n = (flag: string) => Number(line.match(new RegExp(`--${flag} (\\d+)`))?.[1] ?? 0);
      return (n('retry') + 1) * n('max-time') + n('retry') * n('retry-delay');
    };
    const checkCalls = script.split('\n').filter((l) => /^\s*check https:/.test(l)).length;
    const lines = script.split('\n').filter((l) => /\bcurl\b/.test(l));
    const checkLine = lines.find((l) => l.includes('"$1"'))!;
    const others = lines.filter((l) => l !== checkLine);
    for (const l of lines) expect(l, l).toMatch(/--max-time \d+/);
    const worst = checkCalls * perCall(checkLine) + others.reduce((t, l) => t + perCall(l), 0);
    // Under two thirds of the limit, leaving room for the runner to start.
    expect(worst).toBeLessThan((uptime.jobs.check['timeout-minutes'] * 60 * 2) / 3);
  });

  it('opens the issue when the check is cancelled by its time limit too, but stays quiet while it is off', () => {
    const cond: string = uptime.jobs.alert.if;
    expect(cond).toContain('always()');
    expect(cond).toContain("needs.check.result != 'success'");
    expect(cond).toContain("needs.check.result != 'skipped'");
  });
});

describe('wrangler.jsonc', () => {
  it('serves linglot.vn itself as a custom domain; www is redirected by a zone rule, not served', () => {
    expect(wrangler.routes).toEqual([{ pattern: 'linglot.vn', custom_domain: true }]);
  });

  it('answers at linglot.vn only: a workers.dev address would pass by the rules, the limits and the sign-in set there (D-061)', () => {
    // Written out, not left out: wrangler keeps whatever is set at Cloudflare when a key is missing.
    expect(wrangler.workers_dev).toBe(false);
    expect(wrangler.preview_urls).toBe(false);
  });

  it('runs the Worker only on /api and /staff: the rate rule guards the one, the sign-in the other (D-061)', () => {
    // Any other address answered by the Worker would let anyone use up the day's free requests.
    expect(wrangler.assets.run_worker_first).toEqual(['/api/*', '/staff', '/staff/*']);
  });

  it('sends /admin and /admin/ to the CMS with a redirect file, not the Worker (D-037, D-061)', () => {
    const rules = readFileSync('public/_redirects', 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#'));
    expect(rules).toEqual(['/admin /admin/cms/ 301', '/admin/ /admin/cms/ 301']);
  });

  it('keeps request URLs (a staff phone search carries ?q=<phone>) out of Workers Logs (final review SEC5-3)', () => {
    expect(wrangler.observability?.enabled).toBe(true);
    expect(wrangler.observability?.logs?.invocation_logs).toBe(false);
  });

  it('holds no secret values', () => {
    const text = readFileSync('wrangler.jsonc', 'utf8');
    for (const name of ['IP_SALT', 'TELEGRAM_TOKEN', 'TELEGRAM_CHAT']) expect(wrangler.vars[name]).toBeUndefined();
    expect(text).not.toMatch(/api[_-]?token\s*"\s*:/i);
  });
});
