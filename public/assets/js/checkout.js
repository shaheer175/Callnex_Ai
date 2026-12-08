/* CallNexAI checkout: configuration-driven, multi-step.
 * The questions come from functions/_lib/data.js (served through /api/packages). Nothing product-specific is hard-coded here.
 * Cart lines come from main.js (window.CNX). Every cart line keeps its OWN configuration. */
(function () {
  'use strict';
  var form = document.getElementById('coForm');
  var C = window.CNX;
  if (!form || !C) return;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function svg(d) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', '16'); s.setAttribute('height', '16'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2.2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true'); var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.appendChild(p); return s; }
  var reduce = C.reduce;

  /* ------------------------------------------------------------ state (saved so a refresh keeps everything) */
  var KEY = 'cnx_co_v2';
  var state = { step: 1, customer: { name: '', agency: '', phone: '', email: '', states: [] }, cfg: {}, method: 'card', open: {} };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') {
      state.customer = Object.assign(state.customer, saved.customer || {});
      if (!Array.isArray(state.customer.states)) state.customer.states = [];
      state.cfg = saved.cfg && typeof saved.cfg === 'object' ? saved.cfg : {};
      state.method = ['zelle', 'ach'].indexOf(saved.method) > -1 ? saved.method : 'card';
      state.step = saved.step >= 1 && saved.step <= 4 ? saved.step : 1;
    }
  } catch (e) { /* ignore */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify({ customer: state.customer, cfg: state.cfg, method: state.method, step: state.step })); } catch (e) { /* private mode */ } }
  function wipe() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }

  var DEF = null;            // { forms, map, states }
  var errs = { customer: {}, items: {} };
  var done = false;

  /* ------------------------------------------------------------ field definitions */
  var CUSTOMER = [
    { key: 'name', label: 'Full Name', type: 'text', required: true, auto: 'name' },
    { key: 'agency', label: 'Agency Name', type: 'text', required: true, auto: 'organization', help: 'Your own agency / account name.' },
    { key: 'phone', label: 'Phone Number', type: 'phone', required: true, auto: 'tel' },
    { key: 'email', label: 'Email Address', type: 'email', required: true, auto: 'email' },
    { key: 'states', label: 'Licensed States', type: 'multiselect', required: true, full: true, help: 'Select every state where you are licensed.', search: true, all: true }
  ];
  function stateOptions() { return Object.keys(DEF.states).map(function (k) { return { v: k, l: DEF.states[k] + ' (' + k + ')' }; }); }

  function fieldsFor(pid) {
    var kind = DEF.map[pid], f = kind && DEF.forms[kind];
    if (!f) return [];
    return f.fields.filter(function (x) { return x.enabled !== false && (!x.products || x.products.indexOf(pid) > -1); });
  }
  function campaign(pid) { if (pid === 'aged') return 'Aged Leads'; var k = DEF.map[pid]; return (k && DEF.forms[k] && DEF.forms[k].campaign) || 'Product'; }

  /* ------------------------------------------------------------ validation (same rules as the server) */
  function phoneUS(v) {
    var d = String(v || '').replace(/\D+/g, '');
    if (d.length === 11 && d[0] === '1') d = d.slice(1);
    if (d.length !== 10 || d[0] < '2' || d[3] < '2') return null;
    return '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6);
  }
  function emailOK(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function isEmpty(f, v) { return f.type === 'multiselect' ? !(Array.isArray(v) && v.length) : f.type === 'checkbox' ? !v : v == null || String(v).trim() === ''; }
  function visible(f, vals) {
    if (!f.show_if) return true;
    var c = f.show_if, cur = vals[c.key];
    if (c.eq !== undefined) return cur === c.eq;
    if (c.has !== undefined) return Array.isArray(cur) && cur.indexOf(c.has) > -1;
    return true;
  }
  function validateField(f, v) {
    if (isEmpty(f, v)) return f.required ? (f.type === 'multiselect' ? 'Please select at least one option.' : f.type === 'radio' ? 'Please choose an option.' : 'This field is required.') : '';
    if (f.type === 'phone' && !phoneUS(v)) return 'Enter a valid US phone number (10 digits).';
    if (f.type === 'email' && !emailOK(String(v).trim())) return 'Enter a valid email address.';
    if (f.type === 'number') {
      var n = Number(v), lo = f.min != null ? f.min : 0, hi = f.max != null ? f.max : 999999;
      if (!/^\d+$/.test(String(v).trim()) || n < lo || n > hi) return 'Enter a whole number between ' + lo + ' and ' + hi + '.';
    }
    return '';
  }
  function valsOf(line) {
    var base = {}; (fieldsFor(line.pid)).forEach(function (f) { if (f.default !== undefined) base[f.key] = f.default; });
    return Object.assign(base, state.cfg[line.lid] || {});
  }
  function lineErrors(line) {
    var vals = valsOf(line), out = {};
    fieldsFor(line.pid).forEach(function (f) { if (!visible(f, vals)) return; var m = validateField(f, vals[f.key]); if (m) out[f.key] = m; });
    return out;
  }
  function customerErrors() {
    var out = {}, v = state.customer;
    CUSTOMER.forEach(function (f) {
      var m = validateField(f, v[f.key]);
      if (m) out[f.key] = f.key === 'agency' ? 'Please enter your agency name.' : f.key === 'name' ? 'Please enter your full name.' : f.key === 'states' ? 'Select at least one licensed state.' : m;
    });
    return out;
  }
  function stepErrors(n) {
    if (n === 1) { errs.customer = customerErrors(); return Object.keys(errs.customer).length > 0; }
    if (n === 2) { var bad = false; errs.items = {}; C.lines().forEach(function (l) { var e = lineErrors(l); if (Object.keys(e).length) { errs.items[l.lid] = e; bad = true; } }); return bad; }
    return false;
  }

  /* ------------------------------------------------------------ field components */
  var uid = 0;
  function labelFor(f, id) {
    var l = el('label', null, f.label); l.htmlFor = id;
    if (f.required) { var r = el('span', 'req', ' *'); r.setAttribute('aria-hidden', 'true'); l.appendChild(r); }
    else if (f.type !== 'checkbox') { l.appendChild(el('span', 'opt', ' (optional)')); }
    return l;
  }
  function setErr(wrap, msg) {
    wrap.classList.toggle('invalid', !!msg);
    var e = $('.err', wrap); if (e) e.textContent = msg || '';
    var inp = $('input,select,button.ms-btn', wrap); if (inp) inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  /* multi-select dropdown: search, Select all / Clear all, removable chips */
  function multi(f, opts, value, onChange) {
    var wrap = el('div', 'ms'), id = 'ms' + (++uid), sel = (value || []).slice();
    var btn = el('button', 'ms-btn'); btn.type = 'button'; btn.id = id; btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    var sum = el('span', 'ms-sum'); btn.appendChild(sum); btn.appendChild(svg('M6 9l6 6 6-6'));
    var panel = el('div', 'ms-panel'); panel.hidden = true;
    var search = null;
    if (f.search || opts.length > 10) { search = el('input', 'ms-search'); search.type = 'search'; search.placeholder = 'Search...'; search.setAttribute('aria-label', 'Search options'); panel.appendChild(search); }
    var acts = el('div', 'ms-acts'), all = el('button', null, 'Select all'), none = el('button', null, 'Clear all'); all.type = 'button'; none.type = 'button';
    acts.appendChild(all); acts.appendChild(none); panel.appendChild(acts);
    var ul = el('ul', 'ms-list'); ul.setAttribute('role', 'listbox'); ul.setAttribute('aria-multiselectable', 'true');
    var boxes = {};
    opts.forEach(function (o) {
      var li = el('li'), lb = el('label'), cb = el('input'); cb.type = 'checkbox'; cb.value = o.v; cb.checked = sel.indexOf(o.v) > -1;
      lb.appendChild(cb); lb.appendChild(el('span', null, o.l)); li.appendChild(lb); ul.appendChild(li); boxes[o.v] = { cb: cb, li: li, text: o.l.toLowerCase() };
      cb.addEventListener('change', function () { toggle(o.v, cb.checked); });
    });
    panel.appendChild(ul);
    var chips = el('div', 'ms-chips');
    wrap.appendChild(btn); wrap.appendChild(panel); wrap.appendChild(chips);

    function label(v) { for (var i = 0; i < opts.length; i++) if (opts[i].v === v) return opts[i].l; return v; }
    function draw() {
      sum.textContent = sel.length ? sel.length + ' selected' : (f.placeholder || 'Select...'); sum.classList.toggle('ph', !sel.length);
      chips.textContent = '';
      sel.forEach(function (v) {
        var c = el('span', 'ms-chip'); c.appendChild(el('span', null, label(v).replace(/ \([A-Z]{2}\)$/, '')));
        var x = el('button', null, '×'); x.type = 'button'; x.setAttribute('aria-label', 'Remove ' + label(v)); x.addEventListener('click', function () { toggle(v, false); });
        c.appendChild(x); chips.appendChild(c);
      });
      Object.keys(boxes).forEach(function (k) { boxes[k].cb.checked = sel.indexOf(k) > -1; });
    }
    function toggle(v, on) { var i = sel.indexOf(v); if (on && i < 0) sel.push(v); if (!on && i > -1) sel.splice(i, 1); sel = opts.map(function (o) { return o.v; }).filter(function (k) { return sel.indexOf(k) > -1; }); draw(); onChange(sel.slice()); }
    function open(o) { panel.hidden = !o; btn.setAttribute('aria-expanded', o ? 'true' : 'false'); wrap.classList.toggle('open', o); if (o && search) setTimeout(function () { search.focus(); }, 0); }
    btn.addEventListener('click', function () { open(panel.hidden); });
    all.addEventListener('click', function () { var vis = opts.filter(function (o) { return !boxes[o.v].li.hidden; }).map(function (o) { return o.v; }); vis.forEach(function (v) { if (sel.indexOf(v) < 0) sel.push(v); }); sel = opts.map(function (o) { return o.v; }).filter(function (k) { return sel.indexOf(k) > -1; }); draw(); onChange(sel.slice()); });
    none.addEventListener('click', function () { sel = []; draw(); onChange([]); });
    if (search) search.addEventListener('input', function () { var q = search.value.trim().toLowerCase(); opts.forEach(function (o) { boxes[o.v].li.hidden = q && boxes[o.v].text.indexOf(q) < 0; }); });
    document.addEventListener('click', function (e) { if (!panel.hidden && !wrap.contains(e.target)) open(false); });
    wrap.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { open(false); btn.focus(); } });
    draw();
    return { node: wrap, id: id };
  }

  /* one field -> { node, setError, setHidden } ; values are read/written through get()/set() */
  function buildField(f, uniq, get, set, onChange) {
    var wrap = el('div', 'field' + (f.full ? ' full' : '')), id = uniq + '_' + f.key, ctl = null, t = f.type;
    wrap.dataset.key = f.key;
    var lab = labelFor(f, id);
    if (t === 'radio') {
      var fs = el('div', 'rg'); fs.setAttribute('role', 'radiogroup'); fs.setAttribute('aria-label', f.label);
      var legend = el('span', 'lbl', f.label); if (f.required) legend.appendChild(el('span', 'req', ' *')); else legend.appendChild(el('span', 'opt', ' (optional)'));
      wrap.appendChild(legend);
      var cards = el('div', 'opt-cards');
      f.options.forEach(function (o) {
        var lb = el('label', 'opt-card'), r = el('input'); r.type = 'radio'; r.name = id; r.value = o.v; r.checked = get() === o.v;
        var body = el('span'); body.appendChild(el('b', null, o.l)); if (o.d) body.appendChild(el('small', null, o.d));
        lb.appendChild(r); lb.appendChild(body); cards.appendChild(lb);
        r.addEventListener('change', function () { set(o.v); onChange(); });
      });
      wrap.appendChild(cards);
    } else if (t === 'multiselect') {
      wrap.appendChild(lab);
      var opts = f.key === 'states' && !f.options ? stateOptions() : f.options;
      var m = multi(f, opts, get() || [], function (v) { set(v); onChange(); });
      lab.htmlFor = m.id; wrap.appendChild(m.node);
    } else if (t === 'checkbox') {
      var cl = el('label', 'chk'), cb = el('input'); cb.type = 'checkbox'; cb.id = id; cb.checked = !!get();
      cl.appendChild(cb); cl.appendChild(el('span', null, f.label + (f.required ? ' *' : ''))); wrap.appendChild(cl);
      cb.addEventListener('change', function () { set(cb.checked); onChange(); });
    } else {
      wrap.appendChild(lab);
      if (t === 'select') {
        ctl = el('select'); var ph = el('option', null, 'Select...'); ph.value = ''; ctl.appendChild(ph);
        f.options.forEach(function (o) { var op = el('option', null, o.l); op.value = o.v; ctl.appendChild(op); });
        ctl.value = get() || '';
      } else {
        ctl = el('input'); ctl.type = t === 'phone' ? 'tel' : t === 'number' ? 'number' : t === 'email' ? 'email' : t === 'date' ? 'date' : t === 'time' ? 'time' : 'text';
        if (t === 'phone') { ctl.inputMode = 'tel'; ctl.placeholder = '(555) 123-4567'; }
        if (t === 'number') { ctl.inputMode = 'numeric'; if (f.min != null) ctl.min = f.min; if (f.max != null) ctl.max = f.max; }
        if (f.max && t === 'text') ctl.maxLength = f.max;
        if (f.auto) ctl.autocomplete = f.auto;
        ctl.value = get() == null ? '' : get();
      }
      ctl.id = id;
      ctl.addEventListener(t === 'select' ? 'change' : 'input', function () { set(ctl.value); wrap.classList.remove('invalid'); var e = $('.err', wrap); if (e) e.textContent = ''; onChange(); });
      if (t === 'phone') ctl.addEventListener('blur', function () { var p = phoneUS(ctl.value); if (p) { ctl.value = p; set(p); } });
      wrap.appendChild(ctl);
    }
    if (f.help) wrap.appendChild(el('small', 'help', f.help));
    var e = el('small', 'err'); e.setAttribute('aria-live', 'polite'); wrap.appendChild(e);
    return wrap;
  }

  /* ------------------------------------------------------------ step 1: customer */
  function renderCustomer() {
    var box = $('#custFields'); box.textContent = '';
    CUSTOMER.forEach(function (f) {
      var w = buildField(f, 'cu', function () { return state.customer[f.key]; }, function (v) { state.customer[f.key] = v; persist(); }, function () { refreshSummaryChips(); });
      if (errs.customer[f.key]) setErr(w, errs.customer[f.key]);
      box.appendChild(w);
    });
  }
  function refreshSummaryChips() { /* customer edits don't change the cart summary */ }

  /* ------------------------------------------------------------ step 2: one expandable card per cart line */
  function applyConditions(card, line) {
    var vals = valsOf(line);
    fieldsFor(line.pid).forEach(function (f) {
      var w = $('[data-key="' + f.key + '"]', card); if (w) w.hidden = !visible(f, vals);
    });
  }
  function lineStatus(line) { return Object.keys(lineErrors(line)).length === 0; }
  function renderConfigs() {
    var list = $('#cfgList'); list.textContent = '';
    var lines = C.lines();
    lines.forEach(function (line, idx) {
      var fields = fieldsFor(line.pid);
      if (state.open[line.lid] === undefined) state.open[line.lid] = lines.length < 3 || !lineStatus(line);
      var card = el('article', 'cfg-card'); card.dataset.lid = line.lid;
      var head = el('div', 'cfg-head');
      var tog = el('button', 'cfg-tog'); tog.type = 'button'; tog.setAttribute('aria-expanded', String(!!state.open[line.lid]));
      var num = el('span', 'cfg-n', String(idx + 1));
      var ttl = el('span', 'cfg-t'); ttl.appendChild(el('b', null, line.name + ' - ' + line.tier)); ttl.appendChild(el('small', null, campaign(line.pid) + ' · ' + line.packQty + ' ' + line.label + ' per package'));
      var st = el('span', 'cfg-st'); tog.appendChild(num); tog.appendChild(ttl); tog.appendChild(st); tog.appendChild(svg('M6 9l6 6 6-6'));
      head.appendChild(tog);
      var tools = el('div', 'cfg-tools');
      var q = el('div', 'qty'), m = el('button', null, '−'), n = el('span', null, String(line.q)), p = el('button', null, '+');
      m.type = 'button'; p.type = 'button'; m.setAttribute('aria-label', 'Decrease packages'); p.setAttribute('aria-label', 'Increase packages');
      m.addEventListener('click', function () { C.setQ(line.lid, line.q - 1); }); p.addEventListener('click', function () { C.setQ(line.lid, Math.min(20, line.q + 1)); });
      q.appendChild(m); q.appendChild(n); q.appendChild(p);
      var dup = el('button', 'lnk', 'Add another with different settings'); dup.type = 'button'; dup.addEventListener('click', function () { C.addLine(line.id, line.lid); });
      var rm = el('button', 'lnk danger', 'Remove'); rm.type = 'button'; rm.addEventListener('click', function () { C.setQ(line.lid, 0); });
      tools.appendChild(q); tools.appendChild(dup); tools.appendChild(rm);
      var body = el('div', 'cfg-body'); body.hidden = !state.open[line.lid];
      var grid = el('div', 'grid2');
      fields.forEach(function (f) {
        var w = buildField(f, line.lid, function () { var v = (state.cfg[line.lid] || {})[f.key]; return v === undefined ? f.default : v; },
          function (v) { (state.cfg[line.lid] = state.cfg[line.lid] || {})[f.key] = v; persist(); },
          function () { applyConditions(card, line); status(); });
        if (f.type === 'radio' || f.type === 'multiselect' || f.type === 'checkbox' || f.key === 'mention_agency' && false) w.classList.add('full');
        var e = (errs.items[line.lid] || {})[f.key]; if (e) setErr(w, e);
        grid.appendChild(w);
      });
      body.appendChild(grid); body.appendChild(tools);
      function status() { var ok = lineStatus(line); st.textContent = ok ? 'Complete' : 'Needs info'; st.className = 'cfg-st ' + (ok ? 'ok' : 'todo'); }
      tog.addEventListener('click', function () { state.open[line.lid] = body.hidden; body.hidden = !body.hidden; tog.setAttribute('aria-expanded', String(!body.hidden)); card.classList.toggle('open', !body.hidden); });
      card.classList.toggle('open', !!state.open[line.lid]);
      card.appendChild(head); card.appendChild(body); list.appendChild(card);
      applyConditions(card, line); status();
    });
  }

  /* ------------------------------------------------------------ step 3: review */
  function dispVal(f, v) {
    if (f.type === 'multiselect') return (v || []).map(function (x) { return optLabel(f, x); }).join(', ');
    if (f.type === 'radio' || f.type === 'select') return optLabel(f, v);
    if (f.type === 'checkbox') return v ? 'Yes' : 'No';
    return String(v);
  }
  function optLabel(f, v) { var o = (f.options || []).filter(function (x) { return x.v === v; })[0]; return o ? o.l : v; }
  function cfgRows(line) {
    var vals = valsOf(line), rows = (line.meta || []).slice();
    fieldsFor(line.pid).forEach(function (f) { if (!visible(f, vals) || isEmpty(f, vals[f.key])) return; rows.push([f.label, dispVal(f, vals[f.key])]); });
    return rows;
  }
  function kv(rows) { var d = el('div', 'rv-kv'); rows.forEach(function (r) { var x = el('div'); x.appendChild(el('span', null, r[0])); x.appendChild(el('b', null, r[1])); d.appendChild(x); }); return d; }
  function renderReview() {
    var box = $('#reviewBox'); box.textContent = '';
    var cu = state.customer, s1 = el('div', 'rv-card'), h = el('div', 'rv-h'); h.appendChild(el('h3', null, 'Customer information'));
    var ed = el('button', 'lnk', 'Edit'); ed.type = 'button'; ed.addEventListener('click', function () { go(1); }); h.appendChild(ed); s1.appendChild(h);
    s1.appendChild(kv([['Full name', cu.name], ['Agency name', cu.agency], ['Phone', phoneUS(cu.phone) || cu.phone], ['Email', cu.email],
      ['Licensed states (' + cu.states.length + ')', cu.states.join(', ')]]));
    box.appendChild(s1);
    C.lines().forEach(function (l, i) {
      var c = el('div', 'rv-card'), hh = el('div', 'rv-h'); hh.appendChild(el('h3', null, (i + 1) + '. ' + l.name));
      var e2 = el('button', 'lnk', 'Edit'); e2.type = 'button'; e2.addEventListener('click', function () { state.open[l.lid] = true; go(2); setTimeout(function () { var cd = $('[data-lid="' + l.lid + '"]'); if (cd) cd.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); }, 50); });
      hh.appendChild(e2); c.appendChild(hh);
      var unit = l.unit / l.packQty;
      var rv = [['Campaign type', campaign(l.pid)], ['Pricing tier', l.tier], ['Quantity', l.q + ' × ' + l.packQty + ' ' + l.label + ' = ' + (l.q * l.packQty) + ' ' + l.label],
        ['Unit price', C.money(unit) + ' per ' + l.label.replace(/s$/, '')]];
      if (l.offer) rv.push(['Offer', (l.offer.label || '') + (l.list !== l.unit ? ' · save ' + C.money(l.q * (l.list - l.unit)) : '') + (l.bonus ? ' · +' + (l.q * l.bonus) + ' bonus ' + l.label + ' free' : '')]);
      rv.push(['Subtotal', C.money(l.q * l.unit)]);
      c.appendChild(kv(rv));
      var rows = cfgRows(l); if (rows.length) { c.appendChild(el('h4', null, l.meta ? 'Plan & configuration' : 'Configuration')); c.appendChild(kv(rows)); }
      box.appendChild(c);
    });
    var disc = C.listTotal() - C.total();
    if (disc > 0.004) { var dl = el('div', 'rv-total rv-disc'); dl.appendChild(el('span', null, 'Offer savings')); dl.appendChild(el('b', null, '−' + C.money(disc))); box.appendChild(dl); }
    var t = el('div', 'rv-total'); t.appendChild(el('span', null, 'Order total (USD)')); t.appendChild(el('b', null, C.money(C.total()))); box.appendChild(t);
  }

  /* ------------------------------------------------------------ order summary (side) */
  function renderSummary() {
    var ul = $('#coItems'); ul.textContent = '';
    C.lines().forEach(function (l) {
      var li = el('li', 'cs'); var a = el('div'); a.appendChild(el('b', null, l.name + ' - ' + l.tier)); a.appendChild(el('small', null, l.q + ' × ' + l.packQty + ' ' + l.label + (l.bonus ? ' + ' + (l.q * l.bonus) + ' bonus' : '')));
      if (l.offer) a.appendChild(el('span', 'cs-offer', l.offer.label || 'Offer'));
      li.appendChild(a);
      var pr = el('div', 'cs-p'); if (l.list !== l.unit) pr.appendChild(el('s', null, C.money(l.q * l.list))); pr.appendChild(el('strong', null, C.money(l.q * l.unit))); li.appendChild(pr); ul.appendChild(li);
    });
    var disc = C.listTotal() - C.total();
    $('#coSub').textContent = C.money(C.listTotal()); $('#coTot').textContent = C.money(C.total());
    var dr = $('#coDiscRow'); if (dr) { dr.hidden = !(disc > 0.004); $('#coDisc').textContent = '−' + C.money(disc); }
    var cp = C.coupon(), cs = $('#coCouponState');
    if (cs) { cs.textContent = cp ? 'Code ' + cp.code_text + ' applied: ' + (cp.label || cp.name) + '.' : ''; cs.className = 'co-cpn-st' + (cp ? ' ok' : ''); $('#coCouponX').hidden = !cp; }
    var fo = C.lines().some(function (l) { return l.offer && l.offer.first_order; }), fn = $('#coFirstNote'); if (fn) fn.hidden = !fo;
  }

  /* ------------------------------------------------------------ navigation */
  var msg = $('#coMsg');
  function say(t, bad) { msg.textContent = t || ''; msg.classList.toggle('bad', !!bad); }
  function go(n, quiet) {
    n = Math.max(1, Math.min(4, n));
    if (n > 1 && !quiet) {
      for (var s = 1; s < n; s++) {
        if (stepErrors(s)) { state.step = s; show(s); if (s === 1) renderCustomer(); else renderConfigs(); say(s === 1 ? 'Please complete the highlighted customer fields.' : 'Please complete the highlighted product settings.', true); focusFirst(); return; }
      }
    }
    state.step = n; persist(); show(n); say('');
  }
  function focusFirst() { var b = $('.field.invalid input, .field.invalid select, .field.invalid button.ms-btn'); if (b) { b.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); setTimeout(function () { b.focus({ preventScroll: true }); }, 250); } }
  function show(n) {
    if (n === 1) renderCustomer();
    if (n === 2) renderConfigs();
    if (n === 3) renderReview();
    $$('.co-panel').forEach(function (p) { p.hidden = p.getAttribute('data-step') !== String(n); });
    $$('#coSteps li').forEach(function (li, i) { li.classList.toggle('cur', i + 1 === n); li.classList.toggle('on', i + 1 <= n); var b = $('button', li); if (i + 1 === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    $('#coBack').hidden = n === 1; $('#coNext').hidden = n === 4; $('#coSubmit').hidden = n !== 4;
    $$('input[name=method]', form).forEach(function (r) { r.checked = r.value === state.method; });
    methodLbl();
    var head = $('.co-head'); if (head && n !== 1 || window.scrollY > 260) window.scrollTo({ top: (head ? head.getBoundingClientRect().top + window.scrollY - 90 : 0), behavior: reduce ? 'auto' : 'smooth' });
  }
  function methodLbl() { $('.submit-label', $('#coSubmit')).textContent = state.method === 'card' ? 'Place order & pay by card' : state.method === 'zelle' ? 'Place order & get Zelle invoice' : 'Place order & get ACH invoice'; }
  function payMethods(pay) {
    pay = pay || {};
    $$('[data-pm]', form).forEach(function (l) { l.hidden = !pay[l.getAttribute('data-pm')]; });
    if (state.method !== 'card' && !pay[state.method]) { state.method = 'card'; persist(); }
    $$('input[name=method]', form).forEach(function (r) { r.checked = r.value === state.method; });
    methodLbl();
  }
  $$('#coSteps button').forEach(function (b) { b.addEventListener('click', function () { go(Number(b.getAttribute('data-go'))); }); });
  $('#coNext').addEventListener('click', function () { go(state.step + 1); });
  $('#coBack').addEventListener('click', function () { go(state.step - 1, true); });
  $$('input[name=method]', form).forEach(function (r) { r.addEventListener('change', function () { state.method = r.value; persist(); methodLbl(); }); });

  /* ------------------------------------------------------------ submit */
  function payload() {
    var cu = state.customer;
    return {
      customer: { name: cu.name.trim(), agency: cu.agency.trim(), phone: phoneUS(cu.phone) || cu.phone, email: cu.email.trim(), states: cu.states },
      items: C.lines().map(function (l) { var vals = valsOf(l), cfg = {}; fieldsFor(l.pid).forEach(function (f) { if (visible(f, vals) && !isEmpty(f, vals[f.key])) cfg[f.key] = vals[f.key]; }); var o = { lid: l.lid, id: l.id, q: l.q, config: cfg }; if (l.budget) o.b = l.budget; return o; }),
      method: state.method, website: form.website.value, coupon: (C.coupon() && C.coupon().code_text) || ''
    };
  }
  function setBusy(on) { var b = $('#coSubmit'); b.disabled = on; b.classList.toggle('busy', on); $('.submit-label', b).textContent = on ? 'Placing order...' : ''; if (!on) methodLbl(); }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault(); say('');
    for (var s = 1; s <= 2; s++) if (stepErrors(s)) { go(s); return; }
    if (!C.lines().length) { render(); return; }
    var lines = C.lines(), snapLines = lines.map(function (l) { return { name: l.name + ' - ' + l.tier, detail: l.packQty + ' ' + l.label, q: l.q, unit: l.unit, cfg: cfgRows(l) }; });
    setBusy(true);
    C.postJSON('/api/order', payload()).then(function (d) {
      if (!d || !d.ok) { var er = new Error((d && d.error) || 'failed'); er.data = d; throw er; }
      var o = { order: d.order, mode: d.mode, method: state.method, lines: snapLines, total: d.total };
      try { sessionStorage.setItem('cnx_last', JSON.stringify(o)); } catch (e) { /* ignore */ }
      if (d.redirect) { location.href = d.redirect; return; }
      C.clear(); state.cfg = {}; state.open = {}; wipe(); showDone(o);
    }).catch(function (err) {
      var d = err.data || {};
      if (d.errors) {
        errs.customer = d.errors.customer || {}; errs.items = d.errors.items || {};
        var firstStep = Object.keys(errs.customer).length ? 1 : 2; state.step = firstStep; show(firstStep); say(d.error || 'Please fix the highlighted fields.', true); focusFirst();
      } else {
        say((err.message && err.message !== 'failed' ? err.message : 'We couldn’t place your order.') + (d.why ? ' [' + String(d.why).slice(0, 200) + ']' : '') + ' Please try again or email ' + C.email + '.', true);
      }
    }).then(function () { setBusy(false); });
  });

  /* ------------------------------------------------------------ confirmation */
  function showDone(o) {
    done = true; $('#coGrid').hidden = true; $('#coEmpty').hidden = true; $('#coDone').hidden = false; $('#coSteps').hidden = true;
    var paid = o.mode === 'stripe-paid';
    $('#doneEye').textContent = paid ? 'Payment submitted' : 'Order received';
    $('#doneTitle').textContent = paid ? 'Thank you for your payment!' : 'Thank you, your order is in!';
    $('#coTitle').innerHTML = 'Order <span class="grad">confirmed</span>';
    $('#doneNo').textContent = o.order || '-';
    var box = $('#doneSummary'); box.textContent = '';
    (o.lines || []).forEach(function (l) {
      var r = el('div', 'dl'); r.appendChild(el('span', null, l.name + ' (' + l.detail + ') × ' + l.q)); r.appendChild(el('b', null, C.money(l.unit * l.q))); box.appendChild(r);
      (l.cfg || []).forEach(function (c) { var s = el('div', 'dl sub'); s.appendChild(el('span', null, c[0])); s.appendChild(el('b', null, c[1])); box.appendChild(s); });
    });
    if (o.lines && o.lines.length) { var t = el('div', 'dl tot'); t.appendChild(el('span', null, 'Total (USD)')); t.appendChild(el('b', null, C.money(o.total || 0))); box.appendChild(t); } else box.hidden = true;
    var next = paid ? ['Stripe confirms your payment and emails you a receipt.', 'Our team confirms your details and delivery settings.', 'Your campaign goes live after onboarding.']
      : o.method === 'zelle' ? ['Check your inbox: your invoice with our Zelle details is on its way.', 'Send the amount with Zelle and put ' + (o.order || 'your order number') + ' in the memo.', 'We confirm the payment, then your campaign goes live after onboarding.']
      : o.method === 'ach' ? ['Check your inbox: your invoice with our bank (ACH) details is on its way.', 'Send the ACH payment and put ' + (o.order || 'your order number') + ' in the reference.', 'We confirm the payment, then your campaign goes live after onboarding.']
      : ['Our team confirms your details by email or phone.', 'We send you a secure card payment link.', 'Your campaign goes live after payment and onboarding.'];
    var ol = $('#doneNext'); ol.textContent = ''; next.forEach(function (t2, i) { var li = el('li'); li.appendChild(el('i', null, String(i + 1))); li.appendChild(el('span', null, t2)); ol.appendChild(li); });
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }

  /* ------------------------------------------------------------ boot + cart sync */
  function prune() {
    var ids = {}; C.lines().forEach(function (l) { ids[l.lid] = 1; });
    Object.keys(state.cfg).forEach(function (k) { if (!ids[k]) delete state.cfg[k]; });
    Object.keys(state.open).forEach(function (k) { if (!ids[k]) delete state.open[k]; });
    Object.keys(errs.items).forEach(function (k) { if (!ids[k]) delete errs.items[k]; });
  }
  function render() {
    if (done || !DEF) return;
    prune(); persist();
    var has = C.lines().length > 0;
    $('#coGrid').hidden = !has; $('#coEmpty').hidden = has; $('#coSteps').hidden = !has;
    if (!has) return;
    renderSummary();
    if (state.step === 2) { var open = document.activeElement && document.activeElement.closest && document.activeElement.closest('.cfg-card'); if (!open) renderConfigs(); else renderConfigs(); }
    if (state.step === 3) renderReview();
  }
  var q = new URLSearchParams(location.search);
  Promise.all([C.ready, fetch('/api/packages', { headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); })]).then(function (res) {
    DEF = { forms: res[1].forms, map: res[1].map, states: res[1].states };
    payMethods(res[1].pay);
    if (q.get('paid')) {
      var last = null; try { last = JSON.parse(sessionStorage.getItem('cnx_last') || 'null'); } catch (e) { /* ignore */ }
      if (!(last && last.order === q.get('o'))) last = { order: q.get('o') || '', lines: [], total: 0 };
      last.mode = 'stripe-paid'; C.clear(); state.cfg = {}; wipe(); showDone(last); return;
    }
    if (q.get('cancelled')) say('Payment was cancelled. Your cart and details are still saved. You can try again, or choose another payment method.', true);
    C.onChange(render);
    var cf = $('#coCoupon'), ci = $('#coCouponIn'), cs2 = $('#coCouponState');
    if (cf) {
      cf.addEventListener('submit', function (e) {
        e.preventDefault(); var code = ci.value.trim().toUpperCase(); if (!code) return;
        cs2.textContent = 'Checking...'; cs2.className = 'co-cpn-st';
        fetch('/api/packages?code=' + encodeURIComponent(code), { headers: { Accept: 'application/json' }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
          if (d.coupon) { d.coupon.code_text = code; C.setCoupon(d.coupon); ci.value = ''; if (!C.lines().some(function (l) { return l.offer && l.offer.id === d.coupon.id; })) { cs2.textContent = 'Code ' + code + ' is valid, but it does not apply to the packages in your cart' + (d.coupon.min_subtotal ? ' or the order is under ' + C.money(d.coupon.min_subtotal) : '') + '.'; cs2.className = 'co-cpn-st bad'; } }
          else { cs2.textContent = d.coupon_error || 'That code is not valid.'; cs2.className = 'co-cpn-st bad'; }
        }).catch(function () { cs2.textContent = 'Could not check the code. Try again.'; cs2.className = 'co-cpn-st bad'; });
      });
      $('#coCouponX').addEventListener('click', function () { C.setCoupon(null); });
    }
    if (C.lines().length) {
      var st0 = state.step; for (var i = 1; i < st0; i++) { if (stepErrors(i)) { st0 = i; break; } }
      errs = { customer: {}, items: {} }; renderSummary(); go(st0, true);
    } else render();
  }).catch(function () {
    say('Checkout could not load. Please refresh the page or email ' + C.email + '.', true);
  });
})();
