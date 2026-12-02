/*
 * /admin - CallNexAI admin (port of admin.php).
 *  Login with the ADMIN_KEY secret. Session = signed HttpOnly cookie (8 h). Every POST carries a CSRF token.
 *  Orders tab: every order with each line's own configuration, order/payment status updates.
 *  Aged leads tab: prices (shared / exclusive), stock, previously-sold, states, on/off, budgets, min order -> KV key "aged".
 */
import { AGED_DEFAULT } from './_lib/data.js';
import { h, fmtMoney, clean, hmacHex, timingSafeEqual, rateLimit, agedCfg, listOrders, loadOrder, saveOrder, readBody } from './_lib/core.js';

const COOKIE = 'cnxadmin';
const TTL = 8 * 3600;

async function sign(env, exp) { return hmacHex(`admin:${env.ADMIN_KEY}`, `session.${exp}`); }
async function csrfFor(env, exp) { return hmacHex(`admin:${env.ADMIN_KEY}`, `csrf.${exp}`); }

/** Returns the session expiry (number) when the cookie is valid, else 0. */
export async function sessionExp(env, request) {
  if (!env.ADMIN_KEY) return 0;
  const m = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)cnxadmin=(\d+)\.([a-f0-9]{64})/);
  if (!m) return 0;
  const exp = Number(m[1]);
  if (exp < Date.now() / 1000) return 0;
  return timingSafeEqual(await sign(env, exp), m[2]) ? exp : 0;
}

