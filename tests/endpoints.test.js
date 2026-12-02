import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { onRequestPost as sendPost } from '../functions/api/send.js';
import { onRequestPost as orderPost } from '../functions/api/order.js';
import { onRequestGet as packagesGet } from '../functions/api/packages.js';
import { onRequestPost as hookPost } from '../functions/api/stripe-webhook.js';
import { onRequestGet as adminGet, onRequestPost as adminPost, agedFromForm } from '../functions/admin.js';
import { verifyStripeSignature, hmacHex, TEAM_EMAILS, hashPassword, verifyPassword } from '../functions/_lib/core.js';
import { TEAM_EMAILS as DATA_TEAM } from '../functions/_lib/data.js';
import { makeEnv, jsonReq, req, CUSTOMER, CB, LT } from './helpers.js';

let mails;
beforeEach(() => {
  mails = [];
  vi.stubGlobal('fetch', vi.fn(async (url, init) => {
    if (String(url).startsWith('https://api.resend.com')) { mails.push(JSON.parse(init.body)); return new Response('{"id":"x"}', { status: 200 }); }
    if (String(url).startsWith('https://api.stripe.com')) return new Response(JSON.stringify({ id: 'cs_test_1', url: 'https://checkout.stripe.com/c/pay/cs_test_1' }), { status: 200 });
    throw new Error(`unexpected fetch ${url}`);
  }));
});
afterEach(() => vi.unstubAllGlobals());

const form = (o) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };

describe('POST /api/send', () => {
  it('emails the three team inboxes and keeps a KV backup', async () => {
    const env = makeEnv();
    const r = await sendPost({ env, request: req('/api/send', { method: 'POST', body: form({ name: 'Ann', email: 'ann@example.com', service: 'Medicare', package: 'fe-leads:pro' }) }) });
    expect(await r.json()).toEqual({ ok: true });
    expect(mails.map((m) => m.to[0])).toEqual(['shaheerkhalid526@gmail.com', 'rohail331@gmail.com', 'info@callnexai.com']);
    expect(mails[0].reply_to).toBe('ann@example.com');
    expect(mails[0].text).toContain('Final Expense Leads - Professional (100 leads, total $1,400, $14 per lead)');
    expect([...env.STORE.m.keys()].some((k) => k.startsWith('appt:'))).toBe(true);
  });
  it('JSON body works (Nexa chat)', async () => {
    const r = await sendPost({ env: makeEnv(), request: jsonReq('/api/send', { name: 'Bo', email: 'bo@example.com', source: 'Nexa chat' }) });
    expect(r.status).toBe(200);
  });
  it('requires name and a valid email', async () => {
    const r = await sendPost({ env: makeEnv(), request: jsonReq('/api/send', { name: 'Bo', email: 'bo@' }) });
    expect(r.status).toBe(400); expect(mails).toHaveLength(0);
  });
  it('honeypot silently succeeds without email', async () => {
    const r = await sendPost({ env: makeEnv(), request: jsonReq('/api/send', { name: 'Bot', email: 'b@example.com', website: 'spam.com' }) });
    expect((await r.json()).ok).toBe(true); expect(mails).toHaveLength(0);
  });
  it('rate limit: 7th request in a minute is refused', async () => {
    const env = makeEnv();
    let last;
    for (let i = 0; i < 7; i++) last = await sendPost({ env, request: jsonReq('/api/send', { name: 'A', email: 'a@example.com' }, { 'CF-Connecting-IP': '1.2.3.4' }) });
    expect(last.status).toBe(429);
  });
  it('cross-origin posts are refused (CORS same-origin only)', async () => {
    const r = await sendPost({ env: makeEnv(), request: jsonReq('/api/send', { name: 'A', email: 'a@example.com' }, { Origin: 'https://evil.example' }) });
    expect(r.status).toBe(403);
  });
  it('oversized bodies are refused', async () => {
    const r = await sendPost({ env: makeEnv(), request: jsonReq('/api/send', { name: 'A', email: 'a@example.com', message: 'x'.repeat(70000) }) });
    expect(r.status).toBe(413);
  });
  it('one rejected inbox does not block the others (unverified Resend domain)', async () => {
    fetch.mockImplementation(async (url, init) => {
      const b = JSON.parse(init.body);
      if (b.to[0] !== 'shaheerkhalid526@gmail.com') return new Response('{"message":"testing domain"}', { status: 403 });
      mails.push(b); return new Response('{}', { status: 200 });
    });
    const env = makeEnv();
    const r = await sendPost({ env, request: jsonReq('/api/send', { name: 'A', email: 'a@example.com' }) });
    expect(r.status).toBe(200); expect(mails.map((m) => m.to[0])).toEqual(['shaheerkhalid526@gmail.com']);
    expect([...env.STORE.m.keys()].some((k) => k.startsWith('err:'))).toBe(true);
  });
  it('still succeeds (saved to KV) when email delivery fails', async () => {
    const r = await sendPost({ env: makeEnv({ RESEND_API_KEY: '' }), request: jsonReq('/api/send', { name: 'A', email: 'a@example.com' }) });
    expect(r.status).toBe(200);
  });
  it('team list default matches the brief', () => {
    expect(DATA_TEAM).toEqual(['shaheerkhalid526@gmail.com', 'rohail331@gmail.com', 'info@callnexai.com']);
    expect(TEAM_EMAILS).toBeUndefined();
  });
});

