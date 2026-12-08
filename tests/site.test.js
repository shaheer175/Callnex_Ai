/* Checks on the built site (run `npm run build` first; `npm test` does it for you). */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { CATALOG } from '../functions/_lib/data.js';
import { GUIDES, TOPICS } from '../src/content/guides.js';
import { GLOSSARY } from '../src/content/glossary.js';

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
    for (const p of ['/', '/medicare', '/final-expense', '/aca', '/mortgage-protection', '/iul', '/packages', '/aged-leads', '/checkout', '/guides', '/about', '/faq', '/glossary', '/tools/lead-cost-calculator', '/live-transfers', ...GUIDES.map((g) => `/guides/${g.slug}`)]) {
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

  it('vertical and product pages carry a Service node (no prices) linked to the Organization', () => {
    for (const r of ['medicare', 'final-expense', 'aca', 'mortgage-protection', 'iul', 'aged-leads', 'packages', 'live-transfers']) {
      const svc = graphNodes(read(join(DIST, `${r}.html`))).find((n) => n['@type'] === 'Service');
      expect(svc, r).toMatchObject({ provider: { '@id': 'https://callnexai.com/#organization' }, url: `https://callnexai.com/${r}` });
      expect(svc.offers, r).toBeUndefined();
    }
  });

  it('every page has exactly one Organization node and at most one FAQPage', () => {
    for (const f of pages) {
      const nodes = graphNodes(read(f));
      expect(nodes.filter((n) => n['@type'] === 'Organization').length, route(f)).toBe(1);
      expect(nodes.filter((n) => n['@type'] === 'FAQPage').length, route(f)).toBeLessThanOrEqual(1);
    }
  });

  it('every guide has a topic shown on /guides, and glossary terms are in a DefinedTermSet', () => {
    const idx = read(join(DIST, 'guides.html'));
    for (const g of GUIDES) { expect(TOPICS, g.slug).toContain(g.topic); expect(idx).toContain(`href="/guides/${g.slug}"`); }
    const set = graphNodes(read(join(DIST, 'glossary.html'))).find((n) => n['@type'] === 'DefinedTermSet');
    expect(set.hasDefinedTerm.length).toBe(GLOSSARY.length);
  });

  it('glossary and guide links point to pages that exist', () => {
    const routes = new Set(pages.map(route));
    for (const t of GLOSSARY) if (t.link) expect(routes.has(t.link[0]), t.link[0]).toBe(true);
    for (const f of pages) {
      for (const m of read(f).matchAll(/href="(\/[^"#?]*)"/g)) {
        const h = m[1];
        if (h.startsWith('/assets/') || h.startsWith('/api/') || h === '/admin' || /\.txt$|\.xml$/.test(h)) continue;
        expect(routes.has(h), `${route(f)} -> ${h}`).toBe(true);
      }
    }
  });

  it('llms.txt and llms-full.txt list every guide; footer links the resources', () => {
    const llms = read(join(DIST, 'llms.txt')); const full = read(join(DIST, 'llms-full.txt'));
    for (const g of GUIDES) { expect(llms).toContain(`https://callnexai.com/guides/${g.slug}`); expect(full).toContain(g.answer); }
    expect(llms).toContain('https://callnexai.com/glossary'); expect(full).toContain('# Insurance lead glossary');
    for (const f of pages) if (read(f).includes('class="footer"')) expect(read(f), route(f)).toContain('href="/tools/lead-cost-calculator"');
  });

  it('sitemap lastmod uses real content dates, not the build time', () => {
    const sm = read(join(DIST, 'sitemap-0.xml'));
    const today = new Date().toISOString().slice(0, 10);
    for (const g of GUIDES) expect(sm).toContain(`<loc>https://callnexai.com/guides/${g.slug}</loc><lastmod>${g.reviewed}`);
    expect(sm).not.toMatch(/<lastmod>\d{4}-\d\d-\d\dT(?!00:00:00\.000Z)/);
    expect(today).toBeTruthy();
  });

  it('product pages have a keyword H1 and link to their supporting guides', () => {
    const kw = { medicare: /medicare leads/i, 'final-expense': /final expense leads/i, aca: /aca health insurance leads/i, 'mortgage-protection': /mortgage protection leads/i, iul: /iul leads/i, 'aged-leads': /aged insurance leads/i, 'live-transfers': /insurance live transfers/i };
    for (const [r, re] of Object.entries(kw)) {
      const html = read(join(DIST, `${r}.html`));
      const h1 = decode(html.match(/<h1[^>]*>(.*?)<\/h1>/s)[0].replace(/aria-label="[^"]*"/, '')) || '';
      const label = (html.match(/<h1[^>]*aria-label="([^"]*)"/) || [])[1] || '';
      expect(`${h1} ${label}`, r).toMatch(re);
      expect((html.match(/href="\/guides\/[a-z0-9-]+"/g) || []).length, r).toBeGreaterThanOrEqual(3);
    }
  });

  it('Open Graph: every indexable page has title, description, url, a 1200x630 image under 300 KB, and alt text', () => {
    for (const f of pages) {
      const html = read(f); if (html.includes('content="noindex')) continue;
      const og = (p) => (html.match(new RegExp(`<meta property="og:${p}" content="([^"]*)"`)) || [])[1];
      for (const p of ['title', 'description', 'url', 'image', 'image:alt']) expect(og(p), `${route(f)} og:${p}`).toBeTruthy();
      expect(og('image:width')).toBe('1200'); expect(og('image:height')).toBe('630');
      const img = join(DIST, og('image').replace('https://callnexai.com/', ''));
      expect(statSync(img).size, `${route(f)} ${og('image')}`).toBeLessThan(300 * 1024);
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
