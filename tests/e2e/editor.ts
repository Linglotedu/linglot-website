/**
 * The content editor at /admin/cms/ as a person uses it, for cms.spec.ts: signed in, at its real address
 * answered by the build under test, with GitHub played from memory. The repository holds the working tree's
 * content; every save lands in `commits`, and `website.state` is how its deployment is going.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

export interface Commit {
  message: string;
  saved: Record<string, string>;
  deleted: string[];
}

/** Sveltia hides some things on a local address, so the editor is tested at the one people open. */
export const SITE = 'https://linglot.vn';

const sha = (b: Buffer) => createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const json = (route: Route, body: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: cors, body: JSON.stringify(body) });

/** The few answers of api.github.com the CMS asks for. */
async function playGitHub(page: Page) {
  const files = new Map<string, Buffer>();
  for (const dir of ['src/content', 'src/assets/uploads']) {
    for (const f of readdirSync(dir, { recursive: true, withFileTypes: true })) {
      const path = `${f.parentPath}/${f.name}`.replace(/\\/g, '/');
      if (f.isFile()) files.set(path, readFileSync(path));
    }
  }
  const commits: Commit[] = [];
  const website = { state: 'IN_PROGRESS' };
  let head = '1'.repeat(40);
  await page.route('https://www.githubstatus.com/**', (route) => json(route, { status: { indicator: 'none' } }));
  await page.route('https://api.github.com/**', async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    if (request.method() === 'OPTIONS' || pathname.includes('/collaborators/')) return route.fulfill({ status: 204, headers: cors });
    if (pathname === '/user') return json(route, { id: 1, login: 'nguoi-sua', name: 'Người sửa', email: null, avatar_url: '', html_url: 'https://github.com/nguoi-sua' });
    if (pathname.includes('/git/trees/')) {
      return json(route, { sha: head, truncated: false, tree: [...files].map(([path, b]) => ({ type: 'blob', path, sha: sha(b), size: b.length, mode: '100644' })) });
    }
    if (pathname !== '/graphql') return json(route, { name: 'linglot-website', private: false, default_branch: 'main', permissions: { push: true, pull: true } });

    const { query, variables } = request.postDataJSON();
    const now = '2026-12-25T00:00:00Z';
    if (query.includes('createCommitOnBranch')) {
      const { message, fileChanges } = variables.input;
      const commit: Commit = { message: message.headline, saved: {}, deleted: (fileChanges.deletions ?? []).map((d: { path: string }) => d.path) };
      for (const { path, contents } of fileChanges.additions ?? []) {
        files.set(path, Buffer.from(contents, 'base64'));
        commit.saved[path] = files.get(path)!.toString('utf8');
      }
      for (const path of commit.deleted) files.delete(path);
      commits.push(commit);
      head = sha(Buffer.from(head));
      const asked = [...query.matchAll(/(\w+):\s*file\(path:\s*"([^"]+)"\)/g)].map(([, name, path]) => [name, { oid: files.has(path) ? sha(files.get(path)!) : null }]);
      return json(route, { data: { createCommitOnBranch: { commit: { oid: head, committedDate: now, ...Object.fromEntries(asked) } } } });
    }
    const history = { nodes: [{ oid: head, message: '', committedDate: now, author: { name: '', email: '', user: null } }] };
    const byId = new Map([...files.values()].map((b) => [sha(b), b]));
    const repository: Record<string, unknown> = { defaultBranchRef: { name: 'main' }, ref: { target: { oid: head, history } } };
    for (const [, name, id] of query.matchAll(/(\w+):\s*object\(oid:\s*"(\w+)"\)/g)) repository[name] = { text: byId.get(id)?.toString('utf8') };
    for (const [, name] of query.matchAll(/(commit_\d+):\s*ref\(/g)) repository[name] = { target: { history } };
    for (const [, name] of query.matchAll(/(commit_\d+):\s*object\(/g)) {
      const deployment = { id: '1', environment: 'production-content', latestStatus: { state: website.state, environmentUrl: null, description: '' } };
      repository[name] = { status: null, checkSuites: { nodes: [] }, deployments: { nodes: [deployment] } };
    }
    return json(route, { data: { repository } });
  });
  return { commits, website };
}

/** The editor, signed in, with what went wrong on the way: anything its CSP refused or that did not load. */
export async function openEditor(page: Page) {
  const broken: string[] = [];
  page.on('console', (m) => /Content.Security.Policy|Refused to/i.test(m.text()) && broken.push(m.text()));
  page.on('requestfailed', (r) => broken.push(`failed: ${r.url()}`));
  page.on('response', (r) => r.status() >= 400 && broken.push(`${r.status()}: ${r.url()}`));
  const { baseURL } = test.info().project.use;
  await page.route(`${SITE}/**`, async (route) => {
    const { pathname, search } = new URL(route.request().url());
    await route.fulfill({ response: await route.fetch({ url: `${baseURL}${pathname}${search}` }) });
  });
  const github = await playGitHub(page);
  await page.addInitScript(() => localStorage.setItem('sveltia-cms.user', JSON.stringify({ backendName: 'github', token: 'test', id: 1, login: 'nguoi-sua', name: 'Người sửa' })));

  /** A field of the open form; `side` 1 is the English pane. A long form draws a field when one scrolls to it. */
  const field = async (key: string, side = 0) => {
    const box = page.locator(`[data-key-path="${key}"]`).nth(side);
    await expect(page.locator('[data-key-path]').first()).toBeVisible({ timeout: 20_000 });
    await expect(async () => {
      if (!(await box.count())) await page.locator('[data-key-path]').last().scrollIntoViewIfNeeded();
      await expect(box).toBeAttached({ timeout: 200 });
    }).toPass({ timeout: 10_000 });
    await box.scrollIntoViewIfNeeded();
    return box;
  };
  return {
    ...github,
    broken,
    field,
    open: (path: string) => page.goto(`${SITE}/admin/cms/#/${path}`),
    fill: async (key: string, value: string, side?: number) => (await field(key, side)).locator('input, textarea').first().fill(value),
    /** Chooses from a list, whether it is drawn as buttons or as a drop-down. */
    choose: async (key: string, label: string) => {
      const box = await field(key);
      const list = box.getByRole('combobox');
      if (!(await list.count())) return box.getByText(label, { exact: true }).click();
      await list.click();
      await page.locator(`[role=listbox] [role=option][data-label="${label}"]`).last().click();
    },
    save: () => page.getByRole('button', { name: /^(Lưu|Save)$/ }).first().click(),
    /** The message of a refused save, closed again. */
    refusal: async () => {
      const dialog = page.locator('dialog[open][role=alertdialog]');
      await expect(dialog).toBeVisible();
      // innerText leaves out what editor.css hides only by its size, so the words are read from the message itself.
      const text = await dialog.locator('.error').innerText();
      await dialog.getByRole('button').click();
      await expect(dialog).toBeHidden();
      return text;
    },
  };
}