function page(body, status = 200, extra = {}) {
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>CallNexAI Admin</title>
<style>
:root{--bg:#04100b;--card:#0a2018;--line:rgba(113,232,189,.22);--mint:#71e8bd;--txt:#e9fff6;--mut:#8fb5a5}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--txt);font:15px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
.wrap{max-width:980px;margin:0 auto;padding:28px 18px 80px}
h1{font-size:24px;margin:0}a{color:var(--mint)}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:22px;flex-wrap:wrap}
.msg{padding:10px 14px;border:1px solid var(--line);border-radius:12px;background:rgba(19,189,134,.12);margin-bottom:16px}
.card{border:1px solid var(--line);border-radius:18px;background:var(--card);margin-bottom:14px;overflow:hidden}
summary{cursor:pointer;padding:16px 18px;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;list-style:none}
summary::-webkit-details-marker{display:none}
summary b{font-size:16px}.sp{margin-left:auto;font-weight:700;color:var(--mint)}
.pill{padding:3px 10px;border-radius:999px;border:1px solid var(--line);font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
.paid{background:rgba(19,189,134,.25)}.unpaid{background:rgba(255,190,80,.14);border-color:rgba(255,190,80,.5);color:#ffd78a}
.body{padding:4px 18px 18px;border-top:1px solid var(--line)}
h3{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin:18px 0 8px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px 18px}
.grid div span{display:block;font-size:12px;color:var(--mut)}
.item{border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:10px;background:rgba(3,12,8,.5)}
.item h4{margin:0 0 2px;font-size:15px}.item small{color:var(--mut)}
.cfg{margin:8px 0 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 16px}
.cfg div span{display:block;font-size:12px;color:var(--mut)}
form.upd{display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-top:14px}
select,input[type=password],button{font:inherit;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:#06170f;color:var(--txt)}
button{background:var(--mint);color:#04241a;font-weight:700;cursor:pointer;border:0}
.tot{display:flex;justify-content:flex-end;gap:18px;margin-top:8px;color:var(--mut)}.tot b{color:var(--txt)}
table.ag{border-collapse:collapse;margin-top:10px;font-size:13px}table.ag th{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);text-align:left;padding:6px 8px}table.ag td{padding:5px 8px;border-top:1px solid var(--line)}table.ag input[type=text],input[type=number]{padding:6px 8px;border-radius:8px;border:1px solid var(--line);background:#06170f;color:var(--txt);font:inherit}
pre{white-space:pre-wrap;font-size:12px;color:var(--mut)}
</style></head><body><div class="wrap">${body}</div></body></html>`, {
    status,
    headers: { 'Content-Type': 'text/html; charset=UTF-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', ...extra },
  });
}

const redirect = (loc, cookie) => new Response(null, { status: 303, headers: { Location: loc, 'Cache-Control': 'no-store', ...(cookie ? { 'Set-Cookie': cookie } : {}) } });

function loginPage(msg = '', status = 200) {
  return page(`<div class="top"><h1>CallNexAI Admin</h1></div>
${msg ? `<div class="msg">${h(msg)}</div>` : ''}
<form method="post" class="card" style="padding:22px;max-width:420px">
  <input type="hidden" name="action" value="login">
  <p style="margin-top:0"><label for="k">Enter the admin key (<b>ADMIN_KEY</b> secret).</label></p>
  <p><input id="k" type="password" name="key" autocomplete="current-password" style="width:100%" required autofocus></p>
  <button type="submit">Sign in</button>
</form>`, status);
}

function ordersPage(orders, csrf, msg, errs = []) {
  const revenue = orders.filter((o) => o.payment_status === 'paid').reduce((s, o) => s + Number(o.total || 0), 0);
  const list = orders.map((o) => {
    const cu = o.customer || {};
    const items = (o.items || []).map((l, i) => `<div class="item">
      <h4>${i + 1}. ${h(l.product)} <small>· ${h(l.campaign)} · ${h(l.tier_name)}</small></h4>
      <small>${Number(l.packs)} × ${Number(l.pack_qty)} ${h(l.unit_label)} = ${Number(l.units)} ${h(l.unit_label)} @ $${Number(l.unit_price).toFixed(2)} each · subtotal <b>$${fmtMoney(l.subtotal)}</b></small>
      ${(l.meta || []).length ? `<div class="cfg">${l.meta.map((r) => `<div><span>${h(r[0])}</span>${h(r[1])}</div>`).join('')}</div>` : ''}
      <div class="cfg">${(l.config || []).map((r) => `<div><span>${h(r.label)}</span>${h(r.display)}</div>`).join('')}</div>
    </div>`).join('');
    const opt = (list, cur) => list.map((s) => `<option${cur === s ? ' selected' : ''}>${s}</option>`).join('');
    return `<details class="card">
    <summary><b>${h(o.order)}</b><span>${h(cu.name)} · ${h(cu.agency)}</span>
      <span class="pill ${h(o.payment_status)}">${h(o.payment_status)}</span><span class="pill">${h(o.order_status)}</span>
      <span class="sp">$${fmtMoney(o.total)}</span></summary>
    <div class="body">
      <h3>Customer</h3>
      <div class="grid">
        <div><span>Name</span>${h(cu.name)}</div><div><span>Agency</span>${h(cu.agency)}</div>
        <div><span>Phone</span><a href="tel:${h(String(cu.phone || '').replace(/\D/g, ''))}">${h(cu.phone)}</a></div>
        <div><span>Email</span><a href="mailto:${h(cu.email)}">${h(cu.email)}</a></div>
        <div style="grid-column:1/-1"><span>Licensed states (${(cu.states || []).length})</span>${h((cu.states || []).join(', '))}</div>
      </div>
      <h3>Order</h3>
      <div class="grid">
        <div><span>Order number</span>${h(o.order)}</div><div><span>Order date (UTC)</span>${h(String(o.created).slice(0, 16))}</div>
        <div><span>Payment method</span>${h(o.payment_method)} (${h(o.payment_mode)})</div>
        <div><span>Payment status</span>${h(o.payment_status)}${o.paid_at ? ` · ${h(String(o.paid_at).slice(0, 16))}` : ''}${o.marked_paid_by ? ` · by ${h(o.marked_paid_by)}` : ''}</div>
      </div>
      <h3>Products &amp; configuration</h3>${items}
      <div class="tot"><span>Subtotal <b>$${fmtMoney(o.subtotal)}</b></span><span>Discounts <b>$${fmtMoney(o.discounts)}</b></span><span>Total <b>$${fmtMoney(o.total)}</b></span></div>
      <form class="upd" method="post">
        <input type="hidden" name="action" value="update"><input type="hidden" name="csrf" value="${h(csrf)}"><input type="hidden" name="order" value="${h(o.order)}">
        <label>Order status<br><select name="order_status">${opt(['new', 'processing', 'fulfilled', 'cancelled'], o.order_status)}</select></label>
        <label>Payment status<br><select name="payment_status">${opt(['unpaid', 'paid', 'refunded'], o.payment_status)}</select></label>
        <button type="submit">Save</button>
      </form>
    </div></details>`;
  }).join('');
  return page(`<div class="top"><h1>Orders (${orders.length})</h1><div><a href="/admin?tab=aged">Aged leads</a> &nbsp;·&nbsp; <form method="post" style="display:inline"><input type="hidden" name="action" value="logout"><input type="hidden" name="csrf" value="${h(csrf)}"><button type="submit" style="padding:4px 10px">Sign out</button></form></div></div>
${msg ? `<div class="msg">${h(msg)}</div>` : ''}
<p style="color:var(--mut)">Paid so far: <b style="color:var(--txt)">$${fmtMoney(revenue)}</b></p>
${orders.length ? list : '<div class="card" style="padding:22px;color:var(--mut)">No orders yet.</div>'}
${errs.length ? `<h3>Recent email errors (last 30 days)</h3><pre>${errs.map((e) => h(e)).join('\n')}</pre>` : ''}`);
}

const ageKey = (sid, aid) => `a_${sid}_${aid.replace('-', '_').replace('+', 'p')}_`;

function agedPage(cfg, csrf, msg) {
  const services = Object.entries(cfg.services).map(([sid, sv]) => `<div class="card" style="padding:18px;overflow-x:auto">
  <label style="font-weight:700"><input type="checkbox" name="s_${h(sid)}_on" ${sv.enabled ? 'checked' : ''}> ${h(sv.name)} (show on website)</label>
  <table class="ag"><tr><th>On</th><th>Lead age</th><th>Shared $/lead</th><th>Shared stock</th><th>Exclusive $/lead</th><th>Excl. stock</th><th>Previously sold?</th><th>Generated</th><th>Source</th><th>States</th></tr>
  ${Object.entries(sv.ages).map(([aid, ag]) => {
    const k = ageKey(sid, aid);
    const sel = (v) => (ag.sold_before || '') === v ? ' selected' : '';
    return `<tr>
      <td><input type="checkbox" aria-label="${h(ag.label)} enabled" name="${k}on" ${ag.enabled ? 'checked' : ''}></td>
      <td>${h(ag.label)}</td>
      <td><input type="text" size="5" aria-label="Shared price" name="${k}sp" value="${h(ag.shared?.price ?? '')}"></td>
      <td><input type="text" size="5" aria-label="Shared stock" name="${k}ss" value="${h(ag.shared?.stock ?? '')}"></td>
      <td><input type="text" size="5" aria-label="Exclusive price" name="${k}ep" value="${h(ag.exclusive?.price ?? '')}"></td>
      <td><input type="text" size="5" aria-label="Exclusive stock" name="${k}es" value="${h(ag.exclusive?.stock ?? '')}"></td>
      <td><select aria-label="Previously sold" name="${k}sold"><option value="">Not stated</option><option value="previously_sold"${sel('previously_sold')}>Previously sold</option><option value="never_sold"${sel('never_sold')}>Never previously sold</option></select></td>
      <td><input type="text" size="10" aria-label="Generated" name="${k}gen" value="${h(ag.generated)}" placeholder="e.g. Oct 2026"></td>
      <td><input type="text" size="12" aria-label="Source" name="${k}src" value="${h(ag.source)}"></td>
      <td><input type="text" size="12" aria-label="States" name="${k}st" value="${h(ag.states)}" placeholder="All 50 states"></td>
    </tr>`;
  }).join('')}</table></div>`).join('');
  return page(`<div class="top"><h1>Aged leads</h1><div><a href="/admin">Orders</a></div></div>
${msg ? `<div class="msg">${h(msg)}</div>` : ''}
<p style="color:var(--mut)">Prices are per lead (USD). <b>Leave Exclusive price empty = exclusive is not offered.</b> Stock empty = not tracked (always available); a number = leads you really have (0 = unavailable). Leave "Previously sold" unset unless you know it.</p>
<form method="post">
  <input type="hidden" name="action" value="aged_save"><input type="hidden" name="csrf" value="${h(csrf)}">
  <div class="card" style="padding:18px"><div class="grid">
    <div><span>Minimum order ($)</span><input type="number" name="min_order" min="1" value="${Number(cfg.min_order)}"></div>
    <div><span>Budget choices ($, comma separated)</span><input type="text" name="budgets" value="${h(cfg.budgets.join(', '))}"></div>
  </div></div>
  ${services}
  <button type="submit">Save aged leads settings</button>
</form>`);
}

/** Build the KV "aged" override from the admin form (pure, exported for tests). */
export function agedFromForm(f) {
  const num = (v) => { v = String(v ?? '').trim(); return v === '' || !isFinite(Number(v)) || Number(v) < 0 ? null : Math.round(Number(v) * 100) / 100; };
  const int = (v) => { v = String(v ?? '').trim(); return /^\d+$/.test(v) ? Number(v) : null; };
  const out = { min_order: Math.max(1, parseInt(f.min_order, 10) || 200), budgets: [], services: {} };
  for (const b of String(f.budgets ?? '').split(',')) {
    const n = parseInt(b.trim(), 10);
    if (n >= out.min_order && n <= 100000) out.budgets.push(n);
  }
  out.budgets = [...new Set(out.budgets)].sort((a, b) => a - b);
  if (!out.budgets.length) out.budgets = [...AGED_DEFAULT.budgets];
  for (const [sid, sv] of Object.entries(AGED_DEFAULT.services)) {
    const row = { enabled: !!f[`s_${sid}_on`], ages: {} };
    for (const aid of Object.keys(sv.ages)) {
      const k = ageKey(sid, aid);
      const sb = String(f[`${k}sold`] ?? '');
      row.ages[aid] = {
        enabled: !!f[`${k}on`],
        shared: { price: num(f[`${k}sp`]), stock: int(f[`${k}ss`]) },
        exclusive: { price: num(f[`${k}ep`]), stock: int(f[`${k}es`]) },
        sold_before: ['previously_sold', 'never_sold'].includes(sb) ? sb : '',
        generated: clean(f[`${k}gen`], 60), source: clean(f[`${k}src`], 80), states: clean(f[`${k}st`], 120),
      };
    }
    out.services[sid] = row;
  }
  return out;
}

export async function onRequestGet({ request, env }) {
  if (!env.ADMIN_KEY) return page('<h1>Admin is not configured</h1><p>Set the ADMIN_KEY secret in Cloudflare.</p>', 503);
  const exp = await sessionExp(env, request);
  if (!exp) return loginPage();
  const url = new URL(request.url);
  const csrf = await csrfFor(env, exp);
  const msg = url.searchParams.get('msg') || '';
  if (url.searchParams.get('tab') === 'aged') return agedPage(await agedCfg(env), csrf, msg);
  const errs = [];
  if (env.STORE) {
    const r = await env.STORE.list({ prefix: 'err:' });
    for (const k of r.keys.map((x) => x.name).sort().reverse().slice(0, 6)) errs.push(`${k.slice(4, 23)}  ${await env.STORE.get(k)}`);
  }
  return ordersPage(await listOrders(env), csrf, msg, errs);
}

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_KEY) return page('<h1>Admin is not configured</h1>', 503);
  const origin = request.headers.get('Origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return page('<h1>Forbidden</h1>', 403);
  const body = await readBody(request, 128 * 1024);
  if (body.error) return page(`<h1>${h(body.error)}</h1>`, body.status);
  const f = body.fields;

  if (f.action === 'login') {
    if (!(await rateLimit(env, request, 'adminlogin', 8))) return loginPage('Too many attempts. Wait a minute.', 429);
    if (!timingSafeEqual(String(f.key ?? ''), env.ADMIN_KEY)) return loginPage('Wrong key.', 401);
    const exp = Math.floor(Date.now() / 1000) + TTL;
    return redirect('/admin', `${COOKIE}=${exp}.${await sign(env, exp)}; Path=/admin; Max-Age=${TTL}; HttpOnly; Secure; SameSite=Strict`);
  }

  const exp = await sessionExp(env, request);
  if (!exp) return loginPage('Please sign in.', 401);
  if (!timingSafeEqual(String(f.csrf ?? ''), await csrfFor(env, exp))) return page('<h1>Session expired. <a href="/admin">Reload</a></h1>', 403);

  if (f.action === 'logout') return redirect('/admin', `${COOKIE}=; Path=/admin; Max-Age=0; HttpOnly; Secure; SameSite=Strict`);

  if (f.action === 'aged_save') {
    await env.STORE.put('aged', JSON.stringify(agedFromForm(f)));
    return redirect('/admin?tab=aged&msg=' + encodeURIComponent('Aged leads settings saved. The website uses them immediately.'));
  }

  if (f.action === 'update') {
    const o = await loadOrder(env, f.order);
    if (!o) return redirect('/admin?msg=' + encodeURIComponent('Order not found.'));
    if (['new', 'processing', 'fulfilled', 'cancelled'].includes(f.order_status)) o.order_status = f.order_status;
    if (['unpaid', 'paid', 'refunded'].includes(f.payment_status)) {
      if (f.payment_status === 'paid' && o.payment_status !== 'paid') { o.paid_at = new Date().toISOString(); o.marked_paid_by = 'admin'; }
      o.payment_status = f.payment_status;
    }
    await saveOrder(env, o);
    return redirect('/admin?msg=' + encodeURIComponent(`Updated ${o.order}`));
  }
  return redirect('/admin');
}
