/* Registration Drift: drift and snap engine, booking, ticket controls.
   Plain JS, no dependencies. The page reads and works without it. */
(function () {
  'use strict';

  var root = document.documentElement;
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqSmall = window.matchMedia('(max-width: 900px)');
  var live = document.getElementById('live');

  function say(msg) {
    if (!live) return;
    live.textContent = '';
    window.setTimeout(function () { live.textContent = msg; }, 30);
  }

  /* ---------- DRIFT MODEL ---------- */
  var INKS = ['p', 't', 'y'];
  var REST = { p: [2, -1], t: [-2, 1], y: [1, 2] };
  var KGAIN = { p: [0.12, 0.42], t: [-0.12, -0.42], y: [0.05, 0.16] };
  var PGAIN = { p: 1, t: -1, y: 0.4 };
  var store = null;
  try { store = window.sessionStorage; } catch (e) { store = null; }

  var registered = !!(store && store.getItem('tt-registered') === '1');
  var manual = { p: [0, 0], t: [0, 0], y: [0, 0] };
  var kick = { p: [0, 0], t: [0, 0], y: [0, 0] };
  var cur = { p: [0, 0], t: [0, 0], y: [0, 0] };
  var ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  var snap = null;
  var raf = 0;
  var lastT = 0;
  var lastScrollY = window.pageYOffset;
  var lastScrollAt = 0;
  var scrollDirty = false;

  var readouts = document.querySelectorAll('[data-reg-readout]');
  var bars = {};
  INKS.forEach(function (k) { bars[k] = document.querySelector('[data-bar="' + k + '"]'); });
  var lastReadout = '';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function cap() { return registered ? 0.5 : (mqSmall.matches ? 6 : 14); }
  function easeOutBack(t) {
    var c1 = 2.2, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function compute() {
    var amp = registered ? 0.5 : 8;
    INKS.forEach(function (k) {
      var base = registered ? [0, 0] : REST[k];
      for (var a = 0; a < 2; a++) {
        var p = (a === 0 ? ptr.x : ptr.y) * PGAIN[k] * amp;
        cur[k][a] = base[a] + manual[k][a] + kick[k][a] + p;
      }
    });
  }

  function write() {
    var maxLen = 0;
    INKS.forEach(function (k) {
      root.style.setProperty('--dx-' + k, cur[k][0].toFixed(2));
      root.style.setProperty('--dy-' + k, cur[k][1].toFixed(2));
      var len = Math.hypot(cur[k][0], cur[k][1]);
      if (len > maxLen) maxLen = len;
      if (bars[k]) bars[k].style.transform = 'scaleX(' + clamp(len / 14, 0.04, 1).toFixed(3) + ')';
    });
    var txt = (registered && maxLen < 0.05) ? 'REG 0.0px' : 'REG \u00B1' + maxLen.toFixed(1) + 'px';
    if (txt !== lastReadout) {
      lastReadout = txt;
      for (var i = 0; i < readouts.length; i++) readouts[i].textContent = txt;
    }
  }

  function applyNow() { compute(); write(); }

  function tick(now) {
    raf = 0;
    var dt = Math.min(0.05, Math.max(0.001, (now - (lastT || now)) / 1000));
    lastT = now;
    var active = false;

    if (snap) {
      var p = (now - snap.t0) / 600;
      if (p >= 1) {
        snap = null;
        INKS.forEach(function (k) { cur[k][0] = 0; cur[k][1] = 0; });
        registered = true;
        INKS.forEach(function (k) { kick[k][0] = kick[k][1] = 0; });
        ptr.x = ptr.y = ptr.tx = ptr.ty = 0;
        write();
      } else {
        var e = easeOutBack(p);
        INKS.forEach(function (k) {
          cur[k][0] = snap.from[k][0] * (1 - e);
          cur[k][1] = snap.from[k][1] * (1 - e);
        });
        write();
        active = true;
      }
    } else {
      if (scrollDirty) {
        scrollDirty = false;
        var y = window.pageYOffset;
        var d = y - lastScrollY;
        lastScrollY = y;
        if (d !== 0) {
          lastScrollAt = now;
          var c = cap(), g = registered ? 0.04 : 1;
          INKS.forEach(function (k) {
            for (var a = 0; a < 2; a++) {
              var target = clamp(d * KGAIN[k][a] * g, -c, c);
              kick[k][a] += (target - kick[k][a]) * 0.4;
            }
          });
        }
      }
      var idle = now - lastScrollAt > 120;
      if (idle) {
        var f = Math.exp(-dt / 0.22);
        INKS.forEach(function (k) {
          kick[k][0] *= f; kick[k][1] *= f;
          if (Math.abs(kick[k][0]) < 0.01) kick[k][0] = 0;
          if (Math.abs(kick[k][1]) < 0.01) kick[k][1] = 0;
        });
      }
      var pf = 1 - Math.exp(-dt / 0.12);
      ptr.x += (ptr.tx - ptr.x) * pf;
      ptr.y += (ptr.ty - ptr.y) * pf;
      if (Math.abs(ptr.tx - ptr.x) < 0.001) ptr.x = ptr.tx;
      if (Math.abs(ptr.ty - ptr.y) < 0.001) ptr.y = ptr.ty;

      compute();
      write();

      INKS.forEach(function (k) { if (kick[k][0] !== 0 || kick[k][1] !== 0) active = true; });
      if (ptr.x !== ptr.tx || ptr.y !== ptr.ty) active = true;
      if (!idle) active = true;
    }
    if (active) raf = window.requestAnimationFrame(tick);
    else lastT = 0;
  }

  function start() {
    if (mqReduce.matches) { applyNow(); return; }
    if (!raf) raf = window.requestAnimationFrame(tick);
  }

  window.addEventListener('scroll', function () {
    if (mqReduce.matches) return;
    scrollDirty = true;
    start();
  }, { passive: true });

  var hero = document.getElementById('top');
  if (hero) {
    hero.addEventListener('pointermove', function (e) {
      if (mqReduce.matches || mqSmall.matches || e.pointerType === 'touch') return;
      var r = hero.getBoundingClientRect();
      ptr.tx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
      ptr.ty = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
      start();
    });
    hero.addEventListener('pointerleave', function () {
      ptr.tx = 0; ptr.ty = 0;
      start();
    });
  }

  /* ---------- NUDGE SLIDERS ---------- */
  var sliders = document.querySelectorAll('.nudge input[type="range"]');
  function syncSlider(input) {
    var out = input.parentNode.querySelector('output');
    if (out) out.textContent = String(input.value);
  }
  Array.prototype.forEach.call(sliders, function (input) {
    input.addEventListener('input', function () {
      manual[input.dataset.ink][+input.dataset.axis] = parseFloat(input.value) || 0;
      syncSlider(input);
      if (registered) { /* nudging after the snap is allowed; the offset stays visible */ }
      start();
    });
  });
  function clearSliders() {
    INKS.forEach(function (k) { manual[k][0] = 0; manual[k][1] = 0; });
    Array.prototype.forEach.call(sliders, function (input) { input.value = 0; syncSlider(input); });
  }

  /* ---------- SNAP / RESET ---------- */
  function register() {
    if (registered || snap) { say('Booked. Plates registered.'); return; }
    clearSliders();
    root.setAttribute('data-registered', 'true');
    if (store) { try { store.setItem('tt-registered', '1'); } catch (e) { /* ignore */ } }
    if (mqReduce.matches) {
      registered = true;
      INKS.forEach(function (k) { kick[k][0] = kick[k][1] = 0; });
      ptr.x = ptr.y = ptr.tx = ptr.ty = 0;
      applyNow();
    } else {
      compute();
      var from = {};
      INKS.forEach(function (k) { from[k] = [cur[k][0], cur[k][1]]; });
      INKS.forEach(function (k) { kick[k][0] = kick[k][1] = 0; });
      snap = { t0: performance.now(), from: from };
      start();
    }
    say('Booked. Plates registered.');
  }

  function resetPlates() {
    clearSliders();
    snap = null;
    registered = false;
    root.removeAttribute('data-registered');
    if (store) { try { store.removeItem('tt-registered'); } catch (e) { /* ignore */ } }
    if (mqReduce.matches) { applyNow(); }
    else {
      var prev = {};
      INKS.forEach(function (k) { prev[k] = [cur[k][0], cur[k][1]]; });
      INKS.forEach(function (k) {
        kick[k][0] = prev[k][0] - REST[k][0];
        kick[k][1] = prev[k][1] - REST[k][1];
      });
      lastScrollAt = 0;
      applyNow();
      start();
    }
    say('Plates reset. Misregistration is back.');
  }

  var resetBtn = document.querySelector('[data-reset]');
  if (resetBtn) resetBtn.addEventListener('click', resetPlates);

  var gridBtn = document.querySelector('[data-grid-toggle]');
  if (gridBtn) {
    gridBtn.addEventListener('click', function () {
      var on = gridBtn.getAttribute('aria-checked') === 'true';
      gridBtn.setAttribute('aria-checked', on ? 'false' : 'true');
      gridBtn.textContent = on ? 'Grid off' : 'Grid on';
      root.setAttribute('data-grid', on ? 'off' : 'on');
    });
  }

  /* initial state */
  if (registered) {
    root.setAttribute('data-registered', 'true');
    applyNow();
  } else if (!mqReduce.matches) {
    /* the opening print pass: plates arrive misregistered, then settle */
    kick.p = [-10, 5]; kick.t = [9, -5]; kick.y = [3, -8];
    lastScrollAt = 0;
    applyNow();
    start();
  } else {
    applyNow();
  }

  /* ---------- INK LAB ---------- */
  var lab = document.getElementById('lab');
  var result = document.getElementById('result');
  var NAMES = {
    '': ['No drums', 'Bare paper. Nothing has been printed yet.'],
    p: ['Pink alone', 'Fluoro pink straight from the first drum.'],
    t: ['Teal alone', 'Teal straight from the second drum.'],
    y: ['Yellow alone', 'Sunshine yellow straight from the third drum.'],
    pt: ['Pink + Teal = Plum', 'A deep, cool dark where the two cross.'],
    ty: ['Teal + Yellow = Green', 'The cleanest green you can pull from three drums.'],
    py: ['Pink + Yellow = Orange', 'A hot orange the desktop printer cannot match.'],
    pty: ['All three drums', 'Where all three cross, the sheet goes almost black. We still don\'t use black.']
  };
  function updateLab() {
    var key = '';
    ['p', 't', 'y'].forEach(function (k) {
      var box = document.querySelector('[data-ink-toggle="' + k + '"]');
      var on = box && box.checked;
      lab.setAttribute('data-' + k, on ? 'on' : 'off');
      if (on) key += k;
    });
    var n = NAMES[key];
    result.innerHTML = '';
    result.appendChild(document.createTextNode(n[0]));
    var s = document.createElement('small');
    s.textContent = n[1];
    result.appendChild(s);
  }
  if (lab) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-ink-toggle]'), function (b) {
      b.addEventListener('change', updateLab);
    });
  }

  /* ---------- ADD TO RUN ---------- */
  var bagEl = document.querySelector('[data-bag]');
  var bagCount = 0;
  Array.prototype.forEach.call(document.querySelectorAll('[data-add]'), function (btn) {
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') === 'true';
      btn.setAttribute('aria-pressed', on ? 'false' : 'true');
      btn.textContent = on ? 'Add to run' : 'In the run (remove)';
      bagCount += on ? -1 : 1;
      if (bagEl) bagEl.textContent = 'Run: ' + bagCount + (bagCount === 1 ? ' item' : ' items');
    });
  });

  /* ---------- WORKSHOP BOOKING ---------- */
  var list = document.getElementById('sessions');
  var form = document.getElementById('booking');
  var sessionBtns = list ? list.querySelectorAll('.session') : [];
  var nameIn = document.getElementById('b-name');
  var mailIn = document.getElementById('b-email');
  var nameErr = document.getElementById('b-name-err');
  var mailErr = document.getElementById('b-email-err');
  var sumEl = form ? form.querySelector('[data-sum]') : null;
  var fieldsEl = form ? form.querySelector('[data-fields]') : null;
  var okEl = form ? form.querySelector('[data-ok]') : null;
  var hidSession = form ? form.querySelector('input[name="session"]') : null;
  var active = null;

  function renderSeats(btn) {
    var cap = +btn.dataset.cap, left = +btn.dataset.left;
    var sq = btn.querySelector('.sq');
    sq.innerHTML = '';
    for (var i = 0; i < cap; i++) {
      var el = document.createElement('i');
      if (i < cap - left) el.className = 'b';
      sq.appendChild(el);
    }
    var label = left === 0 ? 'Full' : left + (left === 1 ? ' seat left' : ' seats left');
    btn.querySelector('.s-left').textContent = label;
    var title = btn.dataset.title;
    btn.setAttribute('aria-label', btn.dataset.date + ', ' + title + ', ' + label + ' of ' + cap + ', \u00A3' + btn.dataset.price + '. Book.');
    if (left === 0) { btn.disabled = true; btn.querySelector('.s-book').textContent = 'Full'; }
  }
  Array.prototype.forEach.call(sessionBtns, renderSeats);

  function clearErrors() {
    [nameIn, mailIn].forEach(function (i) { i.removeAttribute('aria-invalid'); });
    nameErr.textContent = ''; mailErr.textContent = '';
  }
  function closePanel(returnFocus) {
    if (!form) return;
    form.hidden = true;
    if (active) {
      active.setAttribute('aria-expanded', 'false');
      if (returnFocus) active.focus();
    }
    active = null;
  }
  function openPanel(btn) {
    active = btn;
    Array.prototype.forEach.call(sessionBtns, function (b) { b.setAttribute('aria-expanded', b === btn ? 'true' : 'false'); });
    btn.parentNode.appendChild(form);
    form.hidden = false;
    fieldsEl.hidden = false;
    okEl.hidden = true;
    clearErrors();
    sumEl.textContent = 'Booking: ' + btn.dataset.date + ', ' + btn.dataset.title + ', \u00A3' + btn.dataset.price + '.';
    hidSession.value = btn.dataset.date + ' ' + btn.dataset.title;
    nameIn.focus();
  }

  if (form && list) {
    form.hidden = true;
    Array.prototype.forEach.call(sessionBtns, function (btn) {
      btn.addEventListener('click', function () {
        if (active === btn && !form.hidden) closePanel(false);
        else openPanel(btn);
      });
    });
    form.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); closePanel(true); }
    });
    form.querySelector('[data-close]').addEventListener('click', function () { closePanel(true); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearErrors();
      var ok = true;
      if (!nameIn.value.trim()) {
        nameIn.setAttribute('aria-invalid', 'true');
        nameErr.textContent = 'Add a name so we can print your ticket.';
        ok = false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mailIn.value.trim())) {
        mailIn.setAttribute('aria-invalid', 'true');
        mailErr.textContent = 'Use an email we can send the door code to.';
        ok = false;
      }
      if (!ok) {
        (nameIn.getAttribute('aria-invalid') ? nameIn : mailIn).focus();
        return;
      }
      if (active) {
        active.dataset.left = String(Math.max(0, +active.dataset.left - 1));
        renderSeats(active);
      }
      fieldsEl.hidden = true;
      okEl.hidden = false;
      sumEl.textContent = 'Seat held for ' + nameIn.value.trim() + '.';
      nameIn.value = ''; mailIn.value = '';
      register();
      okEl.querySelector('[data-close]').focus();
    });
  }

  /* ---------- NEWSLETTER ---------- */
  var notice = document.getElementById('notice');
  if (notice) {
    notice.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = document.getElementById('n-email');
      var err = document.getElementById('n-err');
      var ok = notice.querySelector('[data-notice-ok]');
      err.textContent = ''; ok.textContent = '';
      input.removeAttribute('aria-invalid');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) {
        input.setAttribute('aria-invalid', 'true');
        err.textContent = 'That email looks short a piece. Try name@place.com.';
        input.focus();
        return;
      }
      ok.textContent = 'Proof on its way. See you at the next run.';
      input.value = '';
    });
  }

  /* ---------- MENU (mobile sheet) ---------- */
  var ticket = document.getElementById('ticket');
  var menuBtn = ticket ? ticket.querySelector('.menu-btn') : null;
  var body = document.getElementById('ticket-body');

  function setMenu(open, returnFocus) {
    if (!ticket || !menuBtn) return;
    if (open) ticket.setAttribute('data-open', ''); else ticket.removeAttribute('data-open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.textContent = open ? 'Close' : 'Menu';
    document.body.classList.toggle('menu-open', open);
    if (open) {
      var first = body.querySelector('a, button, summary');
      if (first) first.focus();
    } else if (returnFocus) {
      menuBtn.focus();
    }
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true', true);
    });
    body.addEventListener('click', function (e) {
      if (e.target.closest('a') && mqSmall.matches) setMenu(false, false);
    });
    document.addEventListener('keydown', function (e) {
      if (!mqSmall.matches || menuBtn.getAttribute('aria-expanded') !== 'true') return;
      if (e.key === 'Escape') { setMenu(false, true); return; }
      if (e.key === 'Tab') {
        var f = Array.prototype.slice.call(ticket.querySelectorAll('a[href], button, summary, input'))
          .filter(function (n) { return n.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var onBreak = function () { if (!mqSmall.matches) setMenu(false, false); };
    if (mqSmall.addEventListener) mqSmall.addEventListener('change', onBreak);
  }

  /* ---------- SCROLL SPY ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.tnav a'));
  if ('IntersectionObserver' in window && links.length) {
    var seen = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { seen[en.target.id] = en.isIntersecting; });
      var current = null;
      for (var i = links.length - 1; i >= 0; i--) {
        if (seen[links[i].dataset.sec]) { current = links[i]; break; }
      }
      links.forEach(function (a) {
        if (a === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    links.forEach(function (a) {
      var t = document.getElementById(a.dataset.sec);
      if (t) spy.observe(t);
    });
  }
})();
