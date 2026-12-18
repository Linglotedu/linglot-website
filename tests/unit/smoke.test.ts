import { describe, it, expect } from 'vitest';
import config from '../../astro.config.mjs';

describe('astro config', () => {
  it('uses Vietnamese at the root without a prefix', () => {
    expect(config.i18n?.defaultLocale).toBe('vi');
    expect((config.i18n?.routing as { prefixDefaultLocale?: boolean }).prefixDefaultLocale).toBe(false);
  });
});
