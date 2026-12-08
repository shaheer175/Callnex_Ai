/*
 * CallNexAI - shared backend helpers for Cloudflare Pages Functions (port of the PHP lib.php).
 * Pure functions (validation, pricing, aged math, signature check) are exported so tests can import them.
 */
import { CATALOG, FORMS, MAP, STATES, AGED_DEFAULT, SITE_URL, FROM_EMAIL, TEAM_EMAILS, CURRENCY } from './data.js';

export const MAX_BODY = 64 * 1024; // request-size limit for JSON / form posts

/* ------------------------------------------------------------------ small utils */

export function clean(v, max = 300) {
  let s = String(v ?? '').trim().replace(/[\r\n\t]/g, ' ').replace(/<[^>]*>/g, '');
  return s.slice(0, max);
}
export function cleanMultiline(v, max = 3000) {
  return String(v ?? '').trim().replace(/<[^>]*>/g, '').slice(0, max);
}
export function validEmail(v) {
  const s = String(v ?? '').trim();
  return s.length <= 254 && /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[A-Za-z]{2,}$/.test(s);
}
/** US (NANP) phone: "(555) 123-4567" or null. */
export function phoneUS(v) {
  let d = String(v ?? '').replace(/\D+/g, '');
  if (d.length === 11 && d[0] === '1') d = d.slice(1);
  if (d.length !== 10 || d[0] < '2' || d[3] < '2') return null;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}
export function fmtMoney(x) {
  const n = Number(x);
  return Math.abs(n - Math.round(n)) < 0.005
    ? Math.round(n).toLocaleString('en-US')
    : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
/** HTML escape for server-rendered admin pages. */
export function h(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=UTF-8', 'Cache-Control': 'no-store', ...extra },
  });
}

/** Reject cross-site browser posts (CORS same-origin only). Requests without Origin (curl, server) are allowed. */
export function sameOrigin(request) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

/** Read JSON or form body with a size limit. Returns {fields} or {error, status}. */
export async function readBody(request, limit = MAX_BODY) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > limit) return { error: 'Request too large.', status: 413 };
  const raw = await request.arrayBuffer();
  if (raw.byteLength > limit) return { error: 'Request too large.', status: 413 };
  const type = request.headers.get('Content-Type') || '';
  if (type.includes('application/json')) {
    try {
      const d = JSON.parse(new TextDecoder().decode(raw) || '{}');
      return { fields: d && typeof d === 'object' && !Array.isArray(d) ? d : {} };
    } catch {
      return { fields: {} };
    }
  }
  if (type.includes('multipart/form-data') || type.includes('application/x-www-form-urlencoded')) {
    const fd = await new Response(raw, { headers: { 'Content-Type': type } }).formData();
    const out = {};
    for (const [k, v] of fd.entries()) if (typeof v === 'string') out[k] = v;
    return { fields: out };
  }
  return { fields: {} };
}

export function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown';
}

/** Per-IP fixed-window rate limit in KV (max hits per 60s). If KV is missing, allow. */
export async function rateLimit(env, request, bucket, max) {
  if (!env.STORE) return true;
  const win = Math.floor(Date.now() / 60000);
  const key = `rl:${bucket}:${await sha256Hex(clientIp(request))}:${win}`;
  const n = Number((await env.STORE.get(key)) || 0);
  if (n >= max) return false;
  await env.STORE.put(key, String(n + 1), { expirationTtl: 120 });
  return true;
}

export async function sha256Hex(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function timingSafeEqual(a, b) {
  a = String(a); b = String(b);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export function randomId(len = 5) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const b = crypto.getRandomValues(new Uint8Array(len));
  return [...b].map((x) => abc[x % abc.length]).join('');
}

export function teamEmails(env) {
  const list = String(env?.TEAM_EMAILS || '').split(',').map((s) => s.trim()).filter(validEmail);
  return list.length ? list : TEAM_EMAILS;
}
export function fromEmail(env) {
  return validEmail(env?.FROM_EMAIL) ? env.FROM_EMAIL : FROM_EMAIL;
}
export function siteUrl(env) {
  return (env?.SITE_URL || SITE_URL).replace(/\/$/, '');
}

/* ------------------------------------------------------------------ email (Resend) */

/**
 * Send a plain-text email through Resend (https://resend.com). Workers cannot use raw SMTP.
 * To switch provider (Brevo, Postmark, MailChannels) replace only this function.
 * Returns {ok, why}.
 */
export async function sendMail(env, to, subject, text, replyTo = '', html = '') {
  // lower-case: Resend compares addresses exactly ("Shaheer..." was rejected as not the account owner's)
  to = [...new Set((Array.isArray(to) ? to : [to]).filter(validEmail).map((e) => String(e).trim().toLowerCase()))];
  if (!to.length) return { ok: false, why: 'No valid recipient' };
  if (!env.RESEND_API_KEY) return { ok: false, why: 'RESEND_API_KEY is not set' };
  const body = { from: `CallNexAI Website <${fromEmail(env)}>`, to, subject, text };
  if (validEmail(replyTo)) body.reply_to = replyTo;
  if (html) body.html = html;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (r.ok) return { ok: true, why: '' };
    return { ok: false, why: `Resend ${r.status}: ${(await r.text()).slice(0, 300)}` };
  } catch (e) {
    return { ok: false, why: `Resend network error: ${e && e.message}` };
  }
}

/**
 * Email every team inbox, one message per inbox, so one rejected address (for example while the
 * domain is not yet verified in Resend, when only the account owner's address is accepted)
 * does not stop the others. ok = at least one inbox accepted it.
 */
export async function notifyTeam(env, subject, text, replyTo = '') {
  const results = await Promise.all(teamEmails(env).map((to) => sendMail(env, [to], subject, text, replyTo)));
  const ok = results.some((r) => r.ok);
  return { ok, why: results.filter((r) => !r.ok).map((r) => r.why).join(' | ') };
}

/** Backup copy of every lead / event in KV (kept 180 days). */
export async function logEvent(env, type, data) {
  if (!env.STORE) return false;
  const id = `${new Date().toISOString()}-${randomId(6)}`;
  await env.STORE.put(`log:${type}:${id}`, JSON.stringify({ time: new Date().toISOString(), type, data }), { expirationTtl: 60 * 60 * 24 * 180 });
  return true;
}

