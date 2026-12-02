/*
 * /admin - CallNexAI admin (port of admin.php).
 *  Login with the ADMIN_KEY secret. Session = signed HttpOnly cookie (8 h). Every POST carries a CSRF token.
 *  Orders: pipeline Pending -> Active (admin confirms payment received + work started) -> Delivered (admin completes).
 *          Tabs per status, search, full order details and a timestamped status history.
 *  Appointments: requests from the appointment forms + chat assistant, New -> Contacted -> Closed, with search.
 *  Aged leads tab: prices (shared / exclusive), stock, previously-sold, states, on/off, budgets, min order -> KV key "aged".
 */
import { AGED_DEFAULT } from './_lib/data.js';
import { h, fmtMoney, clean, hmacHex, timingSafeEqual, rateLimit, agedCfg, listOrders, loadOrder, saveOrder, readBody,
  ORDER_STAGES, orderStage, setOrderStage, APPT_STAGES, listAppts, loadAppt, saveAppt } from './_lib/core.js';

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
h2{font-size:20px;margin:6px 0 12px}.mut{color:var(--mut)}
.nav{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.nav a{padding:7px 12px;border-radius:10px;text-decoration:none;border:1px solid transparent}.nav a.on{border-color:var(--line);background:var(--card);color:var(--txt);font-weight:700}
.tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}.tabs a{padding:8px 14px;border-radius:999px;border:1px solid var(--line);text-decoration:none;color:var(--txt);font-weight:600}.tabs a span{display:inline-block;min-width:22px;padding:0 6px;margin-left:4px;border-radius:999px;background:rgba(113,232,189,.15);color:var(--mint);font-size:12px;text-align:center}.tabs a.on{background:var(--mint);color:#04241a}.tabs a.on span{background:#04241a;color:var(--mint)}
form.search{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}form.search input{flex:1 1 260px;min-width:0;font:inherit;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:#06170f;color:var(--txt)}
.acts{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 4px}button.ghost{background:transparent;color:var(--mint);border:1px solid var(--line)}
.st-pending,.st-new{background:rgba(255,190,80,.14);border-color:rgba(255,190,80,.5);color:#ffd78a}.st-active,.st-contacted{background:rgba(80,170,255,.16);border-color:rgba(80,170,255,.5);color:#a9d4ff}.st-delivered,.st-closed{background:rgba(19,189,134,.25)}.st-cancelled{background:rgba(255,90,90,.14);border-color:rgba(255,90,90,.45);color:#ffb3b3}
ol.tl{margin:0;padding-left:20px}ol.tl li{margin:2px 0}ol.tl span{color:var(--mut);font-size:13px}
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

const STAGE_LABEL = { pending: 'Pending', active: 'Active', delivered: 'Delivered', cancelled: 'Cancelled', all: 'All' };
const STAGE_HELP = {
  pending: 'New orders wait here until you confirm that payment is received and the order has started.',
  active: 'Payment received and work started. Click Complete when the order is fully delivered.',
  delivered: 'Finished orders.',
  cancelled: 'Orders you cancelled.',
  all: 'Every order.',
};
const APPT_LABEL = { new: 'New', contacted: 'Contacted', closed: 'Closed', all: 'All' };
const when = (t) => (t ? `${String(t).slice(0, 10)} ${String(t).slice(11, 16)} UTC` : '');

function nav(active, csrf) {
  const a = (tab, label) => `<a href="/admin?tab=${tab}"${active === tab ? ' class="on" aria-current="page"' : ''}>${label}</a>`;
  return `<div class="top"><h1>CallNexAI Admin</h1>
  <nav class="nav">${a('orders', 'Orders')}${a('appointments', 'Appointments')}${a('aged', 'Aged leads')}
  <form method="post" style="display:inline"><input type="hidden" name="action" value="logout"><input type="hidden" name="csrf" value="${h(csrf)}"><button type="submit" class="ghost">Sign out</button></form></nav></div>`;
}

function tabsAndSearch(tab, labels, counts, cur, q) {
  const tabs = Object.keys(labels).map((s) => `<a href="/admin?tab=${tab}&amp;status=${s}${q ? `&amp;q=${encodeURIComponent(q)}` : ''}"${cur === s ? ' class="on" aria-current="page"' : ''}>${labels[s]} <span>${counts[s] ?? 0}</span></a>`).join('');
  return `<div class="tabs">${tabs}</div>
  <form class="search" method="get" action="/admin" role="search"><input type="hidden" name="tab" value="${tab}"><input type="hidden" name="status" value="${h(cur)}">
  <input type="search" name="q" value="${h(q)}" placeholder="Search name, agency, email, phone, order number or product" aria-label="Search"><button type="submit">Search</button>${q ? ` <a href="/admin?tab=${tab}&amp;status=${h(cur)}">Clear</a>` : ''}</form>`;
}

const matches = (q, parts) => !q || parts.join(' ').toLowerCase().includes(q.toLowerCase());

function stageBtn(csrf, o, to, label, cls = '') {
  return `<form method="post" style="display:inline"><input type="hidden" name="action" value="stage"><input type="hidden" name="csrf" value="${h(csrf)}"><input type="hidden" name="order" value="${h(o.order)}"><input type="hidden" name="to" value="${to}"><button type="submit"${cls ? ` class="${cls}"` : ''}>${label}</button></form>`;
}

function timeline(o) {
  const hist = Array.isArray(o.history) && o.history.length ? o.history : [{ status: 'pending', at: o.created, by: 'website' }];
  return `<ol class="tl">${hist.map((e) => `<li><b>${h(STAGE_LABEL[LEGACY[e.status] || e.status] || e.status)}</b> <span>${h(when(e.at))}${e.by ? ` · ${h(e.by)}` : ''}</span></li>`).join('')}</ol>`;
}
const LEGACY = { new: 'pending', processing: 'active', fulfilled: 'delivered' };

function orderCard(o, csrf) {
  const cu = o.customer || {};
  const st = orderStage(o);
  const items = (o.items || []).map((l, i) => `<div class="item">
      <h4>${i + 1}. ${h(l.product)} <small>· ${h(l.campaign)} · ${h(l.tier_name)}</small></h4>
      <small>${Number(l.packs)} × ${Number(l.pack_qty)} ${h(l.unit_label)} = ${Number(l.units)} ${h(l.unit_label)} @ $${Number(l.unit_price).toFixed(2)} each · subtotal <b>$${fmtMoney(l.subtotal)}</b></small>
      ${(l.meta || []).length ? `<div class="cfg">${l.meta.map((r) => `<div><span>${h(r[0])}</span>${h(r[1])}</div>`).join('')}</div>` : ''}
      <div class="cfg">${(l.config || []).map((r) => `<div><span>${h(r.label)}</span>${h(r.display)}</div>`).join('')}</div>
    </div>`).join('');
  const actions = {
    pending: stageBtn(csrf, o, 'active', 'Confirm: payment received, start order') + stageBtn(csrf, o, 'cancelled', 'Cancel order', 'ghost'),
    active: stageBtn(csrf, o, 'delivered', 'Complete: mark delivered') + stageBtn(csrf, o, 'pending', 'Move back to Pending', 'ghost'),
    delivered: stageBtn(csrf, o, 'active', 'Reopen as Active', 'ghost'),
    cancelled: stageBtn(csrf, o, 'pending', 'Restore to Pending', 'ghost'),
  }[st];
  const opt = (list, cur) => list.map((s) => `<option${cur === s ? ' selected' : ''}>${s}</option>`).join('');
  return `<details class="card">
    <summary><b>${h(o.order)}</b><span>${h(cu.name)} · ${h(cu.agency)}</span>
      <span class="pill st-${st}">${STAGE_LABEL[st]}</span><span class="pill ${h(o.payment_status)}">${h(o.payment_status)}</span>
      <small class="mut">${h(when(o.created))}</small><span class="sp">$${fmtMoney(o.total)}</span></summary>
    <div class="body">
      <div class="acts">${actions}</div>
      <h3>Customer</h3>
      <div class="grid">
        <div><span>Name</span>${h(cu.name)}</div><div><span>Agency</span>${h(cu.agency)}</div>
        <div><span>Phone</span><a href="tel:${h(String(cu.phone || '').replace(/\D/g, ''))}">${h(cu.phone)}</a></div>
        <div><span>Email</span><a href="mailto:${h(cu.email)}">${h(cu.email)}</a></div>
        <div style="grid-column:1/-1"><span>Licensed states (${(cu.states || []).length})</span>${h((cu.states || []).join(', '))}</div>
      </div>
      <h3>Order</h3>
      <div class="grid">
        <div><span>Order number</span>${h(o.order)}</div><div><span>Placed</span>${h(when(o.created))}</div>
        <div><span>Payment method</span>${h(o.payment_method)} (${h(o.payment_mode)})</div>
        <div><span>Payment status</span>${h(o.payment_status)}${o.paid_at ? ` · ${h(when(o.paid_at))}` : ''}${o.marked_paid_by ? ` · by ${h(o.marked_paid_by)}` : ''}</div>
      </div>
      <h3>Status history</h3>${timeline(o)}
      <h3>Products &amp; configuration</h3>${items}
      <div class="tot"><span>Subtotal <b>$${fmtMoney(o.subtotal)}</b></span><span>Discounts <b>$${fmtMoney(o.discounts)}</b></span><span>Total <b>$${fmtMoney(o.total)}</b></span></div>
      <form class="upd" method="post">
        <input type="hidden" name="action" value="update"><input type="hidden" name="csrf" value="${h(csrf)}"><input type="hidden" name="order" value="${h(o.order)}">
        <label>Payment status (manual correction)<br><select name="payment_status">${opt(['unpaid', 'paid', 'refunded'], o.payment_status)}</select></label>
        <button type="submit" class="ghost">Save payment status</button>
      </form>
    </div></details>`;
}

function ordersPage(orders, csrf, msg, errs = [], status = 'pending', q = '') {
  const counts = { all: orders.length };
  for (const s of ORDER_STAGES) counts[s] = 0;
  for (const o of orders) counts[orderStage(o)]++;
  const shown = orders.filter((o) => (status === 'all' || orderStage(o) === status) && matches(q, [o.order, o.customer?.name, o.customer?.agency, o.customer?.email, o.customer?.phone, ...(o.items || []).map((l) => `${l.product} ${l.tier_name}`)]));
  const revenue = orders.filter((o) => o.payment_status === 'paid').reduce((s, o) => s + Number(o.total || 0), 0);
  return page(`${nav('orders', csrf)}
${msg ? `<div class="msg">${h(msg)}</div>` : ''}
<h2>Orders</h2>
${tabsAndSearch('orders', STAGE_LABEL, counts, status, q)}
<p class="mut">${STAGE_HELP[status]} Paid so far: <b style="color:var(--txt)">$${fmtMoney(revenue)}</b></p>
${shown.length ? shown.map((o) => orderCard(o, csrf)).join('') : `<div class="card" style="padding:22px;color:var(--mut)">${q ? 'No orders match your search.' : `No ${STAGE_LABEL[status].toLowerCase()} orders.`}</div>`}
${errs.length ? `<h3>Recent email errors (last 30 days)</h3><pre>${errs.map((e) => h(e)).join('\n')}</pre>` : ''}`);
}

function apptBtn(csrf, a, to, label, cls = '') {
  return `<form method="post" style="display:inline"><input type="hidden" name="action" value="appt"><input type="hidden" name="csrf" value="${h(csrf)}"><input type="hidden" name="id" value="${h(a.id)}"><input type="hidden" name="to" value="${to}"><button type="submit"${cls ? ` class="${cls}"` : ''}>${label}</button></form>`;
}

function apptCard(a, csrf) {
  const st = APPT_STAGES.includes(a.status) ? a.status : 'new';
  const actions = {
    new: apptBtn(csrf, a, 'contacted', 'Mark contacted') + apptBtn(csrf, a, 'closed', 'Close', 'ghost'),
    contacted: apptBtn(csrf, a, 'closed', 'Close') + apptBtn(csrf, a, 'new', 'Back to New', 'ghost'),
    closed: apptBtn(csrf, a, 'new', 'Reopen', 'ghost'),
  }[st];
  const hist = Array.isArray(a.history) && a.history.length ? a.history : [{ status: 'new', at: a.created, by: 'website' }];
  return `<details class="card">
    <summary><b>${h(a.name)}</b><span>${h(a.company || '')}</span><span class="pill st-${st}">${APPT_LABEL[st]}</span><span class="pill">${h(a.source || 'website form')}</span>
      <small class="mut">${h(when(a.created))}</small></summary>
    <div class="body">
      <div class="acts">${actions}</div>
      <div class="grid">
        <div><span>Name</span>${h(a.name)}</div><div><span>Company</span>${h(a.company || 'Not provided')}</div>
        <div><span>Email</span><a href="mailto:${h(a.email)}">${h(a.email)}</a></div>
        <div><span>Phone / WhatsApp</span>${a.phone ? `<a href="tel:${h(String(a.phone).replace(/[^\d+]/g, ''))}">${h(a.phone)}</a>` : 'Not provided'}</div>
        <div><span>Interested in</span>${h(a.service || 'Not selected')}</div><div><span>Package</span>${h(a.package || 'None selected')}</div>
        <div><span>Preferred date</span>${h(a.date || 'Not provided')}</div><div><span>Submitted</span>${h(when(a.created))}</div>
        <div style="grid-column:1/-1"><span>Message</span><div style="white-space:pre-wrap">${h(a.message || 'No message provided')}</div></div>
      </div>
      <h3>Status history</h3><ol class="tl">${hist.map((e) => `<li><b>${h(APPT_LABEL[e.status] || e.status)}</b> <span>${h(when(e.at))}${e.by ? ` · ${h(e.by)}` : ''}</span></li>`).join('')}</ol>
    </div></details>`;
}

function apptsPage(appts, csrf, msg, status = 'new', q = '') {
  const counts = { all: appts.length };
  for (const s of APPT_STAGES) counts[s] = 0;
  for (const a of appts) counts[APPT_STAGES.includes(a.status) ? a.status : 'new']++;
  const shown = appts.filter((a) => (status === 'all' || (APPT_STAGES.includes(a.status) ? a.status : 'new') === status) && matches(q, [a.name, a.company, a.email, a.phone, a.service, a.package, a.source, a.message]));
  return page(`${nav('appointments', csrf)}
${msg ? `<div class="msg">${h(msg)}</div>` : ''}
<h2>Appointments</h2>
${tabsAndSearch('appointments', APPT_LABEL, counts, status, q)}
<p class="mut">Requests from the appointment forms and the website chat assistant.</p>
${shown.length ? shown.map((a) => apptCard(a, csrf)).join('') : `<div class="card" style="padding:22px;color:var(--mut)">${q ? 'No appointments match your search.' : `No ${APPT_LABEL[status].toLowerCase()} appointments.`}</div>`}`);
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
  return page(`${nav('aged', csrf)}
<h2>Aged leads</h2>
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
  const tab = url.searchParams.get('tab') || 'orders';
  const q = String(url.searchParams.get('q') || '').trim().slice(0, 100);
  const status = url.searchParams.get('status') || '';
  if (tab === 'aged') return agedPage(await agedCfg(env), csrf, msg);
  if (tab === 'appointments') return apptsPage(await listAppts(env), csrf, msg, [...APPT_STAGES, 'all'].includes(status) ? status : 'new', q);
  const errs = [];
  if (env.STORE) {
    const r = await env.STORE.list({ prefix: 'err:' });
    for (const k of r.keys.map((x) => x.name).sort().reverse().slice(0, 6)) errs.push(`${k.slice(4, 23)}  ${await env.STORE.get(k)}`);
  }
  return ordersPage(await listOrders(env), csrf, msg, errs, [...ORDER_STAGES, 'all'].includes(status) ? status : 'pending', q);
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

  if (f.action === 'stage') {
    const o = await loadOrder(env, f.order);
    if (!o) return redirect('/admin?msg=' + encodeURIComponent('Order not found.'));
    const to = String(f.to || '');
    if (setOrderStage(o, to, 'admin')) await saveOrder(env, o);
    const done = { active: 'confirmed and moved to Active', delivered: 'completed and moved to Delivered', pending: 'moved to Pending', cancelled: 'cancelled' }[to] || 'unchanged';
    return redirect(`/admin?tab=orders&status=${ORDER_STAGES.includes(to) ? to : 'pending'}&msg=` + encodeURIComponent(`Order ${o.order} ${done}.`));
  }

  if (f.action === 'appt') {
    const a = await loadAppt(env, f.id);
    if (!a) return redirect('/admin?tab=appointments&msg=' + encodeURIComponent('Appointment not found.'));
    const to = String(f.to || '');
    if (APPT_STAGES.includes(to) && a.status !== to) {
      a.history = Array.isArray(a.history) ? a.history : [{ status: 'new', at: a.created, by: 'website' }];
      a.history.push({ status: to, at: new Date().toISOString(), by: 'admin' });
      a.status = to;
      await saveAppt(env, a);
    }
    return redirect(`/admin?tab=appointments&status=${APPT_STAGES.includes(to) ? to : 'new'}&msg=` + encodeURIComponent(`${a.name}: ${to || 'unchanged'}.`));
  }

  if (f.action === 'update') {
    const o = await loadOrder(env, f.order);
    if (!o) return redirect('/admin?msg=' + encodeURIComponent('Order not found.'));
    if (ORDER_STAGES.includes(f.order_status)) setOrderStage(o, f.order_status, 'admin');
    if (['unpaid', 'paid', 'refunded'].includes(f.payment_status)) {
      if (f.payment_status === 'paid' && o.payment_status !== 'paid') { o.paid_at = new Date().toISOString(); o.marked_paid_by = 'admin'; }
      o.payment_status = f.payment_status;
    }
    await saveOrder(env, o);
    return redirect(`/admin?tab=orders&status=${orderStage(o)}&msg=` + encodeURIComponent(`Updated ${o.order}`));
  }
  return redirect('/admin');
}
