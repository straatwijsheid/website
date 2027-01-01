// The website's language (straatwijsheid/core#140). Same languages, storage key and order of preference as the map (which is on
// another origin, so it keeps its own saved choice; a framed map is told ours).
export const LANGUAGES = [['en', 'EN', 'English'], ['nl', 'NL', 'Nederlands'], ['fy', 'FY', 'Frysk']];
export const STORAGE_KEY = 'sw-lang';
export const EVENT = 'sw-lang';          // on window, detail = the new language
export const MAP_URL = 'https://maps.straatwijsheid.nl/';
// The pages that have something in another language, by Starlight route id. The selector shows only on these. Page text is not
// translated yet (website#11): add pages here as they are.
export const TRANSLATED_PAGES = ['map'];

// Which language opens: the address, the saved choice, the browser's preferences, English. Anything unknown is skipped.
export function chooseLanguage(asked, saved, preferred) {
  const codes = LANGUAGES.map(([code]) => code);
  const wanted = [asked, saved, ...(preferred || []).map((l) => String(l).slice(0, 2))];
  return wanted.map((l) => String(l || '').toLowerCase()).find((l) => codes.includes(l)) || 'en';
}

export function savedLanguage() {
  try { return window.localStorage.getItem(STORAGE_KEY); } catch { return null; }   // blocked storage throws
}

export function currentLanguage() {
  return chooseLanguage(new URLSearchParams(location.search).get('lang'), savedLanguage(), navigator.languages);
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
