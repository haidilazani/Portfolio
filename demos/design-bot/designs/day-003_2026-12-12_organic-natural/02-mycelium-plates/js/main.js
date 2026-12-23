/* Underbough: sheet nav, folio rail, and the network you grow by reading.
   Plain JavaScript. Everything here is progressive enhancement. */
(function () {
  'use strict';

  var doc = document;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqWide = window.matchMedia('(min-width: 900px)');
  var mqCoarse = window.matchMedia('(pointer: coarse)');
  var reduced = function () { return mqReduce.matches; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var NS = 'http://www.w3.org/2000/svg';
  var STORE = 'underbough.walk';

  /* ---------- Hero drawing: many fine gills, drawn with dashoffset ---------- */
  (function heroGills() {
    var g = $('#gills');
    if (!g) return;
    var fallback = $('.gill-fallback');
    if (fallback) fallback.style.display = 'none';
    var N = 30, i, side, t, x, dx, yU, len, p, d;
    for (side = -1; side <= 1; side += 2) {
      for (i = 0; i < N; i++) {
        t = (i + 0.5) / N;
        dx = 34 + t * 160;
        x = 260 + side * dx;
        yU = 300 - Math.pow(dx / 200, 2.3) * 38;
        len = 16 + 20 * (dx / 200) + (i % 3) * 3;
        d = 'M' + x.toFixed(1) + ' ' + (yU - 3).toFixed(1) +
            ' Q' + (x + side * 2).toFixed(1) + ' ' + (yU + len / 2).toFixed(1) +
            ' ' + (x + side * 6).toFixed(1) + ' ' + (yU + len).toFixed(1);
        p = doc.createElementNS(NS, 'path');
        p.setAttribute('d', d);
        p.setAttribute('pathLength', '1');
        p.setAttribute('class', 'dr');
        p.style.setProperty('--d', (0.9 + t * 0.9 + (side > 0 ? 0.05 : 0)).toFixed(2) + 's');
        g.appendChild(p);
      }
    }
  })();

  /* ---------- Index sheet ---------- */
  var btn = $('#index-btn');
  var sheet = $('#index');
  var main = $('#main');
  var footer = $('.colophon');
  var folio = $('#folio');
  var rail = $('#rail');
  var track = $('#track');
  var plates = $$('.plate', track);
  var numbered = plates.filter(function (p) { return p.dataset.plate; });

  function sheetOpen() { return sheet && !sheet.hidden; }
  function openSheet() {
    sheet.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    $('.lbl', btn).textContent = 'Close';
    doc.documentElement.classList.add('is-locked');
    if (main) main.inert = true;
    if (footer) footer.inert = true;
    var first = $('a', sheet);
    if (first) first.focus({ preventScroll: true });
  }
  function closeSheet(returnFocus) {
    sheet.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    $('.lbl', btn).textContent = 'Index';
    doc.documentElement.classList.remove('is-locked');
    if (main) main.inert = false;
    if (footer) footer.inert = false;
    if (returnFocus !== false) btn.focus({ preventScroll: true });
  }
  if (btn && sheet) {
    btn.addEventListener('click', function () { sheetOpen() ? closeSheet() : openSheet(); });
    doc.addEventListener('keydown', function (e) {
      if (!sheetOpen()) return;
      if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
      if (e.key === 'Tab') {
        var f = [btn].concat($$('a', sheet));
        var i = f.indexOf(doc.activeElement);
        if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && (i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
        else if (i === -1) { e.preventDefault(); f[0].focus(); }
      }
    });
    $$('a', sheet).forEach(function (a) {
      a.addEventListener('click', function (e) {
        var plateId = a.getAttribute('data-plate-link');
        closeSheet(false);
        if (plateId) {
          e.preventDefault();
          goToPlateById(plateId);
        }
      });
    });
  }

  /* ---------- Reveal on view ---------- */
  if ('IntersectionObserver' in window) {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); rio.unobserve(en.target); }
      });
    }, { threshold: 0.2 });
    $$('.reveal').forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 120 + 'ms'; rio.observe(el); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('is-in'); });
  }

  if (!rail || !track) return;

  /* ---------- Folio rail: controls, status, wheel ---------- */
  var prev = $('#rail-prev');
  var next = $('#rail-next');
  var statusEl = $('#rail-status');
  var bar = $('#folio-bar');
  var barNo = $('#bar-no');
  var barFill = $('#bar-fill');
  var barRest = $('#bar-rest');

  function gutter() { return parseFloat(getComputedStyle(track).paddingLeft) || 0; }
  function maxScroll() { return Math.max(0, rail.scrollWidth - rail.clientWidth); }
  function currentIndex() {
    var mid = rail.scrollLeft + rail.clientWidth / 2, best = 0, bd = Infinity;
    plates.forEach(function (p, i) {
      var d = Math.abs(p.offsetLeft + p.offsetWidth / 2 - mid);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  function goToIndex(i) {
    i = clamp(i, 0, plates.length - 1);
    rail.scrollTo({ left: Math.max(0, plates[i].offsetLeft - gutter()), behavior: reduced() ? 'auto' : 'smooth' });
  }
  function goToPlateById(id) {
    var idx = numbered.findIndex(function (p) { return p.dataset.plate === id; });
    if (idx < 0) return;
    var el = plates[idx];
    folio.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
    goToIndex(idx);
    el.focus({ preventScroll: true });
  }
  function updateStatus() {
    var i = currentIndex();
    var p = plates[i];
    var txt = p.dataset.plate ? 'Plate ' + p.dataset.plate + ' of 12' : 'End of the folio';
    if (statusEl) statusEl.textContent = txt;
    if (barNo) barNo.textContent = p.dataset.plate ? 'Plate ' + p.dataset.plate + ' / 12' : 'End of the folio';
    var m = maxScroll();
    if (barFill) barFill.style.transform = 'scaleX(' + (m ? clamp(rail.scrollLeft / m, 0, 1) : 0).toFixed(4) + ')';
    if (prev) prev.setAttribute('aria-disabled', rail.scrollLeft <= 2 ? 'true' : 'false');
    if (next) next.setAttribute('aria-disabled', rail.scrollLeft >= m - 2 ? 'true' : 'false');
  }
  if (prev) prev.addEventListener('click', function () { if (prev.getAttribute('aria-disabled') !== 'true') goToIndex(currentIndex() - 1); });
  if (next) next.addEventListener('click', function () { if (next.getAttribute('aria-disabled') !== 'true') goToIndex(currentIndex() + 1); });

  var scrollRaf = 0, settleTimer = 0, snapDwell = 0;
  rail.addEventListener('scroll', function () {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(function () { scrollRaf = 0; updateStatus(); });
    clearTimeout(settleTimer);
    clearTimeout(snapDwell);
    settleTimer = setTimeout(onSettled, 150);
  }, { passive: true });

  function onSettled() {
    updateStatus();
    if (mqCoarse.matches || !mqWide.matches) {
      var p = plates[currentIndex()];
      if (p && p.dataset.plate) {
        snapDwell = setTimeout(function () { visit(p.dataset.plate); }, 1200);
      }
    }
  }

  /* Vertical wheel becomes horizontal only over the rail, on wide screens, and releases at both ends. */
  var wheelTarget = 0, wheelCur = 0, wheelRaf = 0, snapTimer = 0;
  function railInView() {
    var r = rail.getBoundingClientRect();
    return r.top <= window.innerHeight * 0.3 && r.bottom >= window.innerHeight * 0.7;
  }
  function wheelStep() {
    wheelCur += (wheelTarget - wheelCur) * 0.12;
    if (Math.abs(wheelTarget - wheelCur) < 0.6) { wheelCur = wheelTarget; rail.scrollLeft = wheelCur; wheelRaf = 0; snapTimer = setTimeout(function () { rail.classList.remove('no-snap'); }, 160); return; }
    rail.scrollLeft = wheelCur;
    wheelRaf = requestAnimationFrame(wheelStep);
  }
  rail.addEventListener('wheel', function (e) {
    if (!mqWide.matches || e.ctrlKey || reduced()) return;
    if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
    if (!railInView()) return;
    var m = maxScroll();
    var atStart = rail.scrollLeft <= 1 && e.deltaY < 0;
    var atEnd = rail.scrollLeft >= m - 1 && e.deltaY > 0;
    if (atStart || atEnd) return;
    e.preventDefault();
    var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    if (!wheelRaf) wheelCur = rail.scrollLeft, wheelTarget = wheelCur;
    wheelTarget = clamp(wheelTarget + dy, 0, m);
    clearTimeout(snapTimer);
    rail.classList.add('no-snap');
    if (!wheelRaf) wheelRaf = requestAnimationFrame(wheelStep);
  }, { passive: false });

  if ('IntersectionObserver' in window && bar) {
    new IntersectionObserver(function (en) {
      bar.classList.toggle('is-on', en[0].isIntersecting && mqWide.matches);
    }, { threshold: 0.25 }).observe(folio);
  }

  /* ---------- The network ---------- */
  var net = $('#net');
  var gConn = $('#net-conn');
  var gHyp = $('#net-hyp');
  var order = [];                 // plate ids in the order they were visited
  var visited = new Set();
  var conns = [];                 // { a, b, els: [path, path], sign }
  var anchors = [];               // { id, x, y }
  var TAU = Math.PI * 2;

  function readStore() {
    try { var v = JSON.parse(sessionStorage.getItem(STORE) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function writeStore() { try { sessionStorage.setItem(STORE, JSON.stringify(order)); } catch (e) { /* private mode */ } }

  function layout() {
    var w = track.offsetWidth, h = track.offsetHeight;
    net.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    var tr = track.getBoundingClientRect();
    anchors = numbered.map(function (p) {
      var a = $('[data-anchor]', p);
      var r = a.getBoundingClientRect();
      return { id: p.dataset.plate, x: r.left + r.width / 2 - tr.left, y: r.top + r.height / 2 - tr.top };
    });
    redrawConnectors();
  }
  function anchorOf(id) { return anchors.filter(function (a) { return a.id === id; })[0]; }

  function curve(pa, pb, bend) {
    var mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2;
    var dist = Math.abs(pb.x - pa.x);
    var sag = Math.min(90, dist * 0.14 + 20) * bend;
    return 'M' + pa.x.toFixed(1) + ' ' + pa.y.toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + (my + sag).toFixed(1) + ' ' + pb.x.toFixed(1) + ' ' + pb.y.toFixed(1);
  }
  function buildConnector(a, b, animate, sign) {
    var pa = anchorOf(a), pb = anchorOf(b);
    if (!pa || !pb) return null;
    var c = { a: a, b: b, sign: sign, els: [] };
    [1, -0.55].forEach(function (k, idx) {
      var p = doc.createElementNS(NS, 'path');
      p.setAttribute('class', idx ? 'conn thin' : 'conn');
      p.setAttribute('d', curve(pa, pb, sign * k));
      gConn.appendChild(p);
      c.els.push(p);
      if (animate && !reduced()) {
        var len = p.getTotalLength();
        p.style.strokeDasharray = len;
        p.style.strokeDashoffset = len;
        p.getBoundingClientRect();
        p.style.transition = 'stroke-dashoffset 1400ms var(--ease-grow)';
        p.style.strokeDashoffset = '0';
        p.addEventListener('transitionend', function () { p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; p.style.transition = ''; }, { once: true });
      }
    });
    return c;
  }
  function redrawConnectors() {
    while (gConn.firstChild) gConn.removeChild(gConn.firstChild);
    conns = [];
    for (var i = 1; i < order.length; i++) {
      var c = buildConnector(order[i - 1], order[i], false, i % 2 ? 1 : -1);
      if (c) conns.push(c);
    }
  }

  function visit(id, opts) {
    if (!id || visited.has(id)) return;
    var animate = !(opts && opts.silent);
    var prevId = order[order.length - 1];
    visited.add(id);
    order.push(id);
    var pl = $('#plate-' + id);
    if (pl) pl.dataset.visited = 'true';
    if (prevId) {
      var c = buildConnector(prevId, id, animate, order.length % 2 ? 1 : -1);
      if (c) conns.push(c);
    }
    writeStore();
    updatePanel();
  }

  function clearWalk() {
    visited.clear(); order = []; conns = [];
    numbered.forEach(function (p) { delete p.dataset.visited; });
    while (gConn.firstChild) gConn.removeChild(gConn.firstChild);
    while (gHyp.firstChild) gHyp.removeChild(gHyp.firstChild);
    tips.length = 0; paths.length = 0; nodes = 0;
    writeStore();
    updatePanel();
  }

  /* Hyphae: slow wandering tips planted where the pointer rests. */
  var tips = [], paths = [], nodes = 0, raf = 0, lastT = 0;
  var MAX_TIPS = 6, MAX_NODES = 400, SPEED = 0.12;

  function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }
  function pullAngle(x, y) {
    var best = null, bd = 420;
    for (var i = 0; i < anchors.length; i++) {
      if (visited.has(anchors[i].id)) continue;
      var dx = anchors[i].x - x, dy = anchors[i].y - y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < bd) { bd = d; best = Math.atan2(dy, dx); }
    }
    return best;
  }
  function newTip(seed, x, y, a) {
    var el = doc.createElementNS(NS, 'path');
    el.setAttribute('class', 'hypha');
    el.setAttribute('stroke-width', (0.6 + Math.random() * 0.5).toFixed(2));
    var t = { seed: seed, el: el, x: x, y: y, a: a, turn: 0, len: 0, since: 0, max: 120 + Math.random() * 110, d: 'M' + x.toFixed(1) + ' ' + y.toFixed(1), n: 1, dead: false };
    gHyp.appendChild(el);
    seed.live++; nodes++;
    tips.push(t); paths.push(t);
    return t;
  }
  function plant(x, y, hold) {
    if (reduced() || tips.length >= MAX_TIPS - 1) return;
    var seed = { live: 0, until: hold ? Infinity : null };
    var a = Math.random() * TAU;
    newTip(seed, x, y, a);
    newTip(seed, x, y, a + Math.PI * (0.8 + Math.random() * 0.4));
    start();
    return seed;
  }
  function start() { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    var dt = Math.min(40, now - lastT); lastT = now;
    var w = track.offsetWidth, h = track.offsetHeight;
    for (var i = tips.length - 1; i >= 0; i--) {
      var t = tips[i];
      if (t.seed.until !== null && now > t.seed.until) t.dead = true;
      var dist = SPEED * dt;
      while (dist > 0 && !t.dead) {
        var s = Math.min(dist, 6); dist -= s;
        t.turn = clamp(t.turn * 0.85 + (Math.random() * 2 - 1) * 0.1, -0.25, 0.25);
        t.a += t.turn * (s / 6);
        var pa = pullAngle(t.x, t.y);
        if (pa !== null) t.a += angDiff(pa, t.a) * 0.02 * (s / 6);
        t.x += Math.cos(t.a) * s; t.y += Math.sin(t.a) * s;
        t.len += s; t.since += s;
        t.d += ' L' + t.x.toFixed(1) + ' ' + t.y.toFixed(1); t.n++; nodes++;
        if (t.since >= 40) {
          t.since = 0;
          if (Math.random() < 0.1 && t.seed.live < 3 && tips.length < MAX_TIPS) {
            var f = newTip(t.seed, t.x, t.y, t.a + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.5));
            f.max = Math.max(50, t.max - t.len);
          }
        }
        if (t.len >= t.max || t.x < 0 || t.y < 0 || t.x > w || t.y > h) t.dead = true;
      }
      t.el.setAttribute('d', t.d);
      if (t.dead) { t.seed.live--; tips.splice(i, 1); }
    }
    while (nodes > MAX_NODES && paths.length) {
      var old = paths.shift();
      var li = tips.indexOf(old);
      if (li > -1) { tips.splice(li, 1); old.seed.live--; }
      if (old.el.parentNode) old.el.parentNode.removeChild(old.el);
      nodes -= old.n;
    }
    raf = tips.length ? requestAnimationFrame(frame) : 0;
  }

  /* Pointer: rest to plant, linger to visit. */
  var rest = { x: -99, y: -99 }, restTimer = 0, dwellTimer = 0, dwellId = null, pending = null, pmRaf = 0;
  function toTrack(e) { var r = track.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function setDwell(id) {
    if (id === dwellId) return;
    clearTimeout(dwellTimer); dwellId = id;
    if (id) dwellTimer = setTimeout(function () { visit(id); }, 1200);
  }
  rail.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    pending = e;
    if (!pmRaf) pmRaf = requestAnimationFrame(function () {
      pmRaf = 0;
      var ev = pending; if (!ev) return;
      var pos = toTrack(ev);
      var dx = pos.x - rest.x, dy = pos.y - rest.y;
      if (dx * dx + dy * dy > 36) {
        rest = pos; clearTimeout(restTimer);
        restTimer = setTimeout(function () { plant(rest.x, rest.y, false); }, 350);
      }
      var pl = ev.target && ev.target.closest ? ev.target.closest('[data-plate]') : null;
      setDwell(pl ? pl.dataset.plate : null);
    });
  });
  rail.addEventListener('pointerleave', function () { clearTimeout(restTimer); setDwell(null); });
  var touchSeed = null;
  rail.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch') return;
    var pos = toTrack(e);
    touchSeed = plant(pos.x, pos.y, true) || null;
  });
  function releaseTouch() { if (touchSeed) { touchSeed.until = performance.now() + 1500; touchSeed = null; } }
  rail.addEventListener('pointerup', releaseTouch);
  rail.addEventListener('pointercancel', releaseTouch);

  /* Keyboard: focus on a plate for 1.2 s counts as a visit. */
  var focusTimer = 0;
  track.addEventListener('focusin', function (e) {
    var pl = e.target.closest ? e.target.closest('[data-plate]') : null;
    clearTimeout(focusTimer);
    if (pl) focusTimer = setTimeout(function () { visit(pl.dataset.plate); }, 1200);
  });
  track.addEventListener('focusout', function () { clearTimeout(focusTimer); });

  /* ---------- Your walk panel, mini network, hidden field ---------- */
  var sentence = $('#walk-sentence');
  var listEl = $('#walk-list');
  var field = $('#walk-field');
  var mini = $('#mini-net');
  var endWalk = $('#end-walk');
  var clearBtn = $('#walk-clear');
  var EMPTY = 'Rest your cursor on a plate (or tap and hold) and the threads begin.';
  var names = {};
  numbered.forEach(function (p) { var h = $('.latin', p); names[p.dataset.plate] = h ? h.textContent.trim() : ''; });

  function miniPos(i) { return { x: 24 + i * 28.4, y: 75 + 38 * Math.sin(i * 1.3 + 0.5) }; }
  function drawMini() {
    if (!mini) return;
    var html = '', i;
    for (i = 0; i < 11; i++) {
      var a = miniPos(i), b = miniPos(i + 1);
      html += '<path class="thread" d="M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ' Q' + ((a.x + b.x) / 2).toFixed(1) + ' ' + (((a.y + b.y) / 2) + (i % 2 ? 12 : -12)).toFixed(1) + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1) + '"/>';
    }
    for (i = 1; i < order.length; i++) {
      var pa = miniPos(parseInt(order[i - 1], 10) - 1), pb = miniPos(parseInt(order[i], 10) - 1);
      html += '<path class="link" d="M' + pa.x.toFixed(1) + ' ' + pa.y.toFixed(1) + ' Q' + ((pa.x + pb.x) / 2).toFixed(1) + ' ' + (((pa.y + pb.y) / 2) + (i % 2 ? 26 : -26)).toFixed(1) + ' ' + pb.x.toFixed(1) + ' ' + pb.y.toFixed(1) + '"/>';
    }
    for (i = 0; i < 12; i++) {
      var id = (i < 9 ? '0' : '') + (i + 1), p = miniPos(i), on = visited.has(id);
      html += '<circle class="node' + (on ? ' on' : '') + '" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (on ? 5 : 3) + '"/>';
    }
    mini.innerHTML = html;
  }
  function sentenceFor(ids) {
    if (!ids.length) return EMPTY;
    if (ids.length === 1) return 'You rested on plate ' + ids[0] + '.';
    return 'You rested on plates ' + ids.slice(0, -1).join(', ') + ' and ' + ids[ids.length - 1] + '.';
  }
  function updatePanel() {
    var ids = order.slice().sort();
    if (sentence) sentence.textContent = sentenceFor(ids);
    if (endWalk) endWalk.textContent = sentenceFor(ids);
    if (field) field.value = ids.join(',');
    if (barRest) barRest.textContent = ids.length + ' rested on';
    if (listEl) {
      listEl.innerHTML = '';
      ids.forEach(function (id) {
        var li = doc.createElement('li');
        var sp = doc.createElement('span'); sp.textContent = id;
        li.appendChild(sp);
        li.appendChild(doc.createTextNode(names[id] || ''));
        listEl.appendChild(li);
      });
    }
    drawMini();
  }
  if (clearBtn) clearBtn.addEventListener('click', clearWalk);

  /* Restore the walk: flags first, connectors once layout is known. */
  readStore().forEach(function (id) {
    if (/^(0[1-9]|1[0-2])$/.test(id) && !visited.has(id)) {
      visited.add(id); order.push(id);
      var pl = $('#plate-' + id); if (pl) pl.dataset.visited = 'true';
    }
  });
  updatePanel();
  layout();
  updateStatus();
  if ('ResizeObserver' in window) {
    var rt = 0;
    new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(layout, 120); }).observe(track);
  } else {
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 150); });
  }
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { layout(); updateStatus(); });
  window.addEventListener('load', function () { layout(); updateStatus(); });

  /* ---------- Enquiry form ---------- */
  var form = $('#enquiry-form');
  var okEl = $('#form-ok');
  var walkSel = $('#f-walk');
  $$('.walk-link').forEach(function (a) {
    a.addEventListener('click', function () {
      var v = a.getAttribute('data-walk');
      if (walkSel && v) walkSel.value = v;
    });
  });
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#f-name'), email = $('#f-email'), bad = null;
      var eName = $('#e-name'), eMail = $('#e-email');
      [[name, eName, 'Please tell us your name.', function (v) { return v.trim().length > 0; }],
       [email, eMail, 'Please give an email we can reply to.', function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()); }]
      ].forEach(function (r) {
        var ok = r[3](r[0].value);
        r[0].setAttribute('aria-invalid', ok ? 'false' : 'true');
        r[1].textContent = ok ? '' : r[2];
        if (!ok && !bad) bad = r[0];
      });
      if (bad) { okEl.hidden = true; bad.focus(); return; }
      var has = order.length > 0;
      okEl.textContent = has
        ? 'Thank you. We will write back within two days. Your walk list has been sent with it.'
        : 'Thank you. We will write back within two days.';
      okEl.hidden = false;
    });
  }
})();
