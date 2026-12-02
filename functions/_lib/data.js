/*
 * CallNexAI - business data (ported 1:1 from the PHP site: config.php catalog, forms.php, aged.php).
 *
 *  CATALOG      package names, quantities and prices (whole USD). The ONLY source of truth for package prices:
 *               the server re-prices every order from here. Browser prices are never trusted.
 *  FORMS / MAP  checkout questions per product type (callback / transfer / preclosed).
 *  STATES       licensed-state list.
 *  AGED_DEFAULT aged-lead default prices + inventory. Admin overrides are stored in KV key "aged".
 *
 * No secrets live here. Secrets (RESEND_API_KEY, ADMIN_KEY, STRIPE_*) are Cloudflare secrets / .dev.vars.
 */

export const SITE_URL = 'https://callnexai.com';
export const FROM_EMAIL = 'info@callnexai.com';
export const TEAM_EMAILS = ['shaheerkhalid526@gmail.com', 'rohail331@gmail.com', 'info@callnexai.com'];
export const CURRENCY = 'usd';

const tiers = (a, b, c) => ({
  starter: { name: 'Starter', qty: a[0], total: a[1] },
  pro: { name: 'Professional', qty: b[0], total: b[1] },
  elite: { name: 'Elite', qty: c[0], total: c[1] },
});

export const CATALOG = {
  'fe-leads': { name: 'Final Expense Leads', unit: 'lead', label: 'leads', tiers: tiers([50, 800], [100, 1400], [250, 3000]) },
  'fe-lt': { name: 'Final Expense Live Transfers', unit: 'transfer', label: 'transfers', tiers: tiers([10, 450], [25, 1000], [50, 1800]) },
  'fe-pre': { name: 'Final Expense Pre-Closed Applications', unit: 'approved app', label: 'approved apps', tiers: tiers([5, 1100], [10, 2000], [20, 3600]) },
  'ma-leads': { name: 'Medicare Advantage Leads', unit: 'lead', label: 'leads', tiers: tiers([50, 1100], [100, 1900], [250, 4000]) },
  'ma-lt': { name: 'Medicare Advantage Live Transfers', unit: 'transfer', label: 'transfers', tiers: tiers([10, 650], [25, 1450], [50, 2600]) },
  'aca-leads': { name: 'ACA Leads', unit: 'lead', label: 'leads', tiers: tiers([50, 700], [100, 1200], [250, 2500]) },
  'aca-lt': { name: 'ACA Live Transfers', unit: 'transfer', label: 'transfers', tiers: tiers([10, 400], [25, 900], [50, 1600]) },
  'mp-leads': { name: 'Mortgage Protection Leads', unit: 'lead', label: 'leads', tiers: tiers([50, 1750], [100, 3100], [250, 6750]) },
  'mp-lt': { name: 'Mortgage Protection Live Transfers', unit: 'transfer', label: 'transfers', quote: true },
  'iul-leads': { name: 'IUL Leads', unit: 'lead', label: 'leads', tiers: tiers([50, 3250], [100, 5800], [250, 12500]) },
  'iul-lt': { name: 'IUL Live Transfers', unit: 'transfer', label: 'transfers', quote: true },
};

export const MAP = {
  'fe-leads': 'callback', 'ma-leads': 'callback', 'aca-leads': 'callback', 'mp-leads': 'callback', 'iul-leads': 'callback',
  'fe-lt': 'transfer', 'ma-lt': 'transfer', 'aca-lt': 'transfer', 'mp-lt': 'transfer', 'iul-lt': 'transfer',
  'fe-pre': 'preclosed',
  aged: 'callback', // every aged-lead plan uses the callback-lead questions
};

