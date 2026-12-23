/* Soffiato Glassworks: horizontal gallery, vessel-bends-the-word lens, process timeline, menu, form. */
(function () {
  'use strict';

  var G = window.SoffiatoGlass;
  var root = document.documentElement;
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var wideMQ = window.matchMedia('(min-width: 900px)');
  var coarseMQ = window.matchMedia('(pointer: coarse)');

  var gallery = document.getElementById('gallery');
  var pinEl = gallery.querySelector('.pin');
  var track = gallery.querySelector('.track');
  var defs = document.getElementById('glass-defs');
  var fill = gallery.querySelector('.tl-fill');
  var stops = [].slice.call(gallery.querySelectorAll('.tl-stop'));
  var tlPiece = gallery.querySelector('.tl-piece');
  var tlTemp = gallery.querySelector('.tl-temp');

  var isWebKit = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
  var filterOK = !!(G && window.CSS && CSS.supports && CSS.supports('filter', 'url(#x)'));

  var S = {
    pin: false, cur: 0, target: 0, maxX: 0, pw: 0, ph: 0, galleryTop: 0,
    raf: 0, last: 0, slow: 0, perf: 0, idleY: 0, heroVis: true,
    nearest: -1, stage: -1, text: '', menu: false
  };
  var idSeq = 0;

  /* ---------- panels ---------- */
  var panels = [].slice.call(track.querySelectorAll('.panel')).map(function (el, i) {
    var vessel = el.querySelector('.vessel');
    var sil = vessel.querySelector('.sil');
    return {
      el: el, i: i, name: el.getAttribute('data-name'),
      title: el.querySelector('.cap-name').textContent,
      stage: parseInt(el.getAttribute('data-stage'), 10),
      temp: parseFloat(el.getAttribute('data-temp')),
      art: el.querySelector('.art'),
      word: el.querySelector('.word'),
      vessel: vessel,
      d: sil.getAttribute('d'),
      evenodd: sil.hasAttribute('data-evenodd'),
      lens: null, copy: null,
      filterEl: null, filterId: '', mapURL: undefined, filterBad: false, live: false,
      pl: 0, wl: 0, wt: 0, vl: 0, vt: 0, vW: 0, vH: 0, p: 0
    };
  });

  /* Lens = clone of the word inside a clip shaped like the vessel. The filter sits on the clone only. */
  function buildLens(P) {
    var lens = document.createElement('div');
    lens.className = 'lens';
    var copy = document.createElement('div');
    copy.className = 'lens-copy';
    copy.setAttribute('aria-hidden', 'true');
    var span = document.createElement('span');
    span.className = 'word word--clone';
    span.textContent = P.word.textContent;
    copy.appendChild(span);
    lens.appendChild(copy);
    P.vessel.insertBefore(lens, P.vessel.firstChild);

    if (G) {
      var id = 'soff-clip-' + P.name;
      var cp = G.svgEl('clipPath', { id: id, clipPathUnits: 'objectBoundingBox' });
      cp.appendChild(G.svgEl('path', {
        d: P.d, transform: 'scale(0.0025 0.0017857)',
        'clip-rule': P.evenodd ? 'evenodd' : 'nonzero'
      }));
      defs.appendChild(cp);
      lens.style.clipPath = 'url(#' + id + ')';
      lens.style.webkitClipPath = 'url(#' + id + ')';
    }
    P.lens = lens;
    P.copy = copy;
  }
  panels.forEach(buildLens);

  /* ---------- filters (map built once per vessel, new id whenever the filter is rebuilt) ---------- */
  function rebuildFilters() {
    panels.forEach(function (P) {
      if (P.filterEl && P.filterEl.parentNode) { P.filterEl.parentNode.removeChild(P.filterEl); }
      P.filterEl = null; P.filterId = ''; P.live = false;
      if (P.lens) { P.lens.style.filter = 'none'; }
    });
  }

  function ensureFilter(P) {
    if (P.filterEl) { return true; }
    if (P.filterBad) { return false; }
    if (P.mapURL === undefined) { P.mapURL = G.buildMap(P.d, P.evenodd, 240, 336) || ''; }
    if (!P.mapURL || !P.vW || !P.vH) { P.filterBad = !P.mapURL; return false; }
    var chroma = P.i === 0 && S.pin && !isWebKit && S.perf === 0;
    var scale = S.perf >= 1 ? 30 : Math.round(P.vW * (isWebKit ? 0.24 : 0.3));
    idSeq += 1;
    P.filterId = 'soff-f-' + P.name + '-' + idSeq;
    P.filterEl = G.makeFilter({ id: P.filterId, url: P.mapURL, w: P.vW, h: P.vH, scale: scale, chroma: chroma });
    defs.appendChild(P.filterEl);
    return true;
  }

  /* ---------- layout and measuring ---------- */
  function measure() {
    var pin = !reduceMQ.matches && wideMQ.matches;
    if (pin !== S.pin) {
      S.pin = pin;
      root.classList.toggle('is-pin', pin);
      track.style.transform = '';
      track.scrollLeft = 0;
      if (pin) { track.removeAttribute('tabindex'); } else { track.setAttribute('tabindex', '0'); }
    }

    S.pw = root.clientWidth;
    root.style.setProperty('--pw', S.pw + 'px');
    S.ph = pinEl.clientHeight;

    /* Fit each giant word to its stage, so the clone and the word share one font size. */
    panels.forEach(function (P) {
      P.el.style.setProperty('--wfs', '100px');
      var w100 = P.word.getBoundingClientRect().width || 1;
      var fs = 100 * (P.art.clientWidth * (S.pin ? 0.94 : 0.96)) / w100;
      fs = Math.min(fs, P.art.clientHeight * 0.85);
      fs = Math.max(fs, 48);
      P.el.style.setProperty('--wfs', fs.toFixed(1) + 'px');
    });

    S.maxX = S.pin
      ? Math.max(0, track.offsetWidth - S.pw)
      : Math.max(0, track.scrollWidth - track.clientWidth);
    if (S.pin) { root.style.setProperty('--gh', (S.maxX + S.ph) + 'px'); }
    S.galleryTop = gallery.getBoundingClientRect().top + window.pageYOffset;

    panels.forEach(function (P) {
      P.pl = P.el.offsetLeft;
      P.wl = P.word.offsetLeft; P.wt = P.word.offsetTop;
      P.vl = P.vessel.offsetLeft; P.vt = P.vessel.offsetTop;
      P.vW = P.vessel.offsetWidth; P.vH = P.vessel.offsetHeight;
    });
    S.cur = S.target = readTarget();
  }

  function readTarget() {
    if (S.pin) { return Math.max(0, Math.min(S.maxX, window.pageYOffset - S.galleryTop)); }
    return Math.min(S.maxX, track.scrollLeft);
  }

  /* ---------- frame ---------- */
  function request() { if (!S.raf) { S.raf = requestAnimationFrame(frame); } }

  function fmtTemp(n) {
    var s = String(n);
    if (n >= 1000) { s = Math.floor(n / 1000) + ',' + ('00' + (n % 1000)).slice(-3); }
    return s + ' °C';
  }

  function degrade() {
    S.slow = 0;
    if (S.perf < 2) { S.perf += 1; rebuildFilters(); }
  }

  function frame(t) {
    S.raf = 0;
    var reduced = reduceMQ.matches;
    var n = panels.length, i, P, p;
    var moving = false;

    S.target = readTarget();
    if (S.pin) {
      var d = S.target - S.cur;
      if (Math.abs(d) < 0.3) { S.cur = S.target; } else { S.cur += d * 0.16; moving = true; }
      track.style.transform = 'translate3d(' + (-S.cur).toFixed(2) + 'px,0,0)';
    } else {
      S.cur = S.target;
    }

    /* Nearest panel to the centre */
    var best = Infinity, nearest = 0;
    for (i = 0; i < n; i++) {
      P = panels[i];
      P.p = P.pl - S.cur;
      if (Math.abs(P.p) < best) { best = Math.abs(P.p); nearest = i; }
    }

    /* Idle breath on the hero vessel only, only while it is on screen */
    var idleOn = !reduced && !document.hidden && S.heroVis && S.cur < S.pw * 0.9;
    if (idleOn) { S.idleY = Math.sin(t / 6000 * Math.PI * 2) * 8; }
    else { S.idleY *= 0.8; if (Math.abs(S.idleY) < 0.05) { S.idleY = 0; } }

    /* Frame budget: degrade the filter if frames stay slow while moving */
    var dt = t - S.last; S.last = t;
    if ((moving || idleOn) && dt < 100 && S.perf < 2) {
      if (dt > 22) { S.slow += 1; if (S.slow >= 30) { degrade(); } } else { S.slow = 0; }
    }

    var k = reduced ? 0 : 0.3;
    for (i = 0; i < n; i++) {
      P = panels[i]; p = P.p;
      if (Math.abs(p) < S.pw * 0.6) { P.el.classList.add('seen'); }
      if (Math.abs(p) > S.pw * 1.05) { continue; }

      var live = filterOK && S.perf < 2 && (i === nearest || reduced) && !P.filterBad;
      if (live && !ensureFilter(P)) { live = false; }
      if (live !== P.live) {
        P.live = live;
        P.lens.style.filter = live ? 'url(#' + P.filterId + ')' : 'none';
      }

      var tx = -k * p;
      var ty = i === 0 ? S.idleY : 0;
      P.vessel.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0)';

      /* The clone is moved the opposite way, so the word seems to continue through the glass. */
      var cx = P.wl - (P.vl + tx);
      var cy = P.wt - (P.vt + ty);
      var s = live ? 1 : (i === nearest ? 1.12 : 1.08);
      var lx = P.vW / 2, ly = P.vH / 2;
      P.copy.style.transform = 'matrix(' + s + ',0,0,' + s + ',' +
        (lx * (1 - s) + s * cx).toFixed(2) + ',' + (ly * (1 - s) + s * cy).toFixed(2) + ')';
    }

    /* Timeline */
    if (nearest !== S.nearest) {
      S.nearest = nearest;
      for (i = 0; i < n; i++) { panels[i].el.classList.toggle('is-active', i === nearest); }
      var st = panels[nearest].stage;
      if (st !== S.stage) {
        S.stage = st;
        stops.forEach(function (li, j) { li.classList.toggle('is-on', j === st); });
      }
      tlPiece.textContent = panels[nearest].title;
    }
    var ci = S.pw ? S.cur / S.pw : 0;
    var i0 = Math.max(0, Math.min(n - 1, Math.floor(ci)));
    var i1 = Math.min(n - 1, i0 + 1);
    var fr = Math.max(0, Math.min(1, ci - i0));
    var temp = panels[i0].temp + (panels[i1].temp - panels[i0].temp) * fr;
    var text = fmtTemp(Math.max(20, Math.round(temp / 10) * 10));
    if (text !== S.text) { S.text = text; tlTemp.textContent = text; }
    fill.style.transform = 'scaleX(' + (S.maxX > 0 ? S.cur / S.maxX : 0).toFixed(4) + ')';

    if (moving || idleOn || S.idleY !== 0) { request(); }
  }

  /* ---------- events ---------- */
  window.addEventListener('scroll', request, { passive: true });
  track.addEventListener('scroll', request, { passive: true });

  var resizeTimer = 0;
  function onResize() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      if (S.menu && wideMQ.matches) { setMenu(false); }
      rebuildFilters();
      measure();
      request();
    }, 150);
  }
  window.addEventListener('resize', onResize);
  if (reduceMQ.addEventListener) {
    reduceMQ.addEventListener('change', onResize);
    wideMQ.addEventListener('change', onResize);
  }

  document.addEventListener('visibilitychange', request);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      S.heroVis = entries[0].isIntersecting;
      if (S.heroVis) { request(); }
    }, { threshold: 0 }).observe(pinEl);
  }

  /* Keyboard: focusing a piece in the pinned track moves the page to it. */
  track.addEventListener('focusin', function (e) {
    if (!S.pin) { return; }
    var el = e.target.closest ? e.target.closest('.panel') : null;
    if (!el) { return; }
    var P = panels[[].indexOf.call(track.children, el)];
    if (!P) { return; }
    pinEl.scrollLeft = 0;
    window.scrollTo(0, S.galleryTop + Math.min(S.maxX, P.pl));
  });

  document.addEventListener('keydown', function (e) {
    if (S.menu) { return; }
    if (!S.pin || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) { return; }
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') { return; }
    var r = gallery.getBoundingClientRect();
    if (r.top > 1 || r.bottom < window.innerHeight - 1) { return; }
    e.preventDefault();
    window.scrollBy(0, (e.key === 'ArrowRight' ? 1 : -1) * S.pw);
  });

  /* Previous / next buttons (shown when the gallery is a native scroller) */
  [].forEach.call(gallery.querySelectorAll('.tl-btn'), function (btn) {
    btn.addEventListener('click', function () {
      var dir = parseInt(btn.getAttribute('data-dir'), 10);
      var idx = Math.max(0, Math.min(panels.length - 1, Math.round(S.cur / S.pw) + dir));
      track.scrollTo({ left: panels[idx].pl, behavior: reduceMQ.matches ? 'auto' : 'smooth' });
    });
  });

  /* ---------- menu ---------- */
  var menuBtn = document.querySelector('.menu-btn');
  var sheet = document.getElementById('sheet');
  var inertEls = [document.getElementById('main'), document.querySelector('.foot'), document.querySelector('.skip')];

  function setMenu(open) {
    S.menu = open;
    sheet.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.textContent = open ? 'Close' : 'Menu';
    root.classList.toggle('menu-open', open);
    inertEls.forEach(function (el) {
      if (!el) { return; }
      if (open) { el.setAttribute('inert', ''); } else { el.removeAttribute('inert'); }
    });
    if (open) { sheet.querySelector('a').focus(); }
  }
  menuBtn.addEventListener('click', function () { setMenu(!S.menu); if (!S.menu) { menuBtn.focus(); } });
  [].forEach.call(sheet.querySelectorAll('a'), function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (!S.menu) { return; }
    if (e.key === 'Escape') { setMenu(false); menuBtn.focus(); return; }
    if (e.key === 'Tab') {
      var items = [menuBtn].concat([].slice.call(sheet.querySelectorAll('a')));
      var idx = items.indexOf(document.activeElement);
      var next = e.shiftKey ? idx - 1 : idx + 1;
      if (next < 0) { next = items.length - 1; }
      if (next >= items.length) { next = 0; }
      e.preventDefault();
      items[next].focus();
    }
  });

  /* ---------- commission form ---------- */
  var form = document.querySelector('.brief');
  var sent = form.querySelector('.sent');
  var pieceInput = document.getElementById('f-piece');
  var checks = [
    ['f-name', function (v) { return v.trim().length > 0; }],
    ['f-email', function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()); }],
    ['f-for', function (v) { return v !== ''; }]
  ];
  function setBad(input, bad) {
    input.closest('.field').classList.toggle('is-bad', bad);
    input.setAttribute('aria-invalid', bad ? 'true' : 'false');
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    checks.forEach(function (c) {
      var input = document.getElementById(c[0]);
      var good = c[1](input.value);
      setBad(input, !good);
      if (!good && ok) { ok = false; input.focus(); }
    });
    if (ok) { form.classList.add('is-sent'); sent.focus(); }
  });
  checks.forEach(function (c) {
    var input = document.getElementById(c[0]);
    input.addEventListener('input', function () { if (c[1](input.value)) { setBad(input, false); } });
    input.addEventListener('change', function () { if (c[1](input.value)) { setBad(input, false); } });
  });
  [].forEach.call(document.querySelectorAll('.enquire'), function (a) {
    a.addEventListener('click', function () { pieceInput.value = a.getAttribute('data-piece') || ''; });
  });

  /* ---------- start ---------- */
  if (coarseMQ.matches) {
    var hint = document.querySelector('.hint-text');
    if (hint) { hint.textContent = 'Swipe sideways'; }
  }

  function start() {
    measure();
    root.classList.add('is-ready');
    void root.offsetHeight; /* commit the hidden state so the first reveal can transition */
    request();
  }

  if (document.fonts && document.fonts.ready) {
    start();
    document.fonts.ready.then(function () { measure(); request(); });
  } else {
    start();
  }
  window.addEventListener('load', function () { measure(); request(); });
})();
