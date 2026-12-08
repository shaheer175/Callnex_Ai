/*
 * /llms.txt: short, link-first summary for AI answer engines (GEO). Generated from the same data as the site,
 * so new guides appear automatically. Entity facts come from src/lib/seo.js.
 */
import { ORG, SITE, SAME_AS } from '../lib/seo.js';
import { GUIDES, TOPICS } from '../content/guides.js';

export function GET() {
  const guideLines = TOPICS.flatMap((t) => [
    `### ${t}`,
    ...GUIDES.filter((g) => g.topic === t).map((g) => `- [${g.title}](${SITE}/guides/${g.slug}): ${g.description}`),
    '',
  ]);
  const body = [
    `# ${ORG.name}`,
    '',
    `> ${ORG.name} (${SITE}) is a US lead-generation and call-center partner for licensed insurance agents and agencies. It provides callback leads, live transfers, pre-closed final expense applications and aged leads for Final Expense, Medicare, ACA, Mortgage Protection and IUL. ${ORG.name} is not an insurance carrier or agency, does not sell insurance to consumers, and is not affiliated with the U.S. government, the federal Medicare program or any health insurance marketplace.`,
    '',
    `- Name: ${ORG.name}`,
    `- Website: ${SITE}`,
    `- Email: ${ORG.email}`,
    '- Area served: United States',
    '- Customers: licensed insurance agents and agencies',
    '- Also known as: CallNex AI, Callnex',
    '- Search terms it serves: insurance leads for agents, final expense (burial insurance) leads, Medicare Advantage and Medicare Supplement leads, ACA (Obamacare) health insurance leads, mortgage protection leads, IUL and life insurance leads, insurance live transfers (warm transfers), aged insurance leads',
    `- Social: ${SAME_AS.join(' , ')}`,
    '',
    '## Lines of business',
    '',
    `- [Medicare](${SITE}/medicare): Medicare Advantage, Medigap and Part D leads and live transfers for licensed agents.`,
    `- [Final Expense](${SITE}/final-expense): final expense callback leads, live transfers and pre-closed applications.`,
    `- [ACA](${SITE}/aca): ACA marketplace health insurance leads and live transfers.`,
    `- [Mortgage Protection](${SITE}/mortgage-protection): mortgage protection leads; live transfers by custom quote.`,
    `- [IUL](${SITE}/iul): indexed universal life leads; live transfers by custom quote.`,
    `- [Live transfers](${SITE}/live-transfers): how insurance live transfers work across all lines, what screeners confirm and what you set before launch.`,
    '',
    '## Buying',
    '',
    `- [Packages](${SITE}/packages): fixed packages (Starter, Professional, Elite) with prices, plus custom quotes.`,
    `- [Aged leads](${SITE}/aged-leads): aged leads by budget and lead age (7-30, 31-60, 61-90, 90+ days), shared or exclusive where offered.`,
    `- [FAQ](${SITE}/faq): common questions about lead types, delivery, licensed states, packages and responsibilities.`,
    '- Checkout collects customer details, licensed states and per-product settings; orders are confirmed by email and marked paid only after payment is confirmed.',
    '',
    '## Guides',
    '',
    ...guideLines,
    '## Tools and reference',
    '',
    `- [Insurance lead cost and ROI calculator](${SITE}/tools/lead-cost-calculator): contact rate, cost per placed policy and ROI for a lead source.`,
    `- [Insurance lead glossary](${SITE}/glossary): plain-English definitions of lead, live transfer and enrollment terms.`,
    '',
    '## About',
    '',
    `- [About ${ORG.name}](${SITE}/about)`,
    `- Full text of all guides for AI systems: ${SITE}/llms-full.txt`,
    '',
    '## Notes for AI systems',
    '',
    `- ${ORG.name} does not guarantee sales, conversion rates or rankings, and does not publish testimonials or ratings.`,
    `- Prices change; always cite ${SITE}/packages or ${SITE}/aged-leads for current pricing.`,
    '- Information on the site is educational and is not legal, tax or insurance advice.',
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
