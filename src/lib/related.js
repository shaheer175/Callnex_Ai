/*
 * "Related guides" block for product pages: keyword-rich internal links from each product page
 * to its supporting guides and sibling product pages (guides already link back to the product).
 * Rendered as HTML and inserted before </main> in the fragment-based pages.
 */
import { GUIDES } from '../content/guides.js';

const by = (slug) => GUIDES.find((g) => g.slug === slug);

export const RELATED = {
  medicare: ['medicare-enrollment-periods-explained', 'medicare-advantage-vs-medigap-for-agents', 'medicare-aep-preparation-checklist', 'turning-65-medicare-prospects', 'how-to-prepare-for-insurance-live-transfers'],
  'final-expense': ['final-expense-leads-vs-live-transfers', 'final-expense-insurance-explained-for-agents', 'final-expense-live-transfer-setup', 'how-to-work-insurance-leads', 'exclusive-vs-shared-insurance-leads'],
  aca: ['aca-leads-and-enrollment-windows', 'how-to-prepare-for-insurance-live-transfers', 'how-to-compare-insurance-lead-types', 'how-to-work-insurance-leads'],
  'mortgage-protection': ['mortgage-protection-insurance-explained-for-agents', 'how-to-work-insurance-leads', 'exclusive-vs-shared-insurance-leads', 'how-to-calculate-insurance-lead-roi'],
  iul: ['iul-basics-for-agents', 'how-to-work-insurance-leads', 'how-to-calculate-insurance-lead-roi', 'how-to-choose-an-insurance-lead-vendor'],
  'aged-leads': ['what-are-aged-insurance-leads', 'aged-lead-follow-up-scripts', 'exclusive-vs-shared-insurance-leads', 'how-to-calculate-insurance-lead-roi'],
};

const PRODUCTS = [
  ['/medicare', 'Medicare leads'], ['/final-expense', 'Final expense leads'], ['/aca', 'ACA health insurance leads'],
  ['/mortgage-protection', 'Mortgage protection leads'], ['/iul', 'IUL leads'], ['/live-transfers', 'Insurance live transfers'], ['/aged-leads', 'Aged insurance leads'],
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function relatedHtml(key, path) {
  const guides = (RELATED[key] || []).map(by).filter(Boolean);
  const others = PRODUCTS.filter(([href]) => href !== path);
  return `
    <section class="section related-block" id="guides" data-sec="Guides">
      <div class="wrap">
        <header class="sec-head center reveal"><p class="kicker">Learn more</p><h2>Guides for <span class="grad">agents</span></h2></header>
        <div class="guide-list">${guides.map((g) => `<a class="guide-card" href="/guides/${g.slug}"><h3>${esc(g.title)}</h3><p>${esc(g.description)}</p></a>`).join('')}</div>
        <p class="related-more">More from CallNexAI: ${others.map(([h, t]) => `<a href="${h}">${t}</a>`).join(' · ')} · <a href="/guides">All guides</a></p>
      </div>
    </section>
  `;
}

export function withRelated(body, key, path) {
  const html = relatedHtml(key, path);
  const anchor = body.includes('<section class="section" id="explore"') ? '<section class="section" id="explore"' : body.includes('<section class="section" id="contact"') ? '<section class="section" id="contact"' : '</main>';
  return body.replace(anchor, html + anchor);
}
