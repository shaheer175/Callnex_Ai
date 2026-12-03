/*
 * Real last-modified dates for the sitemap (instead of the build time, which tells search engines nothing).
 * Guides use their `reviewed` date. When you change a page's content, bump its date here.
 */
import { GUIDES } from '../content/guides.js';
import { GLOSSARY_REVIEWED } from '../content/glossary.js';
import { FAQ_REVIEWED } from '../content/faq.js';

export const SITE_UPDATED = '2026-12-02';

const PAGES = {
  '/glossary': GLOSSARY_REVIEWED,
  '/faq': FAQ_REVIEWED,
  '/live-transfers': '2026-12-03',
  '/aged-leads': '2026-12-03',
  '/medicare': '2026-12-03',
  '/final-expense': '2026-12-03',
  '/aca': '2026-12-03',
  '/mortgage-protection': '2026-12-03',
  '/iul': '2026-12-03',
  ...Object.fromEntries(GUIDES.map((g) => [`/guides/${g.slug}`, g.reviewed])),
};

export function lastmodFor(path) {
  return PAGES[path] || SITE_UPDATED;
}
