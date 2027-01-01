// Per-page fixes for the two languages (website#11).
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { TRANSLATED_PAGES, pageId } from './lib/lang.js';

export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  const translated = TRANSLATED_PAGES.includes(pageId(route.id));

  // No alternates for a page that exists in one language only; an English copy under /nl/ names the English page as its address.
  if (!translated) {
    route.head = route.head.filter((t) => !(t.tag === 'link' && t.attrs?.rel === 'alternate' && t.attrs.hreflang));
    if (route.locale === 'nl') {
      for (const tag of route.head) {
        if (tag.tag === 'link' && tag.attrs?.rel === 'canonical') tag.attrs.href = String(tag.attrs.href).replace('/nl/', '/');
        if (tag.tag === 'meta' && tag.attrs?.property === 'og:url') tag.attrs.content = String(tag.attrs.content).replace('/nl/', '/');
      }
    }
  }

  // The statistics pages are not Starlight content, so there is no /nl/stats/ for the Dutch menu to point at.
  const fix = (link?: { href: string }) => { if (link) link.href = link.href.replace(/^\/nl\/stats\//, '/stats/'); };
  for (const entry of route.sidebar) if (entry.type === 'link') fix(entry);
  fix(route.pagination.prev);
  fix(route.pagination.next);
});
