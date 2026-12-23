/* Hang Height: scale toggle, readout, keyboard, plate sheet, viewing form.
   The page reads and works without this file: the wall is a plain scroller. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var p2 = function (n) { return (n < 10 ? '0' : '') + n; };

  var main = $('#main');
  var scroller = $('#wall');
  if (!main || !scroller) return;

  var cols = $$('.col', scroller);
  var ruler = $('.ruler', scroller);
  var sofa = $('.sofa', scroller);
  var sofaCap = $('#sofa-cap');
  var seg = $('#seg');
  var nav = $('#nav');
  var ro1 = $('#ro-1'), ro2 = $('#ro-2'), ro3 = $('#ro-3');
  var live = $('#live');
  var progress = $('#progress');
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  var SOFA_BACK = 88, FIGURE = 175, EYE = 145, CLEAR_MIN = 20;
  var mode = 'wall';
  var rafId = 0;
  var loopToken = 0;
  var liveTimer = 0;
  var lastLive = '';

  seg.hidden = false;
  nav.hidden = false;

  /* ---------- geometry helpers ---------- */
  var refCol = cols[2] || cols[0];
  var refWork = $('.work', refCol);

  function uNow() {
    return refWork.getBoundingClientRect().width / parseFloat(refCol.dataset.w);
  }
  function workOf(c) { return $('.work', c); }
  function centreOf(c) { return c.offsetLeft + workOf(c).offsetWidth / 2; }
  function focusRel(m) {
    if (m === 'room' && sofa) {
      var sr = scroller.getBoundingClientRect();
      var r = sofa.getBoundingClientRect();
      return r.left + r.width / 2 - sr.left;
    }
    return scroller.clientWidth / 2;
  }
  function nearest() {
    var f = scroller.scrollLeft + focusRel(mode);
    var best = 0, bd = Infinity;
    for (var i = 0; i < cols.length; i++) {
      var d = Math.abs(centreOf(cols[i]) - f);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  /* ---------- readout ---------- */
  function verdict(h) {
    var bottom = EYE - h / 2;
    var gap = Math.round(bottom - SOFA_BACK);
    if (gap >= CLEAR_MIN) return { state: 'clears', gap: gap, cap: 'Clears by ' + gap + ' cm' };
    if (gap >= 0) return { state: 'tight', gap: gap, cap: 'Tight, ' + gap + ' cm' };
    return { state: 'no', gap: gap, cap: 'Does not clear' };
  }

  function update() {
    rafId = 0;
    var i = nearest();
    var c = cols[i];
    var d = c.dataset;
    var u = uNow();
    var f = scroller.scrollLeft + focusRel(mode) - ruler.offsetWidth;
    var cm = Math.max(0, Math.round(f / u));

    ro1.textContent = 'Plate ' + p2(i + 1) + ' of ' + p2(cols.length) + ' · ' + cm + ' cm along wall';

    if (mode === 'room') {
      var h = parseFloat(d.h);
      var v = verdict(h);
      var line;
      if (v.state === 'clears') line = d.plate + ' · hangs ' + v.gap + ' cm above an ' + SOFA_BACK + ' cm sofa back.';
      else if (v.state === 'tight') line = d.plate + ' · hangs just ' + v.gap + ' cm above an ' + SOFA_BACK + ' cm sofa back. Tight.';
      else line = d.plate + ' · does not clear an ' + SOFA_BACK + ' cm sofa. Needs a clear wall.';
      ro2.textContent = line;
      ro3.textContent = 'Figure ' + FIGURE + ' cm. Work is ' + Math.round(h / FIGURE * 100) + '% of figure height.';
      if (sofaCap) { sofaCap.textContent = v.cap; sofaCap.dataset.state = v.state; }
    } else {
      ro2.textContent = 'Scale 1 : 1 relative. Figure is ' + FIGURE + ' cm.';
      ro3.textContent = '';
      if (sofaCap) { sofaCap.textContent = ''; }
    }

    var max = scroller.scrollWidth - scroller.clientWidth;
    progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, Math.max(0, scroller.scrollLeft / max)) : 0) + ')';

    var text = ro1.textContent + '. ' + ro2.textContent + ' ' + ro3.textContent;
    if (text !== lastLive) {
      clearTimeout(liveTimer);
      liveTimer = setTimeout(function () { lastLive = text; live.textContent = text; }, 450);
    }
  }
  function schedule() { if (!rafId) rafId = requestAnimationFrame(update); }

  scroller.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);

  /* ---------- the scale toggle ---------- */
  function setMode(next) {
    if (next === mode) return;
    var c = cols[nearest()];
    var uOld = uNow();
    var offCm = (centreOf(c) - scroller.scrollLeft - focusRel(mode)) / uOld;

    mode = next;
    main.dataset.mode = next;
    $$('button', seg).forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.mode === next ? 'true' : 'false');
    });

    function align() {
      var u = uNow();
      scroller.scrollLeft = centreOf(c) - focusRel(mode) - offCm * u;
    }
    var token = ++loopToken;
    align();

    if (reduceMQ.matches) {
      requestAnimationFrame(function () { align(); update(); });
      return;
    }
    var t0 = performance.now();
    (function tick(now) {
      if (token !== loopToken) return;
      align();
      if (now - t0 < 780) {
        requestAnimationFrame(tick);
      } else {
        align();
        update();
      }
    })(t0);
  }

  $$('button', seg).forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.dataset.mode); });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'r' && e.key !== 'R') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    if ($('#sheet').open) return;
    setMode(mode === 'wall' ? 'room' : 'wall');
  });

  /* ---------- moving along the wall ---------- */
  function scrollToLeft(x) {
    scroller.scrollTo({ left: x, behavior: reduceMQ.matches ? 'auto' : 'smooth' });
  }
  function go(dir) {
    var i = Math.max(0, Math.min(cols.length - 1, nearest() + dir));
    if (dir < 0 && nearest() === 0) { scrollToLeft(0); return; }
    scrollToLeft(centreOf(cols[i]) - focusRel(mode));
  }
  $('#prev').addEventListener('click', function () { go(-1); });
  $('#next').addEventListener('click', function () { go(1); });

  scroller.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === 'Home') { e.preventDefault(); scrollToLeft(0); }
    else if (e.key === 'End') { e.preventDefault(); scrollToLeft(scroller.scrollWidth); }
  });

  /* vertical wheel maps to sideways only over the wall, and never traps the page at its ends */
  scroller.addEventListener('wheel', function (e) {
    if (reduceMQ.matches || e.ctrlKey) return;
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    var max = scroller.scrollWidth - scroller.clientWidth;
    var down = e.deltaY > 0;
    if ((down && scroller.scrollLeft >= max - 1) || (!down && scroller.scrollLeft <= 0)) return;
    e.preventDefault();
    var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    scroller.scrollLeft += dy;
  }, { passive: false });

  /* ---------- plate detail sheet ---------- */
  var sheet = $('#sheet');
  var statusText = { reserved: 'Reserved', available: 'Available', placed: 'Placed' };

  function openSheet(c) {
    var d = c.dataset;
    $('#sheet-plate').textContent = d.plate;
    $('#sheet-artist').textContent = d.artist;
    $('#sheet-title').textContent = d.title;
    $('#sheet-year').textContent = d.year;
    $('#sheet-med').textContent = d.medium;
    $('#sheet-dims').textContent = d.dims;
    $('#sheet-note').textContent = d.note;
    var dot = $('#sheet-dot');
    dot.className = 'dot dot--' + d.status;
    $('#sheet-status').textContent = statusText[d.status];
    var link = $('#sheet-link');
    link.href = '#viewing?plate=' + d.plate;
    link.dataset.plate = d.plate;
    link.textContent = d.status === 'placed' ? 'Ask about this artist' : 'Request a viewing';

    var holder = $('#sheet-art');
    holder.style.setProperty('--w', d.w);
    holder.style.setProperty('--h', d.h);
    var art = workOf(c).cloneNode(true);
    art.classList.remove('work');
    holder.replaceChildren(art);

    sheet.showModal();
  }
  cols.forEach(function (c) { c.addEventListener('click', function () { openSheet(c); }); });
  $('#sheet-close').addEventListener('click', function () { sheet.close(); });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });

  /* ---------- viewing room: prefill, submit ---------- */
  var viewing = $('#viewing');
  var plateInput = $('#f-plate');
  function goViewing(plate) {
    if (plate) plateInput.value = plate;
    viewing.scrollIntoView({ behavior: reduceMQ.matches ? 'auto' : 'smooth', block: 'start' });
    var h = $('#viewing-title');
    setTimeout(function () { h.focus({ preventScroll: true }); }, reduceMQ.matches ? 0 : 500);
  }
  $('#sheet-link').addEventListener('click', function (e) {
    e.preventDefault();
    var plate = this.dataset.plate;
    sheet.close();
    history.replaceState(null, '', '#viewing?plate=' + plate);
    goViewing(plate);
  });
  function readHash() {
    var m = /^#viewing\?plate=(OW-\d{3})$/.exec(location.hash);
    if (m) { plateInput.value = m[1]; }
  }
  readHash();
  window.addEventListener('hashchange', function () {
    var m = /^#viewing\?plate=(OW-\d{3})$/.exec(location.hash);
    if (m) goViewing(m[1]);
  });

  var form = $('#viewing-form');
  var confirmEl = $('#confirm');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var fd = new FormData(form);
    var body = 'Hour: ' + fd.get('hour') + '\nName: ' + fd.get('name') + '\nEmail: ' + fd.get('email') + '\nPlate: ' + (fd.get('plate') || 'none');
    confirmEl.hidden = false;
    confirmEl.focus();
    window.location.href = 'mailto:hello@ostranderwye.example?subject=' + encodeURIComponent('Viewing request') + '&body=' + encodeURIComponent(body);
  });

  /* ---------- gentle reveal below the wall ---------- */
  var rv = $$('.rv');
  if ('IntersectionObserver' in window && !reduceMQ.matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('is-in'); });
  }

  update();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
})();
