/* Aged leads page: budget + campaign + distribution on one panel, plans update live.
 * Prices come from /api/packages (admin "Aged leads" settings); live offers that cover "aged" are shown
 * the same way checkout applies them (window.CNXOFF from main.js). The server re-prices every order. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var KEY = 'cnx_aged_v1', st = { b: 0, s: '', d: 'shared' }, A = null, OFFERS = [];
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { var sv = JSON.parse(sessionStorage.getItem(KEY) || '{}'); if (sv && typeof sv === 'object') { st.b = sv.b | 0; st.s = sv.s || ''; st.d = sv.d === 'exclusive' ? 'exclusive' : 'shared'; } } catch (e) { /* private mode */ }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } }
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function money(v) { return '$' + (Math.abs(v - Math.round(v)) < 0.005 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2)); }
  function count(node, to, fmt) {
    if (reduce) { node.textContent = fmt(to); return; }
    var t0 = null, dur = 650;
    function f(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); node.textContent = fmt(to * e); if (p < 1) requestAnimationFrame(f); else node.textContent = fmt(to); }
    requestAnimationFrame(f);
  }
  function radio(btn, on) { btn.setAttribute('role', 'radio'); btn.setAttribute('aria-checked', on ? 'true' : 'false'); btn.classList.toggle('sel', on); }

  function budgets() {
    var g = $('#budGrid'); g.textContent = '';
    A.budgets.forEach(function (b) {
      var c = el('button', 'agx-chip'); c.type = 'button'; radio(c, st.b === b);
      c.appendChild(el('b', null, money(b)));
      c.addEventListener('click', function () { st.b = b; save(); budgets(); plans(true); });
      g.appendChild(c);
    });
  }
  function services() {
    var g = $('#svcGrid'); g.textContent = '';
    Object.keys(A.services).forEach(function (id) {
      var sv = A.services[id], c = el('button', 'agx-svc'); c.type = 'button'; radio(c, st.s === id);
      c.appendChild(el('i', null, sv.short.length > 4 ? sv.short.slice(0, 3) : sv.short));
      var t = el('span'); t.appendChild(el('b', null, sv.name)); t.appendChild(el('small', null, sv.desc)); c.appendChild(t);
      c.addEventListener('click', function () { st.s = id; save(); services(); plans(true); });
      g.appendChild(c);
    });
  }
  function dist(sv) {
    var row = $('#distRow'), db = $('#distBox'); db.textContent = '';
    var hasEx = sv && sv.ages.some(function (a) { return a.dist.exclusive; });
    row.hidden = !hasEx; if (!hasEx) st.d = 'shared';
    if (hasEx) ['shared', 'exclusive'].forEach(function (d) {
      var b = el('button', 'agx-chip', d === 'shared' ? 'Shared' : 'Exclusive'); b.type = 'button'; radio(b, st.d === d);
      b.addEventListener('click', function () { st.d = d; save(); dist(sv); plans(true); }); db.appendChild(b);
    });
  }
  function calc(dd, b) { var q = Math.ceil(b * 100 / dd.cents); return { q: q, total: q * dd.cents / 100 }; }

  function plans(animate) {
    var sv = A.services[st.s], box = $('#planGrid'); box.textContent = '';
    dist(sv);
    if (!sv || !st.b) return;
    $('#agPlanSub').textContent = sv.name + ' · ' + money(st.b) + ' budget · ' + (st.d === 'shared' ? 'shared' : 'exclusive') + ' leads';
    var list = sv.ages.filter(function (a) { return a.dist[st.d]; });
    if (!list.length) { box.appendChild(el('p', 'agx-empty', 'No plans available for this selection right now.')); return; }
    var minP = Math.min.apply(null, list.map(function (a) { return a.dist[st.d].cents; }));
    var OFF = window.CNXOFF;
    list.forEach(function (a, i) {
      var dd = a.dist[st.d], r = calc(dd, st.b), ok = dd.max === null || dd.max >= r.q, left = dd.max;
      var best = OFF && ok ? OFF.best(OFFERS, 'aged', a.id + ':' + st.d, r.total, r.q, r.total) : null;
      var pay = best ? Math.round((r.total - best.off) * 100) / 100 : r.total, leads = r.q + (best ? best.bonus : 0);
      var c = el('article', 'agx-plan' + (ok ? '' : ' off') + (best ? ' has-offer' : '') + (animate && !reduce ? ' pop' : ''));
      c.style.setProperty('--i', i);
      if (best) { var tag = el('span', 'tc-offer'); tag.appendChild(el('i', null, best.o.label || OFF.text(best.o))); c.appendChild(tag); }
      var top = el('div', 'agx-plan-top');
      top.appendChild(el('h3', null, a.label));
      var bd = el('div', 'agx-badges');
      if (i === 0 && list.length > 1) bd.appendChild(el('span', 'bdg', 'Freshest'));
      if (list.length > 1 && dd.cents === minP) bd.appendChild(el('span', 'bdg', 'Lowest price'));
      if (ok && dd.max !== null && dd.max < r.q * 3) bd.appendChild(el('span', 'bdg warn', 'Limited inventory'));
      if (a.sold_before) bd.appendChild(el('span', 'bdg', a.sold_before === 'never_sold' ? 'Never previously sold' : 'Previously sold'));
      top.appendChild(bd); c.appendChild(top);
      // freshness meter: the first (newest) age is full, older ages step down
      var m = el('div', 'agx-meter'); m.setAttribute('aria-hidden', 'true'); var fill = el('i'); fill.style.setProperty('--w', Math.max(18, 100 - i * (82 / Math.max(1, list.length - 1))) + '%'); m.appendChild(fill); c.appendChild(m);
      var big = el('div', 'agx-big'), n = el('b', null, '0'); big.appendChild(n); big.appendChild(el('span', null, 'leads'));
      c.appendChild(big); count(n, leads, function (v) { return Math.round(v).toLocaleString('en-US'); });
      var pr = el('div', 'agx-price');
      if (best && best.off) pr.appendChild(el('s', null, money(r.total)));
      pr.appendChild(el('b', null, money(pay))); pr.appendChild(el('span', null, 'total · ' + money(Math.round(pay / leads * 100) / 100) + ' per lead'));
      c.appendChild(pr);
      if (best) c.appendChild(el('p', 'tc-save', best.off ? 'You save ' + money(best.off) + (best.o.ends ? ' · ends ' + new Date(best.o.ends).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '') : '+' + best.bonus + ' bonus leads free'));
      var dl = el('dl', 'agx-dl');
      function row(k, v) { var w = el('div'); w.appendChild(el('dt', null, k)); w.appendChild(el('dd', null, v)); dl.appendChild(w); }
      row('Distribution', st.d === 'shared' ? 'Shared' : 'Exclusive');
      row('States', a.states || 'Confirmed with your order');
      if (a.generated) row('Generated', a.generated);
      if (a.source) row('Source', a.source);
      row('Delivery', 'CSV, PDF or our CRM');
      if (r.total > st.b) row('Over budget', money(Math.round((r.total - st.b) * 100) / 100) + ' (whole leads)');
      c.appendChild(dl);
      if (ok) {
        var id = 'aged:' + st.s + ':' + a.id + ':' + st.d, now = el('button', 'btn btn-block', 'Order now'); now.type = 'button';
        var add = el('button', 'btn btn-ghost btn-block', 'Add to cart'); add.type = 'button';
        now.addEventListener('click', function () { CNX.addAged(id, st.b); location.href = '/checkout'; });
        add.addEventListener('click', function () { CNX.addAged(id, st.b); add.textContent = 'Added ✓'; setTimeout(function () { add.textContent = 'Add to cart'; }, 1600); var o = document.querySelector('[data-cart-open]'); if (o) o.click(); });
        var act = el('div', 'agx-act'); act.appendChild(now); act.appendChild(add); c.appendChild(act);
      } else {
        c.appendChild(el('p', 'agx-offmsg', left > 0 ? 'Only ' + left + ' leads left, not enough for this budget.' : 'Currently unavailable'));
      }
      box.appendChild(c);
    });
  }

  function init(d) {
    A = d.aged; OFFERS = d.offers || [];
    if (!A || !Object.keys(A.services).length) { $('#planGrid').appendChild(el('p', 'agx-empty', 'Aged leads are not available right now. Please check back soon or contact us.')); return; }
    if (A.budgets.indexOf(st.b) < 0) st.b = A.budgets[Math.min(1, A.budgets.length - 1)];
    if (!A.services[st.s]) st.s = Object.keys(A.services)[0];
    var cents = []; Object.keys(A.services).forEach(function (k) { A.services[k].ages.forEach(function (a) { Object.keys(a.dist).forEach(function (x) { cents.push(a.dist[x].cents); }); }); });
    if (cents.length) $('#agFrom').textContent = money(Math.min.apply(null, cents) / 100);
    $('#agCamps').textContent = Object.keys(A.services).length;
    budgets(); services(); plans(true);
  }
  fetch('/api/packages', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(init)
    .catch(function () { $('#planGrid').appendChild(el('p', 'agx-empty', 'Could not load aged lead plans. Please refresh or contact us.')); });
})();
