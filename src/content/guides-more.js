/*
 * More guides (added for the SEO / GEO / AEO content plan). Same rules as guides.js:
 * educational only, no prices, no stock, no reviews, no performance or compliance claims,
 * a 40-60 word quick answer, a visible FAQ that is also emitted as FAQPage JSON-LD, sources where rules apply.
 * `topic` groups guides on /guides.
 */

const R = '2026-12-02';

export const MORE_GUIDES = [
  {
    slug: 'how-to-work-insurance-leads',
    topic: 'Working leads',
    title: 'How to Work Insurance Leads: A Follow-Up Cadence for Agents',
    short: 'How to work insurance leads',
    description: 'A practical follow-up cadence for insurance leads: speed to contact, how many attempts to make, what to say on the first call, and how to track results by lead source.',
    reviewed: R,
    vertical: { href: '/final-expense', label: 'Final expense leads' },
    question: 'How should agents work insurance leads?',
    answer: 'Work insurance leads with a written cadence: contact new leads as quickly as you can, make several attempts across different days and times, use text or email only where you have consent, open by reminding the person what they asked about, and track contact and placement rates for every lead source so you can compare them.',
    sections: `
<h2>Why a cadence matters more than any single call</h2>
<p>Most leads are not reached on the first attempt. People are at work, screening unknown numbers or simply busy. Agents who decide in advance how many times, on which days and at what hours they will try a lead get more conversations out of the same list than agents who call once and move on. A cadence also makes results comparable: if every lead source gets the same effort, differences in results come from the source, not from how hard you worked it.</p>

<h2>Step 1: Respond quickly</h2>
<p>Interest fades with time. The person who asked about coverage today is thinking about it today; next week they may have spoken to someone else or lost interest. Set up alerts so new leads reach an agent immediately, and decide who owns a lead the moment it arrives. If your team cannot respond quickly during some hours, consider whether <a href="/guides/how-to-prepare-for-insurance-live-transfers">live transfers</a> or <a href="/guides/what-are-aged-insurance-leads">aged leads</a> fit your schedule better.</p>

<h2>Step 2: Plan your attempts</h2>
<p>A simple starting cadence for a fresh callback lead looks like this. Adjust it to your team and keep it consistent so you can measure it.</p>
<div class="tbl"><table>
<thead><tr><th>When</th><th>Action</th></tr></thead>
<tbody>
<tr><td>Day 1</td><td>First call as soon as possible, a second call later the same day at a different time</td></tr>
<tr><td>Day 2</td><td>Call morning and late afternoon; leave one short voicemail</td></tr>
<tr><td>Days 3 to 5</td><td>One call per day at varied times</td></tr>
<tr><td>Week 2</td><td>Two or three more attempts, then move the lead to a long-term follow-up list</td></tr>
</tbody></table></div>
<p>Text messages and emails can help, but only send them where you have the consent and permissions your outreach requires. Your agency is responsible for its own compliance with the TCPA, the National Do Not Call Registry and state rules.</p>

<h2>Step 3: Open the first call well</h2>
<ul>
<li><b>Introduce yourself and why you are calling.</b> Reference the request: what they asked about and roughly when.</li>
<li><b>Confirm they still want help.</b> A quick yes saves both of you time.</li>
<li><b>Ask before you pitch.</b> Find out what prompted the request, who is involved in the decision and what they already have.</li>
<li><b>Set the next step.</b> If now is not a good time, book a specific callback time rather than "later".</li>
</ul>

<h2>Step 4: Keep clean records</h2>
<p>Log every attempt and outcome in a CRM: no answer, voicemail, wrong number, not interested, appointment, application, placed policy. Clean records stop leads from being called too often or forgotten, and they give you the numbers you need to judge each source.</p>

<h2>Step 5: Measure by source</h2>
<p>For each lead source and lead type, track contact rate, appointment rate, placement rate and cost per placed policy. Our <a href="/tools/lead-cost-calculator">lead cost calculator</a> does the math, and the guide on <a href="/guides/how-to-calculate-insurance-lead-roi">lead ROI</a> explains each metric.</p>

<h2>Common mistakes</h2>
<ul>
<li>Calling once and marking the lead "dead".</li>
<li>Buying more leads than your team can work within a few days.</li>
<li>Judging a source on cost per lead instead of cost per placed policy.</li>
<li>Calling outside the hours and permissions your rules allow.</li>
</ul>
<p>CallNexAI delivers callback leads by CSV, PDF or CRM for <a href="/final-expense">final expense</a>, <a href="/medicare">Medicare</a>, <a href="/aca">ACA</a>, <a href="/mortgage-protection">mortgage protection</a> and <a href="/iul">IUL</a>. See <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'How many times should I call an insurance lead?', a: 'There is no single right number, but most leads are not reached on the first try. Plan several attempts across different days and times over about two weeks, then move unreached leads to a long-term follow-up list.' },
      { q: 'What should I say on the first call to a lead?', a: 'Introduce yourself, remind the person what they asked about and when, confirm they still want help, and ask questions before presenting anything. If the timing is bad, book a specific callback time.' },
      { q: 'Can I text insurance leads?', a: 'Only where you have the consent and permissions your outreach requires. Text and call rules come from the TCPA, the National Do Not Call Registry and state laws. Confirm requirements with your carriers and counsel.' },
      { q: 'How do I know if a lead source is working?', a: 'Track contact rate, appointment rate, placement rate and cost per placed policy for each source, using the same follow-up cadence for all of them so the comparison is fair.' },
    ],
    sources: [
      ['FTC: National Do Not Call Registry for businesses', 'https://www.ftc.gov/business-guidance/privacy-security/do-not-call'],
    ],
  },
  {
    slug: 'how-to-prepare-for-insurance-live-transfers',
    topic: 'Lead types',
    title: 'How to Prepare Your Agency for Insurance Live Transfers',
    short: 'Preparing for live transfers',
    description: 'What insurance live transfers are and how to set your agency up for them: transfer numbers, hours, concurrency, agent readiness, scripts and the metrics to watch.',
    reviewed: R,
    vertical: { href: '/medicare', label: 'Medicare live transfers' },
    question: 'What is an insurance live transfer?',
    answer: 'An insurance live transfer is a phone call where a prospect who has confirmed interest is connected to a licensed agent in real time, without a callback. To use live transfers well, an agency needs a reliable transfer number and backup, agreed hours and time zone, a concurrency limit it can staff, and agents ready to answer immediately.',
    sections: `
<h2>How a live transfer works</h2>
<ol>
<li>A prospect who asked about coverage speaks with a call-center representative.</li>
<li>The representative confirms basic interest and details, such as the product, state and age range your campaign covers.</li>
<li>The call is transferred to your licensed agent, ideally with a short warm introduction.</li>
<li>Your agent takes over the conversation and handles everything that requires a license.</li>
</ol>

<h2>Set-up checklist</h2>
<div class="tbl"><table>
<thead><tr><th>Item</th><th>Why it matters</th></tr></thead>
<tbody>
<tr><td>Primary transfer number</td><td>Where calls ring. It should reach a licensed agent, not a general voicemail.</td></tr>
<tr><td>Backup number</td><td>Used if the primary line is busy or down, so interested callers are not lost.</td></tr>
<tr><td>Hours and time zone</td><td>Business hours or custom hours that match when your agents are actually available.</td></tr>
<tr><td>Maximum concurrent calls</td><td>The number of transfers you can take at once. Set it to the number of agents who can answer, not the number on payroll.</td></tr>
<tr><td>Licensed states</td><td>Transfers should only come from states where the receiving agent is licensed and appointed.</td></tr>
<tr><td>CRM and call recording</td><td>So every transfer is logged, followed up and reviewed.</td></tr>
</tbody></table></div>

<h2>Agent readiness</h2>
<ul>
<li><b>Answer fast.</b> A caller who waits too long may hang up. Treat a ringing transfer line like a customer at the door.</li>
<li><b>Confirm and continue.</b> Greet the caller by name, confirm what they were told, and move into needs discovery.</li>
<li><b>Know your carriers.</b> Have quoting tools and carrier information open before the shift starts.</li>
<li><b>Plan for unready callers.</b> Some callers will want to talk later. Book a specific follow-up time.</li>
</ul>

<h2>Live transfers vs callback leads</h2>
<p>Live transfers save dialing time because the person is already on the line. Callback leads give you control over when you call. Teams that cannot staff phones during set hours usually do better with callback leads or aged leads. For final expense specifically, see <a href="/guides/final-expense-leads-vs-live-transfers">final expense leads vs live transfers</a>.</p>

<h2>Metrics to watch</h2>
<ul>
<li><b>Answer rate:</b> the share of transfers your agents actually pick up.</li>
<li><b>Presentation rate:</b> the share that turn into a full conversation.</li>
<li><b>Placement rate and cost per placed policy:</b> the numbers that decide whether a campaign pays off. Use the <a href="/tools/lead-cost-calculator">lead cost calculator</a>.</li>
</ul>
<p>CallNexAI offers live transfers for <a href="/medicare">Medicare</a>, <a href="/final-expense">final expense</a> and <a href="/aca">ACA</a>, and by custom quote for mortgage protection and IUL. See <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'What happens if my agent misses a live transfer?', a: 'The caller may be routed to your backup number if you set one. Missed transfers are lost opportunities, so set hours and a concurrency limit you can reliably staff.' },
      { q: 'How many concurrent transfers should I allow?', a: 'No more than the number of licensed agents who can answer at the same time during your transfer hours. Start conservatively and raise it once your answer rate is consistently high.' },
      { q: 'Can live transfers be limited to certain states?', a: 'Yes. Campaigns should be limited to states where your receiving agents are licensed and appointed.' },
      { q: 'Are live transfers the same as inbound calls?', a: 'They are similar in that the prospect is on the phone, but a live transfer is first screened by a representative and then handed to your agent, usually with a short warm introduction.' },
    ],
    sources: [],
  },
  {
    slug: 'exclusive-vs-shared-insurance-leads',
    topic: 'Lead types',
    title: 'Exclusive vs Shared Insurance Leads: How to Choose',
    short: 'Exclusive vs shared leads',
    description: 'The difference between exclusive and shared insurance leads, how they differ from previously sold vs never sold, and how to decide which fits your budget and team.',
    reviewed: R,
    vertical: { href: '/aged-leads', label: 'Aged leads' },
    question: 'What is the difference between exclusive and shared insurance leads?',
    answer: 'An exclusive insurance lead is delivered to one buyer, while a shared lead may be delivered to several buyers who all contact the same person. Exclusive leads usually cost more and face less competition; shared leads cost less but reward speed. Whether a lead was previously sold is a separate question about its history.',
    sections: `
<h2>Two separate questions</h2>
<p>Lead buyers often mix up two different things:</p>
<div class="tbl"><table>
<thead><tr><th>Question</th><th>Options</th><th>What it describes</th></tr></thead>
<tbody>
<tr><td>How is the lead distributed now?</td><td>Shared or exclusive</td><td>Whether you are the only buyer receiving it in this distribution</td></tr>
<tr><td>What is the lead's history?</td><td>Previously sold or never sold</td><td>Whether it was sold to anyone before this distribution</td></tr>
</tbody></table></div>
<p>An aged lead can be exclusive in its current distribution and still have been sold before. Always ask about both. CallNexAI shows exclusive only where an exclusive price exists, and shows previously sold or never sold only when that information has been confirmed.</p>

<h2>Shared leads</h2>
<ul>
<li><b>Lower cost per lead</b>, so a fixed budget buys more leads.</li>
<li><b>Competition:</b> other agents may call the same person, so speed and a good first impression matter.</li>
<li><b>Best for</b> teams with fast response and a strong follow-up process.</li>
</ul>

<h2>Exclusive leads</h2>
<ul>
<li><b>Higher cost per lead.</b></li>
<li><b>Less competition</b> for the person's attention, which can give you more time to build rapport.</li>
<li><b>Best for</b> agents who prefer fewer, deeper conversations, or who cannot always respond within minutes.</li>
</ul>

<h2>How to decide</h2>
<ol>
<li><b>Look at your response time.</b> If you reach most leads within minutes, shared leads can work. If not, exclusivity matters more.</li>
<li><b>Compare cost per placed policy, not cost per lead.</b> A cheaper shared lead that rarely places can cost more in the end. See <a href="/guides/how-to-calculate-insurance-lead-roi">how to calculate lead ROI</a>.</li>
<li><b>Test both with the same cadence.</b> Run a small batch of each, work them the same way, and compare.</li>
</ol>
<p>On the <a href="/aged-leads">aged leads page</a> you can choose shared or, where offered, exclusive leads by budget. For a full comparison of lead types, see <a href="/guides/how-to-compare-insurance-lead-types">how to compare insurance lead types</a> or view <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'Are exclusive leads worth the higher price?', a: 'Sometimes. It depends on your team. Compare exclusive and shared leads by cost per placed policy after working both with the same follow-up cadence.' },
      { q: 'Does exclusive mean the lead was never sold?', a: 'No. Exclusive describes the current distribution: one buyer. Never sold describes the lead\'s history. They are separate questions, so ask about both.' },
      { q: 'How many buyers receive a shared lead?', a: 'It varies by vendor and campaign. Ask your vendor how many buyers a shared lead may go to before you buy.' },
    ],
    sources: [],
  },
  {
    slug: 'how-to-calculate-insurance-lead-roi',
    topic: 'Working leads',
    title: 'How to Calculate Insurance Lead ROI and Cost per Policy',
    short: 'Insurance lead ROI',
    description: 'Formulas and a worked example for insurance lead ROI: contact rate, placement rate, cost per placed policy and return on spend, plus a free calculator for agents.',
    reviewed: R,
    vertical: { href: '/packages', label: 'Packages' },
    question: 'How do you calculate the ROI of insurance leads?',
    answer: 'To calculate insurance lead ROI, divide total spend on a lead source by the number of placed policies it produced to get cost per placed policy. Then compare the commission or revenue those policies earn with the spend: ROI equals revenue minus spend, divided by spend. Measure each source separately over the same period.',
    sections: `
<h2>The core formulas</h2>
<div class="tbl"><table>
<thead><tr><th>Metric</th><th>Formula</th></tr></thead>
<tbody>
<tr><td>Contact rate</td><td>Contacts reached ÷ leads bought</td></tr>
<tr><td>Placement rate</td><td>Placed policies ÷ leads bought</td></tr>
<tr><td>Close rate on contacts</td><td>Placed policies ÷ contacts reached</td></tr>
<tr><td>Cost per contact</td><td>Total spend ÷ contacts reached</td></tr>
<tr><td>Cost per placed policy</td><td>Total spend ÷ placed policies</td></tr>
<tr><td>ROI</td><td>(Revenue from placed policies − total spend) ÷ total spend</td></tr>
</tbody></table></div>

<h2>A worked example with sample numbers</h2>
<p>These numbers are made up to show the math. They are not typical results and not a forecast.</p>
<ul>
<li>You spend <b>$1,500</b> on 100 leads.</li>
<li>You reach 40 people: a <b>40% contact rate</b> and a cost per contact of $37.50.</li>
<li>8 of them become placed policies: an <b>8% placement rate</b> and a cost per placed policy of $187.50.</li>
<li>If those 8 policies earn $3,300 in first-year commission, ROI is ($3,300 − $1,500) ÷ $1,500 = <b>120%</b>.</li>
</ul>
<p>Try your own numbers in the <a href="/tools/lead-cost-calculator">lead cost calculator</a>.</p>

<h2>Why cost per lead misleads</h2>
<p>A lead that costs half as much is not a better deal if it places a quarter as often. Cost per placed policy combines price and quality into one number. That is why it is the fairest way to compare callback leads, <a href="/guides/how-to-prepare-for-insurance-live-transfers">live transfers</a>, <a href="/guides/what-are-aged-insurance-leads">aged leads</a> and <a href="/guides/exclusive-vs-shared-insurance-leads">exclusive or shared</a> options.</p>

<h2>Getting the inputs right</h2>
<ul>
<li><b>Count placed policies, not applications.</b> An application that is declined or never paid did not earn anything.</li>
<li><b>Use the same time window.</b> Give every source the same follow-up period before you judge it.</li>
<li><b>Include chargebacks.</b> If policies lapse early and commissions are charged back, subtract that from revenue.</li>
<li><b>Count your time.</b> Agent hours have a cost. A source that needs twice the dialing may cost more than its invoice shows.</li>
</ul>

<h2>What a good number looks like</h2>
<p>It depends on your products, commission levels, carriers and team. Instead of chasing an industry benchmark, set a maximum cost per placed policy that still leaves you profitable after commissions, chargebacks and agent time, and scale only the sources that stay under it.</p>
<p>See CallNexAI <a href="/packages">packages</a> for leads, live transfers and pre-closed applications, or learn <a href="/guides/how-to-work-insurance-leads">how to work leads</a> to improve your contact rate.</p>`,
    faq: [
      { q: 'What is cost per placed policy?', a: 'Total spend on a lead source divided by the number of issued, paid policies it produced. It is the best single number for comparing lead sources.' },
      { q: 'What is a good contact rate for insurance leads?', a: 'It varies widely by lead type, lead age, product and follow-up process. Track your own contact rate by source and use it to compare sources rather than relying on a general benchmark.' },
      { q: 'Should I include chargebacks when calculating ROI?', a: 'Yes. If commissions are charged back because policies lapse, subtract them from revenue, otherwise the ROI will look better than it really is.' },
    ],
    sources: [],
  },
  {
    slug: 'medicare-advantage-vs-medigap-for-agents',
    topic: 'Medicare',
    title: 'Medicare Advantage vs Medigap: A Comparison for Agents',
    short: 'Medicare Advantage vs Medigap',
    description: 'How Medicare Advantage and Medigap differ: how each works with Original Medicare, networks, costs, drug coverage, enrollment timing and underwriting, explained for licensed agents.',
    reviewed: R,
    vertical: { href: '/medicare', label: 'Medicare leads and live transfers' },
    question: 'What is the difference between Medicare Advantage and Medigap?',
    answer: 'Medicare Advantage (Part C) is a private plan that replaces Original Medicare for Part A and Part B coverage, often with networks and drug coverage included. Medigap is a supplemental policy that works alongside Original Medicare to help pay costs like deductibles and coinsurance. A person cannot use Medigap with a Medicare Advantage plan.',
    sections: `
<h2>Side-by-side comparison</h2>
<div class="tbl"><table>
<thead><tr><th></th><th>Medicare Advantage (Part C)</th><th>Medigap (Medicare Supplement)</th></tr></thead>
<tbody>
<tr><td>How it works</td><td>Replaces Original Medicare as the way Part A and B benefits are delivered</td><td>Works with Original Medicare and helps pay out-of-pocket costs</td></tr>
<tr><td>Providers</td><td>Usually a network (HMO, PPO and other plan types)</td><td>Any provider in the US that accepts Medicare</td></tr>
<tr><td>Drug coverage</td><td>Often included</td><td>Not included; a separate Part D plan is needed</td></tr>
<tr><td>Out-of-pocket limit</td><td>Plans have a yearly out-of-pocket maximum for Part A and B services</td><td>Depends on the plan; some plans leave few or no costs</td></tr>
<tr><td>Main enrollment times</td><td>Initial Enrollment Period, Annual Election Period, MA Open Enrollment and SEPs</td><td>Medigap Open Enrollment Period, with guaranteed-issue rights in some situations</td></tr>
<tr><td>Medical underwriting</td><td>Generally not used for enrollment</td><td>Often used outside Medigap open enrollment, depending on the state</td></tr>
</tbody></table></div>

<h2>How Medicare Advantage works</h2>
<p>Medicare Advantage plans are offered by private companies approved by Medicare. They cover everything Original Medicare covers, except hospice, which Original Medicare still covers, and many plans add drug coverage and extra benefits. Plans usually use provider networks and have their own costs, rules and service areas, which change every year.</p>

<h2>How Medigap works</h2>
<p>Medigap policies are sold by private insurers and help pay costs Original Medicare leaves, such as deductibles, coinsurance and copayments. Plans are standardized and identified by letters in most states, so the same letter offers the same basic benefits from different insurers. Premiums vary by insurer and location. A Medigap policy does not include drug coverage.</p>

<h2>Enrollment timing</h2>
<p>Timing is often the deciding factor. Changes to Medicare Advantage generally happen during the <a href="/guides/medicare-enrollment-periods-explained">enrollment periods</a> Medicare defines. The best time to buy Medigap is usually the six-month Medigap Open Enrollment Period, when insurers generally cannot use medical underwriting. After that, applications may be underwritten in many states.</p>

<h2>Questions agents commonly explore with clients</h2>
<ul>
<li>Which doctors and hospitals do they want to keep, and are those in a plan's network?</li>
<li>Which prescriptions do they take, and how are they covered?</li>
<li>How do they feel about predictable premiums versus costs when they use care?</li>
<li>Do they travel or live in more than one state during the year?</li>
<li>Are they within their Medigap open enrollment, or would underwriting apply?</li>
</ul>
<p>Always follow CMS marketing rules and your carriers' requirements when discussing plans. CallNexAI connects licensed agents with people who asked to talk about Medicare; see our <a href="/medicare">Medicare page</a> and <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'Can someone have both Medicare Advantage and Medigap?', a: 'No. Medigap only works with Original Medicare. It is illegal for anyone to sell a Medigap policy to someone they know is enrolled in a Medicare Advantage plan, unless the person is switching back to Original Medicare.' },
      { q: 'Does Medigap include prescription drug coverage?', a: 'No. People with Original Medicare and Medigap need a separate Medicare Part D plan for drug coverage.' },
      { q: 'When is the best time to buy a Medigap policy?', a: 'Usually during the six-month Medigap Open Enrollment Period, which starts the first month a person has Part B and is 65 or older. During this window insurers generally cannot refuse coverage or charge more because of health conditions.' },
      { q: 'Where can I check official Medicare rules?', a: 'Medicare.gov and CMS publish the official rules. Confirm details there and with your carriers before advising clients.' },
    ],
    sources: [
      ['Medicare.gov: Your coverage options', 'https://www.medicare.gov/basics/get-started-with-medicare/get-more-coverage/your-coverage-options'],
      ['Medicare.gov: When can I buy Medigap?', 'https://www.medicare.gov/health-drug-plans/medigap/basics/when-can-i-buy-medigap'],
    ],
  },
  {
    slug: 'final-expense-insurance-explained-for-agents',
    topic: 'Final expense',
    title: 'Final Expense Insurance Explained: A Primer for Agents',
    short: 'Final expense insurance explained',
    description: 'What final expense insurance is, who it is for, simplified issue vs guaranteed issue, graded and level benefits, and how final expense prospects usually come in.',
    reviewed: R,
    vertical: { href: '/final-expense', label: 'Final expense leads and live transfers' },
    question: 'What is final expense insurance?',
    answer: 'Final expense insurance is a small whole life policy, often with a face amount in the low thousands to tens of thousands of dollars, meant to cover funeral costs, medical bills and other end-of-life expenses. It is usually sold to older adults, often with simplified health questions instead of a medical exam.',
    sections: `
<h2>Who buys final expense coverage</h2>
<p>Final expense prospects are typically older adults who want to make sure their family is not left with funeral costs or small debts. Many are on fixed incomes and want a predictable premium. Some have health conditions that make fully underwritten life insurance hard to get, which is why simplified and guaranteed issue products matter in this market.</p>

<h2>Common policy types</h2>
<div class="tbl"><table>
<thead><tr><th>Type</th><th>How underwriting works</th><th>Typical benefit structure</th></tr></thead>
<tbody>
<tr><td>Simplified issue, level benefit</td><td>A short health questionnaire, no medical exam</td><td>Full death benefit from day one if approved</td></tr>
<tr><td>Simplified issue, graded or modified</td><td>Health questions; some conditions lead to a graded offer</td><td>Reduced benefit for non-accidental death in the first years, then full benefit</td></tr>
<tr><td>Guaranteed issue</td><td>No health questions within the eligible age range</td><td>Usually a waiting period, often with a return of premium if death occurs early</td></tr>
</tbody></table></div>
<p>Product details, ages and waiting periods vary by carrier and state. Check each carrier's materials.</p>

<h2>What a typical sale looks like</h2>
<ol>
<li>The prospect asked for information or was connected through a <a href="/guides/final-expense-leads-vs-live-transfers">lead or live transfer</a>.</li>
<li>The agent reviews needs: who the beneficiary is, what the policy should cover and what premium fits the budget.</li>
<li>The agent asks the carrier's health questions to see which product the person qualifies for.</li>
<li>The application is completed, often by phone with a voice signature or e-signature where the carrier allows it.</li>
<li>The first premium is drafted on a date the client chooses, often tied to when income arrives.</li>
</ol>

<h2>Retention matters</h2>
<p>Policies that lapse early can lead to commission chargebacks. Matching the premium to what the client can actually afford, choosing a sensible draft date, and confirming the client understands the coverage all help policies stay in force.</p>

<h2>Where CallNexAI fits</h2>
<p>CallNexAI provides final expense callback leads, live transfers and pre-closed applications for the carriers you write with. Your licensed agents remain responsible for the sale. Learn more on our <a href="/final-expense">final expense page</a> or compare <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'Is final expense insurance the same as burial insurance?', a: 'The terms are often used for the same kind of product: a small whole life policy meant to cover funeral and end-of-life costs. Naming varies by carrier and marketing.' },
      { q: 'What is a graded death benefit?', a: 'A graded benefit pays a reduced amount if the insured dies of natural causes during the first years of the policy, then the full benefit after that period. Accidental death is often covered in full from the start. Details vary by carrier.' },
      { q: 'Does final expense insurance require a medical exam?', a: 'Usually not. Most final expense products use a short health questionnaire or no health questions at all, depending on the product type.' },
    ],
    sources: [],
  },
  {
    slug: 'mortgage-protection-insurance-explained-for-agents',
    topic: 'Mortgage protection',
    title: 'Mortgage Protection Insurance Explained for Agents',
    short: 'Mortgage protection explained',
    description: 'What mortgage protection insurance is, how it differs from private mortgage insurance, the products agents typically use, and how mortgage protection prospects come in.',
    reviewed: R,
    vertical: { href: '/mortgage-protection', label: 'Mortgage protection leads' },
    question: 'What is mortgage protection insurance?',
    answer: 'Mortgage protection insurance is life insurance, and sometimes disability or critical illness coverage, sold to homeowners so their family can keep paying the mortgage if they die or cannot work. It is different from private mortgage insurance (PMI), which protects the lender, not the homeowner, when a down payment is small.',
    sections: `
<h2>Mortgage protection vs PMI</h2>
<div class="tbl"><table>
<thead><tr><th></th><th>Mortgage protection</th><th>Private mortgage insurance (PMI)</th></tr></thead>
<tbody>
<tr><td>Who it protects</td><td>The homeowner's family</td><td>The lender</td></tr>
<tr><td>Who chooses it</td><td>The homeowner, voluntarily</td><td>Usually required by the lender on some loans</td></tr>
<tr><td>What it pays</td><td>A benefit to the beneficiary, who can use it for the mortgage or anything else</td><td>The lender's loss if the borrower defaults</td></tr>
</tbody></table></div>
<p>Homeowners often confuse the two, so a clear explanation early in the conversation builds trust.</p>

<h2>Products agents commonly use</h2>
<ul>
<li><b>Term life</b> with a term that matches the remaining mortgage, often the simplest option.</li>
<li><b>Decreasing term</b>, where the benefit falls over time roughly in line with the loan balance.</li>
<li><b>Riders</b> such as disability income, critical illness or return of premium, where carriers offer them.</li>
<li><b>Permanent life</b> for clients who also want lifelong coverage.</li>
</ul>
<p>The right product depends on the client's age, health, budget and goals, and on what your carriers offer in their state.</p>

<h2>Where mortgage protection prospects come from</h2>
<p>New homeowners and people who recently refinanced are often thinking about how their family would handle the payment. Prospects typically respond to an offer for information and are then contacted by a licensed agent. Because these prospects have a specific trigger, a quick, relevant first call and a simple explanation of options matter. See <a href="/guides/how-to-work-insurance-leads">how to work insurance leads</a>.</p>

<h2>Common conversation points</h2>
<ul>
<li>How much of the mortgage would the family want covered, and for how long?</li>
<li>Is there existing life insurance through work, and would it follow them if they changed jobs?</li>
<li>Would income protection matter as much as a death benefit?</li>
<li>What monthly premium fits comfortably alongside the new mortgage payment?</li>
</ul>
<p>CallNexAI provides mortgage protection leads, with live transfers by custom quote. Learn more on our <a href="/mortgage-protection">mortgage protection page</a> or see <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'Is mortgage protection insurance the same as PMI?', a: 'No. Private mortgage insurance protects the lender and is often required on loans with small down payments. Mortgage protection is voluntary coverage that protects the homeowner\'s family.' },
      { q: 'Does mortgage protection pay the lender directly?', a: 'Usually not. Most mortgage protection sold by agents is life insurance that pays the named beneficiary, who can use the money for the mortgage or other needs. Check each product\'s terms.' },
      { q: 'What type of policy is used for mortgage protection?', a: 'Often term life matched to the mortgage length, sometimes decreasing term, permanent life or riders for disability and critical illness, depending on the carrier and the client\'s needs.' },
    ],
    sources: [],
  },
  {
    slug: 'iul-basics-for-agents',
    topic: 'IUL',
    title: 'IUL Basics for Agents: Indexed Universal Life Explained',
    short: 'IUL basics',
    description: 'How indexed universal life (IUL) works: cash value, index crediting, caps and participation rates, floors, costs, illustrations and suitability, explained for licensed life agents.',
    reviewed: R,
    vertical: { href: '/iul', label: 'IUL leads' },
    question: 'What is indexed universal life insurance?',
    answer: 'Indexed universal life (IUL) is permanent life insurance with flexible premiums and a cash value that earns interest based partly on the performance of a market index, such as the S&P 500, subject to caps, participation rates and a floor. The money is not invested directly in the market, and policy charges reduce cash value.',
    sections: `
<h2>How IUL works</h2>
<ul>
<li><b>Death benefit:</b> permanent coverage as long as the policy has enough value to pay its charges.</li>
<li><b>Flexible premiums:</b> within limits, the owner can change how much and when they pay.</li>
<li><b>Cash value:</b> premiums minus charges build cash value, which is credited with interest.</li>
<li><b>Index crediting:</b> interest is calculated from the change in a market index over a crediting period, not from direct market investment.</li>
</ul>

<h2>Key crediting terms</h2>
<div class="tbl"><table>
<thead><tr><th>Term</th><th>Meaning</th></tr></thead>
<tbody>
<tr><td>Cap rate</td><td>The maximum interest rate credited in a period, even if the index rises more</td></tr>
<tr><td>Participation rate</td><td>The share of the index change used to calculate interest</td></tr>
<tr><td>Floor</td><td>The minimum credited rate, often 0%, so index losses are not credited as negative interest</td></tr>
<tr><td>Spread or margin</td><td>A percentage subtracted from the index change before crediting, on some strategies</td></tr>
</tbody></table></div>
<p>Insurers can change caps and participation rates over time within the policy's guarantees.</p>

<h2>Costs and risks to explain</h2>
<p>A floor protects credited interest, not the cash value itself. Cost of insurance, administrative fees and rider charges are deducted regardless of index performance, so cash value can fall in years with low credits. If cash value cannot cover charges, the policy can lapse unless more premium is paid. Policy loans and withdrawals reduce cash value and the death benefit.</p>

<h2>Illustrations</h2>
<p>IUL sales usually include an illustration showing how the policy might perform under assumed rates. Illustrations are hypothetical, not guarantees. Industry rules, including the NAIC's actuarial guideline on IUL illustrations as adopted by states, limit the rates that can be illustrated. Show clients the guaranteed values as well as the illustrated ones.</p>

<h2>Suitability</h2>
<p>IUL tends to suit clients who need permanent coverage, can fund the policy consistently, and understand the trade-offs. It is a long-term product. Follow your carriers' suitability requirements and your state's rules, and avoid describing IUL as an investment or promising returns.</p>
<p>CallNexAI provides IUL leads, with live transfers by custom quote. See our <a href="/iul">IUL page</a> or <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'Is IUL money invested in the stock market?', a: 'No. IUL cash value is credited with interest based partly on the change in a market index, but the money is not invested directly in the index or the stock market.' },
      { q: 'Can an IUL policy lose value?', a: 'Yes. A floor prevents negative index credits, but policy charges are still deducted, so cash value can decrease, especially in years with low credits or if premiums are reduced.' },
      { q: 'Are IUL illustrations guaranteed?', a: 'No. Illustrations show hypothetical results based on assumed rates. Clients should review the guaranteed values alongside the illustrated values.' },
    ],
    sources: [],
  },
  {
    slug: 'aca-leads-and-enrollment-windows',
    topic: 'ACA',
    title: 'ACA Leads and Enrollment Windows: What Agents Should Know',
    short: 'ACA enrollment windows',
    description: 'How ACA Open Enrollment and Special Enrollment Periods shape demand for ACA health insurance leads, what qualifying life events are, and how agents can plan the year.',
    reviewed: R,
    vertical: { href: '/aca', label: 'ACA leads and live transfers' },
    question: 'When can people enroll in ACA marketplace health insurance?',
    answer: 'People can enroll in ACA marketplace health insurance during the annual Open Enrollment Period, which usually runs from November 1 into the winter, or during a Special Enrollment Period after a qualifying life event such as losing coverage, moving, marriage or having a baby. Exact deadlines are set each year and can differ by state.',
    sections: `
<h2>Open Enrollment</h2>
<p>Open Enrollment is the yearly window when anyone eligible can buy or change a marketplace plan for the next year. It traditionally starts on November 1. The end date, and the deadline for coverage starting January 1, are set by federal rules for HealthCare.gov states, and states that run their own marketplaces can set different dates. These dates have changed in recent years, so check HealthCare.gov or your state's marketplace before each season.</p>

<h2>Special Enrollment Periods</h2>
<p>Outside Open Enrollment, people generally need a qualifying life event to enroll or change plans. Common examples include:</p>
<ul>
<li>Losing other health coverage, such as job-based coverage or Medicaid</li>
<li>Moving to a new area with different plan options</li>
<li>Getting married, having a baby or adopting a child</li>
<li>Certain changes in income or household size</li>
</ul>
<p>Each SEP has its own time limit, often 60 days from the event, and some require documentation. Eligibility rules are set by the marketplace.</p>

<h2>What this means for ACA lead demand</h2>
<div class="tbl"><table>
<thead><tr><th>Time of year</th><th>What to expect</th></tr></thead>
<tbody>
<tr><td>Open Enrollment</td><td>Peak demand. Plan agent hours and live transfer capacity ahead of November.</td></tr>
<tr><td>Rest of the year</td><td>Lower, steadier demand driven by people with qualifying life events.</td></tr>
</tbody></table></div>

<h2>Working ACA prospects</h2>
<ul>
<li><b>Be ready to quote quickly.</b> Prospects often compare options in one sitting.</li>
<li><b>Confirm eligibility early.</b> Outside Open Enrollment, check for a qualifying event before spending time on plan details.</li>
<li><b>Explain subsidies carefully.</b> Premium tax credit rules depend on income, household and current law, which has changed recently. Use marketplace tools for estimates.</li>
<li><b>Follow marketplace and carrier rules.</b> Agents and brokers working with HealthCare.gov must meet CMS registration and conduct requirements.</li>
</ul>
<p>CallNexAI provides ACA leads and live transfers for licensed agents. See our <a href="/aca">ACA page</a>, compare <a href="/guides/how-to-compare-insurance-lead-types">lead types</a>, or view <a href="/packages">packages</a>.</p>`,
    faq: [
      { q: 'When does ACA Open Enrollment start?', a: 'Open Enrollment traditionally starts on November 1. End dates and the deadline for January 1 coverage are set each year and can differ for state-run marketplaces, so check HealthCare.gov or the state marketplace.' },
      { q: 'What is a qualifying life event?', a: 'A change such as losing health coverage, moving, getting married, having a baby or certain income changes that can make someone eligible for a Special Enrollment Period outside Open Enrollment.' },
      { q: 'How long does a Special Enrollment Period last?', a: 'Often 60 days from the qualifying event, but it depends on the event and the marketplace\'s rules. Some events require documents to confirm eligibility.' },
    ],
    sources: [
      ['HealthCare.gov: Special Enrollment Period', 'https://www.healthcare.gov/coverage-outside-open-enrollment/special-enrollment-period/'],
      ['HealthCare.gov: Dates and deadlines', 'https://www.healthcare.gov/quick-guide/dates-and-deadlines/'],
    ],
  },
];
