/* CallNexAI — interface logic: loader, reveals, counters, tilt, packages page, forms, Nexa assistant. */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var EMAIL = 'info@callnexai.com';

  /* ---------- loader ---------- */
  var started = Date.now(), released = false;
  function release() {
    if (released) return; released = true;
    var wait = Math.max(0, 300 - (Date.now() - started));
    setTimeout(function () {
      var pre = $('#preloader'); if (pre) pre.classList.add('done');
      root.classList.add('loaded');
      startReveals();
    }, wait);
  }
  window.addEventListener('scene:ready', release);
  window.addEventListener('scene:fail', release);
  setTimeout(release, 800); // never hold visitors on the loader (the 3D scene keeps loading behind the content)

  /* ---------- nav + progress ---------- */
  var nav = $('#nav'), bar = $('#progress'), burger = $('#burger'), links = $('#navLinks');
  function onScroll() {
    var y = window.scrollY, max = Math.max(1, root.scrollHeight - window.innerHeight);
    nav.classList.toggle('scrolled', y > 24);
    bar.style.transform = 'scaleX(' + Math.min(1, y / max) + ')';
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function setMenu(open) { links.classList.toggle('open', open); burger.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  burger.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
  $$('a', links).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  var yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- reveal on scroll + counters ---------- */
  function countUp(el) {
    var end = parseFloat(el.getAttribute('data-count')) || 0;
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10), pad = parseInt(el.getAttribute('data-pad') || '0', 10);
    var pre = el.getAttribute('data-pre') || '', suf = el.getAttribute('data-suf') || '';
    var fmt = function (v) {
      var t = dec ? v.toFixed(dec) : String(Math.round(v));
      if (el.hasAttribute('data-comma')) t = Number(t).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
      while (pad && t.length < pad) t = '0' + t;
      return pre + t + suf;
    };
    if (reduce) { el.textContent = fmt(end); return; }
    var dur = 1900, t0 = performance.now();
    (function tick(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      el.textContent = fmt(end * e);
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }
  function startReveals() {
    var items = $$('.reveal');
    if (!('IntersectionObserver' in window)) { items.forEach(function (i) { i.classList.add('in'); }); $$('[data-count]').forEach(countUp); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in'); io.unobserve(e.target);
        $$('[data-count]', e.target).forEach(countUp);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (i) { io.observe(i); });
  }

  /* ---------- 3D tilt cards + magnetic buttons ---------- */
  function bindTilt(el, power) {
    if (!fine || reduce) return;
    var p = power || 1;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', ((px - 0.5) * 14 * p).toFixed(2) + 'deg');
      el.style.setProperty('--rx', ((0.5 - py) * 10 * p).toFixed(2) + 'deg');
      el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      el.classList.add('hot');
    });
    el.addEventListener('pointerleave', function () {
      el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); el.classList.remove('hot');
    });
  }
  $$('.tilt').forEach(function (el) { bindTilt(el); });

  function bindMagnetic(el) {
    if (!fine || reduce) return;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.32).toFixed(1) + 'px)';
    });
    el.addEventListener('pointerleave', function () { el.style.transform = ''; });
  }
  $$('[data-magnetic]').forEach(bindMagnetic);

  /* ---------- helpers ---------- */
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function setBusy(btn, busy, label) {
    btn.disabled = busy; btn.classList.toggle('is-sending', busy);
    var l = $('.submit-label', btn); if (l && label) l.textContent = label;
  }
  function openDialog(d) { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }
  function closeDialog(d) { if (typeof d.close === 'function') d.close(); else d.removeAttribute('open'); }
  function postJSON(url, data) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-Requested-With': 'fetch' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'Unexpected server response.' }; }); });
  }

  var catP = null;
  function getCatalog() {
    if (!catP) catP = fetch('/api/packages', { headers: { 'Accept': 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('x'); return r.json(); })
      .catch(function () { return fetch('/assets/data/catalog.json').then(function (r) { return r.json(); }); })
      .then(function (d) { var m = {}; (d.products || []).forEach(function (p) { m[p.id] = p; }); m.__aged = d.aged || null; m.__offers = d.offers || []; return m; });
    return catP;
  }
  /* ---------- offers: same rules as the server (functions/_lib/core.js); the server re-checks every order ---------- */
  var OFF = {
    live: function (o) { return !o.ends || Date.now() < Date.parse(o.ends); },
    scope: function (o, pid, tier) { var sc = o.scope || []; if (!sc.length) return pid !== 'aged'; return sc.indexOf(pid) > -1 || sc.indexOf(pid + ':' + tier) > -1; },
    value: function (o, price, qty) {
      var v = Number(o.value) || 0;
      if (o.type === 'bonus') { var b = Math.floor(qty * v / 100); return { off: 0, bonus: b, worth: b * price / qty }; }
      var off = o.type === 'percent' ? price * v / 100 : v; off = Math.min(Math.round(off * 100) / 100, Math.floor(price * 90) / 100);
      return { off: Math.max(0, off), bonus: 0, worth: Math.max(0, off) };
    },
    best: function (list, pid, tier, price, qty, sub) {
      var b = null;
      (list || []).forEach(function (o) {
        if (!o || !OFF.live(o) || !OFF.scope(o, pid, tier)) return;
        if (o.min_subtotal && sub < o.min_subtotal) return;
        var v = OFF.value(o, price, qty); if (v.worth <= 0) return;
        if (!b || v.worth > b.worth) { v.o = o; b = v; }
      });
      return b;
    },
    text: function (o) { return o.type === 'percent' ? o.value + '% off' : o.type === 'flat' ? '$' + Number(o.value).toLocaleString('en-US') + ' off' : '+' + o.value + '% bonus'; }
  };
  window.CNXOFF = OFF;
  var money0 = function (n) { return '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }); };

  /* ---------- thank-you overlay ---------- */
  var thanks = $('#thanks'), lastFocus = null;
  function showThanks(eyebrow, title, text) {
    $('#thanksEyebrow').textContent = eyebrow; $('#thanksTitle').textContent = title; $('#thanksText').textContent = text;
    lastFocus = document.activeElement;
    // restart the check-mark animation each time
    var m = $('.success-mark', thanks), c = m.cloneNode(true); m.parentNode.replaceChild(c, m);
    thanks.hidden = false; $('#thanksClose').focus();
  }
  function hideThanks() { thanks.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  $('#thanksClose').addEventListener('click', hideThanks);
  thanks.addEventListener('click', function (e) { if (e.target === thanks) hideThanks(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !thanks.hidden) hideThanks(); });

  /* pages without the booking form (e.g. checkout) get a hidden stub so the shared code below stays safe */
  if (!$('#bookingForm')) {
    var stub = document.createElement('div'); stub.hidden = true;
    stub.innerHTML = '<form id="bookingForm"><div class="field"><input id="f-name"><small class="err"></small></div><div class="field"><input id="f-email"><small class="err"></small></div><input id="f-date"><p id="formMsg"></p><button id="formSubmit" type="submit"><span class="submit-label"></span></button><div id="formProgressFill"></div><span id="formProgressText"></span></form>';
    document.body.appendChild(stub);
  }

  /* ---------- booking form ---------- */
  var form = $('#bookingForm'), fMsg = $('#formMsg'), fBtn = $('#formSubmit');
  var fields = $$('input:not([type=hidden]):not([name=website]), select, textarea', form);
  var fFill = $('#formProgressFill'), fText = $('#formProgressText');
  var dateInput = $('#f-date'); if (dateInput) dateInput.min = new Date().toISOString().slice(0, 10);

  function progress() {
    var done = fields.filter(function (f) { return f.value.trim() !== ''; }).length;
    var pct = Math.round(done / fields.length * 100);
    fFill.style.width = pct + '%'; fText.textContent = pct + '% complete';
  }
  fields.forEach(function (f) { f.addEventListener('input', progress); f.addEventListener('change', progress); });
  progress();

  function fieldErr(input, msg) {
    var wrap = input.closest('.field'), e = $('.err', wrap);
    wrap.classList.toggle('invalid', !!msg); if (e) e.textContent = msg || '';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }
  function validateContact(nameEl, emailEl) {
    var ok = true;
    if (!nameEl.value.trim()) { fieldErr(nameEl, 'Please enter your name.'); ok = false; } else fieldErr(nameEl, '');
    if (!validEmail(emailEl.value.trim())) { fieldErr(emailEl, 'Please enter a valid email address.'); ok = false; } else fieldErr(emailEl, '');
    return ok;
  }
  ['f-name', 'f-email'].forEach(function (id) { $('#' + id).addEventListener('input', function () { fieldErr(this, ''); }); });

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    fMsg.textContent = ''; fMsg.classList.remove('bad');
    if (!validateContact($('#f-name'), $('#f-email'))) { var bad = $('.invalid input', form); if (bad) bad.focus(); return; }
    setBusy(fBtn, true, 'Sending Request...');
    fetch('/api/send', { method: 'POST', headers: { 'Accept': 'application/json', 'X-Requested-With': 'fetch' }, body: new FormData(form) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (d) {
        if (d && d.ok) {
          var svcSel = $('#f-service');
          if (window.fbq) window.fbq('track', 'Lead', { content_name: (svcSel && svcSel.value) || 'website form' });
          form.reset(); progress();
          showThanks('CallNexAI · Request received', 'Thank you!', 'Your appointment request has been submitted successfully. Our team will review your details and follow up with you soon.');
        } else { throw new Error(((d && d.error) || 'failed') + (d && d.why ? ' [' + String(d.why).slice(0, 200) + ']' : '')); }
      })
      .catch(function (err) {
        fMsg.classList.add('bad');
        fMsg.textContent = (err && err.message && err.message !== 'failed' ? err.message : 'We couldn’t send your request.') + ' Please email us at ' + EMAIL + '.';
      })
      .then(function () { setBusy(fBtn, false, 'Send Appointment Request'); });
  });

  /* ---------- packages page: live prices from /api/packages, filters, "Select" buttons ---------- */
  (function () {
    var money = function (n) { return '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }); };
    if ($('[data-tot]') || $('[data-from]')) {
      fetch('/api/packages', { headers: { 'Accept': 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error('x'); return r.json(); })
        .then(function (d) {
          (d.products || []).forEach(function (p) {
            var lows = [];
            Object.keys(p.tiers || {}).forEach(function (k) {
              var t = p.tiers[k], id = p.id + ':' + k, total = t.total, qty = t.qty;
              var best = OFF.best(d.offers, p.id, k, t.total, t.qty, t.total);
              if (best) { total = Math.round((t.total - best.off) * 100) / 100; qty = t.qty + best.bonus; }
              var u = Math.round(total / qty * 100) / 100; lows.push(u);
              var a = $('[data-tot="' + id + '"]'); if (a) a.textContent = money(total);
              var b = $('[data-unit="' + id + '"]'); if (b) b.textContent = money(u);
              var c = $('[data-qty="' + id + '"]'); if (c) c.textContent = t.qty;
              var card = a && a.closest('.tcard');
              if (card && best) {
                card.classList.add('has-offer');
                var tag = el('span', 'tc-offer'); tag.appendChild(el('i', null, best.o.label || OFF.text(best.o))); card.insertBefore(tag, card.firstChild);
                if (best.off) { var was = el('s', 'tc-was', money(t.total)); was.setAttribute('aria-label', 'Was ' + money(t.total)); a.parentNode.insertBefore(was, a); }
                var save = el('div', 'tc-save', best.off ? 'You save ' + money(best.off) + ' (' + Math.round(best.off / t.total * 100) + '%)' : '+' + best.bonus + ' bonus ' + (p.label || 'units') + ' free');
                if (best.o.ends) save.appendChild(el('small', null, ' · ends ' + new Date(best.o.ends).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })));
                if (best.o.first_order) save.appendChild(el('small', null, ' · first order'));
                var ub = b && b.closest('.tc-unit'); (ub || a).parentNode.insertBefore(save, (ub || a).nextSibling);
              }
            });
            var f = $('[data-from="' + p.id + '"]'); if (f && lows.length) f.textContent = money(Math.min.apply(null, lows));
          });
        }).catch(function () { /* keep the prices written in the page */ });
    }
    var chips = $$('.chip[data-filter]');
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        chips.forEach(function (x) { x.classList.toggle('on', x === c); });
        var f = c.getAttribute('data-filter');
        $$('.pk-group').forEach(function (g) { g.hidden = !(f === 'all' || g.getAttribute('data-group') === f); });
      });
    });
    /* "book a call about this" buttons: remember the package in a hidden field + show a removable chip */
    var pkgIn = $('#f-package'), chip = $('#pkgChip'), chipName = $('#pkgChipName');
    function setPkg(id) {
      if (!pkgIn) return; pkgIn.value = id || '';
      if (!chip) return; chip.hidden = !id;
      if (id) getCatalog().then(function (m) {
        var parts = id.split(':'), p = m[parts[0]], t = p && p.tiers && p.tiers[parts[1]];
        chipName.textContent = p ? (p.name + (parts[1] === 'quote' ? ' (custom quote)' : t ? ' - ' + t.name : '')) : id;
      });
    }
    var SVC = { fe: 'Final Expense', ma: 'Medicare', aca: 'ACA', mp: 'Mortgage Protection', iul: 'IUL' };
    $$('[data-pick]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-pick'); setPkg(id);
        var svc = $('#f-service'), nm = SVC[id.split('-')[0]];
        if (svc && nm && !svc.value) for (var i = 0; i < svc.options.length; i++) if (svc.options[i].text === nm) { svc.selectedIndex = i; break; }
        if (typeof progress === 'function') progress();
        var s = document.getElementById('contact'); if (s) s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    var cx = $('#pkgChipX'); if (cx) cx.addEventListener('click', function () { setPkg(''); });
  })();

  /* ---------- Nexa assistant ---------- */
  var fab = $('#chatFab'), panel = $('#chatPanel'), log = $('#chatLog'), chips = $('#chatChips'), cform = $('#chatForm'), cin = $('#chatInput');
  var greeted = false, lead = null, lastTopic = '';

  var VERT = {
    'final expense': 'Final Expense: we help you connect with families looking for simple, affordable end-of-life coverage.',
    'medicare': 'Medicare: we help you reach people exploring their Medicare options during enrollment periods.',
    'aca': 'ACA: we help you meet individuals and families comparing health marketplace plans.',
    'mortgage protection': 'Mortgage Protection: we help you talk with new homeowners who want to protect their family and home.',
    'iul': 'IUL: we help you start conversations with people interested in flexible, long-term protection and growth.'
  };
  var PAGES = { 'final expense': '/final-expense', 'medicare': '/medicare', 'aca': '/aca', 'mortgage protection': '/mortgage-protection', 'iul': '/iul' };
  var MAIN_CHIPS = ['What do you offer?', 'Insurance verticals', 'Packages', 'Book an appointment'];

  function scrollLog() { log.scrollTop = log.scrollHeight; }
  function say(text, who) {
    var m = el('div', 'msg ' + (who || 'bot')); m.textContent = text; log.appendChild(m); scrollLog(); return m;
  }
  function setChips(list) {
    chips.textContent = '';
    (list || []).forEach(function (t) {
      var b = el('button', null, t); b.type = 'button';
      b.addEventListener('click', function () { handle(t); });
      chips.appendChild(b);
    });
  }
  function botSay(text, nextChips, after) {
    chips.textContent = '';
    var t = el('div', 'msg bot typing'); for (var i = 0; i < 3; i++) t.appendChild(el('i')); log.appendChild(t); scrollLog();
    setTimeout(function () {
      t.remove(); say(text, 'bot'); setChips(nextChips); scrollLog(); if (after) after();
    }, reduce ? 50 : 520 + Math.min(text.length * 6, 520));
  }
  function goTo(id) { var s = document.getElementById(id); if (!s) { location.href = (id === 'packages' ? '/packages' : '/#' + id); return; } if (s) { s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); if (window.innerWidth < 700) closeChat(); } }

  function openChat() {
    panel.hidden = false; fab.setAttribute('aria-expanded', 'true');
    if (!greeted) {
      greeted = true;
      botSay('Hi, I’m Nexa, CallNexAI’s AI assistant. I can tell you about our services, show you our packages, or book an appointment with the team. What would you like to know?', MAIN_CHIPS);
    }
    setTimeout(function () { cin.focus(); }, 50);
  }
  function closeChat() { panel.hidden = true; fab.setAttribute('aria-expanded', 'false'); }
  fab.addEventListener('click', function () { panel.hidden ? openChat() : closeChat(); });
  $('#chatClose').addEventListener('click', closeChat);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { closeChat(); fab.focus(); } });
  $$('[data-open-chat]').forEach(function (b) { b.addEventListener('click', openChat); });

  // clicking the 3D bot waves + opens the assistant
  var stage = $('#heroStage');
  if (stage) stage.addEventListener('click', function () {
    window.dispatchEvent(new Event('bot:poke'));
    setTimeout(openChat, reduce ? 0 : 900);
  });

  function startLead(interest) {
    lead = { step: 'name', data: { source: 'chat assistant', service: interest || lastTopic || '' } };
    botSay('Happy to connect you with the team. What’s your name?', ['Cancel']);
  }
  function leadStep(text) {
    var d = lead.data;
    if (/^cancel$/i.test(text)) { lead = null; botSay('No problem. Is there anything else I can help with?', MAIN_CHIPS); return; }
    if (lead.step === 'name') {
      d.name = text.slice(0, 120); lead.step = 'email';
      botSay('Nice to meet you, ' + d.name.split(' ')[0] + '. What’s the best email to reach you?', ['Cancel']);
    } else if (lead.step === 'email') {
      if (!validEmail(text)) { botSay('That doesn’t look like a valid email. Could you try again?', ['Cancel']); return; }
      d.email = text; lead.step = 'msg';
      botSay('Thanks! Last step, and it’s optional: your phone/WhatsApp number and what you need help with.', ['Skip', 'Cancel']);
    } else if (lead.step === 'msg') {
      var t = text.trim();
      if (/^skip$/i.test(t) || /^(why|so many|too many|enough|no)\b/i.test(t)) { d.message = ''; if (!/^skip$/i.test(t)) botSay('Sorry about that! Your name and email are enough. Sending now.', [], function () { sendLead(d); }); else sendLead(d); lead = null; return; }
      var ph = t.match(/\+?\d[\d\s().-]{6,}\d/); if (ph) d.phone = ph[0].trim().slice(0, 60);
      d.message = t.slice(0, 1500);
      lead = null; sendLead(d);
    }
  }
  var lastLead = null;
  function sendLead(payload) {
    lastLead = payload;
    botSay('Sending your details to the team...', []);
    postJSON('/api/send', payload).then(function (r) {
      if (r.ok && window.fbq) window.fbq('track', 'Lead', { content_name: payload.service || 'chat assistant' });
      if (r.ok) botSay('Done! Our team has your details and will follow up soon. Anything else I can help with?', MAIN_CHIPS);
      else botSay('I couldn’t send that just now. ' + ((r.why || r.error) ? '(' + String(r.why || r.error).slice(0, 220) + ') ' : '') + 'You can try again, or email ' + EMAIL + '.', ['Try again', 'Go to the form']);
    }).catch(function () { botSay('I couldn’t reach the server. You can try again, or email ' + EMAIL + '.', ['Try again', 'Go to the form']); });
  }

  function handle(raw) {
    var text = (raw || '').trim(); if (!text) return;
    say(text, 'me'); cin.value = ''; chips.textContent = '';
    if (lead) { leadStep(text); return; }
    if (/^try again$/i.test(text) && lastLead) { sendLead(lastLead); return; }
    var q = text.toLowerCase();
    var pg = q.match(/^open (.+) page$/); if (pg && PAGES[pg[1]]) { botSay('Opening it now.', MAIN_CHIPS, function () { location.href = PAGES[pg[1]]; }); return; }

    var hit = Object.keys(VERT).filter(function (k) { return q.indexOf(k) > -1; })[0];
    if (hit) { lastTopic = hit.replace(/\b\w/g, function (c) { return c.toUpperCase(); }); if (hit === 'iul' || hit === 'aca') lastTopic = hit.toUpperCase();
      botSay(VERT[hit] + '\n\nWould you like to talk to the team about it?', ['Open ' + lastTopic + ' page', 'Book an appointment', 'Packages', 'Other verticals']); return; }
    if (/go to the form|form/.test(q) && !/information/.test(q)) { goTo('contact'); botSay('Taking you to the form now.', MAIN_CHIPS); return; }
    if (/vertical|product|insurance|which|types?|other verticals/.test(q)) {
      botSay('We work in five areas: Final Expense, Medicare, ACA, Mortgage Protection and IUL. Tap one to learn more.', ['Final Expense', 'Medicare', 'ACA', 'Mortgage Protection', 'IUL']); return; }
    if (/offer|service|what do you do|lead|transfer|help|about|who are/.test(q)) {
      botSay('CallNexAI provides lead generation and live transfers for insurance professionals. We focus on quality connections, bringing conversations to the right team, and technology-led growth. Which product do you sell?', ['Insurance verticals', 'Packages', 'Book an appointment']); return; }
    if (/price|pricing|package|cost|pay|buy|plan|credit|how much/.test(q)) {
      botSay('We have Starter, Professional and Elite packages for leads, live transfers and pre-closed applications in every vertical. I’ll take you to the Packages page now.', ['Book an appointment', 'What do you offer?'], function () { location.href = '/packages'; }); return; }
    if (/book|appointment|call|demo|meeting|human|talk|contact|team|speak|schedule|email/.test(q)) { startLead(); return; }
    if (/thank|thanks|great|awesome|cool|ok(ay)?$/.test(q)) { botSay('You’re welcome! Anything else I can help with?', MAIN_CHIPS); return; }
    if (/^(hi|hello|hey|salam|assalam|yo)\b/.test(q)) { botSay('Hello! How can I help you today?', MAIN_CHIPS); return; }
    botSay('I’m not sure I got that. I can help with our services, insurance verticals, packages, or booking an appointment. You can also email ' + EMAIL + '.', MAIN_CHIPS);
  }
  cform.addEventListener('submit', function (e) { e.preventDefault(); handle(cin.value); });

  /* ---------- v2: page presets (form source / service) ---------- */
  (function () {
    var b = document.body, src = $('input[name=source]'), svc = $('#f-service');
    if (src && b.dataset.source) src.value = b.dataset.source;
    if (svc && b.dataset.service) { for (var i = 0; i < svc.options.length; i++) if (svc.options[i].text === b.dataset.service) { svc.selectedIndex = i; break; } progress(); }
  })();

  /* ---------- v2: social links (assets/js/social.js) ---------- */
  (function () {
    var S = window.CALLNEX_SOCIAL || {};
    var ICON = {
      instagram: '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M12 7.2A4.8 4.8 0 1 0 12 16.8 4.8 4.8 0 0 0 12 7.2zm0 7.9a3.1 3.1 0 1 1 0-6.2 3.1 3.1 0 0 1 0 6.2zM17.1 6a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zM12 2.2c-2.7 0-3 0-4.1.1-3.2.1-4.7 1.7-4.9 4.9C2.9 8.3 2.9 8.6 2.9 12s0 3.7.1 4.8c.2 3.200 1.700 4.700 4.900 4.900 1.100.1 1.400.1 4.100.1s3 0 4.100-.1c3.200-.2 4.700-1.700 4.900-4.900.1-1.100.1-1.400.1-4.800s0-3.700-.1-4.800c-.2-3.200-1.700-4.700-4.900-4.900C15 2.200 14.700 2.200 12 2.200zm0 1.700c2.600 0 3 0 4 .1 2.400.1 3.500 1.200 3.600 3.600.1 1 .1 1.400.1 4s0 3-.1 4c-.1 2.400-1.200 3.500-3.600 3.600-1 .1-1.400.1-4 .1s-3 0-4-.1c-2.400-.1-3.500-1.200-3.600-3.600-.1-1-.1-1.400-.1-4s0-3 .1-4C4.500 5.200 5.600 4.100 8 4c1-.1 1.400-.1 4-.1z"/></svg>',
      facebook: '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M13.6 21v-7.800h2.600l.4-3.100h-3V8.200c0-.9.300-1.500 1.600-1.500h1.600V3.900c-.3 0-1.200-.1-2.400-.1-2.400 0-4 1.400-4 4.100v2.200H7.800v3.100h2.600V21h3.200z"/></svg>',
      linkedin: '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M4.500 8.800h3.700V20H4.500V8.800zM6.400 3.400a2.100 2.100 0 1 1 0 4.200 2.100 2.100 0 0 1 0-4.200zM10.500 8.800H14v1.500h.1c.5-.9 1.700-1.800 3.500-1.800 3.700 0 4.400 2.400 4.400 5.600V20h-3.700v-5.300c0-1.300 0-2.900-1.800-2.900s-2 1.400-2 2.800V20h-3.700V8.800z"/></svg>',
      whatsapp: '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2zm0 18.200c-1.500 0-2.900-.4-4.100-1.200l-.3-.2-3 .8.8-2.900-.2-.3A8.200 8.200 0 1 1 12 20.200zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.100-.2.300-.6.800-.8 1-.1.200-.3.200-.5.100-.7-.3-1.500-.8-2.100-1.500-.6-.7-1-1.400-1.200-1.800-.1-.2 0-.4.100-.5l.4-.4c.1-.1.100-.2.200-.4.100-.1 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.100-.6.300-.6.600-.9 1.300-.9 2.100.1.900.4 1.700.9 2.400 1 1.500 2.300 2.600 3.900 3.300.9.400 1.700.6 2.300.5.700-.1 1.500-.6 1.700-1.200.2-.6.200-1.100.1-1.200-.1-.1-.2-.2-.5-.3z"/></svg>'
    };
    var LABEL = { instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', whatsapp: 'WhatsApp' };
    function href(k) {
      var v = (S[k] || '').trim(); if (!v) return '';
      if (k === 'whatsapp' && !/^https?:/i.test(v)) return 'https://wa.me/' + v.replace(/\D/g, '');
      return /^https?:\/\//i.test(v) ? v : '';
    }
    $$('[data-social]').forEach(function (box) {
      ['instagram', 'facebook', 'linkedin', 'whatsapp'].forEach(function (k) {
        var h = href(k); if (!h) return;
        var a = document.createElement('a'); a.href = h; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.setAttribute('aria-label', 'CallNexAI on ' + LABEL[k]); a.title = LABEL[k]; a.innerHTML = ICON[k]; box.appendChild(a);
      });
    });
    var wa = href('whatsapp');
    if (wa) {
      var f = document.createElement('a'); f.className = 'wa-fab'; f.href = wa; f.target = '_blank'; f.rel = 'noopener noreferrer';
      f.innerHTML = ICON.whatsapp + '<span>WhatsApp us</span>'; document.body.appendChild(f);
    }
  })();

  /* ---------- v2: section tracker (rolling numbers + scroll %) ---------- */
  (function () {
    var secs = $$('[data-sec]'); if (secs.length < 3) return;
    var total = secs.length, pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var t = el('aside', 'tracker'); t.setAttribute('aria-hidden', 'true');
    var num = el('div', 'tk-num'), digs = el('span', 'tk-digits'), cols = [];
    for (var d = 0; d < 2; d++) { var c = el('span', 'tk-col'), in_ = el('span'); in_.style.display = 'block'; for (var k = 0; k < 10; k++) in_.appendChild(el('span', null, String(k))); c.appendChild(in_); digs.appendChild(c); cols.push(in_); }
    num.appendChild(digs); num.appendChild(el('span', 'tk-tot', '/ ' + pad(total)));
    var line = el('div', 'tk-line'), fill = el('i'); line.appendChild(fill);
    var label = el('div', 'tk-label', ''), pct = el('div', 'tk-pct', '0%');
    [num, line, label, pct].forEach(function (n) { t.appendChild(n); }); document.body.appendChild(t);
    var cur = -1;
    function setNum(n) { var s = pad(n); for (var i = 0; i < 2; i++) cols[i].style.transform = 'translateY(' + (-parseInt(s[i], 10)) + 'em)'; }
    function upd() {
      var y = window.scrollY, max = Math.max(1, root.scrollHeight - window.innerHeight), p = Math.min(1, y / max);
      pct.textContent = Math.round(p * 100) + '%'; fill.style.height = (p * 100) + '%';
      var mid = window.innerHeight * 0.45, idx = 0;
      secs.forEach(function (s, i) { if (s.getBoundingClientRect().top <= mid) idx = i; });
      t.classList.toggle('on', y > window.innerHeight * 0.5);
      if (idx !== cur) { cur = idx; setNum(idx + 1); label.textContent = secs[idx].getAttribute('data-sec'); }
    }
    window.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  })();

  /* ---------- v2: IUL illustrator (educational, hypothetical) ---------- */
  (function () {
    var box = $('#iulCalc'); if (!box) return;
    var r = $('#iulRet'), cap = $('#iulCap'), par = $('#iulPar'), flo = $('#iulFloor');
    var out = $('#iulOut'), sub = $('#iulSub'), tag = $('#iulTag');
    function pct(v) { return (v > 0 ? '+' : '') + v.toFixed(1).replace(/\.0$/, '') + '%'; }
    function run() {
      [r, cap, par, flo].forEach(function (i) { i.style.setProperty('--p', ((i.value - i.min) / (i.max - i.min) * 100) + '%'); });
      var idx = parseFloat(r.value), c = parseFloat(cap.value), pr = parseFloat(par.value) / 100, fl = parseFloat(flo.value);
      $('#iulRetV').textContent = pct(idx); $('#iulCapV').textContent = c + '%'; $('#iulParV').textContent = Math.round(pr * 100) + '%'; $('#iulFloorV').textContent = fl + '%';
      var credited = Math.max(fl, Math.min(c, idx * pr));
      out.textContent = credited.toFixed(2).replace(/\.?0+$/, '') + '%';
      out.classList.toggle('zero', credited === 0);
      var why;
      if (idx < fl) { why = 'Index return is below the floor, so the floor applies.'; tag.textContent = 'Floor protects'; }
      else if (idx * pr >= c) { why = 'Index return × participation reaches the cap, so crediting stops at the cap.'; tag.textContent = 'Cap applies'; }
      else { why = 'Credited = index return × participation rate (' + (idx * pr).toFixed(2).replace(/\.?0+$/, '') + '%), between the floor and the cap.'; tag.textContent = 'In range'; }
      sub.textContent = why;
    }
    [r, cap, par, flo].forEach(function (i) { i.addEventListener('input', run); }); run();
  })();


  /* ---------- v3: scroll-scrub text (words light up as you read) ---------- */
  (function () {
    var els = $$('.scrub'); if (!els.length) return;
    if (reduce) return;
    els.forEach(function (e) {
      var txt = e.textContent.trim().split(/\s+/);
      e.textContent = ''; txt.forEach(function (w, i) { var s = document.createElement('span'); s.className = 'sw'; s.textContent = w + (i < txt.length - 1 ? ' ' : ''); e.appendChild(s); });
      e.classList.add('scrub-ready'); e._w = e.querySelectorAll('.sw');
    });
    function upd() {
      var vh = window.innerHeight;
      els.forEach(function (e) {
        var r = e.getBoundingClientRect(), p = (vh * 0.88 - r.top) / (vh * 0.42 + r.height * 0.5);
        p = Math.max(0, Math.min(1, p)); var n = e._w.length, lit = Math.round(p * n);
        for (var i = 0; i < n; i++) e._w[i].classList.toggle('on', i < lit);
      });
    }
    window.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  })();

  /* touch devices: no mouse to move */
  if (!fine) $$('.stage-hint').forEach(function (h) { h.textContent = 'Tap to spin'; });

  /* ---------- v8: cart (line items) ---------- */
  (function () {
    var KEY = 'cnx_cart_v2', OLD = 'cnx_cart_v1', mem = [], listeners = [];
    function lid() { return 'l' + Math.random().toString(36).slice(2, 8); }
    function norm(a) {
      return (Array.isArray(a) ? a : []).filter(function (x) { return x && typeof x.id === 'string'; })
        .map(function (x) { var r = { lid: (typeof x.lid === 'string' && x.lid) ? x.lid : lid(), id: x.id, q: Math.max(1, Math.min(20, (x.q | 0) || 1)) }; if (x.b) r.b = x.b | 0; return r; });
    }
    function load() {
      try {
        var raw = localStorage.getItem(KEY), old = localStorage.getItem(OLD);
        if (raw === null && old) { var m = norm(JSON.parse(old)); localStorage.setItem(KEY, JSON.stringify(m)); localStorage.removeItem(OLD); return m; }
        return norm(JSON.parse(raw || '[]'));
      } catch (e) { return mem.slice(); }
    }
    function save(a) { mem = a.slice(); try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* private mode */ } render(); }
    var cat = {}, aged = null;
    var cap = function (w) { return w.charAt(0).toUpperCase() + w.slice(1); };
    function line(it) {
      var parts = it.id.split(':');
      if (parts[0] === 'aged') {                       /* aged-lead plan: leads = ROUND UP(budget / price per lead) */
        var sv = aged && aged.services && aged.services[parts[1]], ag = sv && sv.ages.filter(function (a) { return a.id === parts[2]; })[0], dd = ag && ag.dist[parts[3]];
        if (!dd || !it.b) return null;
        var qty = Math.ceil(it.b * 100 / dd.cents); if (dd.max !== null && dd.max < qty) return null;
        var tot = Math.round(qty * dd.cents) / 100;
        return { lid: it.lid, id: it.id, pid: 'aged', tk: parts[2] + ':' + parts[3], q: it.q, name: sv.name + ' Aged Leads', tier: ag.label + ', ' + cap(parts[3]), packQty: qty, label: 'leads', unit: tot, budget: it.b,
          short: qty + ' leads \u00b7 ' + money0(dd.cents / 100) + ' per lead',
          meta: [['Lead age', ag.label], ['Distribution', cap(parts[3])], ['Selected budget', money0(it.b)]] };
      }
      var p = cat[parts[0]], t = p && p.tiers && p.tiers[parts[1]];
      return t ? { lid: it.lid, id: it.id, pid: parts[0], tk: parts[1], q: it.q, name: p.name, tier: t.name, packQty: t.qty, label: p.label || (p.unit + 's'), unit: t.total, short: t.qty + ' ' + (p.label || (p.unit + 's')) + ' per package' } : null;
    }
    var coupon = null; try { coupon = JSON.parse(localStorage.getItem('cnx_coupon') || 'null'); } catch (e) { coupon = null; }
    function lines() {
      var ls = load().map(line).filter(Boolean);
      var sub = ls.reduce(function (n, l) { return n + l.q * l.unit; }, 0);
      var list = ((cat && cat.__offers) || []).concat(coupon ? [coupon] : []);
      ls.forEach(function (l) {
        l.list = l.unit; l.bonus = 0;
        var b = OFF.best(list, l.pid, l.tk, l.unit, l.packQty, sub);
        if (b) { l.unit = Math.round((l.unit - b.off) * 100) / 100; l.bonus = b.bonus; l.offer = b.o; }
      });
      return ls;
    }
    function listSum(ls) { return ls.reduce(function (n, l) { return n + l.q * l.list; }, 0); }
    function setCoupon(o) { coupon = o || null; try { if (o) localStorage.setItem('cnx_coupon', JSON.stringify(o)); else localStorage.removeItem('cnx_coupon'); } catch (e) { /* ignore */ } render(); }
    function sum(ls) { return ls.reduce(function (n, l) { return n + l.q * l.unit; }, 0); }
    function add(id) { var a = load(), f = a.filter(function (x) { return x.id === id; })[0]; if (f) f.q = Math.min(20, f.q + 1); else a.push({ lid: lid(), id: id, q: 1 }); save(a); }
    function addAged(id, b) { var a = load(), f = a.filter(function (x) { return x.id === id && x.b === b; })[0]; if (f) f.q = Math.min(20, f.q + 1); else a.push({ lid: lid(), id: id, q: 1, b: b }); save(a); }
    function addLine(id, after) { var a = load(), n = { lid: lid(), id: id, q: 1 }, i = -1; a.forEach(function (x) { if (x.lid === after && x.b) n.b = x.b; }); a.forEach(function (x, k) { if (x.lid === after) i = k; }); if (i > -1) a.splice(i + 1, 0, n); else a.push(n); save(a); }
    function setQ(l, q) { var a = load(); a.forEach(function (x) { if (x.lid === l) x.q = q; }); save(a.filter(function (x) { return x.q > 0; })); }
    function clear() { save([]); }

    /* ---- header badge + drawer ---- */
    var ov = el('div', 'cart-ov'), dr = el('aside', 'cart-dr'); ov.hidden = true; dr.hidden = true;
    dr.setAttribute('aria-label', 'Shopping cart'); dr.setAttribute('role', 'dialog');
    var hd = el('div', 'cart-h'), ttl = el('h2', null, 'Your cart'), xb = el('button', 'cart-x', '×'); xb.type = 'button'; xb.setAttribute('aria-label', 'Close cart');
    hd.appendChild(ttl); hd.appendChild(xb);
    var list = el('ul', 'cart-list'), empty = el('div', 'cart-empty');
    empty.appendChild(el('p', null, 'Your cart is empty.')); var br = el('a', 'btn btn-sm', 'Browse packages'); br.href = '/packages'; empty.appendChild(br);
    var ft = el('div', 'cart-f'), tot = el('div', 'cart-tot'), tl = el('span', null, 'Subtotal'), tv = el('b', null, '$0');
    tot.appendChild(tl); tot.appendChild(tv);
    var go = el('a', 'btn btn-block', 'Checkout'); go.href = '/checkout'; go.appendChild(el('span', null, ' →'));
    var clr = el('button', 'cart-clear', 'Clear cart'); clr.type = 'button';
    ft.appendChild(tot); ft.appendChild(go); ft.appendChild(clr);
    dr.appendChild(hd); dr.appendChild(list); dr.appendChild(empty); dr.appendChild(ft);
    document.body.appendChild(ov); document.body.appendChild(dr);

    var lastBtn = null;
    function openCart() { ov.hidden = false; dr.hidden = false; void dr.offsetWidth; ov.classList.add('on'); dr.classList.add('on'); document.body.classList.add('cart-lock'); lastBtn = document.activeElement; xb.focus(); }
    function closeCart() { ov.classList.remove('on'); dr.classList.remove('on'); document.body.classList.remove('cart-lock'); setTimeout(function () { ov.hidden = true; dr.hidden = true; }, reduce ? 0 : 280); if (lastBtn && lastBtn.focus) lastBtn.focus(); }
    xb.addEventListener('click', closeCart); ov.addEventListener('click', closeCart);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !dr.hidden) closeCart(); });
    clr.addEventListener('click', clear);
    $$('[data-cart-open]').forEach(function (b) { b.addEventListener('click', openCart); });

    function stepper(l) {
      var w = el('div', 'qty'), m = el('button', null, '−'), n = el('span', null, String(l.q)), p = el('button', null, '+');
      m.type = 'button'; p.type = 'button'; m.setAttribute('aria-label', 'Decrease quantity'); p.setAttribute('aria-label', 'Increase quantity');
      m.addEventListener('click', function () { setQ(l.lid, l.q - 1); }); p.addEventListener('click', function () { setQ(l.lid, Math.min(20, l.q + 1)); });
      w.appendChild(m); w.appendChild(n); w.appendChild(p); return w;
    }
    function itemRow(l) {
      var li = el('li', 'ci'), body = el('div', 'ci-b');
      body.appendChild(el('b', null, l.name + ' - ' + l.tier)); body.appendChild(el('small', null, l.packQty + ' ' + l.label + ' per package · ' + money0(l.unit)));
      if (l.offer) { var of = el('span', 'ci-offer', (l.offer.label || OFF.text(l.offer)) + (l.list !== l.unit ? ' · was ' + money0(l.list) : '') + (l.bonus ? ' · +' + l.bonus + ' bonus ' + l.label : '')); body.appendChild(of); }
      var side = el('div', 'ci-s'); side.appendChild(stepper(l)); side.appendChild(el('strong', null, money0(l.unit * l.q)));
      var rm = el('button', 'ci-x', 'Remove'); rm.type = 'button'; rm.addEventListener('click', function () { setQ(l.lid, 0); }); side.appendChild(rm);
      li.appendChild(body); li.appendChild(side); return li;
    }
    var badges = $$('.cart-count');
    function render() {
      var ls = lines(), n = ls.reduce(function (a, x) { return a + x.q; }, 0);
      badges.forEach(function (b) { b.textContent = n; b.hidden = !n; });
      list.textContent = ''; ls.forEach(function (l) { list.appendChild(itemRow(l)); });
      empty.hidden = !!ls.length; ft.hidden = !ls.length; tv.textContent = money0(sum(ls));
      listeners.forEach(function (f) { try { f(); } catch (e) { /* listener error must not break the cart */ } });
    }
    function bump() { badges.forEach(function (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }); }

    $$('[data-add]').forEach(function (b) {
      b.addEventListener('click', function () {
        add(b.getAttribute('data-add')); bump();
        var sp = $('span', b), old = sp ? sp.textContent : ''; b.classList.add('added'); if (sp) sp.textContent = 'Added ✓';
        setTimeout(function () { b.classList.remove('added'); if (sp) sp.textContent = old; }, 1400);
        setTimeout(openCart, reduce ? 0 : 260);
      });
    });

    var ready = getCatalog().then(function (m) { cat = m; aged = m.__aged || null; render(); saleBar(m.__offers || []); return m; }).catch(function () { render(); return {}; });

    function saleBar(list) {
      var o = list.filter(function (x) { return x.show_bar && OFF.live(x); }).sort(function (a, b) { return (a.ends ? Date.parse(a.ends) : 9e15) - (b.ends ? Date.parse(b.ends) : 9e15); })[0];
      if (!o) return;
      try { if (sessionStorage.getItem('cnx_bar_x') === o.id) return; } catch (e) { /* ignore */ }
      var bar = el('div', 'sale-bar'); bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Current offer');
      var inner = el('div', 'sb-in');
      inner.appendChild(el('span', 'sb-tag', o.label || 'Offer'));
      var scope = (o.scope && o.scope.length) ? 'selected packages' : 'all packages';
      inner.appendChild(el('span', 'sb-txt', o.name + ': ' + (o.type === 'bonus' ? o.value + '% bonus ' + 'leads on ' + scope : OFF.text(o) + ' ' + scope) + (o.first_order ? ' (first order)' : '') + (o.min_subtotal ? ' on orders over ' + money0(o.min_subtotal) : '')));
      var cd = null;
      if (o.ends) { cd = el('span', 'sb-cd'); inner.appendChild(cd); }
      var go2 = el('a', 'sb-go', 'View packages'); go2.href = '/packages'; inner.appendChild(go2);
      var x = el('button', 'sb-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Hide offer');
      bar.appendChild(inner); bar.appendChild(x);
      document.body.insertBefore(bar, document.body.firstChild); document.body.classList.add('has-sale'); document.body.style.setProperty('--sbh', bar.offsetHeight + 'px');
      function close() { bar.remove(); document.body.classList.remove('has-sale'); if (timer) clearInterval(timer); }
      x.addEventListener('click', function () { try { sessionStorage.setItem('cnx_bar_x', o.id); } catch (e) { /* ignore */ } close(); });
      var timer = null;
      function tick() {
        var ms = Date.parse(o.ends) - Date.now(); if (ms <= 0) { close(); return; }
        var s2 = Math.floor(ms / 1000), d2 = Math.floor(s2 / 86400), h2 = Math.floor(s2 % 86400 / 3600), m2 = Math.floor(s2 % 3600 / 60), ss = s2 % 60, pad = function (n) { return (n < 10 ? '0' : '') + n; };
        cd.textContent = ''; cd.appendChild(document.createTextNode('Ends in ')); cd.appendChild(el('b', null, (d2 ? d2 + 'd ' : '') + pad(h2) + ':' + pad(m2) + ':' + pad(ss)));
      }
      if (cd) { tick(); timer = setInterval(tick, 1000); }
    }
    window.addEventListener('storage', function (e) { if (e.key === KEY) render(); });
    render();

    /* small API for the checkout page (checkout.js) */
    window.CNX = {
      ready: ready, lines: lines, listTotal: function () { return listSum(lines()); }, setCoupon: setCoupon, coupon: function () { return coupon; }, addAged: addAged, agedCfg: function () { return aged; }, total: function () { return sum(lines()); }, clear: clear, setQ: setQ, addLine: addLine, money: money0,
      onChange: function (f) { listeners.push(f); }, email: EMAIL, postJSON: postJSON, reduce: reduce
    };
  })();

})();
