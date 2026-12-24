/**
 * The editor in the language of the person using it (D-060). Sveltia takes the language of its own buttons
 * from the browser, or from Cài đặt → Ngôn ngữ (Settings → Language). This loads our words to match:
 * config.yml in Vietnamese, config.en.yml in any other language, and the page again when it is changed.
 */
// Sveltia keeps its words in the browser until its own version changes. Ours (scripts/cms-vietnamese.ts) change without one.
localStorage.removeItem('sveltia-cms.locale');

const KEY = 'linglot.editor-language';
const root = document.documentElement;
const nameOf = (locale) => (/^vi\b/i.test(locale) ? 'vi' : 'en');

const loaded = nameOf(localStorage.getItem(KEY) ?? navigator.language);
if (loaded === 'en') document.head.append(Object.assign(document.createElement('link'), { rel: 'cms-config-url', href: '/admin/cms/config.en.yml' }));

// Sveltia writes the language it shows into <html lang>.
new MutationObserver(() => {
  const shown = nameOf(root.lang);
  if (shown === loaded) return;
  localStorage.setItem(KEY, shown);
  if (localStorage.getItem(KEY) === shown) location.reload();
}).observe(root, { attributeFilter: ['lang'] });