describe('POST /api/order', () => {
  const body = { customer: CUSTOMER, method: 'invoice', items: [{ lid: 'a', id: 'fe-leads:pro', q: 1, config: CB }, { lid: 'b', id: 'aged:ma:31-60:shared', b: 750, config: CB }] };

  it('11. order placed: saved unpaid in KV, team + customer emailed, server totals', async () => {
    const env = makeEnv();
    const r = await orderPost({ env, request: jsonReq('/api/order', body) });
    const d = await r.json();
    expect(d.ok).toBe(true); expect(d.order).toMatch(/^CNX-\d{6}-[A-Z0-9]{5}$/); expect(d.total).toBe(1400 + 750);
    const saved = JSON.parse(await env.STORE.get(`order:${d.order}`));
    expect(saved.payment_status).toBe('unpaid');
    expect(saved.items[1].meta).toContainEqual(['Selected budget', '$750']);
    expect(mails.map((m) => m.to)).toEqual([['shaheerkhalid526@gmail.com'], ['rohail331@gmail.com'], ['info@callnexai.com'], ['jane@example.com']]);
    expect(mails[0].text).toContain('ORDER TOTAL: $2,150 USD');
  });
  it('card + Stripe key creates a Checkout session but does NOT mark paid', async () => {
    const env = makeEnv({ STRIPE_SECRET_KEY: 'sk_test_x' });
    const d = await (await orderPost({ env, request: jsonReq('/api/order', { ...body, method: 'card' }) })).json();
    expect(d.mode).toBe('stripe'); expect(d.redirect).toContain('checkout.stripe.com');
    const saved = JSON.parse(await env.STORE.get(`order:${d.order}`));
    expect(saved.payment_status).toBe('unpaid');
    const stripeCall = fetch.mock.calls.find(([u]) => String(u).includes('stripe'));
    const params = new URLSearchParams(stripeCall[1].body);
    expect(params.get('line_items[0][price_data][unit_amount]')).toBe('140000');
    expect(params.get('line_items[1][price_data][unit_amount]')).toBe('75000');
  });
  it('a "paid" flag from the browser is ignored', async () => {
    const env = makeEnv();
    const d = await (await orderPost({ env, request: jsonReq('/api/order', { ...body, payment_status: 'paid', paid: true }) })).json();
    expect(JSON.parse(await env.STORE.get(`order:${d.order}`)).payment_status).toBe('unpaid');
  });
  it('validation errors return 422 with per-line errors', async () => {
    const r = await orderPost({ env: makeEnv(), request: jsonReq('/api/order', { customer: CUSTOMER, items: [{ lid: 'a', id: 'fe-lt:pro', config: {} }] }) });
    expect(r.status).toBe(422); expect((await r.json()).errors.items.a.primary_phone).toBeTruthy();
  });
  it('admin "limited" aged stock blocks the order', async () => {
    const env = makeEnv();
    await env.STORE.put('aged', JSON.stringify({ services: { ma: { ages: { '31-60': { shared: { stock: 10 } } } } } }));
    const r = await orderPost({ env, request: jsonReq('/api/order', body) });
    expect(r.status).toBe(409); expect((await r.json()).error).toContain('only 10 leads left');
  });
});

