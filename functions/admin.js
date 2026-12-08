/*
 * /admin - CallNexAI CRM.
 *  Login: username + password (secrets ADMIN_USER and ADMIN_PASS_HASH = PBKDF2 hash, see scripts/hash-password.mjs).
 *  Session = signed HttpOnly cookie (8 h, key = ADMIN_SESSION_SECRET or ADMIN_KEY). Every POST carries a CSRF token.
 *  Dashboard: KPI cards, recent orders and appointments.
 *  Orders: pipeline Pending -> Active (admin confirms payment received + work started) -> Delivered (admin completes).
 *          Board and table views, search, detail drawer with a timestamped status history.
 *  Appointments: requests from the appointment forms + chat assistant, New -> Contacted -> Closed.
 *  Pricing: package quantities + prices -> KV key "pricing" (site, /api/packages and checkout use them).
 *  Offers: sales, bonus units and coupon codes -> KV key "offers" (shown on the site, applied at checkout on the server).
 *  Aged leads: prices, stock, previously-sold, states, on/off, budgets, min order -> KV key "aged".
 */
import { AGED_DEFAULT, CATALOG } from './_lib/data.js';
import { h, fmtMoney, clean, hmacHex, timingSafeEqual, rateLimit, agedCfg, listOrders, loadOrder, saveOrder, readBody,
  ORDER_STAGES, orderStage, setOrderStage, APPT_STAGES, listAppts, loadAppt, saveAppt, verifyPassword,
  catalogCfg, pricingFromForm, loadOffers, saveOffers, offerFromForm, offerState,
  PAY_LABEL, PAY_FIELDS, loadPayMethods, savePayMethods, payMethodsFromForm, payReady, invoiceEmail, sendMail, fromEmail, logError } from './_lib/core.js';

const COOKIE = 'cnxadmin';
const TTL = 8 * 3600;

const secret = (env) => env.ADMIN_SESSION_SECRET || env.ADMIN_KEY || '';
const configured = (env) => !!(env.ADMIN_USER && env.ADMIN_PASS_HASH && secret(env));
async function sign(env, exp) { return hmacHex(`admin:${secret(env)}`, `session.${exp}`); }
async function csrfFor(env, exp) { return hmacHex(`admin:${secret(env)}`, `csrf.${exp}`); }

/** Returns the session expiry (number) when the cookie is valid, else 0. */
export async function sessionExp(env, request) {
  if (!configured(env)) return 0;
  const m = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)cnxadmin=(\d+)\.([a-f0-9]{64})/);
  if (!m) return 0;
  const exp = Number(m[1]);
  if (exp < Date.now() / 1000) return 0;
  return timingSafeEqual(await sign(env, exp), m[2]) ? exp : 0;
}