export const FORMS = {
  callback: {
    title: 'Callback leads',
    campaign: 'Callback Leads',
    fields: [
      { key: 'mention_agency', label: 'Agency Name to Mention to Prospects', type: 'text', required: true, enabled: true,
        help: 'What agency name should prospects hear when receiving a callback?', max: 120 },
      { key: 'delivery', label: 'Delivery Format', type: 'radio', required: true, enabled: true,
        help: 'How would you like to receive your leads?',
        options: [
          { v: 'csv', l: 'CSV File', d: 'Receive leads in CSV format.' },
          { v: 'pdf', l: 'PDF File', d: 'Receive leads in PDF format.' },
          { v: 'crm', l: 'Our CRM', d: 'Receive leads through our CRM platform.' },
        ] },
    ],
  },
  transfer: {
    title: 'Live transfers',
    campaign: 'Live Transfers',
    fields: [
      { key: 'primary_phone', label: 'Primary Transfer Phone Number', type: 'phone', required: true, enabled: true,
        help: 'Enter the phone number where you want qualified live calls transferred.' },
      { key: 'backup_phone', label: 'Backup Transfer Phone Number', type: 'phone', required: false, enabled: true,
        help: 'Optional. Used if your primary line is busy or unavailable.' },
      { key: 'hours', label: 'Preferred Transfer Hours', type: 'radio', required: false, enabled: true, default: 'none',
        options: [{ v: 'business', l: 'Business Hours' }, { v: 'custom', l: 'Custom Hours' }, { v: 'none', l: 'No Preference' }] },
      { key: 'custom_start', label: 'Start Time', type: 'time', required: true, enabled: true, show_if: { key: 'hours', eq: 'custom' } },
      { key: 'custom_end', label: 'End Time', type: 'time', required: true, enabled: true, show_if: { key: 'hours', eq: 'custom' } },
      { key: 'custom_days', label: 'Preferred Days', type: 'multiselect', required: true, enabled: true, show_if: { key: 'hours', eq: 'custom' },
        options: [
          { v: 'mon', l: 'Monday' }, { v: 'tue', l: 'Tuesday' }, { v: 'wed', l: 'Wednesday' }, { v: 'thu', l: 'Thursday' },
          { v: 'fri', l: 'Friday' }, { v: 'sat', l: 'Saturday' }, { v: 'sun', l: 'Sunday' },
        ] },
      { key: 'timezone', label: 'Time Zone', type: 'select', required: false, enabled: true,
        options: [
          { v: 'eastern', l: 'Eastern' }, { v: 'central', l: 'Central' }, { v: 'mountain', l: 'Mountain' },
          { v: 'pacific', l: 'Pacific' }, { v: 'alaska', l: 'Alaska' }, { v: 'hawaii', l: 'Hawaii' }, { v: 'other', l: 'Other' },
        ] },
      { key: 'max_calls', label: 'Maximum Concurrent Calls', type: 'number', required: false, enabled: true, min: 1, max: 500,
        help: 'Optional. How many calls can your team take at the same time?' },
    ],
  },
  preclosed: {
    title: 'Pre-closed applications',
    campaign: 'Pre-Closed Applications',
    fields: [
      { key: 'carriers', label: 'Preferred Carriers', type: 'multiselect', required: true, enabled: true,
        help: 'Select every carrier you can write business with. At least one is required.',
        options: [
          { v: 'mutual_of_omaha', l: 'Mutual of Omaha' }, { v: 'foresters', l: 'Foresters Financial' }, { v: 'aetna', l: 'Aetna' },
          { v: 'transamerica', l: 'Transamerica' }, { v: 'royal_neighbors', l: 'Royal Neighbors' }, { v: 'other', l: 'Other' },
        ] },
      { key: 'other_carrier', label: 'Other Carrier Name', type: 'text', required: true, enabled: true, max: 120,
        show_if: { key: 'carriers', has: 'other' } },
    ],
  },
};

export const STATES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
  DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan',
  MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire',
  NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma',
  OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas',
  UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};

/*
 * Aged leads defaults.
 *  - Leads = ceil(budget / price), total = leads x price (never below the budget).
 *  - shared / exclusive have separate prices. exclusive price null = exclusive NOT offered.
 *  - stock: null = not tracked (always available); a number = leads you really have.
 *  - sold_before: '' (not stated) | 'previously_sold' | 'never_sold'. Shown only when set.
 *  - Nothing here claims consent, exclusivity or quality. Only set what is really true.
 */
export const AGE_LABELS = { '7-30': '7-30 days', '31-60': '31-60 days', '61-90': '61-90 days', '90+': '90+ days' };

function ages(price, excl = []) {
  const out = {};
  Object.entries(AGE_LABELS).forEach(([id, label], i) => {
    out[id] = {
      label, enabled: true,
      shared: { price: price[i], stock: null },
      exclusive: { price: excl[i] ?? null, stock: null },
      sold_before: '', generated: '', source: '', states: '',
    };
  });
  return out;
}

export const AGED_DEFAULT = {
  min_order: 200,
  budgets: [200, 500, 750, 1000],
  services: {
    fe: { name: 'Final Expense', short: 'FE', enabled: true,
      desc: 'Aged final expense leads for agents selling burial and end-of-life coverage.', ages: ages([8, 6, 4, 3]) },
    ma: { name: 'Medicare', short: 'Medicare', enabled: true,
      desc: 'Aged Medicare leads for agents helping people compare plans.', ages: ages([8, 6, 4, 3]) },
    mp: { name: 'Mortgage Protection', short: 'MP', enabled: true,
      desc: 'Aged mortgage protection leads for agents working with homeowners.', ages: ages([10, 8, 6, 4]) },
    aca: { name: 'ACA', short: 'ACA', enabled: true,
      desc: 'Aged ACA health insurance leads for marketplace agents.', ages: ages([6, 4, 3, 2]) },
    iul: { name: 'IUL', short: 'IUL', enabled: true,
      desc: 'Aged indexed universal life leads for agents focused on cash-value life insurance.', ages: ages([10, 8, 6, 4]) },
  },
};
