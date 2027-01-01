import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';
import manifest from './scripts/docs-manifest.json' with { type: 'json' };
import { inSitemap } from './src/lib/lang.js';

// Documentation sidebar: groups and order come from the same manifest the sync script uses.
const docGroups = manifest.groups.map((label) => ({
  label,
  items: [
    ...(label === manifest.groups[0] ? [{ slug: 'docs' }] : []),
    ...manifest.pages
      .filter((p) => p.group === label)
      .sort((x, y) => x.order - y.order)
      .map((p) => ({ slug: `docs/${p.slug}` })),
  ],
}));

// Cloudflare Web Analytics beacon token (cookieless). Set CF_BEACON_TOKEN in the build environment
// (GitHub Actions variable); with no token no analytics script is added.
const beacon = process.env.CF_BEACON_TOKEN;
const SITE = 'https://straatwijsheid.nl';
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Straatwijsheid',
  url: SITE + '/',
  sameAs: ['https://bsky.app/profile/straatwijsheid.nl', 'https://www.instagram.com/straatwijsheid_nl/', 'https://github.com/straatwijsheid'],
  description: 'What are Dutch streets named after? A person, a place or a thing: an open map and dataset.',
  inLanguage: ['en', 'nl'],
  license: 'https://creativecommons.org/licenses/by/4.0/',
};

// English is the primary language. Dutch pages live in src/content/docs/nl/; only those listed in TRANSLATED_PAGES
// (src/lib/lang.js) are offered as Dutch. Starlight also builds English copies of the rest under /nl/, which are kept out of the
// sitemap and point at the English address (src/routeData.ts).
export default defineConfig({
  site: 'https://straatwijsheid.nl',
  integrations: [
    // Starlight's own sitemap would also list the English copies under /nl/.
    sitemap({ filter: inSitemap, i18n: { defaultLocale: 'root', locales: { root: 'en', nl: 'nl' } } }),
    starlight({
      title: 'Straatwijsheid',
      description: 'What are Dutch streets named after? A person, a place or a thing: an open map and dataset.',
      logo: { src: './branding/logo/mark.svg', alt: 'Straatwijsheid' },
      favicon: '/favicon.svg',
      defaultLocale: 'root',
      locales: { root: { label: 'English', lang: 'en' }, nl: { label: 'Nederlands', lang: 'nl' } },
      routeMiddleware: './src/routeData.ts',
      head: [
        // Icons made by scripts/make-brand.mjs. Starlight adds the SVG favicon itself (`favicon` above).
        { tag: 'link', attrs: { rel: 'icon', href: '/favicon.ico', sizes: '32x32' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
        { tag: 'link', attrs: { rel: 'manifest', href: '/site.webmanifest' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#0b5aa6' } },
        { tag: 'meta', attrs: { property: 'og:image:alt', content: 'Straatwijsheid: what are Dutch streets named after?' } },
        { tag: 'meta', attrs: { property: 'og:image', content: SITE + '/og.png' } },
        { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
        { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
        { tag: 'meta', attrs: { property: 'og:site_name', content: 'Straatwijsheid' } },
        { tag: 'script', attrs: { type: 'application/ld+json' }, content: JSON.stringify(jsonLd) },
        ...(beacon
          ? [{ tag: 'script', attrs: { defer: true, src: 'https://static.cloudflareinsights.com/beacon.min.js', 'data-cf-beacon': JSON.stringify({ token: beacon }) } }]
          : []),
      ],
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/straatwijsheid' },
        { icon: 'blueSky', label: 'Bluesky', href: 'https://bsky.app/profile/straatwijsheid.nl' },
        { icon: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/straatwijsheid_nl/' },
      ],
      // our own selector beside the search replaces Starlight's
      components: { Search: './src/components/Search.astro', LanguageSelect: './src/components/Empty.astro' },
      customCss: [
        './branding/fonts.css',
        './branding/tokens.css',
        './src/styles/theme.css',
      ],
      sidebar: [
        { label: 'Map', slug: 'map', translations: { nl: 'Kaart' } },
        { label: 'Statistics', link: '/stats/', translations: { nl: 'Statistieken (Engels)' } },
        { label: 'Take part', slug: 'meedoen', translations: { nl: 'Meedoen' } },
        { label: 'Documentation', items: docGroups, translations: { nl: 'Documentatie (Engels)' } },
        { label: 'Privacy', slug: 'privacy', translations: { nl: 'Privacy' } },
      ],
    }),
  ],
});