export async function logError(env, msg) {
  if (!env.STORE) return;
  await env.STORE.put(`err:${new Date().toISOString()}-${randomId(4)}`, String(msg).slice(0, 1000), { expirationTtl: 60 * 60 * 24 * 30 });
}

/* ------------------------------------------------------------------ checkout form engine */

export function fieldsFor(pid) {
  const kind = MAP[pid];
  if (!kind || !FORMS[kind]) return [];
  return FORMS[kind].fields.filter((f) => f.enabled !== false && (!f.products || f.products.includes(pid)));
}
export function campaignFor(pid) {
  return FORMS[MAP[pid]]?.campaign || 'Product';
}
function optLabel(f, v) {
  return (f.options || []).find((o) => o.v === v)?.l ?? v;
}
function fieldVisible(f, vals) {
  if (!f.show_if) return true;
  const c = f.show_if, cur = vals[c.key];
  if ('eq' in c) return cur === c.eq;
  if ('has' in c) return Array.isArray(cur) && cur.includes(c.has);
  return true;
}

/**
 * Validate one product's answers. Returns [errors by key, snapshot rows].
 * The snapshot stores label + value + readable text, so old orders never change when FORMS is edited.
 */
export function validateConfig(pid, input) {
  input = input && typeof input === 'object' ? input : {};
  const fields = fieldsFor(pid);
  const errors = {}, vals = {}, snap = [];
  for (const f of fields) vals[f.key] = input[f.key] ?? f.default ?? (f.type === 'multiselect' ? [] : '');
  for (const f of fields) {
    const k = f.key;
    if (!fieldVisible(f, vals)) continue;
    const t = f.type, raw = vals[k], req = !!f.required;
    let val = null, txt = '', has = true;
    if (t === 'multiselect') {
      const ok = (f.options || []).map((o) => o.v);
      const arr = Array.isArray(raw) ? [...new Set(raw.map(String))].filter((v) => ok.includes(v)) : [];
      if (!arr.length) has = false;
      else { val = arr; txt = arr.map((v) => optLabel(f, v)).join(', '); }
    } else if (t === 'checkbox') {
      val = raw === true || raw === 'true' || raw === '1' || raw === 1;
      txt = val ? 'Yes' : 'No';
      if (!val) has = false;
    } else {
      const s = Array.isArray(raw) || (raw && typeof raw === 'object') ? '' : String(raw ?? '').trim();
      if (s === '') has = false;
      else if (t === 'phone') {
        const p = phoneUS(s);
        if (!p) { errors[k] = 'Enter a valid US phone number (10 digits).'; has = false; } else val = txt = p;
      } else if (t === 'email') {
        if (!validEmail(s)) { errors[k] = 'Enter a valid email address.'; has = false; } else val = txt = s;
      } else if (t === 'number') {
        const min = f.min ?? 0, max = f.max ?? 999999;
        if (!/^\d{1,6}$/.test(s) || +s < min || +s > max) { errors[k] = `Enter a whole number between ${min} and ${max}.`; has = false; }
        else { val = +s; txt = String(val); }
      } else if (t === 'select' || t === 'radio') {
        if (!(f.options || []).some((o) => o.v === s)) { errors[k] = 'Please choose one of the options.'; has = false; }
        else { val = s; txt = optLabel(f, s); }
      } else if (t === 'date') {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) { errors[k] = 'Enter a valid date.'; has = false; } else val = txt = s;
      } else if (t === 'time') {
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) { errors[k] = 'Enter a valid time.'; has = false; } else val = txt = s;
      } else {
        val = txt = clean(s, f.max ?? 200);
      }
    }
    if (!has) {
      if (!errors[k] && req) errors[k] = t === 'multiselect' ? 'Please select at least one option.' : 'This field is required.';
      continue;
    }
    snap.push({ key: k, label: f.label, value: val, display: txt });
  }
  return [errors, snap];
}

/* ------------------------------------------------------------------ aged leads */

/** Merge admin overrides (KV "aged") over AGED_DEFAULT. */
export function mergeAged(override) {
  const c = structuredClone(AGED_DEFAULT);
  const o = override && typeof override === 'object' ? override : null;
  if (!o) return c;
  if (o.min_order != null) c.min_order = o.min_order;
  if (Array.isArray(o.budgets) && o.budgets.length) c.budgets = o.budgets;
  for (const [sid, sv] of Object.entries(o.services || {})) {
    if (!c.services[sid] || !sv || typeof sv !== 'object') continue;
    if ('enabled' in sv) c.services[sid].enabled = !!sv.enabled;
    for (const [aid, ag] of Object.entries(sv.ages || {})) {
      const base = c.services[sid].ages[aid];
      if (!base || !ag || typeof ag !== 'object') continue;
      for (const [k, v] of Object.entries(ag)) {
        if (k === 'label') continue;
        if ((k === 'shared' || k === 'exclusive') && v && typeof v === 'object') base[k] = { ...base[k], ...v };
        else base[k] = v;
      }
    }
  }
  return c;
}

export async function agedCfg(env) {
  let o = null;
  if (env.STORE) {
    try { o = JSON.parse((await env.STORE.get('aged')) || 'null'); } catch { o = null; }
  }
  return mergeAged(o);
}

export function agedCents(v) {
  if (v === null || v === undefined || v === '' || !isFinite(Number(v)) || Number(v) <= 0) return null;
  return Math.round(Number(v) * 100);
}

export function agedLabel(c, sid, aid, dist) {
  const name = c.services[sid]?.name ?? sid;
  const age = c.services[sid]?.ages?.[aid]?.label ?? aid;
  return `${name} Aged Leads (${age}, ${dist.charAt(0).toUpperCase()}${dist.slice(1)})`;
}

