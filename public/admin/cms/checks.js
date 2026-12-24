/**
 * Refuses a save the site could not publish and says what to change (D-060). Sveltia shows the message in
 * a dialog and saves nothing. If this file or Sveltia's hook library cannot load, saving still works and
 * the same rules stop the deploy instead (tests/unit/content.test.ts).
 */
import { problems } from './rules.js';

const page = document.documentElement;

window.CMS.registerEventListener({
  name: 'preSave',
  handler: ({ entry }) => {
    const { collection, slug, data, i18n } = entry.toJS();
    const lang = page.lang.startsWith('vi') ? 'vi' : 'en';
    const found = [...new Set(problems({ collection, slug, vi: data, en: i18n?.en?.data }).map((p) => p[lang]))];
    // editor.css shows such a message on its own, without Sveltia's words for a failed connection.
    page.toggleAttribute('data-refused', found.length > 0);
    if (found.length) {
      const first = { vi: 'Chưa lưu. Hãy sửa chỗ sau rồi bấm Lưu lại.', en: 'Not saved. Please fix the following, then press Save again.' }[lang];
      throw new Error([first, ...found.slice(0, 3)].join('\n\n'));
    }
  },
});
