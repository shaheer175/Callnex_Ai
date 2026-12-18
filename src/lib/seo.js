/*
 * Single source of truth for entity data (GEO / AEO): name, URL, logo, email, area served, social profiles.
 * /llms.txt is generated from it; keep public/assets/js/social.js in sync.
 * Add LinkedIn / WhatsApp to SAME_AS once the owner supplies the links.
 */
export const SITE = 'https://callnexai.com';

/*
 * Meta (Facebook/Instagram) Pixel ID from Events Manager. Leave empty to keep the Pixel off.
 * When set, every page sends PageView and the contact form / chat send a Lead event.
 */
export const META_PIXEL_ID = '1209701228265529';

export const SAME_AS = [
  'https://www.instagram.com/callnex_ai',
  'https://www.facebook.com/share/1JSLQNkZBr/',
];

export const ORG = {
  name: 'CallNexAI',
  url: SITE,
  email: 'info@callnexai.com',
  logo: `${SITE}/assets/img/logo.png`,
  slogan: 'Smarter Connections. Better Opportunities.',
  description:
    'CallNexAI is a US lead-generation and call-center partner for licensed insurance agents and agencies, providing leads, live transfers, pre-closed final expense applications and aged leads for Final Expense, Medicare, ACA, Mortgage Protection and IUL. CallNexAI is not an insurance carrier or agency.',
};

export const AUTHOR = { '@type': 'Organization', name: 'CallNexAI Editorial Team', url: `${SITE}/about` };

export function orgJsonLd() {
  return {
    '@type': 'Organization',
    '@id': `${SITE}/#organization`,
    name: ORG.name,
    alternateName: ['CallNex AI', 'Callnex'],
    url: ORG.url,
    logo: { '@type': 'ImageObject', url: ORG.logo },
    email: ORG.email,
    slogan: ORG.slogan,
    description: ORG.description,
    areaServed: { '@type': 'Country', name: 'United States' },
    knowsAbout: ['Final expense insurance leads', 'Burial insurance leads', 'Medicare leads', 'Medicare Advantage leads', 'Medicare Supplement leads',
      'ACA health insurance leads', 'Mortgage protection leads', 'Indexed universal life (IUL) leads', 'Life insurance leads',
      'Insurance live transfers', 'Final expense live transfers', 'Medicare live transfers', 'ACA live transfers', 'Aged insurance leads',
      'Pre-closed final expense applications'],
    contactPoint: [{ '@type': 'ContactPoint', contactType: 'sales', email: ORG.email, areaServed: 'US', availableLanguage: ['English'] }],
    sameAs: SAME_AS,
  };
}

export function websiteJsonLd() {
  return {
    '@type': 'WebSite',
    '@id': `${SITE}/#website`,
    url: `${SITE}/`,
    name: ORG.name,
    inLanguage: 'en-US',
    publisher: { '@id': `${SITE}/#organization` },
  };
}

export function webPageJsonLd({ url, name, description, type, dateModified }) {
  const page = {
    '@type': type === 'Article' ? 'WebPage' : (type || 'WebPage'),
    '@id': `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: 'en-US',
    isPartOf: { '@id': `${SITE}/#website` },
    about: { '@id': `${SITE}/#organization` },
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.answer-box'] },
  };
  if (dateModified) page.dateModified = dateModified;
  return page;
}

/* Service node for a vertical / product page. No prices here: prices live only on /packages and /aged-leads. */
export function serviceJsonLd({ url, name, serviceType, description }) {
  return {
    '@type': 'Service',
    '@id': `${url}#service`,
    name,
    serviceType,
    description,
    url,
    provider: { '@id': `${SITE}/#organization` },
    areaServed: { '@type': 'Country', name: 'United States' },
    audience: { '@type': 'BusinessAudience', audienceType: 'Licensed insurance agents and agencies' },
  };
}
