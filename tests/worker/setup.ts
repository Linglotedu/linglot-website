import { applyD1Migrations, env } from 'cloudflare:test';
import { beforeEach, vi } from 'vitest';

await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

beforeEach(async () => {
  // The Worker counts one request in a hundred, picked at random (D-061): in a test, only when it says so.
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  await env.DB.batch(['leads', 'events', 'counters', 'rate'].map((table) => env.DB.prepare(`DELETE FROM ${table}`)));
});
