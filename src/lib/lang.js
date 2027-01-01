// The website's language (straatwijsheid/core#140). Same languages, storage key and order of preference as the map (which is on
// another origin, so it keeps its own saved choice; a framed map is told ours).
export const LANGUAGES = [['en', 'EN', 'English'], ['nl', 'NL', 'Nederlands'], ['fy', 'FY', 'Frysk']];
export const STORAGE_KEY = 'sw-lang';
export const EVENT = 'sw-lang';          // on window, detail = the new language
export const MAP_URL = 'https://maps.straatwijsheid.nl/';
// The pages that exist in Dutch, by route id without the /nl prefix ('' is the home page). The selector shows only on these.
// A page added in src/content/docs/nl/ must be listed here too (test/lang.test.js checks that).
export const TRANSLATED_PAGES = ['', 'map', 'meedoen', 'privacy'];
// The map's own text is also in Frisian; the pages are not.
export const FRISIAN_PAGES = ['map'];

export const pageId = (routeId) => String(routeId || '').replace(/^nl(\/|$)/, '').replace(/^index$/, '');
export const isDutchPath = (pathname) => /^\/nl(\/|$)/.test(pathname);
// The same page's address in the language picked: Dutch has its own address, English and Frisian share the other.
export const pagePath = (id, lang) => `${lang === 'nl' ? '/nl' : ''}/${id ? `${id}/` : ''}`;
export function inSitemap(url) {
  const { pathname } = new URL(url);
  return !isDutchPath(pathname) || TRANSLATED_PAGES.includes(pageId(pathname.replace(/^\/|\/$/g, '')));
}

// Which language opens: the address, the saved choice, the browser's preferences, English. Anything unknown is skipped.
export function chooseLanguage(asked, saved, preferred) {
  const codes = LANGUAGES.map(([code]) => code);
  const wanted = [asked, saved, ...(preferred || []).map((l) => String(l).slice(0, 2))];
  return wanted.map((l) => String(l || '').toLowerCase()).find((l) => codes.includes(l)) || 'en';
}

export function savedLanguage() {
  try { return window.localStorage.getItem(STORAGE_KEY); } catch { return null; }   // blocked storage throws
}

// A Dutch address is Dutch, whatever was saved before.
export function currentLanguage() {
  const asked = new URLSearchParams(location.search).get('lang') || (isDutchPath(location.pathname) ? 'nl' : null);
  return chooseLanguage(asked, savedLanguage(), navigator.languages);
}

// A language the visitor picked: saved, put in the address if it names one (or a reload would go back), and announced.
export function pickLanguage(lang) {
  try { window.localStorage.setItem(STORAGE_KEY, lang); } catch (e) { console.warn(`language not saved: ${e.message}`); }
  const address = new URL(location.href);
  if (address.searchParams.has('lang')) {
    address.searchParams.set('lang', lang);
    history.replaceState(history.state, '', address);
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: lang }));
}

export const framedMapUrl = (lang) => `${MAP_URL}?embed=1&lang=${lang}`;
export const fullMapUrl = (lang) => `${MAP_URL}?lang=${lang}`;
