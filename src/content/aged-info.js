/*
 * Below-the-builder explainer and FAQ for /aged-leads (the builder above stays the main thing on the page).
 * No prices here: prices come from the live builder. The FAQ also feeds the page's FAQPage JSON-LD.
 */
export const AGED_FAQ = [
  { q: 'What are aged insurance leads?', a: 'Aged insurance leads are inquiries from people who asked about insurance some time ago, usually from about a week to several months. They cost less per lead than real-time leads, and contact rates are usually lower, so they suit agents with a steady follow-up process.' },
  { q: 'Which lead age should I choose?', a: 'Younger bands such as 7-30 days usually reach more people per lead but cost more. Older bands cost less and need more attempts. Many agents start with one band, track contact and placement rates, then adjust.' },
  { q: 'What is the difference between shared and exclusive aged leads?', a: 'Shared leads may also be sold to other agents. Exclusive leads go to one buyer and appear only when they are in stock, at their own price. Whether a lead was sold before is a separate question.' },
  { q: 'How many leads will my budget buy?', a: 'Your budget is divided by the price per lead and rounded up to whole leads, so the total is never below your budget. The exact count and total are shown on each plan before checkout.' },
  { q: 'Which insurance lines are available as aged leads?', a: 'The campaigns shown in the builder above are the ones currently available. Availability and stock can change, so the builder always shows the current options.' },
  { q: 'How do I work aged leads well?', a: 'Use a written follow-up cadence over one to two weeks, open by mentioning the original request honestly, scrub against Do Not Call lists, and track results by lead age band.' },
];

export function agedInfoHtml() {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `
    <section class="section agx-info" id="about-aged" data-sec="About aged leads">
      <div class="wrap">
        <header class="sec-head center reveal"><p class="kicker">How aged leads work</p><h2>Buying aged insurance leads, <span class="grad">explained</span></h2></header>
        <div class="prose agx-prose">
          <p>Aged leads are real insurance inquiries delivered after the first few days. Because time has passed, the price per lead is lower and you can buy more volume for the same budget. The trade-off is that people are harder to reach and may have spoken with other agents, so aged leads reward a patient, consistent follow-up process.</p>
          <div class="tbl"><table>
            <thead><tr><th>Lead age</th><th>What to expect</th><th>Best for</th></tr></thead>
            <tbody>
              <tr><td>7-30 days</td><td>Most recent band; interest is often still fresh</td><td>Agents who want aged pricing with better contact chances</td></tr>
              <tr><td>31-60 days</td><td>Lower cost; more attempts per contact</td><td>Teams with a dialer and a set cadence</td></tr>
              <tr><td>61-90 days</td><td>Lower cost again; situations may have changed</td><td>Filling the pipeline on a fixed budget</td></tr>
              <tr><td>90+ days</td><td>Lowest cost per lead; longest follow-up</td><td>High-volume calling and re-engagement campaigns</td></tr>
            </tbody>
          </table></div>
          <p>Read more in <a href="/guides/what-are-aged-insurance-leads">what are aged insurance leads</a>, use the <a href="/guides/aged-lead-follow-up-scripts">aged lead follow-up scripts</a>, and compare sources with the <a href="/tools/lead-cost-calculator">lead cost calculator</a>.</p>
        </div>
        <header class="sec-head center reveal"><p class="kicker">Questions</p><h2>Aged leads <span class="grad">FAQ</span></h2></header>
        <div class="faq">${AGED_FAQ.map((f) => `<details><summary>${esc(f.q)}</summary><div class="ans">${esc(f.a)}</div></details>`).join('')}</div>
      </div>
    </section>
  `;
}
