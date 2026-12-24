/**
 * Site settings for unit tests: `settingsWith` puts what a test needs on top of the few fields that must
 * be filled. Tests of the built pages use the real ones, `getSettings()` in src/lib/settings.ts.
 */
import { settingsFrom } from '../src/content/settings';

type Half = Record<string, unknown>;
interface Files {
  contact?: { vi?: Half; en?: Half };
  classes?: { vi?: Half; en?: Half };
  company?: { vi?: Half; en?: Half };
}

export const settingsWith = ({ contact, classes, company }: Files = {}) =>
  settingsFrom({
    contact: { vi: { zalo: '0961704435', phones: ['096 170 44 35'], messenger: 'https://m.me/x', facebook: 'https://facebook.com/x', ...contact?.vi }, en: contact?.en },
    classes: { vi: { formats: 'Kèm 1:1.', feeIntro: 'Bố mẹ nhắn Zalo.', ...classes?.vi }, en: { formats: 'One-to-one.', feeIntro: 'Message us on Zalo.', ...classes?.en } },
    company: { vi: company?.vi ?? {}, en: company?.en },
  });
