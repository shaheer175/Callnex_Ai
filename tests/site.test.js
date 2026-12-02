/* Checks on the built site (run `npm run build` first; `npm test` does it for you). */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { CATALOG } from '../functions/_lib/data.js';
import { GUIDES } from '../src/content/guides.js';

const DIST = new URL('../dist/', import.meta.url).pathname;
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const pages = existsSync(DIST) ? walk(DIST).filter((f) => f.endsWith('.html')) : [];
const read = (f) => readFileSync(f, 'utf8');
const route = (f) => '/' + relative(DIST, f).replace(/\.html$/, '').replace(/^index$/, '');
const decode = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&middot;/g, '·').replace(/&rarr;/g, '→').replace(/\s+/g, ' ').trim();
const ld = (html) => [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
const graphNodes = (html) => ld(html).flatMap((b) => b['@graph'] || [b]);

describe('built site', () => {
  it('has all pages', () => {
    const r = pages.map(route).sort();
    for (const p of ['/', '/medicare', '/final-expense', '/aca', '/mortgage-protection', '/iul', '/packages', '/aged-leads', '/checkout', '/guides', '/about', ...GUIDES.map((g) => `/guides/${g.slug}`)]) {
      expect(r).toContain(p);
    }
  });

  it.each(pages.map((f) => [route(f), f]))('%s: title, description, canonical, single h1, valid JSON-LD', (r, f) => {
    const html = read(f);
    const title = html.match(/<title>(.*?)<\/title>/)[1];
    const desc = html.match(/<meta name="description" content="([^"]*)"/)[1];
    expect(title.length).toBeGreaterThan(10); expect(title.length).toBeLessThanOrEqual(85);
    expect(desc.length).toBeGreaterThan(50); expect(desc.length).toBeLessThanOrEqual(230);
    expect(html).toContain(`<link rel="canonical" href="https://callnexai.com${r === '/' ? '/' : r}">`);
    expect((html.match(/<h1[\s>]/g) || []).length).toBe(1);
    const nodes = graphNodes(html);
    expect(nodes.find((n) => n['@type'] === 'Organization')).toMatchObject({ name: 'CallNexAI', url: 'https://callnexai.com', email: 'info@callnexai.com' });
  });

  it.each(pages.map((f) => [route(f), f]))('%s: clean internal links only (no .html / .php, no trailing slash)', (r, f) => {
    const hrefs = [...read(f).matchAll(/href="(\/[^"#?]*)/g)].map((m) => m[1]).filter((h) => !h.startsWith('/assets/'));
    for (const h of hrefs) {
      expect(h, h).not.toMatch(/\.(html|php)$/);
      if (h !== '/') expect(h, h).not.toMatch(/\/$/);
    }
  });

  it.each(pages.map((f) => [route(f), f]))('%s: visible FAQ text matches FAQPage JSON-LD exactly', (r, f) => {
    const html = read(f);
    const faq = graphNodes(html).find((n) => n['@type'] === 'FAQPage');
    const visible = [...html.matchAll(/<details[^>]*><summary>(.*?)<\/summary><div class="ans">(.*?)<\/div><\/details>/gs)].map((m) => [decode(m[1]), decode(m[2])]);
    if (!faq) { expect(visible.length === 0 || r === '/packages' || r === '/').toBe(true); return; }
    expect(visible).toEqual(faq.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]));
  });

  it('package prices appear only on /packages, /aged-leads and /checkout', () => {
    const totals = Object.values(CATALOG).flatMap((p) => Object.values(p.tiers || {}).map((t) => t.total.toLocaleString('en-US')));
    for (const f of pages) {
      const r = route(f);
      if (['/packages', '/aged-leads', '/checkout'].includes(r)) continue;
      const text = decode(read(f).replace(/<script[\s\S]*?<\/script>/g, ''));
      for (const t of totals) expect(text, `${r} shows $${t}`).not.toMatch(new RegExp(`\\$${t.replace(',', ',')}(?![\\d,])`));
      expect(text, r).not.toMatch(/\$\d+(\.\d\d)? ?(per|\/) ?(lead|transfer)/i);
    }
  });

  it('AEO answer boxes are 40-60 words', () => {
    for (const f of pages) {
      const m = read(f).match(/<div class="answer-box panel"[^>]*>.*?<h2>.*?<\/h2>\s*<p>(.*?)<\/p>/s);
      const r = route(f);
      if (['/packages', '/checkout', '/guides', '/about', '/404'].includes(r)) continue;
      expect(m, `${r} has an answer box`).toBeTruthy();
      const n = decode(m[1]).split(' ').length;
      expect(n, `${r}: ${n} words`).toBeGreaterThanOrEqual(40); expect(n).toBeLessThanOrEqual(60);
    }
  });

  it('guides have author, last-reviewed date and links to a vertical and /packages', () => {
    for (const g of GUIDES) {
      const html = read(join(DIST, 'guides', `${g.slug}.html`));
      expect(html).toContain('CallNexAI Editorial Team');
      expect(html).toContain(`<time datetime="${g.reviewed}">`);
      expect(html).toContain(`href="${g.vertical.href}"`);
      expect(html).toContain('href="/packages"');
      const art = graphNodes(html).find((n) => n['@type'] === 'Article');
      expect(art).toMatchObject({ headline: g.title, dateModified: g.reviewed });
    }
  });

  it('carrier/agency disclaimer is kept on every page with a footer', () => {
    for (const f of pages) {
      const html = read(f);
      if (html.includes('class="footer"')) expect(html, route(f)).toContain('We are not an insurance carrier');
    }
  });

  it('no invented social proof', () => {
    for (const f of pages) {
      const t = decode(read(f)).toLowerCase();
      for (const w of ['testimonial', 'award-winning', '5-star', 'five-star', 'guaranteed results', 'never sold leads']) expect(t, `${route(f)}: ${w}`).not.toContain(w);
    }
  });

  it('checkout is noindex and excluded from the sitemap', () => {
    expect(read(join(DIST, 'checkout.html'))).toContain('<meta name="robots" content="noindex, follow">');
    const sm = read(join(DIST, 'sitemap-0.xml'));
    expect(sm).not.toContain('/checkout'); expect(sm).toContain('<loc>https://callnexai.com/medicare</loc>');
    expect(sm).not.toMatch(/<loc>https:\/\/callnexai\.com\/[^<]+\/<\/loc>/);
  });

  it('checkout buttons all have an accessible name', () => {
    const html = read(join(DIST, 'checkout.html'));
    for (const m of html.matchAll(/<button([^>]*)>(.*?)<\/button>/gs)) {
      const name = decode(m[2]) || (m[1].match(/aria-label="([^"]+)"/) || [])[1];
      expect(name, m[0].slice(0, 120)).toBeTruthy();
    }
  });
});
