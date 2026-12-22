// Builds the brand assets from the source SVGs (branding/logo/mark.svg and favicon.svg) and the Overpass fonts.
//   npm run brand
// Text is converted to paths, so nothing here depends on the font being installed. The outputs are committed.
import fs from 'node:fs';
import * as fontkit from 'fontkit';
import sharp from 'sharp';
import { avatars } from './app-avatars.mjs';

const T = JSON.parse(fs.readFileSync('branding/tokens.json', 'utf8'));
const light = T.color.light, dark = T.color.dark, cat = T.color.category;
const fonts = Object.fromEntries(['semibold', 'bold', 'extrabold'].map((w) => [w, fontkit.openSync(`branding/fonts/overpass-${w}.woff2`)]));
const r = (n) => Math.round(n * 100) / 100;

/** Text as one SVG path with its baseline at (x, y). Returns the markup and the advance width. */
function text(str, { weight = 'extrabold', size, x = 0, y = 0, fill }) {
  const font = fonts[weight], scale = size / font.unitsPerEm, run = font.layout(str);
  let pen = 0;
  const parts = run.glyphs.map((g, i) => {
    const p = run.positions[i];
    const d = g.path.transform(scale, 0, 0, -scale, x + (pen + p.xOffset) * scale, y - p.yOffset * scale).toSVG();
    pen += p.xAdvance;
    return d;
  });
  return { svg: `<path fill="${fill}" d="${parts.join('')}"/>`, width: pen * scale, bbox: font.layout(str).bbox, scale };
}

const svgDoc = (w, h, body, label = 'Straatwijsheid') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(w)} ${r(h)}" width="${r(w)}" height="${r(h)}" role="img" aria-label="${label}">\n  <title>${label}</title>\n${body}\n</svg>\n`;
const inner = (file) => fs.readFileSync(file, 'utf8').replace(/^[\s\S]*?<\/title>/, '').replace(/<\/svg>\s*$/, '').trim();
const mark = inner('branding/logo/mark.svg');
const favicon = inner('branding/logo/favicon.svg');

// The mark's drawing spans x 3..61, y 9..55 of its 64-unit box: 58 x 46.
const placeMark = (body, x, y, h) => `<g transform="translate(${r(x)} ${r(y)}) scale(${r(h / 46)}) translate(-3 -9)">${body}</g>`;

/** The mark in a single colour: the sign filled, with border, arrow and badges cut out of it. */
const monoMark = (colour) => `<mask id="cut" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
  <rect x="3" y="9" width="58" height="46" rx="7" fill="#fff"/>
  <rect x="6.5" y="12.5" width="51" height="39" rx="4" fill="none" stroke="#000" stroke-width="1.8"/>
  <path d="M19 44V24M12.5 29.5 19 21l6.5 8.5" fill="none" stroke="#000" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
  <g fill="#000"><rect x="33" y="17" width="19" height="8" rx="2"/><rect x="33" y="28" width="19" height="8" rx="2"/><rect x="33" y="39" width="19" height="8" rx="2"/></g>
</mask><rect x="3" y="9" width="58" height="46" rx="7" fill="${colour}" mask="url(#cut)"/>`;

// Wordmark, and the horizontal lockup: the mark as tall as 1.45 x the capital height, centred on the capitals.
const SIZE = 100, PAD = 8;
const cap = (fonts.extrabold.capHeight / fonts.extrabold.unitsPerEm) * SIZE;
function wordmark(fill) {
  const probe = text('Straatwijsheid', { size: SIZE, fill });
  const top = probe.bbox.maxY * probe.scale, bottom = -probe.bbox.minY * probe.scale;
  const t = text('Straatwijsheid', { size: SIZE, fill, x: PAD, y: PAD + top });
  return svgDoc(t.width + 2 * PAD, top + bottom + 2 * PAD, `  ${t.svg}`);
}
function lockup(markBody, fill) {
  const markH = cap * 1.45, markW = markH * (58 / 46), gap = cap * 0.38, height = markH + 2 * PAD;
  const baseline = height / 2 + cap / 2;
  const t = text('Straatwijsheid', { size: SIZE, fill, x: PAD + markW + gap, y: baseline });
  return svgDoc(PAD * 2 + markW + gap + t.width, height, `  ${placeMark(markBody, PAD, PAD, markH)}\n  ${t.svg}`);
}

const out = {
  'wordmark.svg': wordmark(light.brand),
  'wordmark-dark.svg': wordmark(dark.ink),
  'lockup.svg': lockup(mark, light.brand),           // for light backgrounds
  'lockup-dark.svg': lockup(mark, dark.ink),         // for dark backgrounds
  'lockup-mono.svg': lockup(monoMark(light.ink), light.ink),
  'mark-mono.svg': svgDoc(64, 64, monoMark(light.ink)),
};
for (const [name, body] of Object.entries(out)) fs.writeFileSync(`branding/logo/${name}`, body);

