/*
 * Guides (AEO / GEO content). Educational only: no prices, no stock, no reviews, no performance claims.
 * Each guide: direct answer (40-60 words), sections, a visible FAQ that is also emitted as FAQPage JSON-LD
 * (same text, rendered from the same data), author, last-reviewed date and internal links.
 * When you edit a guide, update `reviewed`.
 */

import { MORE_GUIDES } from './guides-more.js';
import { BATCH2_GUIDES } from './guides-batch2.js';

const BASE_GUIDES = [
  {
    slug: 'medicare-enrollment-periods-explained',
    topic: 'Medicare',
    title: 'Medicare Enrollment Periods Explained for Agents',
    short: 'Medicare enrollment periods explained',
    description: 'A plain-English guide to Medicare enrollment periods: IEP, AEP, Medicare Advantage OEP, the General Enrollment Period, SEPs and Medigap open enrollment, and what each means for licensed agents.',
    reviewed: '2026-12-02',
    vertical: { href: '/medicare', label: 'Medicare leads and live transfers' },
    question: 'What are the Medicare enrollment periods?',
    answer: 'The main Medicare enrollment periods are the Initial Enrollment Period around a person\'s 65th birthday, the Annual Election Period from October 15 to December 7, the Medicare Advantage Open Enrollment Period from January 1 to March 31, the General Enrollment Period, Special Enrollment Periods after qualifying events, and the Medigap Open Enrollment Period.',
    sections: `
<h2>Why enrollment periods matter for agents</h2>
<p>Most Medicare changes can only happen during defined windows. Knowing which window a beneficiary is in tells you what they can actually do today: enroll in Parts A and B, choose or switch a Medicare Advantage plan, change a Part D plan, or buy a Medigap policy with guaranteed-issue protections. It also explains why demand for Medicare conversations rises and falls through the year.</p>

<h2>The main enrollment periods at a glance</h2>
<div class="tbl"><table>
<thead><tr><th>Period</th><th>When</th><th>What it allows</th></tr></thead>
<tbody>
<tr><td>Initial Enrollment Period (IEP)</td><td>7 months: the 3 months before the month a person turns 65, their birthday month, and the 3 months after</td><td>First enrollment in Part A and Part B, and usually a first Medicare Advantage or Part D choice</td></tr>
<tr><td>Annual Election Period (AEP), also called Open Enrollment</td><td>October 15 to December 7 each year</td><td>Join, switch or drop Medicare Advantage and Part D plans; changes start January 1</td></tr>
<tr><td>Medicare Advantage Open Enrollment Period (MA OEP)</td><td>January 1 to March 31</td><td>People already in a Medicare Advantage plan can make one switch to another MA plan or return to Original Medicare (and add Part D)</td></tr>
<tr><td>General Enrollment Period (GEP)</td><td>January 1 to March 31</td><td>People who missed their IEP can sign up for Part A and/or Part B; coverage starts the month after they sign up, and late penalties may apply</td></tr>
<tr><td>Special Enrollment Periods (SEPs)</td><td>Triggered by qualifying events</td><td>Changes outside the normal windows, for example after a move, loss of employer coverage, or other qualifying situations</td></tr>
<tr><td>Medigap Open Enrollment Period</td><td>6 months, starting the first month a person has Part B and is 65 or older</td><td>Buy any Medigap policy sold in their state without medical underwriting, in most cases</td></tr>
</tbody></table></div>

<h2>Initial Enrollment Period (IEP)</h2>
<p>The IEP is the first chance most people have to sign up. It runs for seven months around the 65th birthday. People already receiving Social Security benefits are usually enrolled in Parts A and B automatically; others need to sign up. Missing the IEP without other creditable coverage can lead to late enrollment penalties, which is why people turning 65 often have urgent questions.</p>

<h2>Annual Election Period (AEP)</h2>
<p>From October 15 to December 7, anyone with Medicare can review and change their Medicare Advantage or Part D coverage for the next year. This is the busiest season for Medicare agents. Plan details for the coming year are published before AEP starts, and beneficiaries compare benefits, networks, drug coverage and costs.</p>

<h2>Medicare Advantage Open Enrollment Period (MA OEP)</h2>
<p>From January 1 to March 31, people who are already enrolled in a Medicare Advantage plan get one opportunity to switch to a different Medicare Advantage plan or drop back to Original Medicare and join a stand-alone Part D plan. It is not a window for people in Original Medicare to join Medicare Advantage for the first time.</p>

<h2>General Enrollment Period (GEP)</h2>
<p>People who did not sign up for Part A (if they must pay for it) or Part B during their IEP, and who do not qualify for a Special Enrollment Period, can sign up between January 1 and March 31. Coverage begins the first day of the month after they sign up. Late enrollment penalties can apply.</p>

<h2>Special Enrollment Periods (SEPs)</h2>
<p>SEPs let people make changes outside the standard windows after certain life events, such as moving out of a plan's service area, losing employer or union coverage, or other situations defined by Medicare. Each SEP has its own rules and time limits, so the specific event determines what the beneficiary can do and for how long.</p>

<h2>Medigap Open Enrollment Period</h2>
<p>The Medigap Open Enrollment Period lasts six months and starts the first month a person has Part B and is 65 or older. During this time insurers generally cannot refuse coverage or charge more because of health conditions. After it ends, Medigap applications may be medically underwritten in many states, although some states have additional protections.</p>

<h2>What this means for your lead strategy</h2>
<ul>
<li><b>Turning-65 prospects</b> are active all year because IEPs follow birthdays, not the calendar.</li>
<li><b>AEP</b> concentrates demand into seven weeks, so call capacity and scheduling matter most in the fall.</li>
<li><b>MA OEP and SEPs</b> keep conversations going from January through the rest of the year.</li>
<li><b>Live transfers</b> suit teams that can answer calls in real time; <b>callback leads</b> suit teams that work a follow-up list. See <a href="/guides/how-to-compare-insurance-lead-types">how to compare lead types</a>.</li>
</ul>
<p>CallNexAI connects licensed agents with people who asked to talk about Medicare. Learn more on our <a href="/medicare">Medicare page</a>, or compare options on <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'When is the Medicare Annual Election Period?', a: 'The Annual Election Period runs from October 15 to December 7 every year. Changes made during this window take effect on January 1.' },
      { q: 'How long is the Initial Enrollment Period?', a: 'Seven months: the three months before the month a person turns 65, the birthday month itself, and the three months after.' },
      { q: 'Can someone in Original Medicare use the Medicare Advantage Open Enrollment Period to join a Medicare Advantage plan?', a: 'No. The Medicare Advantage Open Enrollment Period from January 1 to March 31 is for people already enrolled in a Medicare Advantage plan. They can make one switch to another Medicare Advantage plan or return to Original Medicare.' },
      { q: 'When does Medigap open enrollment start?', a: 'It starts the first month a person has Medicare Part B and is 65 or older, and it lasts six months.' },
      { q: 'Where can I check official Medicare dates?', a: 'Medicare.gov and CMS publish the official rules and dates. Always confirm details there and with your carriers before advising clients.' },
    ],
    sources: [
      ['Medicare.gov: When can I join a health or drug plan?', 'https://www.medicare.gov/basics/get-started-with-medicare/get-more-coverage/joining-a-plan'],
      ['Medicare.gov: Signing up for Medicare', 'https://www.medicare.gov/basics/get-started-with-medicare/sign-up'],
      ['Medicare.gov: Medigap open enrollment', 'https://www.medicare.gov/health-drug-plans/medigap/basics/when-can-i-buy-medigap'],
    ],
  },
  {
    slug: 'final-expense-leads-vs-live-transfers',
    topic: 'Lead types',
    title: 'Final Expense Leads vs Live Transfers: Which Fits Your Agency?',
    short: 'Final expense leads vs live transfers',
    description: 'Compare final expense callback leads, live transfers and pre-closed applications: how each works, what your team needs, and how to choose the right mix for your agency.',
    reviewed: '2026-12-02',
    vertical: { href: '/final-expense', label: 'Final expense leads and live transfers' },
    question: 'What is the difference between final expense leads and live transfers?',
    answer: 'A final expense lead is a prospect\'s contact information that your agents call back and work themselves. A live transfer is a prospect who is connected to your licensed agent on the phone in real time, after confirming interest. Leads give you more control over timing; live transfers need agents ready to answer immediately.',
    sections: `
<h2>Three ways to buy final expense opportunities</h2>
<div class="tbl"><table>
<thead><tr><th>Type</th><th>How it works</th><th>Best for</th></tr></thead>
<tbody>
<tr><td>Callback leads</td><td>You receive contact details and context for people who asked for information. Your team calls them back.</td><td>Agencies with dialing capacity and a follow-up process</td></tr>
<tr><td>Live transfers</td><td>An interested caller is warm-transferred to your agent while still on the line.</td><td>Teams that can staff phones during set hours and close on the first call</td></tr>
<tr><td>Pre-closed applications</td><td>An application is prepared for carriers you are appointed with, for your licensed agent to review and complete.</td><td>Agents who want to spend time on review and submission rather than prospecting</td></tr>
</tbody></table></div>

<h2>Callback leads</h2>
<p>With callback leads you control when and how often you call. The trade-off is speed to contact: the longer the gap between the inquiry and your call, the harder it can be to reach the person. Leads work best when you have a dialer or a disciplined follow-up cadence, a CRM, and agents who are comfortable with multiple attempts.</p>
<ul>
<li>You choose your calling hours and follow-up rules.</li>
<li>Delivery can be a CSV file, a PDF, or through a CRM.</li>
<li>Results depend heavily on contact speed and persistence.</li>
</ul>

<h2>Live transfers</h2>
<p>A live transfer skips the callback step: the prospect is already on the phone and has confirmed interest. That saves dialing time, but it requires licensed agents who are available to answer when calls arrive, a clear transfer number and backup number, and agreed hours and concurrency limits so calls are not missed.</p>
<ul>
<li>Set a primary and backup transfer number.</li>
<li>Agree on business hours or custom hours, time zone and maximum concurrent calls.</li>
<li>Missed transfers are wasted opportunities, so staffing matters.</li>
</ul>

<h2>Pre-closed applications</h2>
<p>Pre-closed applications are for agents who want prepared applications for the carriers they write with. You choose your preferred carriers, and your licensed agent remains responsible for reviewing, completing and submitting the application according to carrier and state rules.</p>

<h2>How to choose</h2>
<ol>
<li><b>Count your available agent hours.</b> If agents can sit on the phone during set hours, live transfers can fit. If not, start with callback leads.</li>
<li><b>Check your follow-up system.</b> Leads need a CRM or dialer and a cadence. Without one, many leads will never be reached.</li>
<li><b>Match your licensing.</b> Only buy for states where your agents are licensed and appointed.</li>
<li><b>Start small and measure.</b> Track contact rate, appointment rate and placed policies per source before scaling.</li>
</ol>
<p>Compare all lead types in our <a href="/guides/how-to-compare-insurance-lead-types">lead comparison guide</a>, learn about <a href="/final-expense">final expense with CallNexAI</a>, or view <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'Are live transfers better than leads for final expense?', a: 'Neither is better in every case. Live transfers save dialing time but need agents available to answer in real time. Callback leads give you control over timing but depend on fast, persistent follow-up.' },
      { q: 'What do I need to receive live transfers?', a: 'A primary transfer phone number, ideally a backup number, agreed transfer hours and time zone, and enough licensed agents to handle the number of calls you set as your maximum concurrent calls.' },
      { q: 'How are final expense leads delivered?', a: 'CallNexAI can deliver callback leads as a CSV file, a PDF, or through a CRM, based on what you choose at checkout.' },
      { q: 'Does CallNexAI guarantee sales from leads or transfers?', a: 'No. Results depend on your agents, products, pricing and follow-up. CallNexAI does not promise outcomes.' },
    ],
    sources: [],
  },
  {
    slug: 'what-are-aged-insurance-leads',
    topic: 'Lead types',
    title: 'What Are Aged Insurance Leads? A Practical Guide for Agents',
    short: 'What are aged insurance leads?',
    description: 'What aged insurance leads are, how lead age affects price and contact rates, the difference between shared and exclusive, previously sold vs never sold, and how to work aged leads.',
    reviewed: '2026-12-02',
    vertical: { href: '/aged-leads', label: 'Aged leads by budget' },
    question: 'What are aged insurance leads?',
    answer: 'Aged insurance leads are inquiries that are older than real-time leads, usually from about a week to several months old. Because they are older, they cost less per lead than fresh leads, but contact rates are typically lower. Agents use them to fill pipelines on a budget with a consistent follow-up process.',
    sections: `
<h2>How aged leads differ from fresh leads</h2>
<p>A fresh or real-time lead is delivered shortly after a person asks for information. An aged lead is the same kind of inquiry, delivered later. Time changes two things: the price per lead goes down, and the person may be harder to reach or may have already spoken to someone. Aged leads are a volume and cost play, not a speed play.</p>

<h2>Lead age bands</h2>
<p>Aged leads are commonly grouped by age. On CallNexAI's <a href="/aged-leads">aged leads page</a> the bands are 7-30 days, 31-60 days, 61-90 days and 90+ days. Older bands cost less per lead and usually need more attempts per contact.</p>

<h2>Shared vs exclusive</h2>
<p><b>Shared</b> means the same lead may be delivered to more than one buyer. <b>Exclusive</b> means it is delivered to one buyer in that distribution. These describe how a lead is distributed from now on. They are a separate question from whether a lead was <b>previously sold</b> or <b>never sold</b> before, which describes its history. CallNexAI shows exclusive only where an exclusive price exists, and shows previously sold or never sold only when that information has been confirmed.</p>

<h2>How budgets turn into lead counts</h2>
<p>On the aged leads page you pick a budget and a line of insurance. The number of leads is your budget divided by the price per lead, rounded up, so the total is never below your budget. The page shows the exact total and how much it is over the budget, before you order.</p>

<h2>How to work aged leads</h2>
<ul>
<li><b>Use a multi-touch cadence.</b> Plan several call attempts plus text or email where you have consent to use them.</li>
<li><b>Scrub before you dial.</b> Check numbers against the National Do Not Call Registry and your internal lists, and follow TCPA and state rules. Your agency is responsible for its own compliance.</li>
<li><b>Lead with relevance.</b> Remind the person what they asked about and when, and ask if they still want help.</li>
<li><b>Track by age band.</b> Measure contact and placement rates for each band to see which ones pay off for your team.</li>
</ul>

<h2>Who aged leads suit</h2>
<p>Aged leads suit agents and agencies with a dialer or call team, a structured follow-up process and a fixed marketing budget. Agents who need immediate conversations may prefer <a href="/guides/final-expense-leads-vs-live-transfers">live transfers</a>. Compare options in our <a href="/guides/how-to-compare-insurance-lead-types">lead comparison guide</a>.</p>`,
    faq: [
      { q: 'Why are aged leads cheaper?', a: 'Because time has passed since the inquiry. Older leads are usually harder to reach and may have spoken with other agents, so they are priced lower per lead than real-time leads.' },
      { q: 'What is the difference between shared and exclusive aged leads?', a: 'Shared leads may be delivered to more than one buyer. Exclusive leads go to one buyer. This is separate from whether a lead was previously sold or never sold before.' },
      { q: 'How many leads will my budget buy?', a: 'The number of leads is your budget divided by the price per lead, rounded up, so the total is never below your budget. The aged leads page shows the exact count and total for each lead age.' },
      { q: 'Do I need to scrub aged leads against Do Not Call lists?', a: 'You should follow the National Do Not Call Registry, TCPA and state rules that apply to your outreach. Your agency is responsible for its own compliance, so confirm requirements with your carriers and counsel.' },
    ],
    sources: [
      ['FTC: National Do Not Call Registry for businesses', 'https://www.ftc.gov/business-guidance/privacy-security/do-not-call'],
    ],
  },
  {
    slug: 'how-to-compare-insurance-lead-types',
    topic: 'Lead types',
    title: 'How to Compare Insurance Lead Types: Leads, Transfers and Aged',
    short: 'How to compare lead types',
    description: 'A framework for comparing insurance lead types: callback leads, live transfers, pre-closed applications and aged leads, with the metrics that matter and questions to ask any lead vendor.',
    reviewed: '2026-12-02',
    vertical: { href: '/packages', label: 'Packages' },
    question: 'How do you compare insurance lead types?',
    answer: 'Compare insurance lead types by what each delivers and what your team must do next: callback leads need follow-up, live transfers need agents ready to answer, pre-closed applications need review and submission, and aged leads trade lower cost for lower contact rates. Then compare cost per placed policy, not cost per lead.',
    sections: `
<h2>The four common lead types</h2>
<div class="tbl"><table>
<thead><tr><th>Type</th><th>What you get</th><th>What your team must do</th></tr></thead>
<tbody>
<tr><td>Callback leads</td><td>Contact details of a person who asked for information</td><td>Call back quickly and follow up several times</td></tr>
<tr><td>Live transfers</td><td>A person connected to your agent on the phone in real time</td><td>Have licensed agents available during agreed hours</td></tr>
<tr><td>Pre-closed applications</td><td>A prepared application for carriers you write with</td><td>Review, complete and submit under carrier and state rules</td></tr>
<tr><td>Aged leads</td><td>Older inquiries at a lower price per lead</td><td>Work a longer, multi-touch follow-up cadence</td></tr>
</tbody></table></div>

<h2>Metrics that matter</h2>
<ul>
<li><b>Contact rate:</b> the share of leads you actually speak with.</li>
<li><b>Appointment or presentation rate:</b> the share of contacts who agree to a full conversation.</li>
<li><b>Placement rate:</b> the share that become issued, paid policies.</li>
<li><b>Cost per placed policy:</b> total spend divided by placed policies. This is the number to compare across sources, because a cheap lead with a low placement rate can cost more than an expensive one.</li>
<li><b>Persistency:</b> whether policies stay in force, which affects commissions and chargebacks.</li>
</ul>

<h2>Questions to ask any lead vendor</h2>
<ol>
<li>How are prospects sourced, and what does the person agree to when they submit their details?</li>
<li>Is the lead shared or exclusive, and was it previously sold?</li>
<li>What information is included, and in what format is it delivered?</li>
<li>Which states and hours can the campaign cover?</li>
<li>For live transfers: what happens if my line is busy, and how are hours and concurrency set?</li>
<li>Which products are fixed-price packages and which are custom quotes?</li>
</ol>

<h2>Matching lead types to your agency</h2>
<ul>
<li><b>Small team, limited phone time:</b> start with callback leads or aged leads and a clear cadence.</li>
<li><b>Agents on phones during set hours:</b> live transfers can reduce dialing time.</li>
<li><b>Experienced final expense agents with carrier appointments:</b> pre-closed applications can let them focus on review and submission.</li>
<li><b>Fixed monthly budget:</b> aged leads let you choose a budget first. See <a href="/guides/what-are-aged-insurance-leads">what aged leads are</a>.</li>
</ul>
<p>Learn more about each line of business on our pages for <a href="/medicare">Medicare</a>, <a href="/final-expense">final expense</a>, <a href="/aca">ACA</a>, <a href="/mortgage-protection">mortgage protection</a> and <a href="/iul">IUL</a>, then compare <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'What is the most important metric when comparing lead sources?', a: 'Cost per placed policy: total spend on a source divided by the number of issued, paid policies it produced. It accounts for both price and quality.' },
      { q: 'Are exclusive leads always better than shared leads?', a: 'Not always. Exclusive leads usually cost more. Compare them by cost per placed policy for your own team rather than assuming one is better.' },
      { q: 'Should a new agency start with live transfers or leads?', a: 'It depends on available agent time. If agents can answer calls during set hours, live transfers can work. If not, callback or aged leads with a disciplined follow-up process are usually easier to start with.' },
      { q: 'Where can I see CallNexAI package options?', a: 'Fixed-price packages are listed on the CallNexAI packages page, and aged leads by budget are on the aged leads page.' },
    ],
    sources: [],
  },
];

export const GUIDES = [...BASE_GUIDES, ...MORE_GUIDES, ...BATCH2_GUIDES];

/* Topic order on /guides. */
export const TOPICS = ['Lead types', 'Working leads', 'Medicare', 'Final expense', 'ACA', 'Mortgage protection', 'IUL'];

export const guideBySlug = (slug) => GUIDES.find((g) => g.slug === slug);