/** One aged plan for a budget. leads = ceil(budget/price), total = leads x price (never below budget). */
export function agedPlan(c, sid, aid, dist, budget) {
  const sv = c.services[sid], ag = sv?.ages?.[aid];
  if (!sv || !ag || !sv.enabled || !ag.enabled || !['shared', 'exclusive'].includes(dist)) return { ok: false, reason: 'unavailable' };
  budget = Number(budget);
  if (!Number.isInteger(budget) || !c.budgets.map(Number).includes(budget) || budget < Number(c.min_order)) return { ok: false, reason: 'budget' };
  const cents = agedCents(ag[dist]?.price);
  if (cents === null) return { ok: false, reason: 'not_offered' };
  const qty = Math.ceil((budget * 100) / cents);
  const stock = ag[dist]?.stock;
  if (stock !== null && stock !== undefined && stock !== '' && Number(stock) < qty) {
    return { ok: false, reason: Number(stock) <= 0 ? 'unavailable' : 'limited', qty, max: Math.max(0, Number(stock)) };
  }
  return {
    ok: true, qty, cents, price: cents / 100, total: (qty * cents) / 100, total_cents: qty * cents, over: (qty * cents) / 100 - budget,
    age_label: ag.label, sold_before: String(ag.sold_before || ''), generated: String(ag.generated || ''),
    source: String(ag.source || ''), states: String(ag.states || ''),
  };
}

/** Public JSON for the aged page and cart (no secrets). */
export function agedPublic(c) {
  const out = { min_order: Number(c.min_order), budgets: c.budgets.map(Number), services: {} };
  for (const [sid, sv] of Object.entries(c.services)) {
    if (!sv.enabled) continue;
    const list = [];
    for (const [aid, ag] of Object.entries(sv.ages)) {
      if (!ag.enabled) continue;
      const d = {};
      for (const dist of ['shared', 'exclusive']) {
        const cents = agedCents(ag[dist]?.price);
        if (cents === null) continue;
        const st = ag[dist]?.stock;
        d[dist] = { cents, max: st === null || st === undefined || st === '' ? null : Math.max(0, Number(st)) };
      }
      if (!Object.keys(d).length) continue;
      list.push({ id: aid, label: ag.label, dist: d, sold_before: String(ag.sold_before || ''), generated: String(ag.generated || ''),
        source: String(ag.source || ''), states: String(ag.states || '') });
    }
    if (list.length) out.services[sid] = { id: sid, name: sv.name, short: sv.short, desc: sv.desc, ages: list };
  }
  return out;
}

/** Package catalog with the admin's saved prices (KV key "pricing") applied over the defaults in data.js. */
export async function catalogCfg(env) {
  let saved = null;
  try { saved = env?.STORE ? JSON.parse((await env.STORE.get('pricing')) || 'null') : null; } catch { saved = null; }
  return mergePricing(saved);
}
export function mergePricing(saved) {
  const out = JSON.parse(JSON.stringify(CATALOG));
  if (!saved || typeof saved !== 'object') return out;
  for (const [pid, p] of Object.entries(out)) {
    if (p.quote || !p.tiers) continue;
    for (const [tid, t] of Object.entries(p.tiers)) {
      const v = saved[pid]?.[tid];
      if (!v) continue;
      const qty = Number(v.qty), total = Number(v.total);
      if (Number.isInteger(qty) && qty >= 1 && qty <= 100000) t.qty = qty;
      if (Number.isFinite(total) && total >= 1 && total <= 1000000) t.total = Math.round(total * 100) / 100;
    }
  }
  return out;
}
/** Read the pricing form (fields p_<pid>_<tier>_qty / _total). Returns {pricing, errors}. Invalid cells keep nothing and are reported. */
export function pricingFromForm(f) {
  const pricing = {}, errors = [];
  for (const [pid, p] of Object.entries(CATALOG)) {
    if (p.quote || !p.tiers) continue;
    for (const [tid, t] of Object.entries(p.tiers)) {
      const k = `p_${pid}_${tid}_`;
      const qs = String(f[`${k}qty`] ?? '').trim(), ts = String(f[`${k}total`] ?? '').replace(/[$,\s]/g, '');
      const qty = Number(qs), total = Number(ts);
      if (!/^\d+$/.test(qs) || qty < 1 || qty > 100000) { errors.push(`${p.name} ${t.name}: quantity must be a whole number from 1 to 100,000.`); continue; }
      if (!/^\d+(\.\d{1,2})?$/.test(ts) || total < 1 || total > 1000000) { errors.push(`${p.name} ${t.name}: package price must be between $1 and $1,000,000.`); continue; }
      (pricing[pid] ||= {})[tid] = { qty, total: Math.round(total * 100) / 100 };
    }
  }
  return { pricing, errors };
}

export function publicCatalog(catalog = CATALOG) {
  return Object.entries(catalog).map(([id, p]) => ({
    id, name: p.name, unit: p.unit, label: p.label || `${p.unit}s`, quote: !!p.quote,
    tiers: Object.fromEntries(Object.entries(p.tiers || {}).map(([k, t]) => [k, { name: t.name, qty: t.qty, total: t.total }])),
  }));
}

/* ------------------------------------------------------------------ orders */

/**
 * Validate + re-price an order (pure). Returns {status, body} on failure or {lines, customer, subtotal} on success.
 * Any price, total or budget sent by the browser is ignored or validated against server data.
 */
