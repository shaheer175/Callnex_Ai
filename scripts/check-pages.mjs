/*
 * Browser check against a running preview (default http://127.0.0.1:8788, start it with `npm run preview`).
 *  - every page on mobile (390px) and desktop: no horizontal overflow, no JS errors, no unlabeled buttons
 *  - checkout UI flow: add products, configure, refresh restore, incomplete submit blocked, order placed
 *  - aged leads UI: $500 FE plan cards show 63 / 84 / 125 / 167 leads
 * Usage: node scripts/check-pages.mjs [baseUrl]
 */
import { createRequire } from 'node:module';
// playwright is not a project dependency; use a globally installed copy (npm i -g playwright) or add it locally.
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.argv[2] || 'http://127.0.0.1:8788';
const PAGES = ['/', '/medicare', '/final-expense', '/aca', '/mortgage-protection', '/iul', '/packages', '/aged-leads', '/checkout',
  '/guides', '/about', '/guides/medicare-enrollment-periods-explained', '/guides/final-expense-leads-vs-live-transfers',
  '/guides/what-are-aged-insurance-leads', '/guides/how-to-compare-insurance-lead-types'];

const fails = [];
const ok = (cond, msg) => { if (!cond) fails.push(msg); console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); };

const unlabeled = (page) => page.evaluate(() => [...document.querySelectorAll('button, [role="button"], a[href]')]
  .filter((b) => b.offsetParent !== null || b.getClientRects().length)
  .filter((b) => {
    const name = (b.getAttribute('aria-label') || b.textContent || '').trim()
      || (b.id && document.querySelector(`label[for="${b.id}"]`)?.textContent.trim())
      || (b.getAttribute('aria-labelledby') || '').split(' ').map((id) => document.getElementById(id)?.textContent || '').join('').trim()
      || b.querySelector('img[alt]')?.alt || b.title;
    return !name;
  }).map((b) => b.outerHTML.slice(0, 140)));

const browser = await chromium.launch();

for (const [label, viewport] of [['mobile', { width: 390, height: 844 }], ['desktop', { width: 1366, height: 900 }]]) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  for (const path of PAGES) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/WebGL|GPU|cloudflareinsights/i.test(m.text())) errors.push(m.text()); });
    const res = await page.goto(BASE + path, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    ok(res.status() === 200, `${label} ${path} status ${res.status()}`);
    const ov = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(ov <= 1, `${label} ${path} no horizontal overflow (${ov}px)`);
    ok(errors.length === 0, `${label} ${path} no JS errors ${errors.length ? JSON.stringify(errors.slice(0, 3)) : ''}`);
    const un = await unlabeled(page);
    ok(un.length === 0, `${label} ${path} no unlabeled buttons/links ${un.length ? JSON.stringify(un.slice(0, 3)) : ''}`);
    await page.close();
  }
  await ctx.close();
}

/* ---------- aged leads UI ---------- */
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(BASE + '/aged-leads', { waitUntil: 'load' });
  await page.getByRole('radio', { name: /\$500/ }).first().click();
  await page.getByRole('radio', { name: /Final Expense/ }).first().click();
  await page.waitForTimeout(400);
  const txt = await page.locator('#agPlans').innerText();
  for (const n of ['63', '84', '125', '167']) ok(txt.includes(n), `aged $500 FE shows ${n} leads`);
  ok(/\$504/.test(txt) && /\$501/.test(txt), 'aged $500 FE totals $504 / $501 shown');
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await page.waitForTimeout(300);
  await page.close();
}