/* ------------------------------------------------------------------ look */
const CSS = `
:root{--bg:#030d09;--side:#051510;--card:#0a1f17;--card2:#0d271d;--line:rgba(113,232,189,.16);--line2:rgba(113,232,189,.3);--mint:#71e8bd;--em:#13bd86;--txt:#e9fff6;--mut:#8db3a3;--amber:#ffd78a;--blue:#a9d4ff;--red:#ffb3b3}
*{box-sizing:border-box}html,body{margin:0}body{background:radial-gradient(1200px 600px at 85% -10%,rgba(19,189,134,.13),transparent 60%),var(--bg);color:var(--txt);font:14.5px/1.5 Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;min-height:100vh}
a{color:var(--mint);text-decoration:none}a:hover{text-decoration:underline}
.app{display:grid;grid-template-columns:232px 1fr;min-height:100vh}
.side{background:linear-gradient(180deg,#06190f,#030d09);border-right:1px solid var(--line);padding:22px 14px;position:sticky;top:0;height:100vh;display:flex;flex-direction:column;gap:4px}
.brand{display:flex;align-items:center;gap:12px;padding:4px 8px 22px;font-weight:800;font-size:17px;letter-spacing:.01em;color:var(--txt)}.brand small{display:block;font-weight:500;font-size:11.5px;color:var(--mut);letter-spacing:.08em;text-transform:uppercase}
.cube{width:30px;height:30px;position:relative;transform-style:preserve-3d;animation:spin 14s linear infinite;flex:none}
.cube i{position:absolute;inset:0;border:1.5px solid var(--mint);background:rgba(19,189,134,.14);box-shadow:inset 0 0 10px rgba(113,232,189,.35)}
.cube i:nth-child(1){transform:translateZ(15px)}.cube i:nth-child(2){transform:rotateY(180deg) translateZ(15px)}.cube i:nth-child(3){transform:rotateY(90deg) translateZ(15px)}.cube i:nth-child(4){transform:rotateY(-90deg) translateZ(15px)}.cube i:nth-child(5){transform:rotateX(90deg) translateZ(15px)}.cube i:nth-child(6){transform:rotateX(-90deg) translateZ(15px)}
.cube-wrap{perspective:240px;display:inline-grid;place-items:center;width:34px;height:34px;flex:none}.cube{display:block}
@keyframes spin{from{transform:rotateX(-22deg) rotateY(0)}to{transform:rotateX(-22deg) rotateY(360deg)}}
.side a.nv{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:11px;color:var(--mut);font-weight:600}.side a.nv:hover{background:rgba(113,232,189,.07);color:var(--txt);text-decoration:none}
.side a.nv.on{background:linear-gradient(90deg,rgba(19,189,134,.22),rgba(19,189,134,.06));color:var(--txt);box-shadow:inset 2px 0 0 var(--mint)}
.side a.nv svg{width:18px;height:18px;flex:none}.side a.nv b{margin-left:auto;font-size:11.5px;background:rgba(255,190,80,.16);color:var(--amber);padding:1px 8px;border-radius:999px}
.side form{margin-top:auto}
.main{padding:28px 32px 70px;min-width:0}
.head{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:20px}
.head h1{margin:0;font-size:24px;letter-spacing:-.01em}.mut{color:var(--mut)}
.msg{padding:11px 15px;border:1px solid var(--line2);border-radius:12px;background:rgba(19,189,134,.12);margin-bottom:18px}
.btn,button{font:inherit;font-weight:700;padding:9px 15px;border-radius:10px;border:0;background:linear-gradient(180deg,#8ff0cc,#5fdcae);color:#03231a;cursor:pointer;white-space:nowrap}
.btn.ghost,button.ghost{background:transparent;color:var(--mint);border:1px solid var(--line2)}.btn.sm,button.sm{padding:6px 11px;font-size:13px}
button:hover{filter:brightness(1.07)}
input,select,textarea{font:inherit;padding:9px 12px;border-radius:10px;border:1px solid var(--line2);background:#04140e;color:var(--txt);min-width:0}
input:focus,select:focus{outline:2px solid rgba(113,232,189,.5);outline-offset:1px}
.panel{background:linear-gradient(180deg,var(--card2),var(--card));border:1px solid var(--line);border-radius:16px;margin-bottom:16px}.pad{padding:18px}.scroll{overflow-x:auto}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:14px;margin-bottom:20px}
.kpi{position:relative;padding:18px 18px 16px;border-radius:16px;border:1px solid var(--line);background:linear-gradient(160deg,var(--card2),var(--card));overflow:hidden;transition:transform .25s,box-shadow .25s,border-color .25s;color:var(--txt)}
.kpi:hover{transform:translateY(-3px);box-shadow:0 14px 34px rgba(0,0,0,.35);border-color:var(--line2);text-decoration:none}
.kpi::after{content:"";position:absolute;right:-30px;top:-30px;width:110px;height:110px;border-radius:50%;background:radial-gradient(circle,var(--glow,rgba(19,189,134,.35)),transparent 70%)}
.kpi span{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--mut);font-weight:700}.kpi b{display:block;font-size:30px;margin-top:6px;letter-spacing:-.02em}.kpi small{color:var(--mut)}
.k-pending{--glow:rgba(255,190,80,.3)}.k-active{--glow:rgba(80,170,255,.3)}
.two{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.ph{display:flex;justify-content:space-between;align-items:center;padding:16px 18px 6px}.ph h2{margin:0;font-size:15.5px}
table{width:100%;border-collapse:collapse}th{font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);text-align:left;padding:10px 14px;font-weight:700;white-space:nowrap}
td{padding:11px 14px;border-top:1px solid var(--line);vertical-align:middle}tr.row:hover td{background:rgba(113,232,189,.04)}td a.rowlink{color:var(--txt);font-weight:700}
.pill{display:inline-block;padding:2px 10px;border-radius:999px;border:1px solid var(--line2);font-size:11.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap}
.st-pending,.st-new,.unpaid{background:rgba(255,190,80,.12);border-color:rgba(255,190,80,.45);color:var(--amber)}
.st-active,.st-contacted{background:rgba(80,170,255,.13);border-color:rgba(80,170,255,.45);color:var(--blue)}
.st-delivered,.st-closed,.paid{background:rgba(19,189,134,.2);color:var(--mint)}.st-cancelled,.refunded{background:rgba(255,90,90,.12);border-color:rgba(255,90,90,.4);color:var(--red)}
.tools{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px}.tools form{display:flex;gap:8px;flex:1 1 320px}.tools input[type=search]{flex:1}
.seg{display:inline-flex;border:1px solid var(--line2);border-radius:11px;overflow:hidden}.seg a{padding:8px 14px;color:var(--mut);font-weight:600}.seg a.on{background:rgba(113,232,189,.16);color:var(--txt)}.seg a:hover{text-decoration:none;color:var(--txt)}
.tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}.tabs a{padding:7px 13px;border-radius:999px;border:1px solid var(--line);color:var(--mut);font-weight:600}.tabs a.on{background:rgba(113,232,189,.16);border-color:var(--line2);color:var(--txt)}.tabs a:hover{text-decoration:none}.tabs a i{font-style:normal;margin-left:5px;font-size:12px;opacity:.8}
.board{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:start}
.col{background:rgba(5,21,16,.7);border:1px solid var(--line);border-radius:16px;padding:12px}
.col h3{display:flex;align-items:center;gap:8px;margin:2px 4px 12px;font-size:13px;letter-spacing:.08em;text-transform:uppercase}.col h3 i{font-style:normal;margin-left:auto;color:var(--mut);font-weight:600}
.dot{width:9px;height:9px;border-radius:50%;background:var(--c)}
.oc{display:block;background:linear-gradient(180deg,var(--card2),var(--card));border:1px solid var(--line);border-radius:13px;padding:12px 13px;margin-bottom:10px;transition:transform .2s,border-color .2s}
.oc:hover{transform:translateY(-2px);border-color:var(--line2)}
.oc .t{display:flex;justify-content:space-between;gap:8px}.oc .t a{color:var(--txt);font-weight:700}.oc .t b{color:var(--mint)}
.oc p{margin:3px 0 9px;color:var(--mut);font-size:13px}.oc .f{display:flex;justify-content:space-between;align-items:center;gap:8px}.oc .f small{color:var(--mut);font-size:12px}
.empty{padding:16px;color:var(--mut);text-align:center;font-size:13px;border:1px dashed var(--line);border-radius:12px}
.shade{position:fixed;inset:0;background:rgba(0,0,0,.55);backdrop-filter:blur(2px);z-index:40}
.drawer{position:fixed;top:0;right:0;bottom:0;width:min(600px,100%);background:#061a12;border-left:1px solid var(--line2);z-index:41;overflow-y:auto;padding:22px 24px 40px;animation:slide .28s ease-out;box-shadow:-20px 0 50px rgba(0,0,0,.4)}
@keyframes slide{from{transform:translateX(40px);opacity:0}to{transform:none;opacity:1}}
.drawer .dh{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.drawer h2{margin:0 0 4px;font-size:20px}.x{font-size:22px;line-height:1;padding:4px 10px;border:1px solid var(--line2);border-radius:10px;color:var(--mut)}
.drawer h3{font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin:22px 0 8px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px 18px}.grid div span{display:block;font-size:12px;color:var(--mut)}
.acts{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0 4px}.acts form{display:inline}
.item{border:1px solid var(--line);border-radius:12px;padding:11px 13px;margin-bottom:9px;background:rgba(3,12,8,.5)}.item h4{margin:0 0 2px;font-size:14.5px}.item small{color:var(--mut)}
.cfg{margin:8px 0 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 16px;font-size:13.5px}.cfg div span{display:block;font-size:11.5px;color:var(--mut)}
.tot{display:flex;justify-content:flex-end;gap:16px;margin-top:6px;color:var(--mut);flex-wrap:wrap}.tot b{color:var(--txt)}
ol.tl{list-style:none;margin:0;padding:0 0 0 4px}ol.tl li{position:relative;padding:0 0 12px 22px;border-left:1px solid var(--line2)}ol.tl li:last-child{border-left-color:transparent}ol.tl li::before{content:"";position:absolute;left:-6px;top:3px;width:11px;height:11px;border-radius:50%;background:var(--mint);box-shadow:0 0 10px rgba(113,232,189,.6)}ol.tl span{display:block;color:var(--mut);font-size:12.5px}
form.inline{display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-top:12px}
tr.grp td{background:rgba(113,232,189,.05);padding-top:14px}table.price input{padding:7px 9px}
.oform label{display:block;font-size:12.5px;color:var(--mut);font-weight:600;margin:12px 0 0}.oform label input:not([type=checkbox]),.oform label select{display:block;width:100%;margin-top:5px;color:var(--txt)}.oform .row2{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.oform fieldset{border:1px solid var(--line);border-radius:12px;margin:14px 0 0;padding:8px 12px 12px}.oform legend{font-size:12.5px;color:var(--mut);font-weight:600;padding:0 4px}.checks{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px}.oform label.ck,.checks label.ck{display:flex;gap:8px;align-items:center;color:var(--txt);font-weight:500;font-size:13.5px;margin-top:8px}.ck input{width:16px;height:16px;accent-color:#5fdcae}code{background:rgba(113,232,189,.12);padding:2px 7px;border-radius:6px;color:var(--mint)}button.danger{color:var(--red);border-color:rgba(255,90,90,.35)}a.btn{display:inline-block}a.btn:hover{text-decoration:none}@media (max-width:560px){.oform .row2,.checks{grid-template-columns:1fr}}
table.ag{font-size:13px}table.ag td{padding:6px 8px}table.ag th{padding:6px 8px}table.ag input[type=text]{padding:6px 8px;width:auto}
pre{white-space:pre-wrap;font-size:12px;color:var(--mut);margin:0}
.paym-h{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.paym-h h2{margin:0 0 4px;font-size:17px}.paym-h p{margin:0;font-size:13px}.paym-st{margin:10px 0 12px}.paym .oform label textarea{display:block;width:100%;margin-top:5px;color:var(--txt);resize:vertical}
.sw{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:600;white-space:nowrap;cursor:pointer}.sw input{position:absolute;opacity:0;width:1px;height:1px}.sw span{width:40px;height:22px;border-radius:99px;background:rgba(255,255,255,.12);border:1px solid var(--line);position:relative;transition:.2s}.sw span::after{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#cfe;transition:.2s}.sw input:checked+span{background:linear-gradient(135deg,#71e8bd,#13bd86)}.sw input:checked+span::after{left:20px;background:#04100b}.sw input:focus-visible+span{outline:2px solid #71e8bd;outline-offset:2px}
.login{min-height:100vh;display:grid;place-items:center;padding:24px}
.lcard{width:min(400px,100%);padding:30px 28px;border-radius:20px;border:1px solid var(--line2);background:linear-gradient(170deg,rgba(13,39,29,.92),rgba(6,22,15,.92));box-shadow:0 30px 80px rgba(0,0,0,.5),0 0 0 1px rgba(113,232,189,.05) inset}
.lcard .cube-wrap{perspective:300px;display:grid;place-items:center;width:100%;height:76px;margin-bottom:6px}.lcard .cube{width:42px;height:42px}.lcard .cube i:nth-child(1){transform:translateZ(21px)}.lcard .cube i:nth-child(2){transform:rotateY(180deg) translateZ(21px)}.lcard .cube i:nth-child(3){transform:rotateY(90deg) translateZ(21px)}.lcard .cube i:nth-child(4){transform:rotateY(-90deg) translateZ(21px)}.lcard .cube i:nth-child(5){transform:rotateX(90deg) translateZ(21px)}.lcard .cube i:nth-child(6){transform:rotateX(-90deg) translateZ(21px)}
.lcard h1{text-align:center;margin:0 0 4px;font-size:22px}.lcard p.mut{text-align:center;margin:0 0 20px}.lcard label{display:block;font-size:12.5px;color:var(--mut);margin:12px 0 5px;font-weight:600}.lcard input{width:100%}.lcard button{width:100%;margin-top:20px;padding:11px}
@media (max-width:980px){.two{grid-template-columns:1fr}.board{grid-template-columns:1fr}}
@media (max-width:760px){.app{grid-template-columns:1fr}.side{position:static;height:auto;flex-direction:row;flex-wrap:wrap;align-items:center;padding:12px;gap:4px}.brand{padding:0 8px 0 4px;width:100%;margin-bottom:6px}.side a.nv{padding:8px 10px;font-size:13.5px}.side a.nv svg{display:none}.side form{margin:0 0 0 auto}.main{padding:18px 14px 60px}.hide-m{display:none}td,th{padding:9px 10px}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

const CUBE = '<span class="cube-wrap" aria-hidden="true"><span class="cube"><i></i><i></i><i></i><i></i><i></i><i></i></span></span>';
const ICON = {
  dashboard: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
  orders: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0"/>',
  appointments: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  offers: '<path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
  pricing: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  aged: '<path d="M12 6v12M9 9h4.5a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3H15"/><circle cx="12" cy="12" r="9"/>',
  payments: '<path d="M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M2 21h20M12 2 3 7h18z"/>',
};

function doc(title, body, status = 200, extra = {}) {
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${h(title)} · CallNexAI CRM</title><link rel="icon" href="/assets/img/favicon.svg"><style>${CSS}</style></head><body>${body}</body></html>`, {
    status,
    headers: { 'Content-Type': 'text/html; charset=UTF-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'DENY', ...extra },
  });
}