// ---- icons ----
const png = (svg, size) => sharp(Buffer.from(svg), { density: Math.max(72, Math.ceil((72 * size) / 64)) }).resize(size, size).png().toBuffer();
// Home-screen icons are full-bleed squares (the system rounds them), with the sign's border kept clear of the corners.
const tile = svgDoc(64, 64, `  <rect width="64" height="64" fill="${light.brand}"/>\n  <g transform="translate(32 32) scale(0.86) translate(-32 -32)">${favicon}</g>`);

// Browser tabs use the drawing made for small sizes (branding/logo/favicon-small.svg); home-screen icons use the bordered one.
fs.copyFileSync('branding/logo/favicon-small.svg', 'public/favicon.svg');
fs.writeFileSync('public/apple-touch-icon.png', await png(tile, 180));
fs.writeFileSync('public/icon-192.png', await png(tile, 192));
fs.writeFileSync('public/icon-512.png', await png(tile, 512));

// favicon.ico: a directory of PNG images (16, 32, 48), all from the small-size drawing.
const smallSvg = fs.readFileSync('branding/logo/favicon-small.svg', 'utf8');
const small = (size) => sharp(Buffer.from(smallSvg), { density: (72 * size) / 16 }).resize(size, size).png().toBuffer();
const sizes = [16, 32, 48], images = await Promise.all(sizes.map(small));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  head.writeUInt8(s, e); head.writeUInt8(s, e + 1); head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(images[i].length, e + 8); head.writeUInt32LE(offset, e + 12);
  offset += images[i].length;
});
fs.writeFileSync('public/favicon.ico', Buffer.concat([head, ...images]));

fs.writeFileSync('public/site.webmanifest', JSON.stringify({
  name: 'Straatwijsheid', short_name: 'Straatwijsheid', start_url: '/', display: 'browser',
  theme_color: light.brand, background_color: light.paper,
  icons: [192, 512].map((s) => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })),
}, null, 2) + '\n');