describe('GET /api/packages', () => {
  it('returns catalog, forms, states and aged config without secrets', async () => {
    const env = makeEnv({ STRIPE_SECRET_KEY: 'sk_live_SECRET' });
    const r = await packagesGet({ env });
    const txt = await r.text();
    expect(txt).not.toContain('SECRET'); expect(txt).not.toContain('test-admin-key');
    const d = JSON.parse(txt);
    expect(d.products).toHaveLength(11); expect(Object.keys(d.states)).toHaveLength(50);
    expect(d.aged.budgets).toEqual([200, 500, 750, 1000]); expect(d.map.aged).toBe('callback');
  });
});

describe('Stripe webhook', () => {
  const secret = 'whsec_test';
  const signed = async (payload, t = Math.floor(Date.now() / 1000), s = secret) => `t=${t},v1=${await hmacHex(s, `${t}.${payload}`)}`;

  it('signature: valid, wrong secret, expired (>600 s), tampered payload', async () => {
    const p = '{"a":1}', now = 1_800_000_000;
    expect(await verifyStripeSignature(p, await signed(p, now), secret, 600, now + 599)).toBe(true);
    expect(await verifyStripeSignature(p, await signed(p, now, 'whsec_other'), secret, 600, now)).toBe(false);
    expect(await verifyStripeSignature(p, await signed(p, now), secret, 600, now + 601)).toBe(false);
    expect(await verifyStripeSignature('{"a":2}', await signed(p, now), secret, 600, now)).toBe(false);
    expect(await verifyStripeSignature(p, 'garbage', secret, 600, now)).toBe(false);
  });

  it('marks the order paid only with a valid signature and payment_status=paid', async () => {
    const env = makeEnv({ STRIPE_WEBHOOK_SECRET: secret });
    const d = await (await orderPost({ env, request: jsonReq('/api/order', { customer: CUSTOMER, items: [{ lid: 'a', id: 'fe-lt:starter', config: LT }] }) })).json();
    const ev = (status) => JSON.stringify({ type: 'checkout.session.completed', data: { object: { client_reference_id: d.order, payment_status: status, amount_total: 45000 } } });
    const hook = async (payload, sig) => hookPost({ env, request: req('/api/stripe-webhook', { method: 'POST', headers: { 'Stripe-Signature': sig }, body: payload }) });

    expect((await hook(ev('paid'), 't=1,v1=00')).status).toBe(400);
    expect(JSON.parse(await env.STORE.get(`order:${d.order}`)).payment_status).toBe('unpaid');

    expect((await hook(ev('unpaid'), await signed(ev('unpaid')))).status).toBe(200);
    expect(JSON.parse(await env.STORE.get(`order:${d.order}`)).payment_status).toBe('unpaid');

    expect((await hook(ev('paid'), await signed(ev('paid')))).status).toBe(200);
    const o = JSON.parse(await env.STORE.get(`order:${d.order}`));
    expect(o).toMatchObject({ payment_status: 'paid', order_status: 'pending', stripe_amount: 450 });
    expect(mails.at(-1).subject).toContain(`PAID: order ${d.order}`);
  });

  it('is refused when the secret is not configured', async () => {
    const r = await hookPost({ env: makeEnv(), request: req('/api/stripe-webhook', { method: 'POST', headers: { 'Stripe-Signature': 't=1,v1=a' }, body: '{}' }) });
    expect(r.status).toBe(400);
  });
});