export function buildOrder(input, aged, catalog = CATALOG, offers = [], ctx = {}) {
  const cu = input && typeof input.customer === 'object' && input.customer ? input.customer : {};
  const errors = { customer: {}, items: {} };
  const name = clean(cu.name, 120), agency = clean(cu.agency, 160);
  const email = String(cu.email ?? '').trim(), phone = phoneUS(cu.phone);
  const states = [...new Set((Array.isArray(cu.states) ? cu.states : []).map((s) => String(s).trim().toUpperCase()).filter((s) => STATES[s]))];
  if (!name) errors.customer.name = 'Please enter your full name.';
  if (!agency) errors.customer.agency = 'Please enter your agency name.';
  if (!phone) errors.customer.phone = 'Enter a valid US phone number (10 digits).';
  if (!validEmail(email)) errors.customer.email = 'Enter a valid email address.';
  if (!states.length) errors.customer.states = 'Select at least one licensed state.';

  const lines = [], seen = new Set();
  let subtotal = 0;
  for (const it of Array.isArray(input?.items) ? input.items : []) {
    if (!it || typeof it !== 'object' || lines.length >= 20) continue;
    let lid = String(it.lid ?? '').replace(/[^a-z0-9]/gi, '').slice(0, 24) || `l${lines.length + 1}`;
    if (seen.has(lid)) lid += lines.length;
    seen.add(lid);
    const q = Math.max(1, Math.min(20, parseInt(it.q, 10) || 1));
    const id = String(it.id ?? '');
    if (id.startsWith('aged:')) {
      const [, sid = '', aid = '', dist = ''] = id.split(':');
      const budget = Number(it.b);
      const plan = agedPlan(aged, sid, aid, dist, budget);
      if (!plan.ok) {
        const why = plan.reason === 'limited' ? `only ${plan.max} leads left` : plan.reason === 'budget' ? 'invalid budget' : 'currently unavailable';
        return { status: 409, body: { ok: false, error: `${agedLabel(aged, sid, aid, dist)} is no longer available for that budget (${why}). Please remove it from your cart and choose another plan.` } };
      }
      const [e, snap] = validateConfig('aged', it.config);
      if (Object.keys(e).length) errors.items[lid] = e;
      const D = dist.charAt(0).toUpperCase() + dist.slice(1);
      const meta = [['Lead age', plan.age_label], ['Distribution', D], ['Selected budget', `$${fmtMoney(budget)}`]];
      if (plan.sold_before) meta.push(['Previously sold', plan.sold_before === 'never_sold' ? 'Never previously sold' : 'Previously sold']);
      if (plan.generated) meta.push(['Lead generation date', plan.generated]);
      if (plan.source) meta.push(['Source', plan.source]);
      meta.push(['Available states', plan.states || 'Confirmed by our team with your order']);
      lines.push({
        lid, product_id: 'aged', product: agedLabel(aged, sid, aid, dist), campaign: 'Aged Leads',
        tier: `${aid}:${dist}`, tier_name: `${plan.age_label}, ${D}`, pack_qty: plan.qty, unit_label: 'leads',
        packs: q, units: q * plan.qty, pack_price: plan.total, unit_price: plan.price,
        subtotal: (q * plan.total_cents) / 100, config: snap, meta, budget, distribution: dist, lead_age: aid, service: sid,
      });
      subtotal += q * plan.total_cents;
      continue;
    }
    const [pid = '', tier = ''] = id.split(':');
    const p = catalog[pid];
    if (!p || p.quote || !p.tiers?.[tier]) continue;
    const t = p.tiers[tier];
    const [e, snap] = validateConfig(pid, it.config);
    if (Object.keys(e).length) errors.items[lid] = e;
    lines.push({
      lid, product_id: pid, product: p.name, campaign: campaignFor(pid), tier, tier_name: t.name,
      pack_qty: t.qty, unit_label: p.label, packs: q, units: q * t.qty, pack_price: t.total,
      unit_price: Math.round((t.total / t.qty) * 100) / 100, subtotal: q * t.total, config: snap,
    });
    subtotal += q * t.total * 100;
  }
  if (!lines.length) return { status: 400, body: { ok: false, error: 'Your cart is empty.' } };
  if (Object.keys(errors.customer).length || Object.keys(errors.items).length) {
    return { status: 422, body: { ok: false, error: 'Please fix the highlighted fields.', errors } };
  }
  // Offers: the best live offer per line (auto offers + the coupon code the customer entered).
  const listSubtotal = subtotal / 100;
  let discounts = 0;
  const octx = { now: ctx.now ?? Date.now(), code: input?.coupon, subtotal: listSubtotal, firstOrder: ctx.firstOrder };
  for (const l of lines) {
    const tierKey = l.product_id === 'aged' ? l.tier : l.tier;
    const best = bestOffer(offers, l.product_id, tierKey, l.pack_price, l.pack_qty, octx);
    if (!best) continue;
    const o = best.offer;
    l.list_pack_price = l.pack_price;
    l.pack_price = Math.round((l.pack_price - best.off) * 100) / 100;
    l.discount = Math.round(l.packs * best.off * 100) / 100;
    l.bonus_units = l.packs * best.bonus;
    l.units += l.bonus_units;
    l.unit_price = Math.round((l.pack_price / (l.pack_qty + best.bonus)) * 100) / 100;
    l.subtotal = Math.round(l.packs * l.pack_price * 100) / 100;
    l.offer = { id: o.id, name: o.name, label: o.label, type: o.type, value: o.value, code: o.code || '' };
    discounts += l.discount;
  }
  return { lines, customer: { name, agency, phone, email, states }, subtotal: listSubtotal, discounts: Math.round(discounts * 100) / 100 };
}

export function orderEmailText(o, payLabel = '', mode = '', forCustomer = false) {
  const cu = o.customer;
  let t = `${forCustomer ? '' : 'NEW ORDER '}Order ${o.order}\n\n`;
  t += `CUSTOMER\n  Name: ${cu.name}\n  Agency: ${cu.agency}\n  Phone: ${cu.phone}\n  Email: ${cu.email}\n  Licensed states: ${cu.states.join(', ')}\n\n`;
  t += 'PRODUCTS\n';
  o.items.forEach((l, i) => {
    t += `  ${i + 1}. ${l.product} [${l.campaign}] - ${l.tier_name}\n`
      + `     ${l.packs} x ${l.pack_qty} ${l.unit_label} = ${l.units} ${l.unit_label} @ $${Number(l.unit_price).toFixed(2)} each\n`
      + `     Subtotal: $${fmtMoney(l.subtotal)}\n`;
    if (l.offer) t += `     Offer: ${l.offer.label}${l.discount ? ` (saved $${fmtMoney(l.discount)})` : ''}${l.bonus_units ? ` (+${l.bonus_units} bonus ${l.unit_label} included above)` : ''}${l.offer.code ? ` [code ${l.offer.code}]` : ''}\n`;
    for (const r of l.meta || []) t += `       * ${r[0]}: ${r[1]}\n`;
    for (const r of l.config) t += `       - ${r.label}: ${r.display}\n`;
    t += '\n';
  });
  t += `Subtotal: $${fmtMoney(o.subtotal)}\nDiscounts: $${fmtMoney(o.discounts)}\nORDER TOTAL: $${fmtMoney(o.total)} USD\n`;
  if (payLabel) t += `Payment method: ${payLabel}${mode === 'stripe' && !forCustomer ? ' (sent to Stripe - status becomes PAID only after Stripe confirms)' : ''}\n`;
  t += `Payment status: ${String(o.payment_status).toUpperCase()}\n`;
  return t;
}

