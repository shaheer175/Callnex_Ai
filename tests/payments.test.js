import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { onRequestPost as orderPost } from '../functions/api/order.js';
import { onRequestGet as packagesGet } from '../functions/api/packages.js';
import { onRequestGet as adminGet, onRequestPost as adminPost } from '../functions/admin.js';
import { validRouting, payMethodsFromForm, payReady, payPublic, invoiceEmail, loadPayMethods } from '../functions/_lib/core.js';
import { makeEnv, jsonReq, req, CUSTOMER, CB } from './helpers.js';

let mails;
beforeEach(() => {
  mails = [];
  vi.stubGlobal('fetch', vi.fn(async (url, init) => {
    if (String(url).startsWith('https://api.resend.com')) { mails.push(JSON.parse(init.body)); return new Response('{"id":"x"}', { status: 200 }); }
    throw new Error(`unexpected fetch ${url}`);
  }));
});
afterEach(() => vi.unstubAllGlobals());

const form = (o) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
// Example values only (a well-known sample routing number and a fake account).
const PM_FORM = {
  zelle_enabled: 'on', zelle_recipient: 'CallNexAI LLC', zelle_handle: 'pay@callnexai.com', zelle_note: '',
  ach_enabled: 'on', ach_account_name: 'CallNexAI LLC', ach_bank: 'Example Bank', ach_routing: '021000021', ach_account: '000123456789', ach_account_type: 'Checking', ach_bank_address: '', ach_note: 'Same-day ACH is fine.',
};
const ITEMS = [{ lid: 'a', id: 'fe-leads:pro', q: 1, config: CB }];

