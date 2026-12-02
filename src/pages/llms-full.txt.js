/*
 * /llms-full.txt: the full text of every guide, the FAQ and the glossary as plain Markdown-ish text,
 * so AI answer engines can read and cite it without parsing the 3D pages. Generated at build time.
 */
import { ORG, SITE } from '../lib/seo.js';
import { GUIDES } from '../content/guides.js';
import { GLOSSARY } from '../content/glossary.js';
import { FAQ_ALL } from '../content/faq.js';

const text = (html) => html
  .replace(/<h2[^>]*>(.*?)<\/h2>/g, '\n## $1\n')
  .replace(/<h3[^>]*>(.*?)<\/h3>/g, '\n### $1\n')
  .replace(/<li>/g, '- ').replace(/<\/(li|p|tr)>/g, '\n')
  .replace(/<\/t[dh]>/g, ' | ')
  .replace(/<a href="(\/[^"]*)">(.*?)<\/a>/g, `$2 (${SITE}$1)`)
  .replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&rarr;/g, '->')
  .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

export function GET() {
  const parts = [
    `# ${ORG.name}: full guide text`,
    '',
    `> ${ORG.description}`,
    `> Source: ${SITE}. Summary index: ${SITE}/llms.txt. Educational only, not legal, tax or insurance advice.`,
    '',
  ];
  for (const g of GUIDES) {
    parts.push('---', '', `# ${g.title}`, '', `URL: ${SITE}/guides/${g.slug}`, `Last reviewed: ${g.reviewed}`, '',
      `Q: ${g.question}`, `A: ${g.answer}`, '', text(g.sections), '', '## FAQ', '',
      ...g.faq.flatMap((f) => [`Q: ${f.q}`, `A: ${f.a}`, '']));
    if (g.sources.length) parts.push('## Sources', '', ...g.sources.map(([t, u]) => `- ${t}: ${u}`), '');
  }
  parts.push('---', '', `# ${ORG.name} FAQ`, '', `URL: ${SITE}/faq`, '', ...FAQ_ALL.flatMap((f) => [`Q: ${f.q}`, `A: ${f.a}`, '']));
  parts.push('---', '', '# Insurance lead glossary', '', `URL: ${SITE}/glossary`, '', ...GLOSSARY.map((t) => `- ${t.term}: ${t.def}`), '');
  return new Response(parts.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
