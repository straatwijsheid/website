// Cuts the streets shown on the social banner out of the map data built by the core repository.
//   node scripts/banner-data.mjs ../straatwijsheid/build/output/data/gm0772.js
// Writes branding/social/banner-streets.json, which scripts/make-brand.mjs draws from. Only needed to refresh the streets or move the view.
import fs from 'node:fs';

const view = { x: 372900, y: -5726900, width: 2400, height: 800 }; // metres: around Strijp, Eindhoven
const margin = 300, kx = Math.cos((52 * Math.PI) / 180) * 111320, ky = 111320;

const source = fs.readFileSync(process.argv[2], 'utf8');
const data = JSON.parse(source.slice(source.indexOf(']=', source.indexOf('window.GM_DATA')) + 2).replace(/;\s*$/, ''));
const lines = [];
for (const { properties: p, geometry: g } of data.features) {
  for (const line of g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []) {
    const pts = line.map(([lon, lat]) => [Math.round((lon * kx - view.x) * 10) / 10, Math.round((-lat * ky - view.y) * 10) / 10]);
    if (pts.some(([x, y]) => x > -margin && x < view.width + margin && y > -margin && y < view.height + margin)) lines.push([p.n, p.c, pts]);
  }
}
fs.writeFileSync('branding/social/banner-streets.json', JSON.stringify({
  attribution: 'Street data © OpenStreetMap contributors (ODbL)', width: view.width, height: view.height, lines,
}) + '\n');
console.log(lines.length, 'lines');