export const ORDER_RE = /^CNX-[0-9]{6}-[A-Z0-9]{5}$/;

export async function saveOrder(env, o) {
  if (!env.STORE || !ORDER_RE.test(o.order)) return false;
  await env.STORE.put(`order:${o.order}`, JSON.stringify(o), { metadata: { created: o.created } });
  return true;
}
export async function loadOrder(env, id) {
  if (!env.STORE || !ORDER_RE.test(String(id))) return null;
  try { return JSON.parse((await env.STORE.get(`order:${id}`)) || 'null'); } catch { return null; }
}
export async function listOrders(env) {
  if (!env.STORE) return [];
  const keys = [];
  let cursor;
  do {
    const r = await env.STORE.list({ prefix: 'order:', cursor });
    keys.push(...r.keys.map((k) => k.name));
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor && keys.length < 1000);
  const out = [];
  for (const k of keys) {
    try { const o = JSON.parse((await env.STORE.get(k)) || 'null'); if (o) out.push(o); } catch { /* skip */ }
  }
  return out.sort((a, b) => String(b.created).localeCompare(String(a.created)));
}

export function newOrderId(now = new Date()) {
  const y = String(now.getUTCFullYear()).slice(2), m = String(now.getUTCMonth() + 1).padStart(2, '0'), d = String(now.getUTCDate()).padStart(2, '0');
  return `CNX-${y}${m}${d}-${randomId(5)}`;
}

/* ------------------------------------------------------------------ Stripe */

