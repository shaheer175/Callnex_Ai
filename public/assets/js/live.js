/* Live Transfers page: looping call-flow demo in the hero (decorative, aria-hidden). */
(function () {
  var root = document.querySelector('.ltx-call');
  if (!root) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nodes = root.querySelectorAll('[data-lt-node]');
  var checks = root.querySelectorAll('[data-lt-check]');
  var status = root.querySelector('[data-lt-status]');
  var timer = root.querySelector('[data-lt-timer]');
  var STAGES = [
    { s: 'Request received', n: 0, c: 0 },
    { s: 'Screening the caller', n: 1, c: 1 },
    { s: 'Screening the caller', n: 1, c: 2 },
    { s: 'Confirmed and ready to talk', n: 1, c: 3 },
    { s: 'Warm transfer to your agent', n: 2, c: 3 },
    { s: 'Your agent is live on the call', n: 2, c: 3, done: true },
  ];
  function paint(st) {
    nodes.forEach(function (el, i) { el.classList.toggle('on', i <= st.n); el.classList.toggle('cur', i === st.n); });
    checks.forEach(function (el, i) { el.classList.toggle('ok', i < st.c); });
    root.classList.toggle('done', !!st.done);
    root.setAttribute('data-stage', st.n);
    if (status) {
      status.classList.remove('swap'); void status.offsetWidth; status.classList.add('swap');
      status.textContent = st.s;
    }
  }
  if (reduce) { paint(STAGES[STAGES.length - 1]); if (timer) timer.textContent = '00:42'; return; }
  var k = 0, sec = 0, visible = true;
  paint(STAGES[0]);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(root);
  }
  setInterval(function () {
    if (!visible || document.hidden) return;
    k = (k + 1) % (STAGES.length + 1);
    if (k === STAGES.length) { k = -1; return; }
    if (k === 0) sec = 0;
    paint(STAGES[k]);
  }, 1600);
  setInterval(function () {
    if (!visible || document.hidden || !timer) return;
    sec++;
    timer.textContent = '00:' + String(sec % 60).padStart(2, '0');
  }, 1000);
})();

/* Spotlight that follows the pointer on line cards. */
(function () {
  if (!window.matchMedia || !window.matchMedia('(pointer:fine)').matches) return;
  document.querySelectorAll('.ltx-line').forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });
})();