// ---- share image (Open Graph, 1200 x 630): a Dutch road sign ----
const W = 1200, H = 630;
const parts = [
  `<rect width="${W}" height="${H}" fill="${light.brand}"/>`,
  `<rect x="30" y="30" width="${W - 60}" height="${H - 60}" rx="28" fill="none" stroke="#fff" stroke-width="7"/>`,
];
// The mark's arrow on its own, beside the name and a little taller than the capitals, centred on them.
const NAME = { size: 124, baseline: 268 };
const capH = (fonts.extrabold.capHeight / fonts.extrabold.unitsPerEm) * NAME.size;
// The arrow's strokes span x 10.4..27.6 and y 18.9..46.1 of the mark's box (centre lines plus half the 4.2 stroke).
const arrowH = capH * 1.3, k = arrowH / 27.2, arrowW = 17.2 * k;
parts.push(`<path transform="translate(${r(94 - 10.4 * k)} ${r(NAME.baseline - capH / 2 - arrowH / 2 - 18.9 * k)}) scale(${r(k)})" d="M19 44V24M12.5 29.5 19 21l6.5 8.5" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  text('Straatwijsheid', { size: NAME.size, x: 94 + arrowW + 34, y: NAME.baseline, fill: '#fff' }).svg,
  text('What are Dutch streets named after?', { weight: 'semibold', size: 48, x: 94, y: 382, fill: '#fff' }).svg);
let x = 94;
for (const [label, colour] of [['Person', cat.person.base], ['Place', cat.place.base], ['Thing', light.accent]]) {
  const ink = label === 'Thing' ? light['accent-ink'] : '#fff';
  const width = text(label, { weight: 'bold', size: 36, fill: ink }).width + 52;
  parts.push(`<rect x="${r(x)}" y="476" width="${r(width)}" height="64" rx="12" fill="${colour}" stroke="#fff" stroke-width="4"/>`,
    text(label, { weight: 'bold', size: 36, x: x + 26, y: 521, fill: ink }).svg);
  x += width + 22;
}
const domain = text('straatwijsheid.nl', { weight: 'bold', size: 34, fill: '#fff' });
parts.push(text('straatwijsheid.nl', { weight: 'bold', size: 34, x: W - 94 - domain.width, y: 521, fill: '#fff' }).svg);
const og = svgDoc(W, H, parts.join('\n'), 'Straatwijsheid: what are Dutch streets named after?');
fs.writeFileSync('branding/og.svg', og);
await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile('public/og.png');

// ---- social previews of the repositories (GitHub, 1280 x 640): the same sign, named after the repository ----
// Uploaded by hand on each repository's settings page (General, Social preview); they are not part of the site.
const category = [['Person', cat.person.base], ['Place', cat.place.base], ['Thing', light.accent, light['accent-ink']]];
const plates = (...labels) => labels.map((label) => [label, '#fff', light.brand]);
const repos = {
  core: { line: 'The pipeline that grades the evidence and builds the map', chips: plates('OpenStreetMap', 'Wikidata', 'Local knowledge') },
  website: { line: 'The site, its documentation and the contribution form', chips: category },
  knowledge: { line: 'Hand-curated knowledge about street names, by gemeente', chips: plates('Corrections', 'Local names', 'Review sheets') },
};
fs.mkdirSync('branding/social', { recursive: true });
for (const [repo, { line, chips }] of Object.entries(repos)) {
  const W = 1280, H = 640, LEFT = 94;
  const head = { size: 66, baseline: 150 };
  const headCap = (fonts.extrabold.capHeight / fonts.extrabold.unitsPerEm) * head.size;
  const headK = (headCap * 1.3) / 27.2;
  const body = [
    `<rect width="${W}" height="${H}" fill="${light.brand}"/>`,
    `<rect x="30" y="30" width="${W - 60}" height="${H - 60}" rx="28" fill="none" stroke="#fff" stroke-width="7"/>`,
    `<path transform="translate(${r(LEFT - 10.4 * headK)} ${r(head.baseline - headCap / 2 - 13.6 * headK - 18.9 * headK)}) scale(${r(headK)})" d="M19 44V24M12.5 29.5 19 21l6.5 8.5" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    text('Straatwijsheid', { size: head.size, x: LEFT + 17.2 * headK + 22, y: head.baseline, fill: '#fff' }).svg,
    text(repo, { size: 156, x: LEFT - 4, y: 346, fill: '#fff' }).svg,
    text(line, { weight: 'semibold', size: 42, x: LEFT, y: 434, fill: '#fff' }).svg,
  ];
  let x = LEFT;
  for (const [label, colour, ink = '#fff'] of chips) {
    const width = text(label, { weight: 'bold', size: 30, fill: ink }).width + 44;
    body.push(`<rect x="${r(x)}" y="504" width="${r(width)}" height="58" rx="11" fill="${colour}" stroke="#fff" stroke-width="4"/>`,
      text(label, { weight: 'bold', size: 30, x: x + 22, y: 543, fill: ink }).svg);
    x += width + 18;
  }
  const site = text('straatwijsheid.nl', { weight: 'bold', size: 32, fill: '#fff' });
  body.push(text('straatwijsheid.nl', { weight: 'bold', size: 32, x: W - LEFT - site.width, y: 544, fill: '#fff' }).svg);
  if (x > W - LEFT - site.width) throw new Error(`social preview ${repo}: the plates run into the domain`);
  const svg = svgDoc(W, H, body.join('\n'), `Straatwijsheid ${repo}: ${line}`);
  fs.writeFileSync(`branding/social/${repo}.svg`, svg);
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(`branding/social/${repo}.png`);
}

// Avatars of the organisation and its GitHub Apps (scripts/app-avatars.mjs): SVG sources and 500 px PNGs to upload on GitHub, outside the site.
fs.mkdirSync('branding/logo/apps', { recursive: true });
fs.mkdirSync('branding/apps', { recursive: true });
for (const [name, svg] of Object.entries(avatars)) {
  fs.writeFileSync(`branding/logo/apps/${name}.svg`, svg);
  fs.writeFileSync(`branding/apps/${name}.png`, await png(svg, 500));
}

// ---- profile picture for Bluesky and Instagram (both crop to a circle): the organisation's mark, drawn smaller ----
// At 0.86 the border's corners stay inside the circle. Uploaded by hand; not part of the site.
const profileMark = inner('branding/logo/apps/organisation.svg').replace(/<rect width="64" height="64"[^>]*\/>/, '');
const profile = svgDoc(64, 64, `  <rect width="64" height="64" fill="${light.brand}"/>\n  <g transform="translate(32 32) scale(0.86) translate(-32 -32)">${profileMark}</g>`);
fs.writeFileSync('branding/social/profile.svg', profile);
fs.writeFileSync('branding/social/profile.png', await png(profile, 1080));
// The same as a JPEG with no alpha channel, for Instagram.
await sharp(await png(profile, 1080)).flatten({ background: light.brand }).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toFile('branding/social/profile.jpg');