describe('payment methods (Zelle, ACH)', () => {
  it('routing checksum and form validation', () => {
    expect(validRouting('021000021')).toBe(true);
    expect(validRouting('021000022')).toBe(false);
    expect(validRouting('12345')).toBe(false);
    const ok = payMethodsFromForm(PM_FORM);
    expect(ok.errors).toEqual([]);
    expect(payReady(ok.pm, 'zelle')).toBe(true); expect(payReady(ok.pm, 'ach')).toBe(true);
    const bad = payMethodsFromForm({ ...PM_FORM, ach_routing: '123456789', ach_account: '12', zelle_handle: 'nope' });
    expect(bad.errors.length).toBe(3);
    const missing = payMethodsFromForm({ ...PM_FORM, ach_bank: '' });
    expect(missing.errors.join(' ')).toContain('fill every required field');
  });

  it('checkout only learns which methods are on, never the details', async () => {
    const env = makeEnv();
    let d = await (await packagesGet({ env, request: req('/api/packages') })).json();
    expect(d.pay).toEqual({ card: true, zelle: false, ach: false });
    await env.STORE.put('paymethods', JSON.stringify(payMethodsFromForm({ ...PM_FORM, zelle_enabled: '' }).pm));
    const raw = await (await packagesGet({ env, request: req('/api/packages') })).text();
    d = JSON.parse(raw);
    expect(d.pay).toEqual({ card: true, zelle: false, ach: true });
    expect(raw).not.toContain('000123456789');
    expect(raw).not.toContain('021000021');
  });

  it('an order with a method that is off is refused; the old invoice option falls back to card', async () => {
    const env = makeEnv();
    const r = await orderPost({ env, request: jsonReq('/api/order', { customer: CUSTOMER, method: 'zelle', items: ITEMS }) });
    expect(r.status).toBe(400);
    expect(mails.length).toBe(0);
    const old = await (await orderPost({ env, request: jsonReq('/api/order', { customer: CUSTOMER, method: 'invoice', items: ITEMS }) })).json();
    expect(old.ok).toBe(true);
    expect(JSON.parse(await env.STORE.get(`order:${old.order}`)).payment_method).toBe('card');
  });

  it('ACH order: stays pending/unpaid, customer gets an invoice with the ACH details, team is told', async () => {
    const env = makeEnv();
    await env.STORE.put('paymethods', JSON.stringify(payMethodsFromForm(PM_FORM).pm));
    const d = await (await orderPost({ env, request: jsonReq('/api/order', { customer: CUSTOMER, method: 'ach', items: ITEMS }) })).json();
    expect(d.ok).toBe(true); expect(d.mode).toBe('ach'); expect(d.invoiced).toBe(true);
    const o = JSON.parse(await env.STORE.get(`order:${d.order}`));
    expect(o.payment_method).toBe('ach'); expect(o.payment_status).toBe('unpaid'); expect(o.order_status).toBe('pending'); expect(o.invoiced_at).toBeTruthy();
    const inv = mails.find((m) => m.to[0] === 'jane@example.com');
    expect(inv.subject).toContain(`Invoice ${d.order}`);
    for (const s of ['021000021', '000123456789', 'Example Bank', d.order, '$1,400']) { expect(inv.text).toContain(s); expect(inv.html).toContain(s); }
    expect(inv.text).not.toContain('pay@callnexai.com');
    const team = mails.find((m) => m.to[0] === 'info@callnexai.com');
    expect(team.text).toContain('ACH bank transfer');
    expect(team.text).not.toContain('000123456789');
  });

  it('Zelle invoice carries only the Zelle details and escapes customer text in HTML', async () => {
    const env = makeEnv();
    const pm = payMethodsFromForm(PM_FORM).pm;
    const o = { order: 'CNX-261208-ABCDE', created: '2026-12-08T00:00:00Z', payment_method: 'zelle', total: 800, subtotal: 800, discounts: 0,
      customer: { ...CUSTOMER, name: '<b>Jane</b>' }, items: [{ product: 'Final Expense Leads', tier_name: 'Starter', packs: 1, pack_qty: 50, unit_label: 'leads', subtotal: 800 }] };
    const inv = invoiceEmail(env, o, pm);
    expect(inv.text).toContain('pay@callnexai.com'); expect(inv.text).toContain('Memo: CNX-261208-ABCDE');
    expect(inv.text).not.toContain('021000021');
    expect(inv.html).toContain('&lt;b&gt;Jane&lt;/b&gt;'); expect(inv.html).not.toContain('<b>Jane</b>');
  });

  it('CRM Payments tab saves details, refuses bad ones, and can resend an invoice', async () => {
    const env = makeEnv();
    const login = await adminPost({ env, request: req('/admin', { method: 'POST', body: form({ action: 'login', username: 'admin', password: 'test-admin-key' }) }) });
    const cookie = (login.headers.get('Set-Cookie') || '').split(';')[0];
    const page = await (await adminGet({ env, request: req('/admin?tab=payments', { headers: { Cookie: cookie } }) })).text();
    expect(page).toContain('name="ach_routing"');
    const csrf = page.match(/name="csrf" value="([a-f0-9]{64})"/)[1];
    const post = (fields) => adminPost({ env, request: req('/admin', { method: 'POST', headers: { Cookie: cookie }, body: form({ csrf, ...fields }) }) });

    const bad = await post({ action: 'pay_save', ...PM_FORM, ach_routing: '111111111' });
    expect(await bad.text()).toContain('Nothing was saved');
    expect(await env.STORE.get('paymethods')).toBeNull();

    const ok = await post({ action: 'pay_save', ...PM_FORM });
    expect(ok.status).toBe(303);
    expect(payPublic(await loadPayMethods(env))).toEqual({ card: true, zelle: true, ach: true });

    const d = await (await orderPost({ env, request: jsonReq('/api/order', { customer: CUSTOMER, method: 'zelle', items: ITEMS }) })).json();
    mails.length = 0;
    const r = await post({ action: 'resend_invoice', order: d.order, back: '/admin?tab=orders' });
    expect(decodeURIComponent(r.headers.get('Location'))).toContain('Invoice emailed to jane@example.com');
    expect(mails.length).toBe(1); expect(mails[0].text).toContain('pay@callnexai.com');
    const drawer = await (await adminGet({ env, request: req(`/admin?tab=orders&open=${d.order}`, { headers: { Cookie: cookie } }) })).text();
    expect(drawer).toContain('Resend invoice'); expect(drawer).toContain('Zelle');
  });
});