/** Flatten nested params to Stripe's form encoding (a[b][0][c]=x). */
export function stripeForm(obj, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}[${k}]` : k;
    if (v && typeof v === 'object') stripeForm(v, key, out);
    else if (v !== undefined && v !== null) out.append(key, String(v));
  }
  return out;
}

export async function createStripeSession(env, record) {
  const base = siteUrl(env);
  const params = {
    mode: 'payment',
    success_url: `${base}/checkout?paid=1&o=${record.order}`,
    cancel_url: `${base}/checkout?cancelled=1`,
    customer_email: record.customer.email,
    client_reference_id: record.order,
    metadata: { order: record.order, customer: record.customer.name },
    payment_intent_data: { metadata: { order: record.order } },
    line_items: record.items.map((l) => ({
      quantity: l.packs,
      price_data: { currency: CURRENCY, unit_amount: Math.round(l.pack_price * 100),
        product_data: { name: `${l.product} - ${l.tier_name}${l.offer ? ` (${l.offer.label})` : ''}`, description: `${l.pack_qty + (l.bonus_units ? l.bonus_units / l.packs : 0)} ${l.unit_label}` } },
    })),
  };
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: stripeForm(params).toString(),
  });
  const d = await r.json().catch(() => ({}));
  return r.ok && d.url ? { ok: true, url: d.url, id: d.id } : { ok: false, why: d?.error?.message || `HTTP ${r.status}` };
}

async function hmacHex(secret, msg) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Verify a Stripe-Signature header (t=...,v1=...) with a tolerance in seconds. */
export async function verifyStripeSignature(payload, header, secret, tolerance = 600, nowSec = Math.floor(Date.now() / 1000)) {
  if (!secret || !payload || !header) return false;
  let ts = '';
  const v1 = [];
  for (const part of String(header).split(',')) {
    const [k, v] = part.trim().split('=', 2);
    if (k === 't') ts = v;
    if (k === 'v1' && v) v1.push(v);
  }
  if (!ts || !/^\d+$/.test(ts) || Math.abs(nowSec - Number(ts)) > tolerance || !v1.length) return false;
  const expected = await hmacHex(secret, `${ts}.${payload}`);
  return v1.some((s) => timingSafeEqual(expected, s));
}
export { hmacHex };

/* ------------------------------------------------------------------ order pipeline + appointments */

/** Order pipeline: pending (new, waiting for payment) -> active (payment received, work started) -> delivered. */
export const ORDER_STAGES = ['pending', 'active', 'delivered', 'cancelled'];
const LEGACY_STAGE = { new: 'pending', processing: 'active', fulfilled: 'delivered' };
export function orderStage(o) {
  const s = String(o?.order_status || 'pending');
  return LEGACY_STAGE[s] || (ORDER_STAGES.includes(s) ? s : 'pending');
}
/** Move an order to a stage and record when it happened. Confirm (-> active) also records the payment as received. */
export function setOrderStage(o, stage, by = 'admin', now = new Date().toISOString()) {
  if (!ORDER_STAGES.includes(stage)) return false;
  const from = orderStage(o);
  if (from === stage) return false;
  o.order_status = stage;
  o.history = Array.isArray(o.history) ? o.history : [{ status: 'pending', at: o.created, by: 'website' }];
  o.history.push({ status: stage, at: now, by });
  if (stage === 'active') {
    o.confirmed_at = now;
    if (o.payment_status !== 'paid') { o.payment_status = 'paid'; o.paid_at = now; o.marked_paid_by = by; }
  }
  if (stage === 'delivered') o.delivered_at = now;
  if (stage === 'cancelled') o.cancelled_at = now;
  return true;
}

export const APPT_STAGES = ['new', 'contacted', 'closed'];
export const APPT_RE = /^\d{4}-\d\d-\d\dT[\d:.]+Z-[A-Z0-9]{6}$/;
export async function saveAppt(env, a) {
  if (!env.STORE || !APPT_RE.test(a.id)) return false;
  await env.STORE.put(`appt:${a.id}`, JSON.stringify(a));
  return true;
}
/** Appointment requests: "appt:<id>" records, plus older leads that only exist in the "log:lead:<id>" backup. */
export async function listAppts(env) {
  if (!env.STORE) return [];
  const keysOf = async (prefix) => {
    const out = []; let cursor;
    do { const r = await env.STORE.list({ prefix, cursor }); out.push(...r.keys.map((k) => k.name)); cursor = r.list_complete ? undefined : r.cursor; } while (cursor && out.length < 2000);
    return out;
  };
  const byId = new Map();
  for (const k of await keysOf('appt:')) {
    try { const a = JSON.parse((await env.STORE.get(k)) || 'null'); if (a) byId.set(a.id, a); } catch { /* skip */ }
  }
  for (const k of await keysOf('log:lead:')) {
    const id = k.slice(9);
    if (byId.has(id)) continue;
    try { const e = JSON.parse((await env.STORE.get(k)) || 'null'); if (e) byId.set(id, { id, created: e.time, status: 'new', ...e.data }); } catch { /* skip */ }
  }
  return [...byId.values()].sort((a, b) => String(b.created).localeCompare(String(a.created)));
}
export async function loadAppt(env, id) {
  if (!env.STORE || !APPT_RE.test(String(id))) return null;
  try {
    const a = JSON.parse((await env.STORE.get(`appt:${id}`)) || 'null');
    if (a) return a;
    const e = JSON.parse((await env.STORE.get(`log:lead:${id}`)) || 'null');
    return e ? { id, created: e.time, status: 'new', ...e.data } : null;
  } catch { return null; }
}

/* ------------------------------------------------------------------ admin password (PBKDF2-SHA256) */
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (s) => new Uint8Array(String(s).match(/../g).map((x) => parseInt(x, 16)));
/** Stored format: pbkdf2$<iterations>$<salt hex>$<hash hex>. Cloudflare Workers allow at most 100000 iterations. */
export async function hashPassword(password, saltHex = toHex(crypto.getRandomValues(new Uint8Array(16))), iterations = 100000) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations }, key, 256);
  return `pbkdf2$${iterations}$${saltHex}$${toHex(bits)}`;
}
export async function verifyPassword(password, stored) {
  const m = /^pbkdf2\$(\d{1,6})\$([a-f0-9]{32})\$([a-f0-9]{64})$/.exec(String(stored || ''));
  if (!m || !password) return false;
  return timingSafeEqual(await hashPassword(password, m[2], Number(m[1])), String(stored));
}

/* ------------------------------------------------------------------ offers (sales, bonuses, coupon codes) */
/*
 * KV key "offers" = array of:
 *  { id, name, label, type: 'percent'|'flat'|'bonus', value, scope: [] | ['fe-leads', 'fe-leads:starter', 'aged', ...],
 *    code: '' (automatic) | 'CODE', starts: ISO|'', ends: ISO|'', first_order, min_subtotal, show_bar, enabled, created }
 * percent = % off each package, flat = $ off each package, bonus = % extra units free in each package.
 * One offer per cart line: the one worth the most. Never more than 90% off a package.
 */
export const OFFER_TYPES = ['percent', 'flat', 'bonus'];
export async function loadOffers(env) {
  try { const a = env?.STORE ? JSON.parse((await env.STORE.get('offers')) || '[]') : []; return Array.isArray(a) ? a : []; } catch { return []; }
}
export async function saveOffers(env, list) { await env.STORE.put('offers', JSON.stringify(list.slice(0, 100))); }

export function offerState(o, now = Date.now()) {
  if (!o.enabled) return 'off';
  if (o.starts && now < Date.parse(o.starts)) return 'scheduled';
  if (o.ends && now >= Date.parse(o.ends)) return 'ended';
  return 'live';
}
export function offerInScope(o, pid, tier) {
  const sc = Array.isArray(o.scope) ? o.scope : [];
  if (!sc.length) return pid !== 'aged';
  return sc.includes(pid) || sc.includes(`${pid}:${tier}`);
}
/** Value of an offer on one package: {off (USD per package), bonus (extra units per package), worth (USD)}. */
export function offerValue(o, packPrice, packQty) {
  const v = Number(o.value) || 0;
  if (o.type === 'bonus') {
    const bonus = Math.floor((packQty * v) / 100);
    return { off: 0, bonus, worth: bonus * (packPrice / packQty) };
  }
  let off = o.type === 'percent' ? (packPrice * v) / 100 : v;
  off = Math.min(Math.round(off * 100) / 100, Math.floor(packPrice * 90) / 100);
  return { off: Math.max(0, off), bonus: 0, worth: Math.max(0, off) };
}
/** Pick the best usable offer for a line. ctx = {now, code, subtotal, firstOrder}. */
export function bestOffer(offers, pid, tier, packPrice, packQty, ctx = {}) {
  const code = String(ctx.code || '').trim().toUpperCase();
  let best = null;
  for (const o of offers || []) {
    if (offerState(o, ctx.now) !== 'live' || !offerInScope(o, pid, tier)) continue;
    if (o.code && o.code.toUpperCase() !== code) continue;
    if (o.first_order && ctx.firstOrder === false) continue;
    if (Number(o.min_subtotal) > 0 && Number(ctx.subtotal || 0) < Number(o.min_subtotal)) continue;
    const val = offerValue(o, packPrice, packQty);
    if (val.worth <= 0) continue;
    if (!best || val.worth > best.worth) best = { ...val, offer: o };
  }
  return best;
}
/** What the website may know about an offer (coupon codes are never listed). */
export function offerPublic(o) {
  return { id: o.id, name: o.name, label: o.label || o.name, type: o.type, value: Number(o.value), scope: o.scope || [], ends: o.ends || '',
    first_order: !!o.first_order, min_subtotal: Number(o.min_subtotal) || 0, show_bar: !!o.show_bar, code: !!o.code };
}
/** Read the admin offer form. Returns {offer} or {error}. Times arrive as datetime-local + the browser's offset in minutes. */
export function offerFromForm(f, now = new Date()) {
  const name = clean(f.name, 80), label = clean(f.label, 40);
  const type = OFFER_TYPES.includes(f.type) ? f.type : '';
  const value = Number(String(f.value ?? '').replace(/[$,%\s]/g, ''));
  if (!name) return { error: 'Give the offer a name.' };
  if (!type) return { error: 'Choose the offer type.' };
  if (!Number.isFinite(value) || value <= 0) return { error: 'Enter a discount or bonus value above 0.' };
  if (type === 'percent' && value > 90) return { error: 'Percent off can be at most 90%.' };
  if (type === 'bonus' && value > 200) return { error: 'Bonus can be at most 200% extra.' };
  if (type === 'flat' && value > 100000) return { error: 'Flat discount is too large.' };
  const code = String(f.code ?? '').trim().toUpperCase();
  if (code && !/^[A-Z0-9_-]{3,24}$/.test(code)) return { error: 'Coupon code: 3 to 24 letters, numbers, - or _.' };
  const tzo = Math.max(-840, Math.min(840, parseInt(f.tzo, 10) || 0));
  const when = (v) => {
    v = String(v ?? '').trim();
    if (!v) return '';
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v)) return null;
    const t = Date.parse(`${v}:00Z`) + tzo * 60000;
    return Number.isFinite(t) ? new Date(t).toISOString() : null;
  };
  const starts = when(f.starts), ends = when(f.ends);
  if (starts === null || ends === null) return { error: 'Check the start and end dates.' };
  if (starts && ends && Date.parse(ends) <= Date.parse(starts)) return { error: 'The end must be after the start.' };
  const valid = new Set([...Object.keys(CATALOG).filter((k) => !CATALOG[k].quote), 'aged']);
  const scope = [...valid].filter((k) => f[`scope_${k}`]);
  const min = Number(String(f.min_subtotal ?? '').replace(/[$,\s]/g, '')) || 0;
  return { offer: {
    id: /^[a-z0-9]{6,12}$/.test(String(f.id || '')) ? String(f.id) : randomId(8).toLowerCase(),
    name, label: label || name, type, value: Math.round(value * 100) / 100, scope, code, starts, ends,
    first_order: !!f.first_order, min_subtotal: Math.max(0, Math.round(min * 100) / 100), show_bar: !!f.show_bar,
    enabled: !!f.enabled, created: now.toISOString(),
  } };
}

/* ------------------------------------------------------------------ manual payment methods (Zelle, ACH) */
/*
 * KV key "paymethods" = { zelle: { enabled, recipient, handle, note }, ach: { enabled, account_name, bank, routing, account, account_type, bank_address, note } }
 * Set in the CRM (Payments tab). The website only learns which methods are on, never the details.
 * The details go out only inside the invoice email for an order that chose that method.
 */
export const PAY_LABEL = { card: 'Credit / debit card', zelle: 'Zelle', ach: 'ACH bank transfer', invoice: 'Invoice / pay later' };
export const PAY_FIELDS = {
  zelle: [
    { k: 'recipient', label: 'Recipient name (as shown in Zelle)', max: 80, req: true },
    { k: 'handle', label: 'Zelle email or US phone number', max: 120, req: true },
    { k: 'note', label: 'Extra note for the customer (optional)', max: 300 },
  ],
  ach: [
    { k: 'account_name', label: 'Account holder name', max: 80, req: true },
    { k: 'bank', label: 'Bank name', max: 80, req: true },
    { k: 'routing', label: 'Routing number (ABA, 9 digits)', max: 9, req: true },
    { k: 'account', label: 'Account number', max: 17, req: true },
    { k: 'account_type', label: 'Account type', max: 20, req: true },
    { k: 'bank_address', label: 'Bank address (optional)', max: 160 },
    { k: 'note', label: 'Extra note for the customer (optional)', max: 300 },
  ],
};
const PAY_EMPTY = () => ({
  zelle: { enabled: false, recipient: '', handle: '', note: '' },
  ach: { enabled: false, account_name: '', bank: '', routing: '', account: '', account_type: 'Checking', bank_address: '', note: '' },
});

export async function loadPayMethods(env) {
  const out = PAY_EMPTY();
  if (!env?.STORE) return out;
  try {
    const saved = JSON.parse((await env.STORE.get('paymethods')) || 'null') || {};
    for (const m of Object.keys(out)) if (saved[m] && typeof saved[m] === 'object') Object.assign(out[m], saved[m]);
  } catch { /* defaults */ }
  return out;
}
export async function savePayMethods(env, pm) {
  if (!env?.STORE) return false;
  await env.STORE.put('paymethods', JSON.stringify(pm));
  return true;
}
/** A method is offered at checkout only when it is on and every required detail is filled. */
export function payReady(pm, m) {
  const c = pm?.[m];
  return !!(c && c.enabled && PAY_FIELDS[m].every((f) => !f.req || String(c[f.k] || '').trim()));
}
export function payPublic(pm) {
  return { card: true, zelle: payReady(pm, 'zelle'), ach: payReady(pm, 'ach') };
}

/** ABA routing number checksum (3-7-1 weights). */
export function validRouting(r) {
  const d = String(r);
  if (!/^\d{9}$/.test(d)) return false;
  const n = d.split('').map(Number);
  return (3 * (n[0] + n[3] + n[6]) + 7 * (n[1] + n[4] + n[7]) + (n[2] + n[5] + n[8])) % 10 === 0;
}

export function payMethodsFromForm(f) {
  const pm = PAY_EMPTY(), errors = [];
  for (const m of Object.keys(pm)) {
    for (const fd of PAY_FIELDS[m]) pm[m][fd.k] = (fd.k === 'note' || fd.k === 'bank_address' ? cleanMultiline : clean)(f[`${m}_${fd.k}`], fd.max).trim();
    pm[m].enabled = !!f[`${m}_enabled`];
  }
  const z = pm.zelle, a = pm.ach;
  if (z.handle && !validEmail(z.handle) && String(z.handle).replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '').length !== 10) errors.push('Zelle: enter an email address or a 10-digit US phone number.');
  a.routing = a.routing.replace(/\D/g, '');
  a.account = a.account.replace(/[\s-]/g, '');
  if (a.routing && !validRouting(a.routing)) errors.push('ACH: the routing number must be a valid 9-digit ABA number.');
  if (a.account && !/^\d{4,17}$/.test(a.account)) errors.push('ACH: the account number must be 4 to 17 digits.');
  if (!['Checking', 'Savings'].includes(a.account_type)) a.account_type = 'Checking';
  for (const m of ['zelle', 'ach']) {
    if (pm[m].enabled && !payReady(pm, m)) errors.push(`${PAY_LABEL[m]}: fill every required field before turning it on.`);
  }
  return { pm, errors };
}

/** Plain-text "how to pay" block for an invoice. */
export function payInstructionsText(pm, m, o) {
  const c = pm[m], amt = `$${fmtMoney(o.total)} USD`;
  const rows = m === 'zelle'
    ? [['Send with', 'Zelle'], ['Recipient', c.recipient], ['Zelle email / phone', c.handle], ['Amount', amt], ['Memo', o.order]]
    : [['Pay by', 'ACH bank transfer'], ['Account name', c.account_name], ['Bank', c.bank], ['Routing number', c.routing], ['Account number', c.account], ['Account type', c.account_type],
      ...(c.bank_address ? [['Bank address', c.bank_address]] : []), ['Amount', amt], ['Reference', o.order]];
  return rows;
}

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

/** Invoice email for a Zelle or ACH order: { subject, text, html }. */
export function invoiceEmail(env, o, pm) {
  const m = o.payment_method, cu = o.customer || {}, note = pm[m]?.note || '';
  const pay = payInstructionsText(pm, m, o);
  const date = String(o.created || new Date().toISOString()).slice(0, 10);
  const subject = `Invoice ${o.order} from CallNexAI - $${fmtMoney(o.total)} due (${PAY_LABEL[m]})`;
  let text = `INVOICE ${o.order}\nDate: ${date}\n\nBill to: ${cu.name}${cu.agency ? `, ${cu.agency}` : ''}\n${cu.email}\n\n`;
  for (const l of o.items || []) text += `${l.product} - ${l.tier_name} (${l.packs} x ${l.pack_qty} ${l.unit_label})  $${fmtMoney(l.subtotal)}\n`;
  text += `\nSubtotal: $${fmtMoney(o.subtotal)}\n${o.discounts ? `Discounts: -$${fmtMoney(o.discounts)}\n` : ''}AMOUNT DUE: $${fmtMoney(o.total)} USD\n\n`;
  text += `HOW TO PAY (${PAY_LABEL[m]})\n${pay.map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n`;
  if (note) text += `\n${note}\n`;
  text += `\nPlease put ${o.order} in the ${m === 'zelle' ? 'memo' : 'reference'} so we can match your payment. Your order stays pending until we confirm the payment, then our team starts onboarding.\n\nQuestions? Reply to this email or write to ${fromEmail(env)}.\n\nCallNexAI\nCallNexAI is a lead generation and customer connection provider, not an insurance carrier or agency.\n`;

  const td = 'padding:8px 0;border-bottom:1px solid #e6efe9;font-size:14px;color:#13261d';
  const items = (o.items || []).map((l) => `<tr><td style="${td}">${esc(l.product)} - ${esc(l.tier_name)}<br><span style="color:#5d7a6c;font-size:12px">${Number(l.packs)} x ${Number(l.pack_qty)} ${esc(l.unit_label)}${l.offer ? ` · ${esc(l.offer.label)}` : ''}</span></td><td style="${td};text-align:right;white-space:nowrap">$${fmtMoney(l.subtotal)}</td></tr>`).join('');
  const payRows = pay.map(([k, v]) => `<tr><td style="padding:6px 0;color:#5d7a6c;font-size:13px;width:44%">${esc(k)}</td><td style="padding:6px 0;font-size:14px;font-weight:700;color:#0b1f16">${esc(v)}</td></tr>`).join('');
  const html = `<!doctype html><html><body style="margin:0;background:#f3f7f5;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f7f5;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #dfe9e4">
<tr><td style="background:#06150f;padding:22px 26px"><span style="font-size:20px;font-weight:800;letter-spacing:2px;color:#ffffff">CALLNEX<span style="color:#38d39f">AI</span></span><span style="float:right;color:#9fc9b7;font-size:13px;line-height:28px">INVOICE</span></td></tr>
<tr><td style="padding:24px 26px 6px">
  <table role="presentation" width="100%"><tr>
    <td style="font-size:13px;color:#5d7a6c;vertical-align:top">Bill to<br><b style="color:#0b1f16;font-size:14px">${esc(cu.name)}</b>${cu.agency ? `<br>${esc(cu.agency)}` : ''}<br>${esc(cu.email)}</td>
    <td style="font-size:13px;color:#5d7a6c;text-align:right;vertical-align:top">Invoice no.<br><b style="color:#0b1f16;font-size:14px">${esc(o.order)}</b><br>Date ${esc(date)}</td>
  </tr></table>
</td></tr>
<tr><td style="padding:10px 26px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items}
  <tr><td style="padding:8px 0;font-size:13px;color:#5d7a6c">Subtotal</td><td style="padding:8px 0;text-align:right;font-size:13px">$${fmtMoney(o.subtotal)}</td></tr>
  ${o.discounts ? `<tr><td style="padding:2px 0;font-size:13px;color:#5d7a6c">Discounts</td><td style="padding:2px 0;text-align:right;font-size:13px;color:#0f9a6b">-$${fmtMoney(o.discounts)}</td></tr>` : ''}
  <tr><td style="padding:12px 0 4px;font-size:16px;font-weight:800;color:#0b1f16">Amount due</td><td style="padding:12px 0 4px;text-align:right;font-size:22px;font-weight:800;color:#0b1f16">$${fmtMoney(o.total)} USD</td></tr>
</table></td></tr>
<tr><td style="padding:8px 26px 4px"><div style="border:1px solid #bfe8d6;background:#effaf5;border-radius:12px;padding:16px 18px">
  <div style="font-size:12px;letter-spacing:1.5px;color:#0f9a6b;font-weight:700;margin-bottom:6px">HOW TO PAY · ${esc(PAY_LABEL[m]).toUpperCase()}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${payRows}</table>
  ${note ? `<p style="margin:10px 0 0;font-size:13px;color:#13261d;white-space:pre-wrap">${esc(note)}</p>` : ''}
</div></td></tr>
<tr><td style="padding:14px 26px 22px;font-size:13px;line-height:1.6;color:#13261d">Please put <b>${esc(o.order)}</b> in the ${m === 'zelle' ? 'memo' : 'reference'} so we can match your payment. Your order stays pending until we confirm the payment, then our team starts onboarding.<br><br>Questions? Reply to this email or write to <a href="mailto:${esc(fromEmail(env))}" style="color:#0f9a6b">${esc(fromEmail(env))}</a>.</td></tr>
<tr><td style="background:#f6faf8;padding:14px 26px;font-size:11px;color:#7a948a">CallNexAI is a lead generation and customer connection provider, not an insurance carrier or agency.</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}
