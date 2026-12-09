/* CentSheets UI layer v2 — motion, count-ups, FAQ accordions, invoice widget.
   Pure vanilla JS. Everything degrades gracefully: no JS = full content,
   native <details> FAQs, and the widget totals printed in the HTML. */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length && 'IntersectionObserver' in window && !reduced) {
    document.documentElement.classList.add('reveal-on');
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); ro.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el, i) {
      el.style.setProperty('--d', (i % 4) * 70 + 'ms');
      ro.observe(el);
    });
  }

  /* ---------- Animated number helper ---------- */
  function animateNumber(el, from, to, format) {
    if (reduced || !('requestAnimationFrame' in window)) { el.textContent = format(to); return; }
    var t0 = null, dur = 500;
    function tick(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = format(from + (to - from) * eased);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ---------- Count-up proof numbers ---------- */
  document.querySelectorAll('.count-up').forEach(function (el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return;
    var suffix = el.getAttribute('data-suffix') || '';
    var format = function (v) { return Math.round(v) + suffix; };
    if (reduced || !('IntersectionObserver' in window)) { el.textContent = format(target); return; }
    var done = false;
    var co = new IntersectionObserver(function (entries) {
      if (done || !entries[0].isIntersecting) return;
      done = true; co.disconnect();
      el.textContent = format(0);
      animateNumber(el, 0, target, format);
    }, { threshold: 0.4 });
    co.observe(el);
  });

  /* ---------- Smooth FAQ accordions (native <details> underneath) ---------- */
  document.querySelectorAll('.faq details').forEach(function (det) {
    var summary = det.querySelector('summary');
    if (!summary) return;
    var body = document.createElement('div');
    body.className = 'faq-body';
    Array.prototype.slice.call(det.childNodes).forEach(function (n) {
      if (n !== summary) body.appendChild(n);
    });
    det.appendChild(body);
    summary.addEventListener('click', function (e) {
      e.preventDefault();
      if (reduced) { det.open = !det.open; return; }
      if (det.open) {
        body.style.height = body.scrollHeight + 'px';
        requestAnimationFrame(function () { body.style.height = '0px'; });
        body.addEventListener('transitionend', function te() {
          body.removeEventListener('transitionend', te);
          det.open = false; body.style.height = '';
        });
      } else {
        det.open = true;
        var target = body.scrollHeight;
        body.style.height = '0px';
        requestAnimationFrame(function () { body.style.height = target + 'px'; });
        body.addEventListener('transitionend', function te() {
          body.removeEventListener('transitionend', te);
          body.style.height = '';
        });
      }
    });
  });

  /* ---------- Homepage widget: the 30-second unpaid-invoice check ---------- */
  var widget = document.getElementById('invoice-check');
  if (widget) {
    var money = function (v) {
      return '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };
    var rows = Array.prototype.slice.call(widget.querySelectorAll('.wrow'));
    var totInvoiced = document.getElementById('w-invoiced');
    var totCollected = document.getElementById('w-collected');
    var totOwed = document.getElementById('w-owed');
    var shown = { invoiced: 3105, collected: 1860, owed: 1245 };

    function num(input) {
      var v = parseFloat(input.value);
      return isNaN(v) || v < 0 ? 0 : v;
    }
    function refreshToggle(row) {
      var due = num(row.querySelector('.wdue'));
      var paid = num(row.querySelector('.wpaid'));
      var btn = row.querySelector('.wtoggle');
      var state = paid >= due && due > 0 ? 'paid' : (paid > 0 ? 'part' : 'unpaid');
      btn.textContent = state === 'paid' ? 'Paid' : (state === 'part' ? 'Part-paid' : 'Unpaid');
      btn.setAttribute('aria-pressed', state === 'paid' ? 'true' : 'false');
      btn.setAttribute('data-state', state);
    }
    function recalc() {
      var invoiced = 0, collected = 0;
      rows.forEach(function (row) {
        invoiced += num(row.querySelector('.wdue'));
        collected += Math.min(num(row.querySelector('.wpaid')), num(row.querySelector('.wdue')));
      });
      var owed = invoiced - collected;
      animateNumber(totInvoiced, shown.invoiced, invoiced, money);
      animateNumber(totCollected, shown.collected, collected, money);
      animateNumber(totOwed, shown.owed, owed, money);
      shown = { invoiced: invoiced, collected: collected, owed: owed };
    }
    rows.forEach(function (row) {
      var due = row.querySelector('.wdue');
      var paid = row.querySelector('.wpaid');
      var btn = row.querySelector('.wtoggle');
      btn.addEventListener('click', function () {
        var d = num(due);
        paid.value = num(paid) >= d && d > 0 ? '0' : d.toFixed(2);
        refreshToggle(row); recalc();
      });
      [due, paid].forEach(function (input) {
        input.addEventListener('input', function () { refreshToggle(row); recalc(); });
      });
      refreshToggle(row);
    });
    recalc();
  }
})();
