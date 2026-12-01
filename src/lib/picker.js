// Matching and checking for the form's gemeente and street pickers. No DOM here, so it can be tested with `node --test test/*.test.js`.
// The lists come from the map site (data/lookup/v1/, written by the pipeline repository's `write_lookup`); nothing in this file may trust them blindly.

/** The map search's folding: case and accents ignored, so "ámsterdam" finds "Amsterdam". */
export const fold = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const ID = /^gm\d{4}$/;

/** Checks a gemeenten.json payload. Returns entries [{ id, name, province, historic, label }] or null if it is not what we expect.
 *  A name shared by two gemeenten gets its province in the label ("Bergen (Limburg)"), because the label is what the visitor sees and what is sent. */
export function parseGemeenten(json) {
  if (!json || json.schema !== 1 || !Array.isArray(json.gemeenten)) return null;
  const entries = [];
  for (const g of json.gemeenten) {
    if (!g || typeof g.id !== 'string' || !ID.test(g.id) || typeof g.name !== 'string' || !g.name.trim()) return null;
    entries.push({ id: g.id, name: g.name.trim(), province: typeof g.province === 'string' ? g.province : '', historic: g.historic === true });
  }
  const count = new Map();
  for (const e of entries) count.set(fold(e.name), (count.get(fold(e.name)) || 0) + 1);
  return entries.map((e) => ({ ...e, label: count.get(fold(e.name)) > 1 && e.province ? `${e.name} (${e.province})` : e.name }));
}

/** Checks a streets/gm####.json payload for the gemeente we asked for. Returns the names or null. */
export function parseStreets(json, id) {
  if (!json || json.schema !== 1 || json.id !== id || !Array.isArray(json.streets)) return null;
  return json.streets.every((s) => typeof s === 'string') ? json.streets.filter((s) => s.trim()) : null;
}

/** What a typed gemeente is: 'empty', 'match' (one gemeente, entry given), 'ambiguous' (a bare name that several share) or 'none'. */
export function classify(value, entries) {
  const q = fold(value.trim());
  if (!q) return { kind: 'empty' };
  const exact = entries.filter((e) => fold(e.label) === q);
  if (exact.length === 1) return { kind: 'match', entry: exact[0] };
  const bare = entries.filter((e) => fold(e.name) === q);
  if (bare.length === 1) return { kind: 'match', entry: bare[0] };
  return { kind: bare.length > 1 ? 'ambiguous' : 'none' };
}

/** The map search's ranking: names that start with the query first, then names that contain it, each shorter first (so "Eind" gives Eindhoven
 *  before Eindhovenseweg). `text(item)` is the string to match. Nothing is suggested for an empty query. */
export function suggest(items, query, limit, text = (x) => x) {
  const q = fold(query.trim());
  if (!q) return [];
  const starts = [], inside = [];
  for (const item of items) {
    const at = fold(text(item)).indexOf(q);
    if (at === 0) starts.push(item); else if (at > 0) inside.push(item);
  }
  const shorter = (a, b) => text(a).length - text(b).length;       // stable: equal lengths keep the list's own (alphabetical) order
  return starts.sort(shorter).concat(inside.sort(shorter)).slice(0, limit);
}

/** A street typed or picked in a list: the list's own spelling if the text differs only in case or accents and one name fits, else null. */
export function canonical(value, names) {
  const q = fold(value.trim());
  if (!q) return null;
  const hits = names.filter((n) => fold(n) === q);
  return hits.length === 1 ? hits[0] : null;
}

/** When the chosen gemeente changes, a street that was one of the old gemeente's names no longer fits and is cleared; text that was
 *  never in the list (free text) stays, so fixing a typo in the gemeente does not throw away what was typed. */
export function clearStreetOnChange(previousId, nextId, street, previousNames) {
  return previousId !== nextId && previousId !== null && !!previousNames && canonical(street, previousNames) !== null;
}

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

/** What a link to the form asks for, from its query string: `?gemeente=gm0772&street=Kerkstraat` (the map's popup writes these).
 *  `gemeente` is a CBS id; a link made by hand may give a name instead, and `gemeente_name` is the map's spelling to fall back on if the lists
 *  cannot be read. Everything is cut to the boxes' own limits (80 and 120), with control characters removed: it goes into the boxes as text only. */
export function readPrefill(search) {
  const p = new URLSearchParams(search);
  const given = clean(p.get('gemeente'), 80);
  const id = given.toLowerCase();
  return { id: ID.test(id) ? id : null, name: clean(p.get('gemeente_name'), 80) || (ID.test(id) ? '' : given), street: clean(p.get('street'), 120) };
}