describe('/admin auth', () => {
  const cookieFrom = (r) => (r.headers.get('Set-Cookie') || '').split(';')[0];
  const login = async (env, password, username = 'admin') => adminPost({ env, request: req('/admin', { method: 'POST', body: form({ action: 'login', username, password }) }) });

  it('shows the login form without a session', async () => {
    const r = await adminGet({ env: makeEnv(), request: req('/admin') });
    const t = await r.text();
    expect(t).toContain('name="password"'); expect(t).toContain('name="username"'); expect(t).not.toContain('Recent orders');
    expect(r.headers.get('X-Robots-Tag')).toContain('noindex');
  });
  it('wrong key is refused; forged cookie is refused', async () => {
    const env = makeEnv();
    expect((await login(env, 'nope')).status).toBe(401);
    const r = await adminGet({ env, request: req('/admin', { headers: { Cookie: `cnxadmin=9999999999.${'a'.repeat(64)}` } }) });
    expect(await r.text()).toContain('name="password"');
    expect((await login(env, 'test-admin-key', 'someoneelse')).status).toBe(401);
  });
  it('correct key sets an HttpOnly Secure cookie that opens the dashboard', async () => {
    const env = makeEnv();
    const r = await login(env, 'test-admin-key');
    expect(r.status).toBe(303);
    expect(r.headers.get('Set-Cookie')).toMatch(/HttpOnly; Secure; SameSite=Strict/);
    const page = await (await adminGet({ env, request: req('/admin', { headers: { Cookie: cookieFrom(r) } }) })).text();
    expect(page).toContain('Recent orders'); expect(page).toContain('Pending orders');
  });
  it('login is rate limited', async () => {
    const env = makeEnv();
    let r;
    for (let i = 0; i < 9; i++) r = await login(env, 'nope');
    expect(r.status).toBe(429);
  });
  it('status update needs CSRF; admin can mark paid; output is HTML-escaped', async () => {
    const env = makeEnv();
    const d = await (await orderPost({ env, request: jsonReq('/api/order', { customer: { ...CUSTOMER, agency: 'Acme"><svg onload=alert(1)' }, items: [{ lid: 'a', id: 'fe-leads:starter', config: CB }] }) })).json();
    const cookie = cookieFrom(await login(env, 'test-admin-key'));
    const page = await (await adminGet({ env, request: req(`/admin?tab=orders&open=${d.order}`, { headers: { Cookie: cookie } }) })).text();
    expect(page).not.toContain('<svg onload'); expect(page).toContain('Acme&quot;&gt;&lt;svg onload=alert(1)');
    const csrf = page.match(/name="csrf" value="([a-f0-9]{64})"/)[1];

    const noCsrf = await adminPost({ env, request: req('/admin', { method: 'POST', headers: { Cookie: cookie }, body: form({ action: 'update', order: d.order, payment_status: 'paid' }) }) });
    expect(noCsrf.status).toBe(403);
    expect(JSON.parse(await env.STORE.get(`order:${d.order}`)).payment_status).toBe('unpaid');

    const ok = await adminPost({ env, request: req('/admin', { method: 'POST', headers: { Cookie: cookie }, body: form({ action: 'update', csrf, order: d.order, payment_status: 'paid' }) }) });
    expect(ok.status).toBe(303);
    expect(JSON.parse(await env.STORE.get(`order:${d.order}`))).toMatchObject({ payment_status: 'paid', order_status: 'pending', marked_paid_by: 'admin' });
  });
  it('order pipeline: new order is Pending, Confirm -> Active (paid), Complete -> Delivered, with timestamps', async () => {
    const env = makeEnv();
    const d = await (await orderPost({ env, request: jsonReq('/api/order', { customer: CUSTOMER, items: [{ lid: 'a', id: 'fe-leads:starter', config: CB }] }) })).json();
    let o = JSON.parse(await env.STORE.get(`order:${d.order}`));
    expect(o).toMatchObject({ order_status: 'pending', payment_status: 'unpaid' });
    expect(o.history).toHaveLength(1);
    const cookie = cookieFrom(await login(env, 'test-admin-key'));
    let page = await (await adminGet({ env, request: req(`/admin?tab=orders&open=${d.order}`, { headers: { Cookie: cookie } }) })).text();
    expect(page).toContain(d.order); expect(page).toContain('Confirm: payment received');
    const csrf = page.match(/name="csrf" value="([a-f0-9]{64})"/)[1];
    const stage = (to) => adminPost({ env, request: req('/admin', { method: 'POST', headers: { Cookie: cookie }, body: form({ action: 'stage', csrf, order: d.order, to }) }) });

    let r = await stage('active');
    expect(r.status).toBe(303);
    o = JSON.parse(await env.STORE.get(`order:${d.order}`));
    expect(o).toMatchObject({ order_status: 'active', payment_status: 'paid', marked_paid_by: 'admin' });
    expect(o.confirmed_at).toBeTruthy();
    page = await (await adminGet({ env, request: req('/admin?tab=orders&view=table&status=pending', { headers: { Cookie: cookie } }) })).text();
    expect(page).not.toContain(d.order);
    page = await (await adminGet({ env, request: req(`/admin?tab=orders&view=table&status=active&open=${d.order}`, { headers: { Cookie: cookie } }) })).text();
    expect(page).toContain(d.order); expect(page).toContain('Complete: mark delivered');

    await stage('delivered');
    o = JSON.parse(await env.STORE.get(`order:${d.order}`));
    expect(o.order_status).toBe('delivered'); expect(o.delivered_at).toBeTruthy();
    expect(o.history.map((e) => e.status)).toEqual(['pending', 'active', 'delivered']);

    page = await (await adminGet({ env, request: req(`/admin?tab=orders&view=table&status=all&q=${encodeURIComponent(CUSTOMER.name)}`, { headers: { Cookie: cookie } }) })).text();
    expect(page).toContain(d.order);
    page = await (await adminGet({ env, request: req('/admin?tab=orders&view=table&status=all&q=zzznomatch', { headers: { Cookie: cookie } }) })).text();
    expect(page).toContain('No orders match your search.');
  });
  it('appointments are saved and move New -> Contacted -> Closed', async () => {
    const env = makeEnv();
    const r = await sendPost({ env, request: req('/api/send', { method: 'POST', body: form({ name: 'Jane Agent', email: 'jane@example.com', company: 'Acme', source: 'website form' }) }) });
    expect(r.status).toBe(200);
    const cookie = cookieFrom(await login(env, 'test-admin-key'));
    let page = await (await adminGet({ env, request: req('/admin?tab=appointments', { headers: { Cookie: cookie } }) })).text();
    expect(page).toContain('Jane Agent');
    const csrf = page.match(/name="csrf" value="([a-f0-9]{64})"/)[1];
    const id = [...env.STORE.m.keys()].find((k) => k.startsWith('appt:')).slice(5);
    await adminPost({ env, request: req('/admin', { method: 'POST', headers: { Cookie: cookie }, body: form({ action: 'appt', csrf, id, to: 'contacted' }) }) });
    const a = JSON.parse(await env.STORE.get(`appt:${id}`));
    expect(a.status).toBe('contacted'); expect(a.history.map((e) => e.status)).toEqual(['new', 'contacted']);
    page = await (await adminGet({ env, request: req('/admin?tab=appointments', { headers: { Cookie: cookie } }) })).text();
    expect(page).not.toContain('Jane Agent');
    page = await (await adminGet({ env, request: req('/admin?tab=appointments&status=contacted', { headers: { Cookie: cookie } }) })).text();
    expect(page).toContain('Jane Agent');
  });
  it('aged settings form saves to KV and is used by the site', async () => {
    const env = makeEnv();
    const cookie = cookieFrom(await login(env, 'test-admin-key'));
    const page = await (await adminGet({ env, request: req('/admin?tab=aged', { headers: { Cookie: cookie } }) })).text();
    const csrf = page.match(/name="csrf" value="([a-f0-9]{64})"/)[1];
    const fields = { action: 'aged_save', csrf, min_order: '200', budgets: '200, 500, 750, 1000', s_fe_on: 'on', a_fe_7_30_on: 'on', a_fe_7_30_sp: '8', a_fe_7_30_ep: '12', a_fe_7_30_es: '30', a_fe_7_30_sold: 'never_sold' };
    await adminPost({ env, request: req('/admin', { method: 'POST', headers: { Cookie: cookie }, body: form(fields) }) });
    const d = await (await packagesGet({ env })).json();
    expect(Object.keys(d.aged.services)).toEqual(['fe']);
    expect(d.aged.services.fe.ages).toHaveLength(1);
    expect(d.aged.services.fe.ages[0]).toMatchObject({ sold_before: 'never_sold', dist: { shared: { cents: 800, max: null }, exclusive: { cents: 1200, max: 30 } } });
  });
  it('agedFromForm ignores bad numbers and budgets below the minimum', () => {
    const o = agedFromForm({ min_order: '300', budgets: '100, 500, abc, 500', a_fe_7_30_sp: '-5', a_fe_7_30_ss: '1.5' });
    expect(o.budgets).toEqual([500]);
    expect(o.services.fe.ages['7-30'].shared).toEqual({ price: null, stock: null });
  });
  it('password hashing verifies only the right password; POST back-links cannot leave /admin', async () => {
    const hp = await hashPassword('correct horse battery', undefined, 1000);
    expect(hp).toMatch(/^pbkdf2\$1000\$[a-f0-9]{32}\$[a-f0-9]{64}$/);
    expect(await verifyPassword('correct horse battery', hp)).toBe(true);
    expect(await verifyPassword('wrong', hp)).toBe(false);
    expect(await verifyPassword('x', 'plain-text')).toBe(false);
    const env = makeEnv();
    const cookie = cookieFrom(await login(env, 'test-admin-key'));
    const page = await (await adminGet({ env, request: req('/admin', { headers: { Cookie: cookie } }) })).text();
    const csrf = page.match(/name="csrf" value="([a-f0-9]{64})"/)[1];
    const r = await adminPost({ env, request: req('/admin', { method: 'POST', headers: { Cookie: cookie }, body: form({ action: 'stage', csrf, order: 'CNX-000000-AAAAA', to: 'active', back: 'https://evil.example/admin' }) }) });
    expect(r.headers.get('Location').startsWith('/admin?tab=orders')).toBe(true);
  });
  it('pricing page saves package prices; site, checkout and team email use them; bad input saves nothing', async () => {
    const env = makeEnv();
    const cookie = cookieFrom(await login(env, 'test-admin-key'));
    let page = await (await adminGet({ env, request: req('/admin?tab=pricing', { headers: { Cookie: cookie } }) })).text();
    expect(page).toContain('name="p_fe-leads_starter_total" value="800"');
    const csrf = page.match(/name="csrf" value="([a-f0-9]{64})"/)[1];
    const fields = Object.fromEntries([...page.matchAll(/name="(p_[^"]+)" value="([^"]+)"/g)].map((m) => [m[1], m[2]]));
    const post = (extra) => adminPost({ env, request: req('/admin', { method: 'POST', headers: { Cookie: cookie }, body: form({ action: 'pricing_save', csrf, ...fields, ...extra }) }) });

    const bad = await post({ 'p_fe-leads_starter_total': '-5' });
    expect(bad.status).toBe(200);
    expect(await bad.text()).toContain('Nothing was saved');
    expect(await env.STORE.get('pricing')).toBeNull();

    expect((await post({ 'p_fe-leads_starter_qty': '60', 'p_fe-leads_starter_total': '900' })).status).toBe(303);
    const d = await (await packagesGet({ env })).json();
    expect(d.products.find((p) => p.id === 'fe-leads').tiers.starter).toMatchObject({ qty: 60, total: 900 });
    expect(d.products.find((p) => p.id === 'fe-leads').tiers.pro).toMatchObject({ qty: 100, total: 1400 });

    const o = await (await orderPost({ env, request: jsonReq('/api/order', { customer: CUSTOMER, items: [{ lid: 'a', id: 'fe-leads:starter', config: CB, price: 1 }] }) })).json();
    expect(o.total).toBe(900);
    page = await (await adminGet({ env, request: req('/admin?tab=pricing', { headers: { Cookie: cookie } }) })).text();
    expect(page).toContain('edited');

    await adminPost({ env, request: req('/admin', { method: 'POST', headers: { Cookie: cookie }, body: form({ action: 'pricing_reset', csrf }) }) });
    const d2 = await (await packagesGet({ env })).json();
    expect(d2.products.find((p) => p.id === 'fe-leads').tiers.starter).toMatchObject({ qty: 50, total: 800 });
  });
  it('offers: CRM creates an automatic sale; site lists it; checkout applies it on the server', async () => {
    const env = makeEnv();
    const cookie = cookieFrom(await login(env, 'test-admin-key'));
    const page = await (await adminGet({ env, request: req('/admin?tab=offers&edit=new', { headers: { Cookie: cookie } }) })).text();
    expect(page).toContain('New offer');
    const csrf = page.match(/name="csrf" value="([a-f0-9]{64})"/)[1];
    const save = (extra) => adminPost({ env, request: req('/admin', { method: 'POST', headers: { Cookie: cookie }, body: form({ action: 'offer_save', csrf, tzo: '0', enabled: 'on', ...extra }) }) });

    const bad = await save({ name: 'Too big', type: 'percent', value: '95' });
    expect(await bad.text()).toContain('at most 90%');
    expect((await save({ name: 'Holiday Sale', label: '20% OFF', type: 'percent', value: '20', 'scope_fe-leads': 'on', show_bar: 'on', ends: '2099-01-01T00:00' })).status).toBe(303);

    const d = await (await packagesGet({ env, request: req('/api/packages') })).json();
    expect(d.offers).toHaveLength(1);
    expect(d.offers[0]).toMatchObject({ label: '20% OFF', type: 'percent', value: 20, scope: ['fe-leads'], show_bar: true, ends: '2099-01-01T00:00:00.000Z' });

    const o = await (await orderPost({ env, request: jsonReq('/api/order', { customer: CUSTOMER, items: [{ lid: 'a', id: 'fe-leads:starter', config: CB }, { lid: 'b', id: 'fe-lt:starter', config: LT }] }) })).json();
    expect(o.ok).toBe(true);
    expect(o.total).toBe(800 * 0.8 + 450);
    const rec = JSON.parse(await env.STORE.get(`order:${o.order}`));
    expect(rec).toMatchObject({ subtotal: 1250, discounts: 160 });
    expect(rec.items[0]).toMatchObject({ list_pack_price: 800, pack_price: 640, discount: 160, offer: { label: '20% OFF' } });
    expect(rec.items[1].offer).toBeUndefined();
  });
  it('offers: coupon codes only apply when typed; bonus adds free units; first-order and dates are respected', async () => {
    const env = makeEnv();
    const now = Date.now();
    await env.STORE.put('offers', JSON.stringify([
      { id: 'cpn1', name: 'Welcome', label: 'WELCOME', type: 'flat', value: 100, scope: [], code: 'WELCOME10', enabled: true, first_order: true },
      { id: 'bon1', name: 'Bonus', label: '+10% leads', type: 'bonus', value: 10, scope: ['fe-leads:pro'], code: '', enabled: true },
      { id: 'old1', name: 'Old', label: 'OLD', type: 'percent', value: 50, scope: [], code: '', enabled: true, ends: new Date(now - 1000).toISOString() },
      { id: 'soon', name: 'Soon', label: 'SOON', type: 'percent', value: 50, scope: [], code: '', enabled: true, starts: new Date(now + 86400000).toISOString() },
    ]));
    const pk = await (await packagesGet({ env, request: req('/api/packages') })).json();
    expect(pk.offers.map((x) => x.id)).toEqual(['bon1']);
    const ok = await (await packagesGet({ env, request: req('/api/packages?code=welcome10') })).json();
    expect(ok.coupon).toMatchObject({ id: 'cpn1', code: true });
    expect(JSON.stringify(ok)).not.toContain('WELCOME10');
    const no = await (await packagesGet({ env, request: req('/api/packages?code=NOPE') })).json();
    expect(no.coupon).toBeNull();

    const place = async (coupon, email = CUSTOMER.email) => (await orderPost({ env, request: jsonReq('/api/order', { coupon, customer: { ...CUSTOMER, email }, items: [{ lid: 'a', id: 'fe-leads:starter', config: CB }, { lid: 'b', id: 'fe-leads:pro', config: CB }] }) })).json();
    const a = await place('');
    expect(a.total).toBe(800 + 1400);
    let rec = JSON.parse(await env.STORE.get(`order:${a.order}`));
    expect(rec.items[1]).toMatchObject({ bonus_units: 10, units: 110, pack_price: 1400 });
    const b = await place('WELCOME10', 'new.customer@example.com');
    expect(b.total).toBe(700 + 1400); // the $100 coupon beats nothing on starter; on pro the bonus ($140 worth) beats $100
    rec = JSON.parse(await env.STORE.get(`order:${b.order}`));
    expect(rec.items[0].offer.code).toBe('WELCOME10');
    expect(rec.items[1].offer.id).toBe('bon1');
    const c = await place('WELCOME10'); // same email ordered before: not a first order
    expect(c.total).toBe(800 + 1400);
  });
  it('email errors show on the dashboard and can be cleared', async () => {
    const env = makeEnv();
    await env.STORE.put('err:2026-12-02T18:10:27.275Z-KYWS', 'send: Resend 403');
    const cookie = cookieFrom(await login(env, 'test-admin-key'));
    let page = await (await adminGet({ env, request: req('/admin', { headers: { Cookie: cookie } }) })).text();
    expect(page).toContain('Recent email errors');
    const csrf = page.match(/name="csrf" value="([a-f0-9]{64})"/)[1];
    await adminPost({ env, request: req('/admin', { method: 'POST', headers: { Cookie: cookie }, body: form({ action: 'clear_errors', csrf }) }) });
    page = await (await adminGet({ env, request: req('/admin', { headers: { Cookie: cookie } }) })).text();
    expect(page).not.toContain('Recent email errors');
  });
  it('admin returns 503 when the login secrets are not set', async () => {
    expect((await adminGet({ env: makeEnv({ ADMIN_PASS_HASH: '' }), request: req('/admin') })).status).toBe(503);
    expect((await adminGet({ env: makeEnv({ ADMIN_KEY: '' }), request: req('/admin') })).status).toBe(503);
  });
});
