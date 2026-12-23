/* Test Strip Kitchen: loupe, re-print, menu, reveals, order form.
   Everything is progressive enhancement. Without JS the page reads as a static sheet. */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------ data */
  var PRODUCTS = [
    { name: 'Barley Red',     months: 18, salt: 'Salt 11.5%', koji: 'Koji 1.2:1',   fill: 0.90, batch: 'No. 0412-A' },
    { name: 'Chickpea White', months: 4,  salt: 'Salt 8%',    koji: 'Koji 1.6:1',   fill: 0.72, batch: 'No. 0412-B' },
    { name: 'Black Garlic',   months: 12, salt: 'Salt 10%',   koji: 'Koji 1:1',     fill: 0.82, batch: 'No. 0412-C' },
    { name: 'Sesame Tare',    months: 6,  salt: 'Salt 9.5%',  koji: 'Loose paste',  fill: 0.60, batch: 'No. 0412-D' }
  ];
  var INK_NAMES = {
    'ochre': 'ochre',
    'vermilion': 'vermilion',
    'soy': 'soy',
    'ochre-vermilion': 'ochre over vermilion',
    'soy-ochre': 'soy over ochre'
  };

  var stage = $('#stage');
  if (!stage) return;

  var state = { product: 0, ink: stage.getAttribute('data-ink') || 'ochre-vermilion', pass: 'PASS 2/2' };
  var swatches = $$('.sw', stage);
  var strips = $$('.strip', stage);
  var picks = $$('.strip-pick', stage);
  var svg = $('.plate-svg', stage);

  /* --------------------------------------------------------------- binding */
  function bind() {
    var p = PRODUCTS[state.product];
    var map = {
      name: p.name,
      months: p.months + ' months',
      capmonths: p.months + ' months',
      salt: p.salt,
      koji: p.koji,
      batch: p.batch,
      pass: state.pass,
      inkname: INK_NAMES[state.ink]
    };
    $$('[data-bind]', stage).forEach(function (el) {
      var v = map[el.getAttribute('data-bind')];
      if (v != null && el.textContent !== v) el.textContent = v;
    });
    stage.style.setProperty('--fill', p.fill);
    stage.setAttribute('data-product', String(state.product));
    if (svg) svg.setAttribute('aria-label', 'Jar of ' + p.name + ' miso with a label printed in ' + INK_NAMES[state.ink] + '.');
    strips.forEach(function (s, i) {
      s.classList.toggle('is-active', i === state.product);
    });
    picks.forEach(function (b, i) {
      b.setAttribute('aria-pressed', i === state.product ? 'true' : 'false');
    });
  }

  /* ----------------------------------------------------------- lens clone */
  var lens = $('#lens');
  var world = $('#lensWorld');
  var clone = null;
  var stickyPairs = [];

  function buildClone() {
    clone = stage.cloneNode(true);
    clone.removeAttribute('id');
    $$('[id]', clone).forEach(function (e) { e.removeAttribute('id'); });
    $$('[data-component]', clone).forEach(function (e) { e.removeAttribute('data-component'); });
    clone.setAttribute('inert', '');
    clone.setAttribute('aria-hidden', 'true');
    $$('[aria-labelledby],[aria-describedby],[aria-controls]', clone).forEach(function (e) {
      e.removeAttribute('aria-labelledby'); e.removeAttribute('aria-describedby'); e.removeAttribute('aria-controls');
    });
    $$('a,button,input,select', clone).forEach(function (e) { e.setAttribute('tabindex', '-1'); });
    world.appendChild(clone);
    sizeWorld();
    stickyPairs = [];
    ['.plate-col', '.inkpick'].forEach(function (sel) {
      var o = $(sel, stage), c = $(sel, clone);
      if (o && c) stickyPairs.push([o, c]);
    });
    syncClone();
  }

  function sizeWorld() {
    if (!world) return;
    world.style.width = stage.offsetWidth + 'px';
  }

  var SKIP_ATTRS = { 'id': 1, 'data-component': 1, 'inert': 1, 'tabindex': 1, 'aria-hidden': 1 };

  function syncClone() {
    if (!clone) return;
    var a = [stage].concat($$('*', stage));
    var b = [clone].concat($$('*', clone));
    var n = Math.min(a.length, b.length);
    for (var i = 0; i < n; i++) {
      var s = a[i], d = b[i], j, at;
      for (j = 0; j < s.attributes.length; j++) {
        at = s.attributes[j];
        if (SKIP_ATTRS[at.name]) continue;
        if (d.getAttribute(at.name) !== at.value) d.setAttribute(at.name, at.value);
      }
      for (j = d.attributes.length - 1; j >= 0; j--) {
        at = d.attributes[j];
        if (SKIP_ATTRS[at.name]) continue;
        if (!s.hasAttribute(at.name)) d.removeAttribute(at.name);
      }
      if (s.children.length === 0 && s.childNodes.length && d.textContent !== s.textContent) d.textContent = s.textContent;
    }
  }

  /* -------------------------------------------------------------- re-print */
  var busy = 0;
  function setInk(key) {
    if (key === state.ink) return;
    clearTimeout(busy);
    state.ink = key;
    swatches.forEach(function (b) {
      var on = b.getAttribute('data-ink') === key;
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    if (reduceMq.matches) {
      stage.setAttribute('data-ink', key);
      state.pass = 'PASS 2/2';
      bind(); syncClone();
      return;
    }
    stage.classList.remove('reprint');
    stage.classList.add('out');
    state.pass = 'PASS 1/2';
    bind(); syncClone();
    busy = setTimeout(function () {
      stage.setAttribute('data-ink', key);
      stage.classList.remove('out');
      stage.classList.add('reprint');
      state.pass = 'PASS 2/2';
      bind(); syncClone();
      busy = setTimeout(function () {
        stage.classList.remove('reprint');
        syncClone();
      }, 520);
    }, 120);
  }

  function setProduct(i) {
    if (i === state.product) return;
    state.product = i;
    bind(); syncClone();
  }

  swatches.forEach(function (b, idx) {
    b.addEventListener('click', function () { setInk(b.getAttribute('data-ink')); });
    b.addEventListener('keydown', function (e) {
      var k = e.key, to = -1;
      if (k === 'ArrowRight' || k === 'ArrowDown') to = (idx + 1) % swatches.length;
      else if (k === 'ArrowLeft' || k === 'ArrowUp') to = (idx - 1 + swatches.length) % swatches.length;
      else if (k === 'Home') to = 0;
      else if (k === 'End') to = swatches.length - 1;
      if (to < 0) return;
      e.preventDefault();
      swatches[to].focus();
      setInk(swatches[to].getAttribute('data-ink'));
    });
  });
  picks.forEach(function (b) {
    b.addEventListener('click', function () { setProduct(parseInt(b.getAttribute('data-i'), 10)); });
  });

  /* ----------------------------------------------------------------- loupe */
  var S = 2.6;
  var loupeOn = true;
  var loupeBtn = $('#loupeBtn');
  var loupeState = $('#loupeState');
  var px = 0, py = 0, shown = false, raf = 0, lastKey = false;
  var lastLens = '', lastWorld = '';
  var lensR = 84;

  function setLoupe(on) {
    loupeOn = on;
    loupeBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    loupeState.textContent = on ? 'on' : 'off';
    if (!on) hide();
  }

  function show() {
    if (!loupeOn || !clone) return;
    if (!shown) {
      shown = true;
      lensR = lens.offsetWidth / 2;
      sizeWorld();
      lens.classList.add('on');
    }
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function hide() {
    shown = false;
    lens.classList.remove('on');
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  function frame() {
    raf = 0;
    if (!shown) return;
    var sr = stage.getBoundingClientRect();
    var lx = px - sr.left, ly = py - sr.top;
    var t1 = 'translate3d(' + (px - lensR).toFixed(1) + 'px,' + (py - lensR).toFixed(1) + 'px,0)';
    var t2 = 'translate(' + (lensR - lx * S).toFixed(1) + 'px,' + (lensR - ly * S).toFixed(1) + 'px) scale(' + S + ')';
    if (t1 !== lastLens) { lens.style.transform = t1; lastLens = t1; }
    if (t2 !== lastWorld) { world.style.transform = t2; lastWorld = t2; }
    for (var i = 0; i < stickyPairs.length; i++) {
      var o = stickyPairs[i][0], c = stickyPairs[i][1];
      var off = (o.getBoundingClientRect().top - sr.top) - c.offsetTop;
      var tr = 'translateY(' + off.toFixed(1) + 'px)';
      if (c.style.transform !== tr) c.style.transform = tr;
    }
    raf = requestAnimationFrame(frame);
  }

  function placeAtElement(el) {
    var r = el.getBoundingClientRect();
    px = r.left + r.width / 2;
    py = r.top + r.height / 2;
    show();
  }

  loupeBtn.addEventListener('click', function () { setLoupe(!loupeOn); });
  loupeBtn.addEventListener('keydown', function (e) {
    var step = e.shiftKey ? 96 : 24, dx = 0, dy = 0;
    if (e.key === 'ArrowLeft') dx = -step;
    else if (e.key === 'ArrowRight') dx = step;
    else if (e.key === 'ArrowUp') dy = -step;
    else if (e.key === 'ArrowDown') dy = step;
    else return;
    if (!loupeOn) return;
    e.preventDefault();
    if (!shown) placeAtElement(loupeBtn);
    px = Math.max(0, Math.min(window.innerWidth, px + dx));
    py = Math.max(0, Math.min(window.innerHeight, py + dy));
    show();
  });

  document.addEventListener('keydown', function (e) {
    lastKey = true;
    if (e.key === 'Escape') {
      if (menuOpen()) { closeMenu(true); return; }
      if (loupeOn) setLoupe(false);
    }
  });

  // pointer (mouse and pen)
  stage.addEventListener('pointermove', function (e) {
    lastKey = false;
    if (e.pointerType === 'touch') return;
    if (!loupeOn) return;
    px = e.clientX; py = e.clientY;
    show();
  });
  stage.addEventListener('pointerleave', function (e) {
    if (e.pointerType === 'touch') return;
    hide();
  });

  // keyboard focus
  stage.addEventListener('focusin', function (e) {
    if (!loupeOn || !lastKey) return;
    if (e.target.matches && e.target.matches(':focus-visible')) placeAtElement(e.target);
  });
  stage.addEventListener('focusout', function (e) {
    if (!stage.contains(e.relatedTarget)) { if (lastKey) hide(); }
  });

  // touch: press and hold, then drag. Lens sits 72px above the finger.
  var holdT = 0, holding = false, sx = 0, sy = 0;
  stage.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch' || !loupeOn) return;
    sx = e.clientX; sy = e.clientY;
    px = sx; py = sy - 72;
    clearTimeout(holdT);
    holdT = setTimeout(function () {
      holding = true;
      show();
      if (navigator.vibrate) { try { navigator.vibrate(8); } catch (err) { /* ignore */ } }
    }, 250);
  });
  stage.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'touch') return;
    if (!holding) {
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) clearTimeout(holdT);
      return;
    }
    px = e.clientX; py = e.clientY - 72;
  });
  function endTouch(e) {
    if (e.pointerType !== 'touch') return;
    clearTimeout(holdT);
    if (holding) { holding = false; hide(); }
  }
  stage.addEventListener('pointerup', endTouch);
  stage.addEventListener('pointercancel', endTouch);
  stage.addEventListener('touchmove', function (e) { if (holding && e.cancelable) e.preventDefault(); }, { passive: false });
  stage.addEventListener('contextmenu', function (e) { if (holding || holdT) e.preventDefault(); });

  window.addEventListener('resize', function () { sizeWorld(); lensR = lens.offsetWidth / 2; });

  /* ------------------------------------------------------------------ menu */
  var menuBtn = $('.menu-btn');
  var menu = $('#menu');
  function menuOpen() { return menu.hasAttribute('data-open'); }
  function openMenu() { menu.setAttribute('data-open', ''); menuBtn.setAttribute('aria-expanded', 'true'); menuBtn.textContent = 'Close'; }
  function closeMenu(refocus) {
    menu.removeAttribute('data-open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Menu';
    if (refocus) menuBtn.focus();
  }
  menuBtn.addEventListener('click', function () { if (menuOpen()) closeMenu(); else openMenu(); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { closeMenu(); }); });
  window.matchMedia('(min-width: 901px)').addEventListener('change', function (e) { if (e.matches) closeMenu(); });

  /* ---------------------------------------------------------------- reveals */
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' }) : null;
  $$('.reveal').forEach(function (el) {
    if (io) io.observe(el); else el.classList.add('in');
  });

  // method steps light their quadrant on the registration target
  var fig = $('#targetFig');
  if (fig) {
    $$('.step').forEach(function (li) {
      var q = li.getAttribute('data-q');
      function on() { fig.setAttribute('data-on', q); $$('.q', fig).forEach(function (p) { p.classList.toggle('on', p.classList.contains('q' + q)); }); }
      function off() { fig.removeAttribute('data-on'); $$('.q', fig).forEach(function (p) { p.classList.remove('on'); }); }
      li.addEventListener('pointerenter', on);
      li.addEventListener('pointerleave', off);
    });
  }

  /* ------------------------------------------------------------ order form */
  var form = $('#orderForm');
  var fPaste = $('#fPaste'), fQty = $('#fQty'), fEmail = $('#fEmail');
  var slipOut = $('#slipOut'), status = $('#formStatus'), emailErr = $('#emailErr');

  function currentSize() { var r = $('input[name="size"]:checked', form); return r ? r.value : ''; }
  function qtyVal() {
    var n = parseInt(fQty.value, 10);
    if (isNaN(n) || n < 1) n = 1;
    if (n > 14) n = 14;
    return n;
  }
  function updateSlip() {
    var n = qtyVal();
    slipOut.textContent = n + (n === 1 ? ' jar of ' : ' jars of ') + fPaste.value + ', ' + currentSize();
  }
  form.addEventListener('input', updateSlip);
  form.addEventListener('change', function (e) {
    updateSlip();
    if (e.target === fPaste) {
      var idx = PRODUCTS.map(function (p) { return p.name; }).indexOf(fPaste.value);
      if (idx > -1) setProduct(idx);
    }
  });
  fQty.addEventListener('blur', function () { fQty.value = qtyVal(); updateSlip(); });
  $$('.qty-btn', form).forEach(function (b) {
    b.addEventListener('click', function () {
      var n = qtyVal() + parseInt(b.getAttribute('data-step'), 10);
      fQty.value = Math.max(1, Math.min(14, n));
      updateSlip();
    });
  });
  picks.forEach(function (b) {
    b.addEventListener('click', function () { fPaste.selectedIndex = parseInt(b.getAttribute('data-i'), 10); updateSlip(); });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.textContent = '';
    var v = fEmail.value.trim();
    var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    if (!ok) {
      emailErr.hidden = false;
      fEmail.setAttribute('aria-invalid', 'true');
      fEmail.focus();
      return;
    }
    emailErr.hidden = true;
    fEmail.removeAttribute('aria-invalid');
    var n = qtyVal();
    status.textContent = 'Proof pulled. ' + n + (n === 1 ? ' jar of ' : ' jars of ') + fPaste.value + ', ' + currentSize() + '. We will write to ' + v + ' to confirm the run and the shipping day.';
  });
  fEmail.addEventListener('input', function () {
    if (!emailErr.hidden && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fEmail.value.trim())) {
      emailErr.hidden = true; fEmail.removeAttribute('aria-invalid');
    }
  });

  /* ------------------------------------------------------------------ init */
  bind();
  updateSlip();
  function init() { buildClone(); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(init); else init();
})();