/* ---------- checkout UI flow ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(BASE + '/packages', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  // put a callback, a live transfer and a pre-closed line in the cart through the public cart API
  await page.evaluate(() => { window.CNX.addLine('fe-leads:pro'); window.CNX.addLine('fe-lt:starter'); window.CNX.addLine('fe-pre:starter'); });
  await page.goto(BASE + '/checkout', { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const un = await unlabeled(page);
  ok(un.length === 0, `checkout (with cart) no unlabeled buttons ${un.length ? JSON.stringify(un.slice(0, 3)) : ''}`);

  // incomplete submit is blocked
  await page.locator('#coNext, [data-next], button:has-text("Continue")').first().click();
  await page.waitForTimeout(300);
  ok(await page.locator('#p1').isVisible(), 'checkout: empty customer step blocks Continue');

  await page.fill('#custFields input[autocomplete="name"]', 'Test Agent');
  await page.fill('#custFields input[autocomplete="organization"]', 'Test Agency');
  await page.fill('#custFields input[autocomplete="tel"]', '3125550142');
  await page.fill('#custFields input[autocomplete="email"]', 'test@example.com');
  await page.locator('#custFields .ms-btn').click();
  await page.getByRole('button', { name: 'Select all' }).click();
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(1000);
  ok((await page.inputValue('#custFields input[autocomplete="name"]')) === 'Test Agent', 'checkout: refresh restores customer info');

  // step 2: per-line configuration
  await page.click('#coNext');
  await page.waitForTimeout(300);
  ok(await page.locator('#p2').isVisible(), 'checkout: valid customer info moves to configuration');
  for (const tog of await page.locator('.cfg-tog[aria-expanded="false"]').all()) await tog.click();
  const cards = page.locator('[data-lid]');
  ok((await cards.count()) === 3, `checkout: 3 product lines (${await cards.count()})`);
  await page.click('#coNext');
  await page.waitForTimeout(300);
  ok(await page.locator('#p2').isVisible(), 'checkout: incomplete product configuration is blocked');

  const cb = cards.nth(0), lt = cards.nth(1), pre = cards.nth(2);
  await cb.locator('[data-key="mention_agency"] input').fill('Test Agency');
  await cb.locator('[data-key="delivery"] input[value="pdf"]').check({ force: true });
  await lt.locator('[data-key="primary_phone"] input').fill('2145550199');
  await lt.locator('[data-key="hours"] input[value="custom"]').check({ force: true });
  ok(await lt.locator('[data-key="custom_start"]').isVisible(), 'checkout: Custom hours shows start/end/days');
  await lt.locator('[data-key="custom_start"] input').fill('09:00');
  await lt.locator('[data-key="custom_end"] input').fill('17:00');
  await lt.locator('[data-key="custom_days"] .ms-btn').click();
  await lt.locator('[data-key="custom_days"]').getByRole('button', { name: 'Select all' }).click();
  await page.keyboard.press('Escape');
  await pre.locator('[data-key="carriers"] .ms-btn').click();
  await pre.locator('[data-key="carriers"] input[type="checkbox"]').last().check({ force: true }); // "Other"
  await page.keyboard.press('Escape');
  ok(await pre.locator('[data-key="other_carrier"]').isVisible(), 'checkout: "Other" carrier shows the carrier name field');
  await pre.locator('[data-key="other_carrier"] input').fill('Gerber Life');

  // qty change keeps config
  await cb.getByRole('button', { name: 'Increase packages' }).click();
  await page.waitForTimeout(300);
  ok((await page.locator('[data-lid]').nth(0).locator('[data-key="mention_agency"] input').inputValue()) === 'Test Agency', 'checkout: quantity change keeps the configuration');

  await page.click('#coNext');
  await page.waitForTimeout(300);
  ok(await page.locator('#p3').isVisible(), 'checkout: complete configuration moves to review');
  const review = await page.locator('#reviewBox').innerText();
  ok(review.includes('Gerber Life') && review.includes('(214) 555-0199') && review.includes('PDF File'), 'checkout: review shows each line config');
  await page.click('#coNext');
  await page.waitForTimeout(300);
  await page.locator('input[name="method"][value="invoice"]').check({ force: true });
  const [resp] = await Promise.all([page.waitForResponse((r) => r.url().includes('/api/order')), page.click('#coSubmit')]);
  const d = await resp.json();
  ok(d.ok && /^CNX-/.test(d.order) && d.total === 2 * 1400 + 450 + 1100, `checkout: order placed ${d.order} total $${d.total}`);
  await page.waitForTimeout(500);
  ok(await page.locator('#coDone').isVisible(), 'checkout: confirmation screen shown');
  ok(errors.length === 0, `checkout: no JS errors ${JSON.stringify(errors.slice(0, 3))}`);
  await ctx.close();
}

await browser.close();
console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nAll browser checks passed');
process.exit(fails.length ? 1 : 0);