// ---- profile banner for Bluesky (3000 x 1000): coloured streets from the map, with the sign ----
// The streets are in branding/social/banner-streets.json (scripts/banner-data.mjs). Uploaded by hand.
{
  const W = 3000, H = 1000;
  const map = JSON.parse(fs.readFileSync('branding/social/banner-streets.json', 'utf8'));
  const s = W / map.width;
  const colours = { person: cat.person.base, place: cat.place.base, thing: cat.thing.base, mixed: '#9333ea' };
  const lines = map.lines.map(([name, category, pts]) => ({ name, category, pts: pts.map(([x, y]) => [x * s, y * s]) }));
  const path = (list) => list.map((l) => 'M' + l.pts.map(([x, y]) => `${r(x)} ${r(y)}`).join('L')).join('');
  const stroke = (list, colour, width) => `<path d="${path(list)}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const body = [`<rect width="${W}" height="${H}" fill="${light.paper}"/>`, stroke(lines.filter((l) => !colours[l.category]), '#d6d3ca', 7)];
  for (const [category, colour] of Object.entries(colours)) body.push(stroke(lines.filter((l) => l.category === category), colour, 11));

  // Street names, on the longest straight stretches first, clear of the sign and of where the profile picture sits (lower left).
  const straight = [];
  for (const { name, category, pts } of lines) {
    if (!colours[category]) continue;
    for (let i = 0; i < pts.length; i++) {
      for (let j = pts.length - 1; j > i; j--) {
        const a = pts[i], b = pts[j], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const bend = Math.max(0, ...pts.slice(i + 1, j).map((p) => Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length));
        if (bend < 5) { straight.push({ name, a, b, length }); break; }
      }
    }
  }
  straight.sort((x, y) => y.length - x.length);
  const named = new Set(), placed = [];
  for (const { name, a: from, b: to, length } of straight) {
    if (named.has(name)) continue;
    const width = text(name, { weight: 'bold', size: 30, fill: light.ink }).width;
    if (width > length - 10) continue;
    const [a, b] = to[0] < from[0] ? [to, from] : [from, to];
    const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
    if (x < width / 2 + 30 || x > W - width / 2 - 30 || y < 60 || y > H - 60) continue;
    if ((x > 1640 && y < 600) || (x < 800 && y > 600)) continue;
    if (placed.some(([px, py]) => Math.hypot(px - x, py - y) < 230)) continue;
    named.add(name); placed.push([x, y]);
    const label = text(name, { weight: 'bold', size: 30, x: -width / 2, y: -14, fill: light.ink }).svg;
    const halo = label.replace(`fill="${light.ink}"`, `fill="none" stroke="${light.paper}" stroke-width="9" stroke-linejoin="round"`);
    body.push(`<g transform="translate(${r(x)} ${r(y)}) rotate(${r((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI)})">${halo}${label}</g>`);
    if (placed.length >= 14) break;
  }

  // The sign: name, question and the colour key.
  const k = 104 / 27.2;
  const sign = [`<rect width="1240" height="470" rx="34" fill="${light.brand}"/>`,
    '<rect x="18" y="18" width="1204" height="434" rx="22" fill="none" stroke="#fff" stroke-width="7"/>',
    `<path transform="translate(${r(78 - 10.4 * k)} ${r(98 - 18.9 * k)}) scale(${r(k)})" d="M19 44V24M12.5 29.5 19 21l6.5 8.5" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    text('Straatwijsheid', { size: 124, x: 184, y: 192, fill: '#fff' }).svg,
    text('What are Dutch streets named after?', { weight: 'semibold', size: 50, x: 80, y: 286, fill: '#fff' }).svg];
  let x = 80;
  for (const [label, colour] of [['Person', colours.person], ['Place', colours.place], ['Thing', colours.thing]]) {
    const width = text(label, { weight: 'bold', size: 40, fill: '#fff' }).width + 56;
    sign.push(`<rect x="${r(x)}" y="336" width="${r(width)}" height="76" rx="14" fill="${colour}" stroke="#fff" stroke-width="5"/>`,
      text(label, { weight: 'bold', size: 40, x: x + 28, y: 388, fill: '#fff' }).svg);
    x += width + 24;
  }
  body.push(`<g transform="translate(1700 80) scale(0.98)">${sign.join('')}</g>`);

  const credit = 'Map data © OpenStreetMap contributors';
  const creditWidth = text(credit, { weight: 'semibold', size: 24, fill: light.ink }).width;
  body.push(`<rect x="${r(W - creditWidth - 36)}" y="${H - 44}" width="${r(creditWidth + 36)}" height="44" fill="${light.paper}" opacity="0.85"/>`,
    text(credit, { weight: 'semibold', size: 24, x: W - creditWidth - 18, y: H - 14, fill: light.ink }).svg);
  await sharp(Buffer.from(svgDoc(W, H, body.join('\n'), 'Straatwijsheid: what are Dutch streets named after?')))
    .png({ compressionLevel: 9 }).toFile('branding/social/banner.png');
}

console.log('wrote', Object.keys(out).length, 'logo files, the icon set, the web manifest, og.png and', Object.keys(avatars).length, 'avatars and', Object.keys(repos).length, 'social previews, the profile picture and the banner');
