# Deploying CallNexAI to Cloudflare Pages

> Production deploy, the custom domain and DNS changes need the owner's explicit approval. Do steps 1-5 on the `*.pages.dev` preview first.

## 1. Create the Pages project
1. Cloudflare dashboard -> **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git** -> repo `shaheer175/Callnex_Ai`.
2. Production branch: `main`. Build command: `npm run build`. Output directory: `dist`. Root directory: `/`.
3. Environment variable `NODE_VERSION` = `22`.
   Preview deployments are created automatically for every other branch / pull request.

## 2. KV namespace (orders, lead backups, aged-lead settings, rate limits)
1. **Workers & Pages -> KV -> Create namespace** named `callnexai-store` (or `npx wrangler kv namespace create STORE`).
2. Pages project -> **Settings -> Bindings -> Add -> KV namespace**: variable name `STORE`, namespace `callnexai-store`. Add it for **Production and Preview**.
3. There is intentionally no `wrangler.toml`: if one exists, Cloudflare Pages takes bindings from it and ignores the dashboard. Local dev passes bindings as flags (`npx wrangler pages dev dist --kv STORE`).

## 3. Secrets (Settings -> Variables and Secrets, type "Secret")
| Name | Required | Value |
|---|---|---|
| `ADMIN_KEY` | yes | Long random string. Admin login at `/admin`. (Do **not** reuse the old `admin_key` from v10 `config.php`.) |
| `RESEND_API_KEY` | yes | From resend.com after verifying the domain (step 4). |
| `FROM_EMAIL` | optional | Default `info@callnexai.com` (must be on the verified domain). |
| `TEAM_EMAILS` | optional | Comma-separated. Default: Shaheerkhalid526@gmail.com, Rohail331@gmail.com, info@callnexai.com |
| `STRIPE_SECRET_KEY` | optional | `sk_test_...` first, `sk_live_...` after testing. Without it, card orders become "team sends payment link". |
| `STRIPE_WEBHOOK_SECRET` | optional | `whsec_...` from the Stripe webhook (step 6). |

## 4. Email (Resend)
Cloudflare Workers cannot use raw SMTP, so the old cPanel SMTP setup does not carry over.
1. Create a Resend account -> **Domains -> Add** `callnexai.com` -> add the SPF/DKIM (and optional DMARC) DNS records it shows.
2. When the domain shows **Verified**, create an API key and save it as `RESEND_API_KEY`.
3. Prefer another provider (Brevo, Postmark, MailChannels)? Replace only `sendMail()` in `functions/_lib/core.js`.
Every lead and order is also stored in KV, so nothing is lost if email fails (check `/admin`).

## 5. Test on the preview URL (`https://<branch>.<project>.pages.dev`)
- Submit the appointment form on `/` and send a Nexa chat lead: the 3 team inboxes receive both (check Spam).
- Add products on `/packages` and `/aged-leads`, complete `/checkout` with **Invoice**: team + customer emails arrive.
- Open `/admin`, sign in, see the order with its per-line configuration, change its status.
- `/admin?tab=aged`: set real stock or disable plans you cannot deliver.

## 6. Stripe (test mode first)
1. Stripe -> Developers -> Webhooks -> **Add endpoint** `https://callnexai.com/api/stripe-webhook` (use the preview URL while testing). Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`.
2. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`; set `STRIPE_SECRET_KEY=sk_test_...`.
3. Place a card order with test card 4242 4242 4242 4242: the order turns **paid** in `/admin` only after the webhook arrives.
4. Switch both secrets to live values when the owner approves.

## 7. Custom domain (owner approval required)
1. Pages project -> **Custom domains** -> add `callnexai.com` and `www.callnexai.com`.
2. Move the domain's nameservers to Cloudflare (Cloudflare shows the two nameservers; change them at the registrar). Before switching, copy any MX / TXT records (email!) from DotHost into Cloudflare DNS.
3. Remove the old DotHost `A` record for the site.
4. SSL/TLS -> **Full (strict)**; Edge Certificates -> **Always Use HTTPS** on.
5. `www` -> apex: **Rules -> Redirect Rules -> Create**: "Redirect from WWW to root" template, 301, preserve path and query.

## 8. Measurement
- **Google Search Console**: add the domain property (DNS TXT record in Cloudflare), submit `https://callnexai.com/sitemap-index.xml`.
- **Bing Webmaster Tools**: import from Search Console, submit the same sitemap.
- **Cloudflare Web Analytics**: Pages project -> Metrics -> enable Web Analytics (no code change; the CSP already allows it).
- Validate JSON-LD with https://validator.schema.org and https://search.google.com/test/rich-results, and run PageSpeed Insights on the live URL.

## Honest expectations
No one can guarantee rankings. Results take time and depend on useful content, backlinks, a Google Business Profile (if eligible), and consistent name/URL/email across the web. The technical foundation (fast pages, clean URLs, structured data, sitemap, llms.txt) is in place; content and links are ongoing work.

## Open items
- Email delivery and Stripe are untested live (need the Resend key + domain verification, and Stripe keys).
- Mortgage Protection and IUL live transfers are quote-only by design.
- Aged stock is untracked by default: enter real stock or disable plans in `/admin`.
- Storage is KV (fine for low volume). Move to D1 if order volume grows or SQL reporting is needed.
- No admin editor for checkout fields (edit `FORMS` in `functions/_lib/data.js`).
- LinkedIn / WhatsApp links: add in `public/assets/js/social.js` and `src/lib/seo.js` when available.
- Compliance (aged-lead consent, TCPA, DNC, resale rights) must be confirmed by the owner; the site makes no such claims.
