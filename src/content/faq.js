/*
 * FAQ hub (/faq): general questions from agents about buying from CallNexAI.
 * Facts here must match the packages page and checkout (delivery formats, tiers, validity).
 * No prices (they live only on /packages and /aged-leads), no guarantees, no compliance claims.
 * The same text renders the visible FAQ and the FAQPage JSON-LD.
 */
export const FAQ_REVIEWED = '2026-12-02';

export const FAQ_GROUPS = [
  {
    title: 'About CallNexAI',
    items: [
      { q: 'What does CallNexAI do?', a: 'CallNexAI is a US lead-generation and call-center partner for licensed insurance agents and agencies. It provides callback leads, live transfers, pre-closed final expense applications and aged leads for Final Expense, Medicare, ACA, Mortgage Protection and IUL.' },
      { q: 'Is CallNexAI an insurance company or agency?', a: 'No. CallNexAI is not an insurance carrier or agency, does not sell insurance to consumers and is not affiliated with the U.S. government, the federal Medicare program or any health insurance marketplace.' },
      { q: 'Who can buy from CallNexAI?', a: 'Licensed insurance agents and agencies in the United States. Campaigns should only cover states where your agents are licensed and appointed.' },
    ],
  },
  {
    title: 'Products and delivery',
    items: [
      { q: 'What is the difference between a lead and a live transfer?', a: 'A lead is a delivered callback record that your team follows up on. A live transfer connects an interested person to your licensed agent on the phone in real time.' },
      { q: 'What are pre-closed applications?', a: 'Final expense applications prepared for carriers you are appointed with, for your licensed agent to review, complete and submit under carrier and state rules.' },
      { q: 'How are callback leads delivered?', a: 'By Google Sheets, PDF, CSV, Excel or direct CRM import where supported. You choose the delivery method at checkout.' },
      { q: 'Which lines of insurance do you cover?', a: 'Final Expense, Medicare, ACA, Mortgage Protection and IUL. Live transfers for Mortgage Protection and IUL are available by custom quote.' },
      { q: 'Can campaigns be limited to certain states?', a: 'Yes. You choose your licensed states at checkout, and campaigns are scoped to those states.' },
    ],
  },
  {
    title: 'Buying and pricing',
    items: [
      { q: 'Where can I see prices?', a: 'Current package prices are on the packages page, and aged lead prices by budget are on the aged leads page. Prices can change, so always check those pages.' },
      { q: 'What package tiers are available?', a: 'Most products have Starter, Professional and Elite tiers. Starter is for testing a campaign, Professional for steady volume and Elite for the best unit value at higher volume. Custom quotes are available for larger or special campaigns.' },
      { q: 'How do aged leads work?', a: 'You choose a budget and a line of insurance, and the aged leads page shows how many leads that budget buys at each lead age, from 7-30 days to 90+ days. The count is rounded up so the total is never below your budget.' },
      { q: 'When is an order confirmed?', a: 'You receive an email confirmation after checkout. An order is marked paid only after payment is confirmed.' },
    ],
  },
  {
    title: 'Results and responsibilities',
    items: [
      { q: 'Does CallNexAI guarantee sales or conversion rates?', a: 'No. Results depend on your agents, products, pricing and follow-up. CallNexAI does not promise outcomes, and the site does not publish customer reviews or ratings.' },
      { q: 'Who is responsible for compliance?', a: 'Your agency remains responsible for its own compliance with carrier, state and federal rules. CallNexAI does not give legal or compliance advice, so confirm requirements with your carriers and counsel.' },
      { q: 'How do I measure whether leads are working?', a: 'Track contact rate, placement rate and cost per placed policy for each source. The lead cost calculator and the lead ROI guide explain how.' },
    ],
  },
];

export const FAQ_ALL = FAQ_GROUPS.flatMap((g) => g.items);
