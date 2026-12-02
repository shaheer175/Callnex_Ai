(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var KEY = 'cnx_aged_v1', st = { b: 0, s: '', d: 'shared' }, A = null;
  try { var sv = JSON.parse(sessionStorage.getItem(KEY) || '{}'); if (sv && typeof sv === 'object') { st.b = sv.b | 0; st.s = sv.s || ''; st.d = sv.d === 'exclusive' ? 'exclusive' : 'shared'; } } catch (e) {}
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function money(v) { return '$' + (Math.abs(v - Math.round(v)) < 0.005 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2)); }
  var steps = ['agBudget', 'agService', 'agPlans'];
  function show(id) {
    steps.forEach(function (s) { $('#' + s).hidden = s !== id; });
    document.querySelectorAll('#agSteps li').forEach(function (li, i) {
      var b = li.firstElementChild, idx = steps.indexOf(id);
      li.className = i < idx ? 'done' : (i === idx ? 'on' : '');
      b.disabled = (i === 1 && !st.b) || (i === 2 && !(st.b && st.s));
    });
    var h = $('#' + id + ' h2'); if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) {} }
    window.scrollTo({ top: Math.max(0, $('#aged').getBoundingClientRect().top + window.pageYOffset - 90), behavior: 'smooth' });
  }
  function budgets() {
    var g = $('#budGrid'); g.innerHTML = '';
    A.budgets.forEach(function (b) {
      var c = el('button', 'opt-card bud' + (st.b === b ? ' sel' : '')); c.type = 'button'; c.setAttribute('role', 'radio'); c.setAttribute('aria-checked', st.b === b ? 'true' : 'false');
      c.appendChild(el('b', null, money(b))); c.appendChild(el('small', null, 'budget'));
      c.addEventListener('click', function () { st.b = b; save(); budgets(); services(); show('agService'); });
      g.appendChild(c);
    });
  }
  function services() {
    var g = $('#svcGrid'); g.innerHTML = '';
    Object.keys(A.services).forEach(function (id) {
      var sv = A.services[id], c = el('button', 'opt-card svc' + (st.s === id ? ' sel' : '')); c.type = 'button'; c.setAttribute('role', 'radio'); c.setAttribute('aria-checked', st.s === id ? 'true' : 'false');
      c.appendChild(el('i', null, sv.short)); c.appendChild(el('b', null, sv.name)); c.appendChild(el('small', null, sv.desc));
      c.addEventListener('click', function () { st.s = id; save(); services(); plans(); show('agPlans'); });
      g.appendChild(c);
    });
  }
  function calc(dd, b) { var q = Math.ceil(b * 100 / dd.cents); return { q: q, total: q * dd.cents / 100 }; }
  function plans() {
    var sv = A.services[st.s], box = $('#planGrid'), db = $('#distBox'); box.innerHTML = '';
    if (!sv || !st.b) return;
    $('#agPlanSub').textContent = sv.name + ' · budget ' + money(st.b) + '. Every total is at least your budget.';
    var hasEx = sv.ages.some(function (a) { return a.dist.exclusive; });
    db.hidden = !hasEx; db.innerHTML = '';
    if (!hasEx) st.d = 'shared';
    if (hasEx) ['shared', 'exclusive'].forEach(function (d) {
      var b = el('button', 'pill' + (st.d === d ? ' sel' : ''), d === 'shared' ? 'Shared' : 'Exclusive'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', st.d === d ? 'true' : 'false');
      b.addEventListener('click', function () { st.d = d; save(); plans(); }); db.appendChild(b);
    });
    var list = sv.ages.filter(function (a) { return a.dist[st.d]; });
    var minP = Math.min.apply(null, list.map(function (a) { return a.dist[st.d].cents; }));
    if (!list.length) { box.appendChild(el('p', 'ag-empty', 'No plans available for this selection right now.')); return; }
    list.forEach(function (a, i) {
      var dd = a.dist[st.d], r = calc(dd, st.b), ok = dd.max === null || dd.max >= r.q, left = dd.max;
      var c = el('article', 'plan' + (ok ? '' : ' off'));
      var top = el('div', 'plan-top'); top.appendChild(el('h3', null, a.label + ' old'));
      var bd = el('div', 'badges');
      if (i === 0 && list.length > 1) bd.appendChild(el('span', 'bdg', 'Freshest'));
      if (list.length > 1 && dd.cents === minP) bd.appendChild(el('span', 'bdg', 'Lowest price per lead'));
      if (ok && dd.max !== null && dd.max < r.q * 3) bd.appendChild(el('span', 'bdg warn', 'Limited inventory'));
      if (a.sold_before) bd.appendChild(el('span', 'bdg', a.sold_before === 'never_sold' ? 'Never previously sold' : 'Previously sold'));
      top.appendChild(bd); c.appendChild(top);
      var big = el('div', 'plan-price'); big.appendChild(el('b', null, money(dd.cents / 100))); big.appendChild(el('span', null, 'per lead')); c.appendChild(big);
      var dl = el('dl', 'plan-dl');
      function row(k, v) { dl.appendChild(el('dt', null, k)); dl.appendChild(el('dd', null, v)); }
      row('Campaign', sv.name + ' aged leads'); row('Lead age', a.label); row('Leads you get', r.q.toLocaleString('en-US')); row('Total price', money(r.total));
      if (r.total > st.b) row('Over budget by', money(Math.round((r.total - st.b) * 100) / 100) + ' (whole leads only)');
      row('Distribution', st.d === 'shared' ? 'Shared' : 'Exclusive'); row('States', a.states || 'Confirmed with your order');
      if (a.generated) row('Generated', a.generated); if (a.source) row('Source', a.source);
      row('Delivery', 'CSV, PDF or our CRM');
      c.appendChild(dl);
      if (ok) {
        var id = 'aged:' + st.s + ':' + a.id + ':' + st.d, now = el('button', 'btn', 'Order Now'); now.type = 'button';
        var add = el('button', 'btn btn-ghost', 'Add to cart'); add.type = 'button';
        now.addEventListener('click', function () { CNX.addAged(id, st.b); location.href = '/checkout'; });
        add.addEventListener('click', function () { CNX.addAged(id, st.b); add.textContent = 'Added ✓'; setTimeout(function () { add.textContent = 'Add to cart'; }, 1600); var o = document.querySelector('[data-cart-open]'); if (o) o.click(); });
        var act = el('div', 'plan-act'); act.appendChild(now); act.appendChild(add); c.appendChild(act);
      } else {
        c.appendChild(el('p', 'plan-off', left > 0 ? 'Limited inventory: only ' + left + ' leads left, not enough for this budget.' : 'Currently unavailable'));
      }
      box.appendChild(c);
    });
  }
  function init(d) {
    A = d.aged;
    if (!A || !Object.keys(A.services).length) { $('#budGrid').appendChild(el('p', 'ag-empty', 'Aged leads are not available right now. Please check back soon or contact us.')); show('agBudget'); return; }
    if (A.budgets.indexOf(st.b) < 0) st.b = 0;
    if (!A.services[st.s]) st.s = '';
    budgets(); services(); plans();
    show(st.b && st.s ? 'agPlans' : (st.b ? 'agService' : 'agBudget'));
    document.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { var g = b.getAttribute('data-go'); if (!b.disabled) show(g); }); });
  }
  fetch('/api/packages', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(init)
    .catch(function () { $('#budGrid').appendChild(el('p', 'ag-empty', 'Could not load aged lead plans. Please refresh or contact us.')); show('agBudget'); });
})();
