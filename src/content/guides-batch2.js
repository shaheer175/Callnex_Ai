/*
 * Guides, batch 2 (content plan). Same rules as guides.js: educational only, no prices, no stock,
 * no reviews, no performance or compliance claims, a 40-60 word quick answer, visible FAQ = FAQPage JSON-LD.
 */

const R = '2026-12-02';

export const BATCH2_GUIDES = [
  {
    slug: 'how-to-choose-an-insurance-lead-vendor',
    topic: 'Lead types',
    title: 'How to Choose an Insurance Lead Vendor: A Buyer\'s Checklist',
    short: 'Choosing a lead vendor',
    description: 'A vendor-neutral checklist for choosing an insurance lead vendor: sourcing and consent, exclusivity, data fields, delivery, states and hours, replacement terms, and how to run a fair test.',
    reviewed: R,
    vertical: { href: '/packages', label: 'Packages' },
    question: 'How do you choose an insurance lead vendor?',
    answer: 'Choose an insurance lead vendor by asking how prospects are sourced and what they agreed to, whether leads are shared or exclusive and previously sold, which fields and delivery formats you get, which states and hours are covered, and what the terms are for bad data. Then run a small test and compare cost per placed policy.',
    sections: `
<h2>Before you talk to vendors</h2>
<p>Write down three things first: the products and states you are licensed and appointed for, how many leads or transfers your team can actually work each week, and the most you can pay per placed policy and still be profitable. These numbers keep sales calls focused and stop you from buying more than you can work.</p>

<h2>The checklist</h2>
<div class="tbl"><table>
<thead><tr><th>Area</th><th>What to ask</th><th>Why it matters</th></tr></thead>
<tbody>
<tr><td>Sourcing</td><td>Where do prospects come from (search, social, video ads, partners)? What does the form or call say?</td><td>Tells you how interested people are and what they expect when you call</td></tr>
<tr><td>Consent records</td><td>What consent language is used, and can you get a record (such as a certificate or lead ID) for each lead?</td><td>Your agency needs to understand the basis for contacting each person; confirm requirements with counsel</td></tr>
<tr><td>Distribution</td><td>Is the lead shared or exclusive? How many buyers can a shared lead go to?</td><td>Competition changes how fast you must respond</td></tr>
<tr><td>History</td><td>Was the lead previously sold, and how old is it?</td><td>Separate from exclusivity; affects contact rates</td></tr>
<tr><td>Data fields</td><td>Which fields are included and verified (name, phone, age, ZIP, coverage interest, budget)?</td><td>Better fields mean better first calls</td></tr>
<tr><td>Delivery</td><td>CSV, sheet, PDF or CRM import? How fast after the inquiry?</td><td>Delivery speed is part of lead quality</td></tr>
<tr><td>Coverage</td><td>Which states, hours and time zones? For transfers, what concurrency?</td><td>Must match your licenses and staffing</td></tr>
<tr><td>Bad data terms</td><td>What happens with wrong numbers, duplicates or out-of-area leads?</td><td>Know the terms before you buy, in writing</td></tr>
<tr><td>Pricing model</td><td>Fixed packages or custom quotes? Minimums? Validity period?</td><td>Avoids surprise commitments</td></tr>
</tbody></table></div>

<h2>Red flags</h2>
<ul>
<li>Guaranteed sales, guaranteed conversion rates or "never sold" claims with no way to check them.</li>
<li>No clear answer on how prospects are sourced or what they agreed to.</li>
<li>Pressure to commit to large volume before a test.</li>
<li>Reviews or statistics that cannot be traced to a real source.</li>
</ul>

<h2>How to run a fair test</h2>
<ol>
<li>Buy a small batch from each vendor you are comparing, for the same product and states.</li>
<li>Work every batch with the same <a href="/guides/how-to-work-insurance-leads">follow-up cadence</a> and the same agents if possible.</li>
<li>Give each batch the same time window, then compare contact rate, placement rate and cost per placed policy with the <a href="/tools/lead-cost-calculator">lead cost calculator</a>.</li>
<li>Scale only the sources that stay under your maximum cost per placed policy.</li>
</ol>
<p>Compare lead formats in <a href="/guides/how-to-compare-insurance-lead-types">how to compare insurance lead types</a>. CallNexAI's sourcing, fields and delivery for each product are described on the <a href="/packages">packages page</a>.</p>`,
    faq: [
      { q: 'What is the most important question to ask a lead vendor?', a: 'How prospects are sourced and what they agreed to when they submitted their details. It affects both how interested they are and how your agency can contact them.' },
      { q: 'Should I trust a vendor that guarantees sales?', a: 'Be cautious. Results depend on your agents, products and follow-up, so no vendor can honestly guarantee sales. Ask for clear terms on data quality instead.' },
      { q: 'How big should a test order be?', a: 'Large enough to give a meaningful contact and placement rate for your team, but small enough that a poor result does not hurt. Many agencies start with an entry-level package.' },
    ],
    sources: [],
  },
  {
    slug: 'final-expense-live-transfer-setup',
    topic: 'Final expense',
    title: 'Final Expense Live Transfers: Hours, Concurrency and Scripts',
    short: 'Final expense live transfer set-up',
    description: 'How to set up final expense live transfers: choosing hours and concurrency, preparing agents, a simple call flow from greeting to application, and the numbers to track each week.',
    reviewed: R,
    vertical: { href: '/final-expense', label: 'Final expense live transfers' },
    question: 'How should an agency set up final expense live transfers?',
    answer: 'Set up final expense live transfers by choosing hours when licensed agents are reliably free, setting maximum concurrent calls to the number of agents who can answer, adding a backup number, and giving agents a short call flow: warm greeting, confirm interest, needs and budget, health questions, quote, application, and a sensible first draft date.',
    sections: `
<h2>Pick hours you can staff</h2>
<p>Final expense prospects are often available during the day, but the right hours are the ones your agents can cover without gaps. A missed transfer is a lost conversation. Start with a block of hours you can staff every day of the campaign, then extend once your answer rate is consistently high.</p>

<h2>Set concurrency honestly</h2>
<p>Maximum concurrent calls should equal the number of licensed agents who can pick up at the same moment, not the number on payroll. Agents on a long application are busy. If you set concurrency too high, calls ring out; too low, and you limit volume. Review it weekly.</p>

<h2>A simple call flow</h2>
<ol>
<li><b>Warm greeting.</b> Use the caller's name, introduce yourself and confirm what they were told by the representative.</li>
<li><b>Confirm interest and purpose.</b> Who would the policy protect, and what should it cover: funeral costs, debts, a gift?</li>
<li><b>Budget.</b> Ask what monthly amount is comfortable. A premium that fits helps the policy stay in force.</li>
<li><b>Health questions.</b> Use your carriers' questions to see which product the caller qualifies for: level, graded or guaranteed issue. See <a href="/guides/final-expense-insurance-explained-for-agents">final expense explained</a>.</li>
<li><b>Quote and recommend.</b> Present one or two options clearly, including any waiting period.</li>
<li><b>Application.</b> Complete it according to carrier rules, with the client's beneficiary and payment details.</li>
<li><b>First draft date.</b> Choose a date tied to when the client's income arrives, and confirm it twice.</li>
</ol>

<h2>Prepare agents before every shift</h2>
<ul>
<li>Quoting tools and carrier underwriting guides open and current.</li>
<li>Headset tested, quiet space, CRM ready to log the call.</li>
<li>A plan for callers who are not ready: book a specific callback time.</li>
</ul>

<h2>Numbers to track each week</h2>
<div class="tbl"><table>
<thead><tr><th>Metric</th><th>What it tells you</th></tr></thead>
<tbody>
<tr><td>Answer rate</td><td>Whether hours and concurrency match your staffing</td></tr>
<tr><td>Presentation rate</td><td>Whether agents keep callers on the line through the quote</td></tr>
<tr><td>Application rate</td><td>How many presentations turn into applications</td></tr>
<tr><td>Placement and early lapse</td><td>Whether policies are issued, paid and stay in force</td></tr>
<tr><td>Cost per placed policy</td><td>Whether the campaign pays off; use the <a href="/tools/lead-cost-calculator">calculator</a></td></tr>
</tbody></table></div>
<p>For the general set-up checklist see <a href="/guides/how-to-prepare-for-insurance-live-transfers">preparing for live transfers</a>, or compare <a href="/guides/final-expense-leads-vs-live-transfers">leads vs transfers</a>. CallNexAI final expense transfer options are on the <a href="/final-expense">final expense page</a> and <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'What hours work best for final expense live transfers?', a: 'The hours your licensed agents can reliably cover every day of the campaign. Start with a block you can fully staff and extend it once your answer rate stays high.' },
      { q: 'How long does a final expense transfer call usually take?', a: 'It varies by agent, product and carrier process. Plan for agents to be busy for the full application, and set concurrency with that in mind.' },
      { q: 'Why does the first draft date matter?', a: 'A draft date that matches when the client is paid lowers the chance of a missed first payment, which helps the policy get placed and stay in force.' },
    ],
    sources: [],
  },
  {
    slug: 'medicare-aep-preparation-checklist',
    topic: 'Medicare',
    title: 'Medicare AEP Preparation Checklist for Agencies',
    short: 'AEP preparation checklist',
    description: 'A planning checklist for Medicare agencies before the Annual Election Period (October 15 to December 7): certifications, carrier materials, staffing, lead and transfer capacity, and follow-up.',
    reviewed: R,
    vertical: { href: '/medicare', label: 'Medicare leads and live transfers' },
    question: 'How should a Medicare agency prepare for AEP?',
    answer: 'Prepare for the Medicare Annual Election Period, October 15 to December 7, by finishing certifications and carrier appointments early, reviewing next year\'s plan changes, staffing phones for peak weeks, setting lead and live transfer volume to match agent capacity, and planning follow-up for clients who need a second conversation before the deadline.',
    sections: `
<h2>Timeline at a glance</h2>
<div class="tbl"><table>
<thead><tr><th>When</th><th>Focus</th></tr></thead>
<tbody>
<tr><td>Summer</td><td>Complete annual training and certifications required by your carriers; confirm appointments and state licenses</td></tr>
<tr><td>September</td><td>Plan staffing and schedules; set up CRM workflows, scripts and call recording; book lead and transfer volume</td></tr>
<tr><td>Early October</td><td>Review next year's plan details as carriers release them; update quoting tools; brief agents</td></tr>
<tr><td>October 15 to December 7</td><td>AEP: work leads and transfers, keep records, follow up before the deadline</td></tr>
<tr><td>December to January</td><td>Confirm enrollments, answer client questions, prepare for the Medicare Advantage Open Enrollment Period</td></tr>
</tbody></table></div>

<h2>Compliance and certifications</h2>
<ul>
<li>Complete each carrier's annual certification before you need to sell its plans.</li>
<li>Review CMS's current Medicare Communications and Marketing Guidelines and your carriers' rules for calls, scope of appointment and recordings.</li>
<li>Confirm your state licenses and carrier appointments for every state you will take calls from.</li>
</ul>
<p>CallNexAI does not give compliance advice; confirm current requirements with your carriers and counsel.</p>

<h2>Staffing and capacity</h2>
<ul>
<li>Estimate how many conversations each agent can complete per day, including follow-ups and enrollments.</li>
<li>Match <a href="/guides/how-to-prepare-for-insurance-live-transfers">live transfer</a> hours and concurrency to the agents you can actually put on phones.</li>
<li>Order callback leads in amounts your team can work within a few days, using a <a href="/guides/how-to-work-insurance-leads">written cadence</a>.</li>
<li>Plan cover for sick days and the last week of AEP, when demand often rises before the deadline.</li>
</ul>

<h2>Knowledge and tools</h2>
<ul>
<li>Know what changed for next year: premiums, networks, drug formularies and extra benefits in your markets.</li>
<li>Have a quick reference for <a href="/guides/medicare-enrollment-periods-explained">enrollment periods</a> and <a href="/guides/medicare-advantage-vs-medigap-for-agents">Medicare Advantage vs Medigap</a> questions.</li>
<li>Test your CRM, dialer and recording setup before October 15.</li>
</ul>

<h2>After AEP</h2>
<p>Review cost per enrollment by source, note what worked, and plan for the Medicare Advantage Open Enrollment Period (January 1 to March 31) and year-round <a href="/guides/turning-65-medicare-prospects">turning-65 prospects</a>. See CallNexAI <a href="/medicare">Medicare options</a> and <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'When is the Medicare Annual Election Period?', a: 'October 15 to December 7 every year. Changes made during AEP take effect on January 1.' },
      { q: 'When should agencies book AEP lead volume?', a: 'Plan it before AEP starts, typically in September, so campaigns, hours and staffing are set when October 15 arrives.' },
      { q: 'What happens after AEP ends?', a: 'The Medicare Advantage Open Enrollment Period runs from January 1 to March 31 for people already in a Medicare Advantage plan, and Initial Enrollment Periods and SEPs continue all year.' },
    ],
    sources: [
      ['Medicare.gov: When can I join a health or drug plan?', 'https://www.medicare.gov/basics/get-started-with-medicare/get-more-coverage/joining-a-plan'],
    ],
  },
  {
    slug: 'turning-65-medicare-prospects',
    topic: 'Medicare',
    title: 'Turning 65: How Medicare Prospects Create Year-Round Demand',
    short: 'Turning-65 prospects',
    description: 'Why people turning 65 are Medicare prospects all year: the Initial Enrollment Period, Part B timing, employer coverage, Medigap open enrollment, and how agents can plan outreach.',
    reviewed: R,
    vertical: { href: '/medicare', label: 'Medicare leads' },
    question: 'Why are turning-65 prospects important for Medicare agents?',
    answer: 'Turning-65 prospects matter because each person\'s Initial Enrollment Period follows their own birthday, not the calendar, so new Medicare decisions happen every month of the year. Around 65, people choose whether and when to take Part B, between Original Medicare and Medicare Advantage, and whether to buy Medigap during its open enrollment.',
    sections: `
<h2>The decisions around 65</h2>
<div class="tbl"><table>
<thead><tr><th>Decision</th><th>Key timing</th></tr></thead>
<tbody>
<tr><td>Enroll in Part A and Part B</td><td>Initial Enrollment Period: 3 months before the birthday month, the birthday month and 3 months after</td></tr>
<tr><td>Delay Part B because of employer coverage</td><td>Possible without penalty when covered by group coverage based on current employment; a Special Enrollment Period applies later</td></tr>
<tr><td>Original Medicare or Medicare Advantage</td><td>Usually decided during the IEP</td></tr>
<tr><td>Part D drug plan</td><td>During the IEP if there is no other creditable drug coverage, to avoid late penalties</td></tr>
<tr><td>Medigap</td><td>Medigap Open Enrollment: 6 months from the first month with Part B at 65 or older</td></tr>
</tbody></table></div>

<h2>Why this creates year-round demand</h2>
<p>Birthdays are spread across the year, so every month brings a new group of people entering their Initial Enrollment Period. Unlike the Annual Election Period, which concentrates demand into seven weeks in the fall, turning-65 conversations give Medicare agents steady work in the spring and summer.</p>

<h2>What turning-65 prospects usually ask</h2>
<ul>
<li>Do I have to sign up for Part B if I am still working?</li>
<li>Will I get a penalty if I sign up late?</li>
<li>Should I choose Medicare Advantage or a Medigap plan?</li>
<li>Will my doctors and prescriptions be covered?</li>
<li>Am I enrolled automatically because I already get Social Security?</li>
</ul>
<p>People already receiving Social Security benefits are usually enrolled in Parts A and B automatically. Others need to sign up, which is why timing questions are common.</p>

<h2>Planning outreach</h2>
<ul>
<li><b>Start early.</b> Prospects can enroll up to three months before their birthday month, so outreach often begins well before 65.</li>
<li><b>Educate first.</b> Many people are confused by Parts A, B, C and D. A clear explanation builds trust.</li>
<li><b>Follow CMS rules.</b> Medicare marketing and contact rules apply; confirm requirements with your carriers.</li>
<li><b>Track by month.</b> Keep a list by IEP start date so follow-ups land at the right time.</li>
</ul>
<p>Learn the full calendar in <a href="/guides/medicare-enrollment-periods-explained">Medicare enrollment periods explained</a> and the <a href="/guides/medicare-aep-preparation-checklist">AEP checklist</a>. CallNexAI connects licensed agents with people who asked to talk about Medicare; see our <a href="/medicare">Medicare page</a> and <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'When does the Initial Enrollment Period start?', a: 'Three months before the month a person turns 65. It lasts seven months in total, ending three months after the birthday month.' },
      { q: 'Can someone delay Part B if they are still working?', a: 'Often yes, if they have group health coverage based on their own or a spouse\'s current employment. They can then enroll later during a Special Enrollment Period. Details are on Medicare.gov.' },
      { q: 'Are people automatically enrolled in Medicare at 65?', a: 'People already receiving Social Security or Railroad Retirement benefits are usually enrolled in Parts A and B automatically. Others need to sign up.' },
    ],
    sources: [
      ['Medicare.gov: Signing up for Medicare', 'https://www.medicare.gov/basics/get-started-with-medicare/sign-up'],
      ['Medicare.gov: When can I buy Medigap?', 'https://www.medicare.gov/health-drug-plans/medigap/basics/when-can-i-buy-medigap'],
    ],
  },
  {
    slug: 'aged-lead-follow-up-scripts',
    topic: 'Working leads',
    title: 'Aged Lead Follow-Up Scripts by Lead Age',
    short: 'Aged lead scripts',
    description: 'Openers and follow-up approaches for aged insurance leads in each age band (7-30, 31-60, 61-90 and 90+ days), with voicemail examples and how to handle "I already have coverage".',
    reviewed: R,
    vertical: { href: '/aged-leads', label: 'Aged leads' },
    question: 'What should you say when calling an aged insurance lead?',
    answer: 'When calling an aged insurance lead, introduce yourself, mention the request they made and roughly when, and ask whether they still want help, because their situation may have changed. Keep the opener short and honest, adapt it to the lead\'s age, and give an easy way to say no or to book a better time.',
    sections: `
<h2>Principles for every age band</h2>
<ul>
<li><b>Be honest about timing.</b> Do not pretend the request was yesterday.</li>
<li><b>Ask, don't assume.</b> The person may have bought coverage, changed plans or lost interest.</li>
<li><b>Make it easy.</b> A clear yes, no or later saves both of you time.</li>
<li><b>Follow your rules.</b> Check Do Not Call lists and calling hours, and only text or email where you have permission.</li>
</ul>

<h2>Openers by lead age</h2>
<div class="tbl"><table>
<thead><tr><th>Lead age</th><th>Example opener</th></tr></thead>
<tbody>
<tr><td>7-30 days</td><td>"Hi, this is [name], a licensed agent. You asked about [product] a few weeks ago, and I wanted to follow up. Are you still looking into it?"</td></tr>
<tr><td>31-60 days</td><td>"Hi, it's [name], a licensed agent. A while back you asked for information on [product]. Did you find what you needed, or is it still on your list?"</td></tr>
<tr><td>61-90 days</td><td>"Hi, this is [name]. A couple of months ago you asked about [product]. A lot can change in that time, so I'm checking whether it's still something you'd like help with."</td></tr>
<tr><td>90+ days</td><td>"Hi, it's [name], a licensed agent. Some time ago you requested information on [product]. I'm reaching out once to see if you'd still like a quick review, no pressure either way."</td></tr>
</tbody></table></div>

<h2>Voicemail example</h2>
<p>"Hi [first name], this is [name], a licensed insurance agent. You asked about [product] a while ago and I'm following up. You can reach me at [number]. Again, [name] at [number]. Thanks."</p>
<p>Keep voicemails short, leave your number twice, and vary the time of day for your next attempt.</p>

<h2>Handling common replies</h2>
<ul>
<li><b>"I already have coverage."</b> "That's great. Would a quick check that it still fits your needs be useful, or are you all set?" Respect a no.</li>
<li><b>"I don't remember asking."</b> Explain briefly what the request was about and offer to remove them from your list if they prefer.</li>
<li><b>"Call me later."</b> Book a specific date and time, and log it in your CRM.</li>
<li><b>"Not interested."</b> Thank them, mark the lead and stop calling.</li>
</ul>

<h2>Cadence by age</h2>
<p>Older bands usually need more attempts per contact. Plan a longer, steady cadence rather than many calls in one day, and measure contact rate per band to see which ones pay off. See <a href="/guides/what-are-aged-insurance-leads">what aged leads are</a>, <a href="/guides/how-to-work-insurance-leads">how to work leads</a>, or buy by budget on the <a href="/aged-leads">aged leads page</a>. Compare costs with the <a href="/tools/lead-cost-calculator">calculator</a> and <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'Should I tell an aged lead how old their request is?', a: 'Be honest and general, such as a few weeks or a couple of months ago. Pretending it was recent damages trust quickly.' },
      { q: 'How many times should I call a 90+ day lead?', a: 'Usually fewer intense attempts and a longer, steady cadence. Track your contact rate for that band and adjust based on your own results.' },
      { q: 'What if an aged lead asks to be removed?', a: 'Remove them from your calling list, record the request in your CRM and internal do-not-call list, and do not call again.' },
    ],
    sources: [
      ['FTC: National Do Not Call Registry for businesses', 'https://www.ftc.gov/business-guidance/privacy-security/do-not-call'],
    ],
  },
  {
    slug: 'crm-and-dialer-setup-for-insurance-agents',
    topic: 'Working leads',
    title: 'CRM and Dialer Set-Up Basics for Insurance Agents',
    short: 'CRM and dialer set-up',
    description: 'What insurance agents need from a CRM and dialer to work leads: lead import, statuses, follow-up tasks, call logging, DNC lists, reporting by source, and how to choose a dialing mode.',
    reviewed: R,
    vertical: { href: '/packages', label: 'Packages' },
    question: 'What CRM and dialer set-up do insurance agents need to work leads?',
    answer: 'To work insurance leads, agents need a CRM that imports leads quickly, tracks each lead\'s status and source, schedules follow-up tasks and logs every call, plus a dialer that fits their rules and volume. Add an internal do-not-call list, call recording where permitted, and reports by lead source so results can be compared.',
    sections: `
<h2>What the CRM must do</h2>
<div class="tbl"><table>
<thead><tr><th>Feature</th><th>Why it matters</th></tr></thead>
<tbody>
<tr><td>Fast lead import</td><td>CSV or direct import so new leads reach agents in minutes, not days</td></tr>
<tr><td>Lead source field</td><td>Every lead tagged with its vendor, product, type and age, so you can compare sources</td></tr>
<tr><td>Statuses</td><td>A short, fixed list: new, attempted, contacted, appointment, application, placed, not interested, bad data</td></tr>
<tr><td>Follow-up tasks</td><td>Automatic reminders based on your cadence</td></tr>
<tr><td>Call logging</td><td>Every attempt and outcome recorded, ideally automatically from the dialer</td></tr>
<tr><td>Internal do-not-call list</td><td>Opt-out requests recorded and respected across all agents</td></tr>
<tr><td>Reports</td><td>Contact, placement and cost per placed policy by source and time period</td></tr>
</tbody></table></div>

<h2>Choosing a dialing mode</h2>
<ul>
<li><b>Manual or click-to-call:</b> the agent dials each number. Slowest, simplest, most control.</li>
<li><b>Preview dialing:</b> the agent sees the lead first, then the system dials. Good for personalised first calls.</li>
<li><b>Power and predictive dialing:</b> the system dials automatically, sometimes several lines at once. Faster, but these modes raise legal questions under the TCPA and state laws.</li>
</ul>
<p>Rules on automated dialing, prerecorded messages and texting are complex and change over time. Confirm what your agency may use with counsel before choosing a mode. CallNexAI does not give legal advice.</p>

<h2>A simple set-up order</h2>
<ol>
<li>Define your statuses and lead source fields before importing anything.</li>
<li>Build your follow-up cadence as automated tasks. See <a href="/guides/how-to-work-insurance-leads">how to work insurance leads</a>.</li>
<li>Connect the dialer so calls and outcomes are logged automatically.</li>
<li>Set up an internal do-not-call list and scrub process.</li>
<li>Create one report: leads, contacts, placed policies and spend by source per month.</li>
</ol>

<h2>Keep it simple</h2>
<p>Many agencies buy powerful tools and use a fraction of them. A small set of statuses used consistently by every agent beats a complex system nobody updates. Review the report monthly and use the <a href="/tools/lead-cost-calculator">lead cost calculator</a> to decide which sources to scale.</p>
<p>CallNexAI delivers leads by Google Sheets, PDF, CSV, Excel or direct CRM import where supported. See <a href="/packages">packages</a> and the <a href="/glossary">glossary</a> for terms.</p>`,
    faq: [
      { q: 'Do I need a dialer to work insurance leads?', a: 'Not always. Small teams can start with click-to-call from a CRM. A dialer helps when volume grows, but automated modes raise legal questions to review with counsel.' },
      { q: 'What statuses should an insurance CRM use?', a: 'A short, fixed list used by every agent, such as new, attempted, contacted, appointment, application, placed, not interested and bad data.' },
      { q: 'How can I get CallNexAI leads into my CRM?', a: 'CallNexAI delivers leads by Google Sheets, PDF, CSV, Excel or direct CRM import where supported. You choose the delivery method at checkout.' },
    ],
    sources: [
      ['FTC: National Do Not Call Registry for businesses', 'https://www.ftc.gov/business-guidance/privacy-security/do-not-call'],
    ],
  },
];
