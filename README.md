# CallNexAI website (v11: Astro + Cloudflare Pages)

Static Astro site + Cloudflare Pages Functions backend for **callnexai.com**.
Rebuilt from the v10 static HTML + PHP site: same design (dark emerald, Three.js 3D scenes, mobile-first), same prices, same checkout, PHP logic ported to `functions/`.

Deployment steps (Cloudflare, domain, Stripe, email): see **[README-CLOUDFLARE.md](README-CLOUDFLARE.md)**.

## Quick start

```bash
npm install
npm run build                 # static site -> dist/
cp .dev.vars.example .dev.vars   # local secrets (gitignored), set ADMIN_KEY
npx wrangler pages dev dist --kv STORE      # http://localhost:8788  (pages + /api + /admin)
npm test                      # build + 173 unit / integration / SEO tests (Vitest)
node scripts/check-pages.mjs  # browser checks against the running preview (needs Playwright installed)
```

## Layout

| Path | What |
|---|---|
| `src/layouts/Layout.astro` | `<head>`: SEO meta, canonical, OG/Twitter, JSON-LD `@graph`, fonts, CSS, scripts (3D scene lazy-loaded) |
| `src/layouts/ContentPage.astro` | Shell for new content pages (guides, about, 404) with the shared nav/footer/chat |
| `src/pages/*.astro` | `/`, `/medicare`, `/final-expense`, `/aca`, `/mortgage-protection`, `/iul`, `/packages`, `/aged-leads`, `/checkout`, `/about`, `/faq`, `/glossary`, `/tools/lead-cost-calculator`, `/guides`, `/guides/[slug]`, 404 |
| `src/fragments/<page>.html` / `.json` | Page bodies (raw HTML from v10, now the source of truth) and per-page meta + JSON-LD (FAQPage, BreadcrumbList) |
| `src/fragments/_top.html`, `_bottom.html` | Shared chrome (nav, footer, thank-you overlay, Nexa chat) used by new pages |
| `src/content/guides.js`, `guides-more.js`, `guides-batch2.js` | Guide content (19 guides, grouped by `topic`), FAQ (same data feeds the visible FAQ and FAQPage JSON-LD), last-reviewed dates |
| `src/content/glossary.js`, `faq.js` | `/glossary` terms (DefinedTermSet JSON-LD) and the `/faq` hub |
| `src/pages/tools/lead-cost-calculator.astro` | Free lead cost / ROI calculator (runs in the browser) |
| `src/pages/llms.txt.js`, `llms-full.txt.js` | `/llms.txt` and `/llms-full.txt`, generated from the guides, FAQ and glossary at build time |
| `src/lib/lastmod.js` | Real sitemap `lastmod` dates (bump a page's date when you change its content) |
| `src/lib/seo.js` | Organization / WebSite / WebPage entity data (keep in sync with `public/llms.txt`, `social.js`) |
| `public/assets/` | `style.css`, `main.js`, `scene.js` (Three.js), `checkout.js`, `aged.js`, `social.js`, vendor, images |
| `public/{robots.txt,_headers,_redirects}` | Crawling, security/cache headers, old-URL redirects |
| `functions/_lib/data.js` | **Prices** (`CATALOG`, `AGED_DEFAULT`), checkout fields (`FORMS`, `MAP`), `STATES`, team emails |
| `functions/_lib/core.js` | Validation, server re-pricing, aged math, email (Resend), KV storage, Stripe, rate limit, signature check |
| `functions/api/send.js` | `POST /api/send`: appointment form + Nexa chat leads |
| `functions/api/order.js` | `POST /api/order`: checkout (re-priced on server, saved to KV, emails, optional Stripe Checkout) |
| `functions/api/packages.js` | `GET /api/packages`: catalog, forms, states, aged config |
| `functions/api/stripe-webhook.js` | `POST /api/stripe-webhook`: HMAC check (600 s), marks orders paid |
| `functions/admin.js` | `/admin`: orders + aged-leads settings (login with `ADMIN_KEY`) |
| `tests/` | Vitest: pricing, 12 checkout scenarios, aged math, tampering, endpoints, webhook, admin, built-site SEO checks |
| `scripts/` | `check-pages.mjs` (browser checks), one-off converters used for the v10 -> Astro port |

## Rules (do not break)

1. Prices live only in `functions/_lib/data.js`. The server re-prices every order; browser prices are ignored. `public/assets/data/catalog.json` is an offline fallback and a test keeps it identical.
2. Package prices are shown only on `/packages` and `/aged-leads` (and the checkout/cart). A test enforces this.
3. Clean URLs only (`/medicare`), no trailing slash. A test checks every internal link.
4. Lead and order emails go to Shaheerkhalid526@gmail.com, Rohail331@gmail.com, info@callnexai.com (override with the `TEAM_EMAILS` secret).
5. Orders become **paid** only via the Stripe webhook or an admin change, never from the browser.
6. No invented stock, awards, reviews, testimonials, statistics or "exclusive / never sold" claims. Shared/exclusive and previously-sold/never-sold are separate fields, shown only when set in admin.
7. Keep the "not an insurance carrier or agency" disclaimer. No TCPA / consent / DNC compliance claims unless the owner confirms them.
8. No production deploy or DNS change without the owner's explicit approval.
9. No secrets in git: use Cloudflare secrets or `.dev.vars`.
10. Keep the design; check mobile 390px for horizontal overflow (`scripts/check-pages.mjs`).

## Editing content

- **Prices / packages:** `functions/_lib/data.js` -> `CATALOG`, then update `public/assets/data/catalog.json` to match (the test tells you if they differ).
- **Aged leads prices, stock, on/off, budgets:** `/admin` -> Aged leads tab (saved in KV key `aged`). Defaults in `AGED_DEFAULT`.
- **Checkout questions:** `functions/_lib/data.js` -> `FORMS` (old orders keep their own snapshot).
- **Vertical page text / FAQ:** `src/fragments/<page>.html`. If you change an FAQ, change the same text in `<page>.json` (FAQPage); the test fails if they differ.
- **Guides:** `src/content/guides.js` / `guides-more.js` (update `reviewed` when you edit). Add a guide by adding an object with a `topic` from `TOPICS`; it gets a page, sitemap entry, JSON-LD and llms.txt entries automatically.
- **Glossary / FAQ hub:** `src/content/glossary.js`, `src/content/faq.js` (keep FAQ facts in line with `/packages`).
- **Vertical Service schema:** the `service` object in `src/fragments/<page>.json` (no prices).
- **Social links:** `public/assets/js/social.js` and `SAME_AS` in `src/lib/seo.js` (LinkedIn / WhatsApp still to add).

## After each production deploy (SEO)

- `node scripts/indexnow.mjs` tells Bing (and ChatGPT search / Copilot, which use Bing) that pages changed. Google uses Search Console instead.
- `*.callnex-ai.pages.dev` sends `X-Robots-Tag: noindex` (see `public/_headers`), so only callnexai.com is indexed.