function shell(active, csrf, title, msg, body, opts = {}) {
  const nv = (tab, label, badge) => `<a class="nv${active === tab ? ' on' : ''}" href="/admin?tab=${tab}"${active === tab ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[tab]}</svg>${label}${badge ? `<b>${badge}</b>` : ''}</a>`;
  return doc(title, `<div class="app">
<aside class="side"><div class="brand">${CUBE}<div>CallNexAI<small>CRM</small></div></div>
${nv('dashboard', 'Dashboard')}${nv('orders', 'Orders', opts.pending)}${nv('appointments', 'Appointments', opts.newAppts)}${nv('pricing', 'Pricing')}${nv('offers', 'Offers')}${nv('payments', 'Payments')}${nv('aged', 'Aged leads')}
<form method="post"><input type="hidden" name="action" value="logout"><input type="hidden" name="csrf" value="${h(csrf)}"><button type="submit" class="ghost sm">Sign out</button></form></aside>
<main class="main"><div class="head"><h1>${h(title)}</h1>${opts.headRight || ''}</div>
${msg ? `<div class="msg" role="status">${h(msg)}</div>` : ''}${body}</main></div>${opts.drawer || ''}`);
}

const redirect = (loc, cookie) => new Response(null, { status: 303, headers: { Location: loc, 'Cache-Control': 'no-store', ...(cookie ? { 'Set-Cookie': cookie } : {}) } });
/** Only same-page admin URLs are allowed as the "back" target after a POST. */
const safeBack = (b, fallback) => (/^\/admin(\?[\w=&%.+~!*'()-]*)?$/.test(String(b || '')) ? String(b) : fallback);
const withMsg = (url, msg) => `${url}${url.includes('?') ? '&' : '?'}msg=${encodeURIComponent(msg)}`;

function loginPage(msg = '', status = 200) {
  return doc('Sign in', `<div class="login"><form method="post" class="lcard">
  <div class="cube-wrap" aria-hidden="true"><span class="cube"><i></i><i></i><i></i><i></i><i></i><i></i></span></div>
  <h1>CallNexAI CRM</h1><p class="mut">Sign in to manage orders and appointments</p>
  ${msg ? `<div class="msg" role="alert">${h(msg)}</div>` : ''}
  <input type="hidden" name="action" value="login">
  <label for="u">Username</label><input id="u" name="username" autocomplete="username" required autofocus>
  <label for="p">Password</label><input id="p" type="password" name="password" autocomplete="current-password" required>
  <button type="submit">Sign in</button>
</form></div>`, status);
}

/* ------------------------------------------------------------------ helpers */
const STAGE_LABEL = { pending: 'Pending', active: 'Active', delivered: 'Delivered', cancelled: 'Cancelled', all: 'All' };
const APPT_LABEL = { new: 'New', contacted: 'Contacted', closed: 'Closed', all: 'All' };
const LEGACY = { new: 'pending', processing: 'active', fulfilled: 'delivered' };
const when = (t) => (t ? `${String(t).slice(0, 10)} ${String(t).slice(11, 16)}` : '');
const day = (t) => (t ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '');
const matches = (q, parts) => !q || parts.join(' ').toLowerCase().includes(q.toLowerCase());
const apptStage = (a) => (APPT_STAGES.includes(a.status) ? a.status : 'new');
const qs = (o) => Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

function postBtn(csrf, fields, label, cls = '') {
  return `<form method="post">${Object.entries({ ...fields, csrf }).map(([k, v]) => `<input type="hidden" name="${k}" value="${h(v)}">`).join('')}<button type="submit"${cls ? ` class="${cls}"` : ''}>${label}</button></form>`;
}

function orderActions(o, csrf, back, small = false) {
  const st = orderStage(o), sm = small ? ' sm' : '';
  const b = (to, label, cls = '') => postBtn(csrf, { action: 'stage', order: o.order, to, back }, label, (cls + sm).trim());
  return {
    pending: b('active', small ? 'Confirm' : 'Confirm: payment received') + (small ? '' : b('cancelled', 'Cancel order', 'ghost')),
    active: b('delivered', small ? 'Complete' : 'Complete: mark delivered') + (small ? '' : b('pending', 'Move back to Pending', 'ghost')),
    delivered: small ? '' : b('active', 'Reopen as Active', 'ghost'),
    cancelled: small ? '' : b('pending', 'Restore to Pending', 'ghost'),
  }[st];
}

function orderDrawer(o, csrf, closeUrl) {
  const cu = o.customer || {};
  const st = orderStage(o);
  const back = closeUrl.replace(/([?&])open=[^&]*/, '$1').replace(/[?&]$/, '');
  const self = `${back}${back.includes('?') ? '&' : '?'}open=${o.order}`;
  const items = (o.items || []).map((l, i) => `<div class="item">
      <h4>${i + 1}. ${h(l.product)} <small>· ${h(l.campaign)} · ${h(l.tier_name)}</small></h4>
      <small>${Number(l.packs)} × ${Number(l.pack_qty)} ${h(l.unit_label)} = ${Number(l.units)} ${h(l.unit_label)} @ $${Number(l.unit_price).toFixed(2)} · subtotal <b>$${fmtMoney(l.subtotal)}</b></small>
      ${l.offer ? `<div style="margin-top:4px"><span class="pill st-active">${h(l.offer.label)}</span> <small>${l.discount ? `saved $${fmtMoney(l.discount)}` : ''}${l.bonus_units ? `+${Number(l.bonus_units)} bonus ${h(l.unit_label)} included` : ''}${l.offer.code ? ` · code ${h(l.offer.code)}` : ''}</small></div>` : ''}
      ${(l.meta || []).length ? `<div class="cfg">${l.meta.map((r) => `<div><span>${h(r[0])}</span>${h(r[1])}</div>`).join('')}</div>` : ''}
      <div class="cfg">${(l.config || []).map((r) => `<div><span>${h(r.label)}</span>${h(r.display)}</div>`).join('')}</div>
    </div>`).join('');
  const hist = Array.isArray(o.history) && o.history.length ? o.history : [{ status: 'pending', at: o.created, by: 'website' }];
  const opt = (list, cur) => list.map((s) => `<option${cur === s ? ' selected' : ''}>${s}</option>`).join('');
  return `<a class="shade" href="${h(back)}" aria-label="Close"></a>
<aside class="drawer" role="dialog" aria-label="Order ${h(o.order)}">
  <div class="dh"><div><h2>${h(o.order)}</h2><span class="pill st-${st}">${STAGE_LABEL[st]}</span> <span class="pill ${h(o.payment_status)}">${h(o.payment_status)}</span> <span class="mut">· $${fmtMoney(o.total)}</span></div><a class="x" href="${h(back)}" aria-label="Close">×</a></div>
  <div class="acts">${orderActions(o, csrf, self)}</div>
  <h3>Customer</h3>
  <div class="grid">
    <div><span>Name</span>${h(cu.name)}</div><div><span>Agency</span>${h(cu.agency)}</div>
    <div><span>Phone</span><a href="tel:${h(String(cu.phone || '').replace(/\D/g, ''))}">${h(cu.phone)}</a></div>
    <div><span>Email</span><a href="mailto:${h(cu.email)}">${h(cu.email)}</a></div>
    <div style="grid-column:1/-1"><span>Licensed states (${(cu.states || []).length})</span>${h((cu.states || []).join(', '))}</div>
  </div>
  <h3>Payment</h3>
  <div class="grid">
    <div><span>Method</span>${h(PAY_LABEL[o.payment_method] || o.payment_method)}${o.payment_mode === 'stripe' ? ' (Stripe)' : o.payment_mode === 'card-link' ? ' (send card link)' : ''}</div>
    <div><span>Status</span>${h(o.payment_status)}${o.paid_at ? ` · ${h(when(o.paid_at))} UTC` : ''}${o.marked_paid_by ? ` · by ${h(o.marked_paid_by)}` : ''}</div>
    ${['zelle', 'ach'].includes(o.payment_method) ? `<div style="grid-column:1/-1"><span>Invoice</span>${o.invoiced_at ? `Emailed ${h(when(o.invoiced_at))} UTC` : 'Not emailed yet'}</div>` : ''}
  </div>
  ${['zelle', 'ach'].includes(o.payment_method) && o.payment_status !== 'paid' ? `<div class="acts">${postBtn(csrf, { action: 'resend_invoice', order: o.order, back: self }, o.invoiced_at ? 'Resend invoice' : 'Send invoice', 'ghost sm')}</div>` : ''}
  <h3>Status history</h3>
  <ol class="tl">${hist.map((e) => `<li><b>${h(STAGE_LABEL[LEGACY[e.status] || e.status] || e.status)}</b><span>${h(when(e.at))} UTC${e.by ? ` · ${h(e.by)}` : ''}</span></li>`).join('')}</ol>
  <h3>Products</h3>${items}
  <div class="tot"><span>Subtotal <b>$${fmtMoney(o.subtotal)}</b></span><span>Discounts <b>$${fmtMoney(o.discounts)}</b></span><span>Total <b>$${fmtMoney(o.total)}</b></span></div>
  <h3>Payment correction</h3>
  <form class="inline" method="post">
    <input type="hidden" name="action" value="update"><input type="hidden" name="csrf" value="${h(csrf)}"><input type="hidden" name="order" value="${h(o.order)}"><input type="hidden" name="back" value="${h(self)}">
    <select name="payment_status" aria-label="Payment status">${opt(['unpaid', 'paid', 'refunded'], o.payment_status)}</select>
    <button type="submit" class="ghost">Save</button>
  </form>
</aside>`;
}

function apptDrawer(a, csrf, closeUrl) {
  const st = apptStage(a);
  const back = closeUrl.replace(/([?&])open=[^&]*/, '$1').replace(/[?&]$/, '');
  const self = `${back}${back.includes('?') ? '&' : '?'}open=${encodeURIComponent(a.id)}`;
  const b = (to, label, cls = '') => postBtn(csrf, { action: 'appt', id: a.id, to, back: self }, label, cls);
  const actions = { new: b('contacted', 'Mark contacted') + b('closed', 'Close', 'ghost'), contacted: b('closed', 'Close') + b('new', 'Back to New', 'ghost'), closed: b('new', 'Reopen', 'ghost') }[st];
  const hist = Array.isArray(a.history) && a.history.length ? a.history : [{ status: 'new', at: a.created, by: 'website' }];
  return `<a class="shade" href="${h(back)}" aria-label="Close"></a>
<aside class="drawer" role="dialog" aria-label="Appointment ${h(a.name)}">
  <div class="dh"><div><h2>${h(a.name)}</h2><span class="pill st-${st}">${APPT_LABEL[st]}</span> <span class="mut">· ${h(a.source || 'website form')}</span></div><a class="x" href="${h(back)}" aria-label="Close">×</a></div>
  <div class="acts">${actions}</div>
  <h3>Contact</h3>
  <div class="grid">
    <div><span>Company</span>${h(a.company || 'Not provided')}</div>
    <div><span>Email</span><a href="mailto:${h(a.email)}">${h(a.email)}</a></div>
    <div><span>Phone / WhatsApp</span>${a.phone ? `<a href="tel:${h(String(a.phone).replace(/[^\d+]/g, ''))}">${h(a.phone)}</a>` : 'Not provided'}</div>
    <div><span>Submitted</span>${h(when(a.created))} UTC</div>
  </div>
  <h3>Request</h3>
  <div class="grid">
    <div><span>Interested in</span>${h(a.service || 'Not selected')}</div><div><span>Preferred date</span>${h(a.date || 'Not provided')}</div>
    <div style="grid-column:1/-1"><span>Package</span>${h(a.package || 'None selected')}</div>
    <div style="grid-column:1/-1"><span>Message</span><div style="white-space:pre-wrap">${h(a.message || 'No message provided')}</div></div>
  </div>
  <h3>Status history</h3>
  <ol class="tl">${hist.map((e) => `<li><b>${h(APPT_LABEL[e.status] || e.status)}</b><span>${h(when(e.at))} UTC${e.by ? ` · ${h(e.by)}` : ''}</span></li>`).join('')}</ol>
</aside>`;
}

const counts = (orders, appts) => {
  const c = { pending: 0, active: 0, delivered: 0, cancelled: 0, all: orders.length, newAppts: 0 };
  for (const o of orders) c[orderStage(o)]++;
  for (const a of appts) if (apptStage(a) === 'new') c.newAppts++;
  return c;
};
const badges = (c) => ({ pending: c.pending || '', newAppts: c.newAppts || '' });

/* ------------------------------------------------------------------ pages */
const TYPE_TXT = (o) => (o.type === 'percent' ? `${o.value}% off` : o.type === 'flat' ? `$${fmtMoney(o.value)} off each package` : `+${o.value}% bonus ${'units'}`);
const STATE_PILL = { live: ['Live', 'st-delivered'], scheduled: ['Scheduled', 'st-active'], ended: ['Ended', 'st-cancelled'], off: ['Off', ''] };
function scopeTxt(o) {
  const sc = o.scope || [];
  if (!sc.length) return 'All packages';
  return sc.map((k) => (k === 'aged' ? 'Aged leads' : CATALOG[k]?.name || k)).join(', ');
}

function offerForm(o, csrf) {
  const v = o || { type: 'percent', enabled: true, scope: [] };
  const products = [...Object.entries(CATALOG).filter(([, p]) => !p.quote).map(([k, p]) => [k, p.name]), ['aged', 'Aged leads']];
  const sel = (t, l) => `<option value="${t}"${v.type === t ? ' selected' : ''}>${l}</option>`;
  return `<a class="shade" href="/admin?tab=offers" aria-label="Close"></a>
<aside class="drawer" role="dialog" aria-label="${o ? 'Edit offer' : 'New offer'}">
  <div class="dh"><h2>${o ? 'Edit offer' : 'New offer'}</h2><a class="x" href="/admin?tab=offers" aria-label="Close">×</a></div>
  <form method="post" class="oform" data-tz>
    <input type="hidden" name="action" value="offer_save"><input type="hidden" name="csrf" value="${h(csrf)}"><input type="hidden" name="id" value="${h(v.id || '')}"><input type="hidden" name="tzo" value="0">
    <label>Offer name<input name="name" value="${h(v.name || '')}" placeholder="e.g. Holiday Sale" required maxlength="80"></label>
    <label>Badge text on the website <small class="mut">(short, e.g. "20% OFF" or "Holiday Sale")</small><input name="label" value="${h(v.label || '')}" maxlength="40"></label>
    <div class="row2">
      <label>Type<select name="type">${sel('percent', 'Percent off each package')}${sel('flat', 'Dollar amount off each package')}${sel('bonus', 'Bonus units free (% extra)')}</select></label>
      <label>Value <small class="mut">(% or $)</small><input name="value" type="number" step="0.01" min="0.01" value="${h(v.value ?? '')}" required></label>
    </div>
    <fieldset><legend>Applies to <small class="mut">(none ticked = all packages)</small></legend>
      <div class="checks">${products.map(([k, n]) => `<label class="ck"><input type="checkbox" name="scope_${k}"${(v.scope || []).includes(k) ? ' checked' : ''}> ${h(n)}</label>`).join('')}</div>
    </fieldset>
    <div class="row2">
      <label>Starts <small class="mut">(empty = now)</small><input type="datetime-local" name="starts" data-iso="${h(v.starts || '')}"></label>
      <label>Ends <small class="mut">(empty = no end)</small><input type="datetime-local" name="ends" data-iso="${h(v.ends || '')}"></label>
    </div>
    <div class="row2">
      <label>Coupon code <small class="mut">(empty = applies automatically)</small><input name="code" value="${h(v.code || '')}" placeholder="e.g. WELCOME10" maxlength="24" style="text-transform:uppercase"></label>
      <label>Minimum order ($) <small class="mut">(optional)</small><input name="min_subtotal" type="number" step="1" min="0" value="${h(v.min_subtotal || '')}"></label>
    </div>
    <label class="ck"><input type="checkbox" name="first_order"${v.first_order ? ' checked' : ''}> First order only (new customers)</label>
    <label class="ck"><input type="checkbox" name="show_bar"${v.show_bar ? ' checked' : ''}> Show a sale bar at the top of the website${' '}<small class="mut">(with a countdown when there is an end date)</small></label>
    <label class="ck"><input type="checkbox" name="enabled"${v.enabled ? ' checked' : ''}> Offer is on</label>
    <div class="acts"><button type="submit">Save offer</button><a class="btn ghost" href="/admin?tab=offers">Cancel</a></div>
  </form>
</aside>`;
}

function offersPage(offers, csrf, msg, edit, draft = null) {
  const now = Date.now();
  const rows = offers.map((o) => {
    const st = offerState(o, now), [lbl, cls] = STATE_PILL[st];
    return `<tr class="row">
      <td><a class="rowlink" href="/admin?tab=offers&amp;edit=${h(o.id)}">${h(o.name)}</a><div class="mut" style="font-size:12.5px">Badge: ${h(o.label)}</div></td>
      <td>${h(TYPE_TXT(o))}${o.first_order ? '<div class="mut" style="font-size:12.5px">First order only</div>' : ''}${o.min_subtotal ? `<div class="mut" style="font-size:12.5px">Min order $${fmtMoney(o.min_subtotal)}</div>` : ''}</td>
      <td class="hide-m">${h(scopeTxt(o))}</td>
      <td>${o.code ? `<code>${h(o.code)}</code>` : '<span class="mut">Automatic</span>'}</td>
      <td class="hide-m mut" style="font-size:13px"><span data-when="${h(o.starts || '')}">${o.starts ? h(when(o.starts)) + ' UTC' : 'Now'}</span> → <span data-when="${h(o.ends || '')}">${o.ends ? h(when(o.ends)) + ' UTC' : 'No end'}</span></td>
      <td><span class="pill ${cls}">${lbl}</span></td>
      <td><div class="acts" style="margin:0">${postBtn(csrf, { action: 'offer_toggle', id: o.id }, o.enabled ? 'Turn off' : 'Turn on', 'ghost sm')}<a class="btn ghost sm" href="/admin?tab=offers&amp;edit=${h(o.id)}">Edit</a>${postBtn(csrf, { action: 'offer_delete', id: o.id }, 'Delete', 'ghost sm danger')}</div></td></tr>`;
  }).join('');
  const editing = draft ? offerForm(draft, csrf) : edit === 'new' ? offerForm(null, csrf) : edit ? (offers.find((o) => o.id === edit) ? offerForm(offers.find((o) => o.id === edit), csrf) : '') : '';
  return shell('offers', csrf, 'Offers', msg, `
<p class="mut">Sales, bonuses and coupon codes. Automatic offers show on the Packages page (badge, old price crossed out) and apply at checkout by themselves. Coupon offers apply only when the customer types the code at checkout. Each package gets the single best offer, never more than 90% off. The server checks every offer again when an order is placed.</p>
<section class="panel scroll"><table><thead><tr><th>Offer</th><th>Deal</th><th class="hide-m">Applies to</th><th>Code</th><th class="hide-m">When</th><th>Status</th><th></th></tr></thead>
<tbody>${rows || '<tr><td colspan="7" class="mut">No offers yet. Click "New offer" to create your first one.</td></tr>'}</tbody></table></section>
<script>
document.addEventListener('DOMContentLoaded', function () {
  function pad(n) { return String(n).padStart(2, '0'); }
  document.querySelectorAll('[data-when]').forEach(function (s) { var v = s.getAttribute('data-when'); if (v) { var d = new Date(v); s.textContent = d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); } });
  document.querySelectorAll('form[data-tz]').forEach(function (f) {
    f.querySelectorAll('input[data-iso]').forEach(function (i) { var v = i.getAttribute('data-iso'); if (v) { var d = new Date(v); i.value = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); } });
    f.addEventListener('submit', function () { f.querySelector('[name=tzo]').value = String(new Date().getTimezoneOffset()); });
  });
  document.querySelectorAll('button.danger').forEach(function (b) { b.form.addEventListener('submit', function (e) { if (!confirm('Delete this offer? This cannot be undone.')) e.preventDefault(); }); });
});
</script>`, { headRight: '<a class="btn" href="/admin?tab=offers&amp;edit=new">+ New offer</a>', drawer: editing });
}

function pricingPage(cat, csrf, msg, errors = []) {
  let changed = 0;
  const rows = Object.entries(cat).map(([pid, p]) => {
    if (p.quote || !p.tiers) return `<tr class="grp"><td colspan="5"><b>${h(p.name)}</b> <span class="mut">· custom quote, no fixed price</span></td></tr>`;
    return `<tr class="grp"><td colspan="5"><b>${h(p.name)}</b></td></tr>` + Object.entries(p.tiers).map(([tid, t]) => {
      const d = CATALOG[pid].tiers[tid];
      const diff = d.qty !== t.qty || d.total !== t.total;
      if (diff) changed++;
      const k = `p_${pid}_${tid}_`;
      return `<tr class="row"><td>${h(t.name)}${diff ? ' <span class="pill st-active" title="Changed from default">edited</span>' : ''}</td>
        <td><input type="number" inputmode="numeric" min="1" max="100000" step="1" name="${k}qty" value="${t.qty}" aria-label="${h(p.name)} ${h(t.name)} quantity" data-q style="width:96px"> <span class="mut">${h(p.label)}</span></td>
        <td>$ <input type="number" inputmode="decimal" min="1" max="1000000" step="0.01" name="${k}total" value="${t.total}" aria-label="${h(p.name)} ${h(t.name)} package price" data-t style="width:120px"></td>
        <td><b data-u>$${fmtMoney(Math.round((t.total / t.qty) * 100) / 100)}</b> <span class="mut">/ ${h(p.unit)}</span></td>
        <td class="mut hide-m" style="font-size:12.5px">Default ${d.qty} for $${fmtMoney(d.total)}</td></tr>`;
    }).join('');
  }).join('');
  return shell('pricing', csrf, 'Pricing', msg, `
${errors.length ? `<div class="msg" role="alert" style="border-color:rgba(255,90,90,.5);background:rgba(255,90,90,.1)"><b>Nothing was saved.</b><br>${errors.map((e) => h(e)).join('<br>')}</div>` : ''}
<p class="mut">Package prices for the Packages page, cart and checkout. Every order is priced on the server from these numbers, so a change applies to new orders right after you save. Existing orders keep the price they were placed at. Aged lead prices are on the <a href="/admin?tab=aged">Aged leads</a> page.</p>
<form method="post" onsubmit="return confirm('Save these prices? The website and checkout will use them immediately.')">
  <input type="hidden" name="action" value="pricing_save"><input type="hidden" name="csrf" value="${h(csrf)}">
  <section class="panel scroll"><table class="price"><thead><tr><th>Package</th><th>Quantity</th><th>Package price</th><th>Per unit</th><th class="hide-m">Default</th></tr></thead><tbody>${rows}</tbody></table></section>
  <div class="acts"><button type="submit">Save prices</button></div>
</form>
${changed ? `<form method="post" onsubmit="return confirm('Put every package back to the default price?')" style="margin-top:6px"><input type="hidden" name="action" value="pricing_reset"><input type="hidden" name="csrf" value="${h(csrf)}"><button type="submit" class="ghost sm">Reset all to defaults (${changed} edited)</button></form>` : ''}
<script>
document.querySelectorAll('table.price tr.row').forEach(function (tr) {
  var q = tr.querySelector('[data-q]'), t = tr.querySelector('[data-t]'), u = tr.querySelector('[data-u]');
  function up() { var a = Number(q.value), b = Number(t.value); u.textContent = a > 0 && b > 0 ? '$' + (Math.round(b / a * 100) / 100).toLocaleString('en-US') : '-'; }
  q.addEventListener('input', up); t.addEventListener('input', up);
});
</script>`);
}


function paymentsPage(pm, csrf, msg, errors = []) {
  const card = (m, title, blurb) => {
    const c = pm[m], ready = payReady(pm, m);
    const field = (fd) => fd.k === 'account_type'
      ? `<label>${h(fd.label)}<select name="${m}_${fd.k}">${['Checking', 'Savings'].map((t) => `<option${c[fd.k] === t ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`
      : fd.k === 'note' || fd.k === 'bank_address'
        ? `<label>${h(fd.label)}<textarea name="${m}_${fd.k}" maxlength="${fd.max}" rows="2">${h(c[fd.k])}</textarea></label>`
        : `<label>${h(fd.label)}${fd.req ? '' : ''}<input name="${m}_${fd.k}" value="${h(c[fd.k])}" maxlength="${fd.k === 'routing' ? 11 : fd.k === 'account' ? 21 : fd.max}"${fd.k === 'routing' || fd.k === 'account' ? ' inputmode="numeric" autocomplete="off"' : ''}></label>`;
    return `<section class="panel pad paym">
      <div class="paym-h"><div><h2>${title}</h2><p class="mut">${blurb}</p></div>
        <label class="sw"><input type="checkbox" name="${m}_enabled"${c.enabled ? ' checked' : ''}><span></span>Offer at checkout</label></div>
      <div class="paym-st">${c.enabled ? (ready ? '<span class="pill st-active">Live at checkout</span>' : '<span class="pill st-pending">Missing details</span>') : '<span class="pill st-cancelled">Off</span>'}</div>
      <div class="oform">${PAY_FIELDS[m].map(field).join('')}</div>
    </section>`;
  };
  return shell('payments', csrf, 'Payments', msg, `
${errors.length ? `<div class="msg" role="alert" style="border-color:rgba(255,90,90,.5);background:rgba(255,90,90,.1)"><b>Nothing was saved.</b><br>${errors.map((e) => h(e)).join('<br>')}</div>` : ''}
<p class="mut">Card payment is always offered. Turn on Zelle or ACH to add them at checkout. When a customer picks one, they get an invoice by email with the details below and the order number as the memo. The order stays <b>Pending</b> until you confirm the payment. The website never shows these details, only the invoice email does.</p>
<form method="post" onsubmit="return confirm('Save payment methods? Checkout uses them immediately.')">
  <input type="hidden" name="action" value="pay_save"><input type="hidden" name="csrf" value="${h(csrf)}">
  <div class="two">${card('zelle', 'Zelle', 'Customer sends the amount with Zelle to your email or phone.')}${card('ach', 'ACH bank transfer', 'Customer pays from their bank to your business account.')}</div>
  <div class="acts"><button type="submit">Save payment methods</button></div>
</form>`);
}

function dashboardPage(orders, appts, csrf, msg, errs) {
  const c = counts(orders, appts);
  const paid = orders.filter((o) => o.payment_status === 'paid' && orderStage(o) !== 'cancelled');
  const revenue = paid.reduce((s, o) => s + Number(o.total || 0), 0);
  const month = new Date().toISOString().slice(0, 7);
  const monthRev = paid.filter((o) => String(o.paid_at || o.created).startsWith(month)).reduce((s, o) => s + Number(o.total || 0), 0);
  const pipeline = orders.filter((o) => ['pending', 'active'].includes(orderStage(o))).reduce((s, o) => s + Number(o.total || 0), 0);
  const kpi = (cls, href, label, val, sub) => `<a class="kpi ${cls}" href="${href}"><span>${label}</span><b>${val}</b><small>${sub}</small></a>`;
  const recentO = orders.slice(0, 6).map((o) => `<tr class="row"><td><a class="rowlink" href="/admin?tab=orders&amp;view=table&amp;status=all&amp;open=${h(o.order)}">${h(o.customer?.name)}</a><div class="mut" style="font-size:12.5px">${h(o.order)}</div></td><td><span class="pill st-${orderStage(o)}">${STAGE_LABEL[orderStage(o)]}</span></td><td style="text-align:right"><b>$${fmtMoney(o.total)}</b></td></tr>`).join('');
  const recentA = appts.slice(0, 6).map((a) => `<tr class="row"><td><a class="rowlink" href="/admin?tab=appointments&amp;status=all&amp;open=${encodeURIComponent(a.id)}">${h(a.name)}</a><div class="mut" style="font-size:12.5px">${h(a.company || a.source || '')}</div></td><td><span class="pill st-${apptStage(a)}">${APPT_LABEL[apptStage(a)]}</span></td><td class="mut" style="text-align:right">${h(day(a.created))}</td></tr>`).join('');
  return shell('dashboard', csrf, 'Dashboard', msg, `
<div class="kpis">
  ${kpi('k-pending', '/admin?tab=orders', 'Pending orders', c.pending, 'Waiting for payment')}
  ${kpi('k-active', '/admin?tab=orders', 'Active orders', c.active, 'In progress')}
  ${kpi('', '/admin?tab=orders&amp;view=table&amp;status=delivered', 'Delivered', c.delivered, 'Completed')}
  ${kpi('', '/admin?tab=orders&amp;view=table&amp;status=all', 'Revenue (paid)', `$${fmtMoney(revenue)}`, `This month $${fmtMoney(monthRev)} · open $${fmtMoney(pipeline)}`)}
  ${kpi('k-pending', '/admin?tab=appointments', 'New appointments', c.newAppts, `${appts.length} total`)}
</div>
<div class="two">
  <section class="panel"><div class="ph"><h2>Recent orders</h2><a href="/admin?tab=orders">Open board</a></div>
    <div class="scroll"><table><tbody>${recentO || '<tr><td class="mut">No orders yet.</td></tr>'}</tbody></table></div></section>
  <section class="panel"><div class="ph"><h2>Recent appointments</h2><a href="/admin?tab=appointments">View all</a></div>
    <div class="scroll"><table><tbody>${recentA || '<tr><td class="mut">No appointments yet.</td></tr>'}</tbody></table></div></section>
</div>
${errs.length ? `<section class="panel pad"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px"><h2 style="margin:0;font-size:15px">Recent email errors</h2>${postBtn(csrf, { action: 'clear_errors' }, 'Clear', 'ghost sm')}</div><p class="mut" style="margin:0 0 8px;font-size:13px">Times are UTC. Clear them once you have read them; new problems will show here again.</p><pre>${errs.map((e) => h(e)).join('\n')}</pre></section>` : ''}`, badges(c));
}

function ordersPage(orders, appts, csrf, msg, { view, status, q, open }) {
  const c = counts(orders, appts);
  const found = orders.filter((o) => matches(q, [o.order, o.customer?.name, o.customer?.agency, o.customer?.email, o.customer?.phone, ...(o.items || []).map((l) => `${l.product} ${l.tier_name}`)]));
  const base = `/admin?${qs({ tab: 'orders', view, status: view === 'table' ? status : '', q })}`;
  const openUrl = (id) => `${base}&open=${id}`;
  const seg = `<div class="seg"><a href="/admin?${qs({ tab: 'orders', q })}"${view === 'board' ? ' class="on"' : ''}>Board</a><a href="/admin?${qs({ tab: 'orders', view: 'table', status, q })}"${view === 'table' ? ' class="on"' : ''}>Table</a></div>`;
  const search = `<div class="tools"><form method="get" action="/admin" role="search"><input type="hidden" name="tab" value="orders"><input type="hidden" name="view" value="${h(view)}">${view === 'table' ? `<input type="hidden" name="status" value="${h(status)}">` : ''}
    <input type="search" name="q" value="${h(q)}" placeholder="Search name, agency, email, phone, order or product" aria-label="Search orders"><button type="submit">Search</button></form>${q ? `<a href="/admin?${qs({ tab: 'orders', view, status })}">Clear</a>` : ''}${seg}</div>`;
  let body;
  if (view === 'table') {
    const tabs = `<div class="tabs">${Object.keys(STAGE_LABEL).map((s) => `<a href="/admin?${qs({ tab: 'orders', view: 'table', status: s, q })}"${status === s ? ' class="on" aria-current="page"' : ''}>${STAGE_LABEL[s]}<i>${c[s]}</i></a>`).join('')}</div>`;
    const rows = found.filter((o) => status === 'all' || orderStage(o) === status).map((o) => `<tr class="row">
      <td><a class="rowlink" href="${h(openUrl(o.order))}">${h(o.customer?.name)}</a><div class="mut" style="font-size:12.5px">${h(o.customer?.agency)}</div></td>
      <td class="hide-m">${h(o.order)}</td><td class="hide-m">${h((o.items || []).map((l) => l.product).join(', '))}</td>
      <td><b>$${fmtMoney(o.total)}</b></td><td><span class="pill ${h(o.payment_status)}">${h(o.payment_status)}</span></td>
      <td><span class="pill st-${orderStage(o)}">${STAGE_LABEL[orderStage(o)]}</span></td><td class="mut hide-m">${h(day(o.created))}</td>
      <td><div class="acts" style="margin:0">${orderActions(o, csrf, base, true)}</div></td></tr>`).join('');
    body = `${tabs}<section class="panel scroll"><table><thead><tr><th>Customer</th><th class="hide-m">Order</th><th class="hide-m">Products</th><th>Total</th><th>Payment</th><th>Status</th><th class="hide-m">Placed</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="8" class="mut">${q ? 'No orders match your search.' : 'No orders here yet.'}</td></tr>`}</tbody></table></section>`;
  } else {
    const col = (s, color, hint) => {
      const list = found.filter((o) => orderStage(o) === s);
      const shown = s === 'delivered' ? list.slice(0, 12) : list;
      return `<section class="col" aria-label="${STAGE_LABEL[s]}"><h3><span class="dot" style="--c:${color}"></span>${STAGE_LABEL[s]}<i>${list.length}</i></h3>
      ${shown.map((o) => `<div class="oc"><div class="t"><a href="${h(openUrl(o.order))}">${h(o.customer?.name)}</a><b>$${fmtMoney(o.total)}</b></div>
        <p>${h(o.customer?.agency)} · ${h((o.items || []).map((l) => l.product).join(', '))}</p>
        <div class="f"><small>${h(o.order)} · ${h(day(o.created))} · <span class="pill ${h(o.payment_status)}" style="font-size:10px;padding:1px 7px">${h(o.payment_status)}</span></small><div class="acts" style="margin:0">${orderActions(o, csrf, base, true)}</div></div></div>`).join('') || `<div class="empty">${hint}</div>`}
      ${list.length > shown.length ? `<a href="/admin?${qs({ tab: 'orders', view: 'table', status: s, q })}">See all ${list.length}</a>` : ''}</section>`;
    };
    body = `<div class="board">${col('pending', '#ffbe50', q ? 'No match' : 'No pending orders')}${col('active', '#50aaff', q ? 'No match' : 'Nothing in progress')}${col('delivered', '#13bd86', q ? 'No match' : 'Nothing delivered yet')}</div>
      ${c.cancelled ? `<p class="mut" style="margin-top:14px"><a href="/admin?${qs({ tab: 'orders', view: 'table', status: 'cancelled' })}">${c.cancelled} cancelled order${c.cancelled > 1 ? 's' : ''}</a></p>` : ''}`;
  }
  const o = open ? orders.find((x) => x.order === open) : null;
  return shell('orders', csrf, 'Orders', msg, search + body, { ...badges(c), drawer: o ? orderDrawer(o, csrf, base) : '' });
}

function apptsPage(orders, appts, csrf, msg, { status, q, open }) {
  const c = counts(orders, appts);
  const ac = { all: appts.length, new: 0, contacted: 0, closed: 0 };
  for (const a of appts) ac[apptStage(a)]++;
  const base = `/admin?${qs({ tab: 'appointments', status, q })}`;
  const rows = appts.filter((a) => (status === 'all' || apptStage(a) === status) && matches(q, [a.name, a.company, a.email, a.phone, a.service, a.package, a.source, a.message]))
    .map((a) => `<tr class="row"><td><a class="rowlink" href="${h(`${base}&open=${encodeURIComponent(a.id)}`)}">${h(a.name)}</a><div class="mut" style="font-size:12.5px">${h(a.company || '')}</div></td>
      <td class="hide-m">${h(a.email)}<div class="mut" style="font-size:12.5px">${h(a.phone || '')}</div></td><td class="hide-m">${h(a.service || '-')}</td><td class="hide-m mut">${h(a.source || 'website form')}</td>
      <td><span class="pill st-${apptStage(a)}">${APPT_LABEL[apptStage(a)]}</span></td><td class="mut">${h(day(a.created))}</td></tr>`).join('');
  const body = `<div class="tools"><form method="get" action="/admin" role="search"><input type="hidden" name="tab" value="appointments"><input type="hidden" name="status" value="${h(status)}">
    <input type="search" name="q" value="${h(q)}" placeholder="Search name, company, email, phone or message" aria-label="Search appointments"><button type="submit">Search</button></form>${q ? `<a href="/admin?${qs({ tab: 'appointments', status })}">Clear</a>` : ''}</div>
  <div class="tabs">${Object.keys(APPT_LABEL).map((s) => `<a href="/admin?${qs({ tab: 'appointments', status: s, q })}"${status === s ? ' class="on" aria-current="page"' : ''}>${APPT_LABEL[s]}<i>${ac[s]}</i></a>`).join('')}</div>
  <section class="panel scroll"><table><thead><tr><th>Name</th><th class="hide-m">Contact</th><th class="hide-m">Interested in</th><th class="hide-m">Source</th><th>Status</th><th>Date</th></tr></thead>
  <tbody>${rows || `<tr><td colspan="6" class="mut">${q ? 'No appointments match your search.' : 'No appointments here.'}</td></tr>`}</tbody></table></section>`;
  const a = open ? appts.find((x) => x.id === open) : null;
  return shell('appointments', csrf, 'Appointments', msg, body, { ...badges(c), drawer: a ? apptDrawer(a, csrf, base) : '' });
}

const ageKey = (sid, aid) => `a_${sid}_${aid.replace('-', '_').replace('+', 'p')}_`;

function agedPage(cfg, csrf, msg) {
  const services = Object.entries(cfg.services).map(([sid, sv]) => `<div class="panel pad scroll">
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
  return shell('aged', csrf, 'Aged leads', msg, `
<p class="mut">Prices are per lead (USD). <b>Leave Exclusive price empty = exclusive is not offered.</b> Stock empty = not tracked (always available); a number = leads you really have (0 = unavailable). Leave "Previously sold" unset unless you know it.</p>
<form method="post">
  <input type="hidden" name="action" value="aged_save"><input type="hidden" name="csrf" value="${h(csrf)}">
  <div class="panel pad"><div class="grid">
    <div><span>Minimum order ($)</span><input type="number" name="min_order" min="1" value="${Number(cfg.min_order)}"></div>
    <div><span>Budget choices ($, comma separated)</span><input type="text" name="budgets" value="${h(cfg.budgets.join(', '))}"></div>
  </div></div>
  ${services}
  <button type="submit" class="btn">Save aged leads settings</button>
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
  if (!configured(env)) return doc('Not configured', '<div class="login"><div class="lcard"><h1>Admin is not configured</h1><p class="mut">Set the ADMIN_USER, ADMIN_PASS_HASH and ADMIN_KEY secrets in Cloudflare.</p></div></div>', 503);
  const exp = await sessionExp(env, request);
  if (!exp) return loginPage();
  const url = new URL(request.url);
  const csrf = await csrfFor(env, exp);
  const p = (k) => String(url.searchParams.get(k) || '').trim().slice(0, 100);
  const msg = p('msg'), q = p('q'), status = p('status'), open = p('open');
  const tab = p('tab') || 'dashboard';
  if (tab === 'aged') return agedPage(await agedCfg(env), csrf, msg);
  if (tab === 'pricing') return pricingPage(await catalogCfg(env), csrf, msg);
  if (tab === 'offers') return offersPage(await loadOffers(env), csrf, msg, p('edit'));
  if (tab === 'payments') return paymentsPage(await loadPayMethods(env), csrf, msg);
  const [orders, appts] = await Promise.all([listOrders(env), listAppts(env)]);
  if (tab === 'orders') {
    const view = p('view') === 'table' ? 'table' : 'board';
    return ordersPage(orders, appts, csrf, msg, { view, status: [...ORDER_STAGES, 'all'].includes(status) ? status : 'all', q, open });
  }
  if (tab === 'appointments') return apptsPage(orders, appts, csrf, msg, { status: [...APPT_STAGES, 'all'].includes(status) ? status : 'new', q, open });
  const errs = [];
  if (env.STORE) {
    const r = await env.STORE.list({ prefix: 'err:' });
    for (const k of r.keys.map((x) => x.name).sort().reverse().slice(0, 6)) errs.push(`${k.slice(4, 23)}  ${await env.STORE.get(k)}`);
  }
  return dashboardPage(orders, appts, csrf, msg, errs);
}

export async function onRequestPost({ request, env }) {
  if (!configured(env)) return doc('Not configured', '<h1>Admin is not configured</h1>', 503);
  const origin = request.headers.get('Origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return doc('Forbidden', '<h1>Forbidden</h1>', 403);
  const body = await readBody(request, 128 * 1024);
  if (body.error) return doc('Error', `<h1>${h(body.error)}</h1>`, body.status);
  const f = body.fields;

  if (f.action === 'login') {
    if (!(await rateLimit(env, request, 'adminlogin', 8))) return loginPage('Too many attempts. Wait a minute.', 429);
    const userOk = timingSafeEqual(String(f.username ?? '').trim().toLowerCase(), String(env.ADMIN_USER).trim().toLowerCase());
    const passOk = await verifyPassword(String(f.password ?? ''), env.ADMIN_PASS_HASH);
    if (!(userOk && passOk)) return loginPage('Wrong username or password.', 401);
    const exp = Math.floor(Date.now() / 1000) + TTL;
    return redirect('/admin', `${COOKIE}=${exp}.${await sign(env, exp)}; Path=/admin; Max-Age=${TTL}; HttpOnly; Secure; SameSite=Strict`);
  }

  const exp = await sessionExp(env, request);
  if (!exp) return loginPage('Please sign in.', 401);
  if (!timingSafeEqual(String(f.csrf ?? ''), await csrfFor(env, exp))) return doc('Expired', '<div class="login"><div class="lcard"><h1>Session expired</h1><p class="mut"><a href="/admin">Reload</a></p></div></div>', 403);

  if (f.action === 'logout') return redirect('/admin', `${COOKIE}=; Path=/admin; Max-Age=0; HttpOnly; Secure; SameSite=Strict`);

  if (f.action === 'offer_save') {
    const r = offerFromForm(f);
    const list = await loadOffers(env);
    if (r.error) {
      const draft = { ...f, enabled: !!f.enabled, first_order: !!f.first_order, show_bar: !!f.show_bar, starts: '', ends: '', scope: Object.keys(f).filter((k) => k.startsWith('scope_')).map((k) => k.slice(6)) };
      return offersPage(list, await csrfFor(env, exp), `Not saved: ${r.error}`, f.id || 'new', draft);
    }
    const i = list.findIndex((o) => o.id === r.offer.id);
    if (i > -1) { r.offer.created = list[i].created; list[i] = r.offer; } else list.unshift(r.offer);
    await saveOffers(env, list);
    return redirect('/admin?tab=offers&msg=' + encodeURIComponent(`Offer "${r.offer.name}" saved (${offerState(r.offer)}).`));
  }
  if (f.action === 'offer_toggle' || f.action === 'offer_delete') {
    const list = await loadOffers(env);
    const o = list.find((x) => x.id === f.id);
    if (!o) return redirect('/admin?tab=offers&msg=' + encodeURIComponent('Offer not found.'));
    if (f.action === 'offer_toggle') o.enabled = !o.enabled;
    await saveOffers(env, f.action === 'offer_delete' ? list.filter((x) => x.id !== f.id) : list);
    const done = f.action === 'offer_delete' ? 'deleted' : o.enabled ? 'turned on' : 'turned off';
    return redirect('/admin?tab=offers&msg=' + encodeURIComponent(`Offer "${o.name}" ${done}.`));
  }

  if (f.action === 'pricing_save') {
    const { pricing, errors } = pricingFromForm(f);
    if (errors.length) return pricingPage(await catalogCfg(env), await csrfFor(env, exp), '', errors);
    await env.STORE.put('pricing', JSON.stringify(pricing));
    return redirect('/admin?tab=pricing&msg=' + encodeURIComponent('Prices saved. The website and checkout use them now.'));
  }
  if (f.action === 'pricing_reset') {
    await env.STORE.delete('pricing');
    return redirect('/admin?tab=pricing&msg=' + encodeURIComponent('All package prices are back to the defaults.'));
  }

  if (f.action === 'pay_save') {
    const { pm, errors } = payMethodsFromForm(f);
    if (errors.length) return paymentsPage(pm, await csrfFor(env, exp), '', errors);
    await savePayMethods(env, pm);
    const on = ['zelle', 'ach'].filter((m) => pm[m].enabled).map((m) => PAY_LABEL[m]);
    return redirect('/admin?tab=payments&msg=' + encodeURIComponent(`Payment methods saved. Checkout offers: Card${on.length ? `, ${on.join(', ')}` : ''}.`));
  }
  if (f.action === 'resend_invoice') {
    const o = await loadOrder(env, f.order);
    const back = safeBack(f.back, '/admin?tab=orders');
    if (!o || !['zelle', 'ach'].includes(o.payment_method)) return redirect(withMsg(back, 'Order not found.'));
    const pm = await loadPayMethods(env);
    if (!payReady(pm, o.payment_method)) return redirect(withMsg(back, `${PAY_LABEL[o.payment_method]} details are not complete. Fill them in Payments first.`));
    const inv = invoiceEmail(env, o, pm);
    const r = await sendMail(env, [o.customer.email], inv.subject, `Hi ${o.customer.name},\n\nHere is your CallNexAI invoice.\n\n${inv.text}`, fromEmail(env), inv.html);
    if (!r.ok) { await logError(env, `invoice ${o.order}: ${r.why}`); return redirect(withMsg(back, `Invoice could not be sent: ${r.why}`.slice(0, 200))); }
    o.invoiced_at = new Date().toISOString();
    await saveOrder(env, o);
    return redirect(withMsg(back, `Invoice emailed to ${o.customer.email}.`));
  }

  if (f.action === 'clear_errors') {
    const r = await env.STORE.list({ prefix: 'err:' });
    await Promise.all(r.keys.map((k) => env.STORE.delete(k.name)));
    return redirect('/admin?msg=' + encodeURIComponent('Email error list cleared.'));
  }

  if (f.action === 'aged_save') {
    await env.STORE.put('aged', JSON.stringify(agedFromForm(f)));
    return redirect('/admin?tab=aged&msg=' + encodeURIComponent('Aged leads settings saved. The website uses them immediately.'));
  }

  if (f.action === 'stage') {
    const o = await loadOrder(env, f.order);
    const back = safeBack(f.back, '/admin?tab=orders');
    if (!o) return redirect(withMsg(back, 'Order not found.'));
    const to = String(f.to || '');
    if (setOrderStage(o, to, 'admin')) await saveOrder(env, o);
    const done = { active: 'confirmed and moved to Active', delivered: 'completed and moved to Delivered', pending: 'moved to Pending', cancelled: 'cancelled' }[to] || 'unchanged';
    return redirect(withMsg(back, `Order ${o.order} ${done}.`));
  }

  if (f.action === 'appt') {
    const a = await loadAppt(env, f.id);
    const back = safeBack(f.back, '/admin?tab=appointments');
    if (!a) return redirect(withMsg(back, 'Appointment not found.'));
    const to = String(f.to || '');
    if (APPT_STAGES.includes(to) && a.status !== to) {
      a.history = Array.isArray(a.history) ? a.history : [{ status: 'new', at: a.created, by: 'website' }];
      a.history.push({ status: to, at: new Date().toISOString(), by: 'admin' });
      a.status = to;
      await saveAppt(env, a);
    }
    return redirect(withMsg(back, `${a.name} marked ${APPT_LABEL[to] || 'unchanged'}.`));
  }

  if (f.action === 'update') {
    const o = await loadOrder(env, f.order);
    const back = safeBack(f.back, '/admin?tab=orders');
    if (!o) return redirect(withMsg(back, 'Order not found.'));
    if (ORDER_STAGES.includes(f.order_status)) setOrderStage(o, f.order_status, 'admin');
    if (['unpaid', 'paid', 'refunded'].includes(f.payment_status)) {
      if (f.payment_status === 'paid' && o.payment_status !== 'paid') { o.paid_at = new Date().toISOString(); o.marked_paid_by = 'admin'; }
      o.payment_status = f.payment_status;
    }
    await saveOrder(env, o);
    return redirect(withMsg(back, `Updated ${o.order}.`));
  }
  return redirect('/admin');
}
