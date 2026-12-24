import { defineConfig } from 'vitest/config';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { writeWorkerSettings } from './scripts/worker-settings.mjs';

// The Worker imports worker/generated/settings.json, made from src/content/settings/contact.yaml.
writeWorkerSettings();

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          environment: 'node',
          include: ['tests/unit/**/*.test.ts'],
        },
      },
      {
        // Reads the built site in dist/: run after `npm run build` (npm run test:dist).
        test: {
          name: 'dist',
          environment: 'node',
          include: ['tests/dist/**/*.test.ts'],
        },
      },
      {
        // The lead Worker inside workerd (Miniflare), with a local D1 migrated per test file.
        plugins: [
          cloudflareTest(async () => ({
            wrangler: { configPath: './wrangler.jsonc' },
            miniflare: {
              bindings: {
                TEST_MIGRATIONS: await readD1Migrations('./migrations'),
                IP_SALT: 'test-salt',
                ALERT_TO: '',
                ALERT_FROM: '',
              },
            },
          })),
        ],
        test: {
          name: 'worker',
          include: ['tests/worker/**/*.test.ts'],
          setupFiles: ['tests/worker/setup.ts'],
        },
      },
    ],
  },
});
