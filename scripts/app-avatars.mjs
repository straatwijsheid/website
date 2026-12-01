// The avatars of the organisation and its GitHub Apps (website#25). Used by scripts/make-brand.mjs, which writes them to branding/logo/apps/ (SVG)
// and branding/apps/ (500 px PNG, for upload to GitHub; they are not part of the site).
//
// The organisation uses the project's mark on a full square (GitHub rounds the corners itself). Each App is a Dutch road sign on the same blue,
// chosen so that the outlines differ and survive at the 20 px size avatars have beside a comment (the drawing inside the sign does not):
//   Form                  information plate (a wide rectangle with lines of text): what people fill in
//   Sheet Regeneration    roundabout (a disc, three arrows circling): the sheets are made again and again
//   Triage Analysis       priority road (a diamond): what to look at first
//   Docs Rebuild          roadworks (a triangle): the site is being rebuilt
// The signs are stylised, not exact copies. Sign colours follow the real signs, not the brand tokens.
import tokens from '../branding/tokens.json' with { type: 'json' };

const BRAND = tokens.color.light.brand, ACCENT = tokens.color.light.accent, INK = tokens.color.light.ink;
const SIGN_BLUE = '#1f6fc4', SIGN_YELLOW = '#ffd21f', SIGN_RED = '#d6221c';
const r = (n) => Math.round(n * 100) / 100;

const tile = (label, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="${label}">
  <title>${label}</title>
  <rect width="64" height="64" fill="${BRAND}"/>
  ${body}
</svg>
`;

const organisation = `<rect x="7" y="7" width="50" height="50" rx="8" fill="none" stroke="#fff" stroke-width="2.4"/>
  <path d="M25 47V19M16 27 25 16l9 11" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="38" y="30" width="17" height="14" rx="3" fill="${ACCENT}" stroke="#fff" stroke-width="2"/>`;

const plate = `<rect x="5" y="13" width="54" height="38" rx="5" fill="#fff"/>
  <rect x="7.5" y="15.5" width="49" height="33" rx="3" fill="none" stroke="${INK}" stroke-width="2"/>
  <path d="M15 26h34M15 34h34M15 42h20" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;

/** Three arrows chasing each other counter-clockwise, as on the Dutch roundabout sign. */
function roundabout() {
  const R = 13.5, width = 4.6, arrows = [];
  const point = (phi) => [32 + R * Math.cos(phi), 32 - R * Math.sin(phi)];
  for (let k = 0; k < 3; k++) {
    const phi0 = ((k * 120 + 25) * Math.PI) / 180, phi1 = phi0 + (62 * Math.PI) / 180;
    const [x0, y0] = point(phi0), [x1, y1] = point(phi1);
    // The head sits where the arc ends, pointing along the direction of travel.
    const tx = -Math.sin(phi1), ty = -Math.cos(phi1), nx = Math.cos(phi1), ny = -Math.sin(phi1);
    const head = [[x1 + tx * 8, y1 + ty * 8], [x1 + nx * 6.4, y1 + ny * 6.4], [x1 - nx * 6.4, y1 - ny * 6.4]];
    arrows.push(`<path d="M${r(x0)} ${r(y0)}A${R} ${R} 0 0 0 ${r(x1)} ${r(y1)}" fill="none" stroke="#fff" stroke-width="${width}"/>`,
      `<path d="M${head.map(([x, y]) => `${r(x)} ${r(y)}`).join('L')}Z" fill="#fff"/>`);
  }
  return `<circle cx="32" cy="32" r="28.5" fill="#fff"/>
  <circle cx="32" cy="32" r="26" fill="${SIGN_BLUE}"/>
  ${arrows.join('\n  ')}`;
}

const diamond = `<path d="M32 2.5 61.5 32 32 61.5 2.5 32Z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
  <path d="M32 7 57 32 32 57 7 32Z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M32 11 53 32 32 53 11 32Z" fill="${SIGN_YELLOW}" stroke="${SIGN_YELLOW}" stroke-width="3" stroke-linejoin="round"/>`;

const roadworks = `<path d="M32 4 61 56H3Z" fill="${SIGN_RED}" stroke="${SIGN_RED}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M32 15.5 52.5 51H11.5Z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="29" cy="30" r="3.4" fill="${INK}"/>
  <path d="M22.5 46c0-8 2.5-12 6.5-12s6.500 4 6.500 12z" fill="${INK}"/>
  <path d="M36 36l8 10" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
  <path d="M41.5 41.5l5.500 3.200-2.600 4-4-2.600z" fill="${INK}"/>`;

/** File name (without extension) to SVG. The names are the Apps' own, so the files are easy to match to the settings page they are uploaded on. */
export const avatars = {
  'organisation': tile('Straatwijsheid', organisation),
  'form': tile('Straatwijsheid Form: information plate', plate),
  'sheet-regeneration': tile('Straatwijsheid Sheet Regeneration: roundabout', roundabout()),
  'triage-analysis': tile('Straatwijsheid Triage Analysis: priority road', diamond),
  'docs-rebuild': tile('Straatwijsheid Docs Rebuild: roadworks', roadworks),
};
