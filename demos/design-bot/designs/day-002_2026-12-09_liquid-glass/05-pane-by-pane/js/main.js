/* Pane by Pane. Clerestory Facade Engineering.
   One glass pane you drag across drawings. Under it, a clone of the linework is bent by an SVG
   feDisplacementMap built from the pane's own bevel. Text is never inside the filtered layer.
   Plain JavaScript, no libraries. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var f = function (n) { return Math.round(n * 10) / 10; };
  var NS = 'http://www.w3.org/2000/svg';

  /* ------------------------------------------------------------------ */
  /* Navigation: Index button, Escape, close on tap                      */
  /* ------------------------------------------------------------------ */
  (function nav() {
    var nav = $('.nav'), toggle = $('.nav__toggle'), menu = $('#index-menu');
    if (!nav || !toggle || !menu) return;
    function set(open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    toggle.addEventListener('click', function () { set(!nav.classList.contains('is-open')); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { set(false); toggle.focus(); }
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    matchMedia('(min-width: 900px)').addEventListener('change', function () { set(false); });
  })();

  /* ------------------------------------------------------------------ */
  /* Reveal on scroll (classes added here so no JS means no hidden content) */
  /* ------------------------------------------------------------------ */
  (function reveal() {
    var els = $$('.rv');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    els.forEach(function (e) { io.observe(e); });
  })();

  /* ------------------------------------------------------------------ */
  /* Drawings. Each returns SVG markup, a viewBox size, labels and a cloud. */
  /* Classes: ln main, th thin, da dashed, dc centre, hx hatch, pv PVB, cr crack */
  /* ------------------------------------------------------------------ */
  function cloudPath(x, y, w, h, step) {
    step = step || 14;
    var nx = Math.max(2, Math.round(w / step)), ny = Math.max(2, Math.round(h / step)), pts = [], i;
    for (i = 0; i < nx; i++) pts.push([x + w * i / nx, y]);
    for (i = 0; i < ny; i++) pts.push([x + w, y + h * i / ny]);
    for (i = 0; i < nx; i++) pts.push([x + w - w * i / nx, y + h]);
    for (i = 0; i < ny; i++) pts.push([x, y + h - h * i / ny]);
    var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    pts.forEach(function (p, k) {
      var q = pts[(k + 1) % pts.length];
      var r = Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.62;
      d += 'A' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(q[0]) + ' ' + f(q[1]);
    });
    return d + 'Z';
  }

  var DRAW = {
    /* Sheet 03: unitised tower elevation, 10 x 38 panels */
    tower: function () {
      var x0 = 250, y0 = 36, cw = 22, rh = 10, C = 10, R = 38, x1 = x0 + C * cw, y1 = y0 + R * rh, i, j, c, r;
      var ln = 'M' + x0 + ' ' + y0 + 'H' + x1 + 'V' + y1 + 'H' + x0 + 'Z', th = '', hx = '', da, wind = '';
      for (i = 1; i < C; i++) th += 'M' + (x0 + i * cw) + ' ' + y0 + 'V' + y1;
      for (j = 1; j < R; j++) { if (j % 4 === 0) ln += 'M' + x0 + ' ' + (y0 + j * rh) + 'H' + x1; else th += 'M' + x0 + ' ' + (y0 + j * rh) + 'H' + x1; }
      for (c = 6; c < 10; c++) for (r = 20; r < 30; r++) {
        var x = x0 + c * cw, y = y0 + r * rh;
        hx += 'M' + (x + 2) + ' ' + (y + rh - 2) + 'L' + (x + cw - 2) + ' ' + (y + 2);
      }
      ln += 'M' + (x0 + 6 * cw) + ' ' + (y0 + 20 * rh) + 'h' + (4 * cw) + 'v' + (10 * rh) + 'h' + (-4 * cw) + 'z';
      ln += 'M50 ' + y1 + 'H770';
      for (i = 50; i < 770; i += 16) hx += 'M' + i + ' ' + y1 + 'l-8 8';
      th += 'M70 ' + y1 + 'V280H150V' + y1 + 'M160 ' + y1 + 'V330H236V' + y1 + 'M496 ' + y1 + 'V300H532V' + y1;
      [0, 10, 20, 30, 38].forEach(function (k) { th += 'M' + x1 + ' ' + (y0 + k * rh) + 'h12'; });
      [110, 170, 230].forEach(function (yy) { ln += 'M96 ' + yy + 'H222m-9 -5l9 5l-9 5'; });
      ln += 'M620 70h64v96h-64zM620 176h64v96h-64zM614 168H690M614 174H690';
      th += 'M628 78h48v80h-48zM628 184h48v80h-48zM714 70V272M708 70h12M708 272h12';
      da = 'M470 286C530 286 560 190 614 171';
      return {
        vb: [800, 460], cloud: [372, 226, 110, 120],
        svg: '<path class="th" d="' + th + '"/><path class="hx" d="' + hx + '"/><path class="ln" d="' + ln + '"/><path class="da" d="' + da + '"/>',
        labels: [{ t: 'South elevation 1:200', x: 250, y: 20 }, { t: 'Joint 1:5', x: 614, y: 48 }, { t: '212 panels revised', x: 120, y: 300 }]
      };
    },

    /* Sheet 04: rooflight truss, 11 m span */
    roof: function () {
      var xs = [], k, yT = function (x) { return 190 - 72 * (1 - Math.pow((x - 400) / 280, 2)); };
      for (k = 0; k <= 14; k++) xs.push(120 + k * 40);
      var top = xs.map(function (x) { return [x, f(yT(x))]; });
      var poly = function (dy) { return 'M' + top.map(function (p) { return p[0] + ' ' + f(p[1] - dy); }).join('L'); };
      var ln = poly(0) + 'M120 210H680' + poly(8) + poly(14) + 'M60 190h60v176h-60zM680 190h60v176h-60z';
      var th = '', hx = '', y, x;
      xs.forEach(function (xx) { th += 'M' + xx + ' ' + f(yT(xx)) + 'V210'; });
      for (k = 0; k < 14; k++) {
        if (k % 2 === 0) th += 'M' + xs[k] + ' ' + f(yT(xs[k])) + 'L' + xs[k + 1] + ' 210';
        else th += 'M' + xs[k] + ' 210L' + xs[k + 1] + ' ' + f(yT(xs[k + 1]));
      }
      for (y = 200; y < 360; y += 14) hx += 'M60 ' + (y + 10) + 'L120 ' + y + 'M680 ' + (y + 10) + 'L740 ' + y;
      for (x = 160; x <= 640; x += 80) th += 'M' + x + ' 58V' + f(yT(x) - 24) + 'm-4 -7l4 7l4 -7';
      th += 'M120 34H680M120 26V42M680 26V42M115 39l10 -10M675 39l10 -10';
      return {
        vb: [800, 460], cloud: [336, 70, 128, 106],
        svg: '<path class="th" d="' + th + '"/><path class="hx" d="' + hx + '"/><path class="ln" d="' + ln + '"/>' +
          '<path class="pv" d="' + poly(11) + '"/><path class="da" d="M120 58H680"/>',
        labels: [{ t: '11 000 mm span', x: 400, y: 34, c: 1 }, { t: 'Section A-A 1:50', x: 60, y: 160 }, { t: 'Person-load 72 h', x: 520, y: 96 }]
      };
    },

    /* Sheet 05: library fins in plan, with a connection detail */
    library: function () {
      var ln = 'M40 70H760M40 82H760M40 214H760M40 219H760', th = '', hx = '', fins = [], i, x;
      for (x = 44; x < 760; x += 16) hx += 'M' + (x + 10) + ' 70L' + x + ' 82';
      for (i = 0; i < 13; i++) fins.push(80 + i * 54);
      fins.forEach(function (fx) {
        ln += 'M' + (fx - 3) + ' 82V202H' + (fx + 3) + 'V82';
        th += 'M' + (fx - 8) + ' 204h16v8h-16zM' + (fx - 3) + ' 206l6 4M' + (fx + 3) + ' 206l-6 4M' + fx + ' 240V252';
      });
      th += 'M' + fins[0] + ' 246H' + fins[12];
      [200, 340].forEach(function (fx) {
        ln += 'M' + fx + ' 296V398H' + (fx + 24) + 'V296';
        th += 'M' + (fx - 4) + ' 390h32v8h-32zM' + (fx + 5) + ' 402l14 6M' + (fx + 19) + ' 402l-14 6';
      });
      ln += 'M120 398H420V412H120Z';
      th += 'M200 284H224M200 278V290M224 278V290M620 276L676 332M676 276L620 332';
      ln += 'M620 276h56v56h-56z';
      th += 'M632 288h32v32h-32z';
      return {
        vb: [800, 460], cloud: [176, 368, 72, 60],
        svg: '<path class="th" d="' + th + '"/><path class="hx" d="' + hx + '"/><path class="ln" d="' + ln + '"/><path class="da" d="M212 296V398M352 296V398"/>',
        labels: [{ t: 'Fin plan 1:50', x: 40, y: 50 }, { t: 'Fin connection 1:2', x: 60, y: 272 }, { t: 'Stack 1:1', x: 620, y: 264 }]
      };
    },

    /* Sheet 06: atrium end elevation with a broken pane */
    atrium: function () {
      var cx = 400, ap = 60, ey = 260, by = 360, hw = 290, i, j;
      var roofY = function (x) { return ap + (Math.abs(x - cx) / hw) * (ey - ap); };
      var ln = 'M' + (cx - hw) + ' ' + by + 'V' + ey + 'L' + cx + ' ' + ap + 'L' + (cx + hw) + ' ' + ey + 'V' + by + 'Z', th = '';
      for (i = -6; i <= 6; i++) { var x = cx + i * 48; th += 'M' + x + ' ' + f(roofY(x)) + 'V' + by; }
      for (j = 1; j <= 5; j++) {
        var y = by - 50 * j, w = y >= ey ? hw : (y - ap) / (ey - ap) * hw;
        th += 'M' + f(cx - w) + ' ' + y + 'H' + f(cx + w);
      }
      th += 'M' + (cx - hw - 12) + ' ' + by + 'H' + (cx + hw + 12);
      ln += 'M448 260h48v50h-48z';
      var cr = 'M472 285L462 272L455 266M472 285L486 270L492 264M486 270L482 262M472 285L490 292L496 296M472 285L476 300L474 310M472 285L458 296L448 300M472 285L468 270L470 260';
      ln += 'M650 60H690V160H650Z';
      th += 'M650 44H690M650 38V50M690 38V50M646 60H636M646 160H636M641 60V160';
      var flaw = 'M690 100L681 110L690 120';
      return {
        vb: [800, 460], cloud: [436, 248, 72, 74],
        svg: '<path class="th" d="' + th + '"/><path class="ln" d="' + ln + '"/><path class="cr" d="' + cr + '"/>' +
          '<path class="ln" d="' + flaw + '"/><path class="da" d="M496 280C560 240 600 160 632 118"/>',
        labels: [{ t: 'End elevation 1:100', x: 90, y: 40 }, { t: 'Edge flaw 5:1', x: 632, y: 180 }, { t: 'Pane cracked, year 2', x: 330, y: 330 }]
      };
    },

    /* Sheet 02 specimen: three glass edges to scale */
    specimen: function () {
      var ln = 'M0 300L560 262', th = '', dc = '', pv = '', labels = [];
      var specs = [{ cx: 100, t: 18, lam: 0, name: 'Clear 6' }, { cx: 280, t: 24, lam: 0, name: 'Low-iron 8' }, { cx: 460, t: 41, lam: 1, name: 'Laminated 6+6' }];
      specs.forEach(function (s) {
        var a = s.cx - s.t / 2, b = s.cx + s.t / 2, y;
        if (s.lam) {
          ln += 'M' + a + ' 40h18v190h-18zM' + (b - 18) + ' 40h18v190h-18z';
          pv += 'M' + s.cx + ' 40V230';
        } else ln += 'M' + a + ' 40h' + s.t + 'v190h-' + s.t + 'z';
        ln += 'M' + (s.cx - 36) + ' 236V264H' + (s.cx + 36) + 'V236';
        th += 'M' + (a - 8) + ' 230h6v8h-6zM' + (b + 2) + ' 230h6v8h-6z';
        th += 'M' + a + ' 28H' + b + 'M' + a + ' 22V34M' + b + ' 22V34';
        for (y = 60; y < 230; y += 24) th += 'M' + (s.cx - s.t / 2 - 14) + ' ' + y + 'h-10';
        dc += 'M' + s.cx + ' 14V290';
        labels.push({ t: s.name, x: s.cx, y: 316, c: 1 });
      });
      ln += 'M20 40V230M540 40V230';
      return {
        vb: [560, 340], cloud: null,
        svg: '<path class="th" d="' + th + '"/><path class="dc" d="' + dc + '"/><path class="ln" d="' + ln + '"/><path class="pv" d="' + pv + '"/>',
        labels: labels
      };
    }
  };

  /* Lay a sheet's drawing, labels and revision cloud out for the current breakpoint */
  var mqSmall = matchMedia('(max-width: 640px)');
  function layoutSheet(sheet) {
    var kind = sheet.dataset.sheet;
    if (!DRAW[kind]) return;
    var d = DRAW[kind](), w = d.vb[0], h = d.vb[1];
    var hm = mqSmall.matches ? Math.round(w * (kind === 'specimen' ? 0.78 : 0.75)) : h;
    var vy = -(hm - h) / 2;
    sheet.style.setProperty('--ar', w + ' / ' + hm);
    var vb = '0 ' + vy + ' ' + w + ' ' + hm;
    $('.sheet__art', sheet).innerHTML = '<svg class="ink" viewBox="' + vb + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' + d.svg + '</svg>';
    var marks = '';
    if (d.cloud) marks += '<svg viewBox="' + vb + '" preserveAspectRatio="xMidYMid meet" focusable="false"><path class="cloud" d="' + cloudPath.apply(null, d.cloud) + '"/></svg>';
    d.labels.forEach(function (l) {
      marks += '<span class="sheet__label' + (l.c ? ' sheet__label--c' : '') + '" style="left:' + f(l.x / w * 100) + '%;top:' + f((l.y - vy) / hm * 100) + '%">' + l.t + '</span>';
    });
    $('.sheet__marks', sheet).innerHTML = marks;
  }

  /* ------------------------------------------------------------------ */
  /* The pane                                                             */
  /* ------------------------------------------------------------------ */
  var SPECS = {
    clear: { name: 'Clear', full: 'Clear 6 mm soda-lime', n: '1.52', scale: 10, ghost: 0, fringe: 0.12 },
    lowiron: { name: 'Low-iron', full: 'Low-iron 8 mm extra-clear', n: '1.51', scale: 7, ghost: 0, fringe: 0.06 },
    laminated: { name: 'Laminated', full: 'Laminated 6+6 / 1.52 PVB', n: '1.52', scale: 13, ghost: 0.35, fringe: 0.14 }
  };
  var BEND_GAIN = 1.8;                       /* displacement scale is spec.scale x gain, so the kink reads */
  var MARGIN = { l: 32, t: 32, r: 8, b: 8 };  /* drafting margin keeps the dimension lines on the sheet */

  var sheets = $$('.sheet[data-sheet]');
  var pane = $('#pane');
  if (!pane || !sheets.length) return;
  var lens = $('.pane__lens', pane);
  var dims = $('.pane__dims', pane);
  var hint = $('.hint', pane);
  var host = $('#filter-host');
  var live = $('#live');
  var out = {
    x: $$('[data-r="x"]'), y: $$('[data-r="y"]'), spec: $('[data-r="spec"]'), n: $('[data-r="n"]'),
    pxX: $('[data-xy="x"]', pane), pxY: $('[data-xy="y"]', pane), pxSpec: $('[data-xy="spec"]', pane)
  };

  var noBend = !(window.CSS && CSS.supports && CSS.supports('filter', 'url(#a)')) || matchMedia('(prefers-reduced-transparency: reduce)').matches;
  if (noBend) root.classList.add('no-bend');

  var state = { sheet: pane.closest('.sheet'), x: 0, y: 0, pw: 0, ph: 0, spec: 'clear', placed: false, clone: null, ghost: null, drag: null, last: {} };
  var raf = 0, seq = 0;

  function paneSize() { return mqSmall.matches ? [150, 120] : [240, 180]; }
  function sheetSize(s) { return { w: s.clientWidth, h: s.clientHeight }; }
  function clampXY(x, y) {
    var s = sheetSize(state.sheet);
    var maxX = Math.max(MARGIN.l, s.w - state.pw - MARGIN.r), maxY = Math.max(MARGIN.t, s.h - state.ph - MARGIN.b);
    return [Math.round(Math.min(Math.max(x, MARGIN.l), maxX)), Math.round(Math.min(Math.max(y, MARGIN.t), maxY))];
  }

  /* Displacement map: one quadrant of a bevelled rectangle, mirrored. Regenerated only on size or spec change. */
  function buildMap(w, h) {
    var c = doc.createElement('canvas');
    c.width = w; c.height = h;
    var ctx = c.getContext('2d'), img = ctx.createImageData(w, h), data = img.data;
    var band = 24, k = 0.22, hw = Math.ceil(w / 2), hh = Math.ceil(h / 2), x, y;
    function put(px, py, sx, sy, r, g) {
      var o = (py * w + px) * 4;
      data[o] = 128 + sx * r; data[o + 1] = 128 + sy * g; data[o + 2] = 128; data[o + 3] = 255;
    }
    for (y = 0; y < hh; y++) {
      for (x = 0; x < hw; x++) {
        var dx = x + 0.5, dy = y + 0.5;
        var wx = Math.exp(-k * dx), wy = Math.exp(-k * dy);
        var d = Math.max(0, -Math.log(wx + wy) / k);
        var m = 0;
        if (d < band) {
          var t = 1 - d / band;
          m = Math.min(1, 0.8 * t * t + 0.4 * Math.exp(-(d * d) / 6));
        }
        var len = Math.hypot(wx, wy) || 1;
        var r = 127 * m * wx / len, g = 127 * m * wy / len;
        put(x, y, 1, 1, r, g);
        put(w - 1 - x, y, -1, 1, r, g);
        put(x, h - 1 - y, 1, -1, r, g);
        put(w - 1 - x, h - 1 - y, -1, -1, r, g);
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  }

  /* Fresh filter id on every map or spec change (Safari caches by id) */
  function applyFilter() {
    if (noBend) { lens.style.filter = ''; return; }
    var sp = SPECS[state.spec], id = 'bend-' + state.spec + '-' + (++seq);
    var S = sp.scale * BEND_GAIN, url = buildMap(state.pw, state.ph);
    var chan = function (src, keep, res) {
      var m = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      m[{ r: 0, g: 6, b: 12 }[keep]] = 1;   /* keep one colour channel */
      m[18] = 1;                              /* alpha passes through */
      var vals = m.join(' ');
      return '<feColorMatrix in="' + src + '" type="matrix" values="' + vals + '" result="' + res + '"/>';
    };
    var disp = function (scale, res) {
      return '<feDisplacementMap in="SourceGraphic" in2="map" scale="' + f(scale) + '" xChannelSelector="R" yChannelSelector="G" result="' + res + '"/>';
    };
    var ghost = sp.ghost
      ? '<feOffset in="rgb" dx="3" dy="2" result="off"/><feComponentTransfer in="off" result="ghost"><feFuncA type="linear" slope="' + sp.ghost + '"/></feComponentTransfer>' +
        '<feMerge><feMergeNode in="rgb"/><feMergeNode in="ghost"/></feMerge>'
      : '';
    host.innerHTML = '<filter id="' + id + '" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">' +
      '<feImage href="' + url + '" xlink:href="' + url + '" preserveAspectRatio="none" result="map"/>' +
      disp(S * (1 + sp.fringe), 'dr') + chan('dr', 'r', 'r') +
      disp(S, 'dg') + chan('dg', 'g', 'g') +
      disp(S * (1 - sp.fringe), 'db') + chan('db', 'b', 'b') +
      '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen" result="rgb"/>' + ghost +
      '</filter>';
    lens.style.filter = 'url(#' + id + ')';
  }

  function mountClone() {
    lens.textContent = '';
    state.clone = state.ghost = null;
    var art = $(':scope > .sheet__art', state.sheet);
    if (!art) return;
    var make = function (cls) {
      var c = art.cloneNode(true);
      c.classList.add(cls);
      c.setAttribute('aria-hidden', 'true');
      $$('[id]', c).forEach(function (n) { n.removeAttribute('id'); });
      lens.appendChild(c);
      return c;
    };
    state.clone = make('is-clone');
    if (noBend) state.ghost = make('is-ghost');
  }

  function buildDims() {
    var w = state.pw, h = state.ph, o = 26;
    dims.setAttribute('width', w + o);
    dims.setAttribute('height', h + o);
    var line = 'M' + o + ' 11H' + (o + w) + 'M11 ' + o + 'V' + (o + h);
    var ticks = 'M' + o + ' 5V17M' + (o + w) + ' 5V17M5 ' + o + 'H17M5 ' + (o + h) + 'H17' +
      'M' + (o - 4) + ' 15l8 -8M' + (o + w - 4) + ' 15l8 -8M7 ' + (o + 4) + 'l8 -8M7 ' + (o + h + 4) + 'l8 -8';
    dims.innerHTML = '<path class="dim-mark" d="' + line + '"/><path class="dim-ink" d="' + line + ticks + '"/>';
  }

  function pad3(n) { n = Math.max(0, n); return (n < 10 ? '00' : n < 100 ? '0' : '') + n; }
  function setText(el, v, key) { if (state.last[key] !== v) { state.last[key] = v; el.textContent = v; } }

  function render() {
    raf = 0;
    var x = state.x, y = state.y;
    pane.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    if (state.clone) state.clone.style.transform = 'translate3d(' + (-x) + 'px,' + (-y) + 'px,0)';
    if (state.ghost) state.ghost.style.transform = 'translate3d(' + (-x + 3) + 'px,' + (-y + 2) + 'px,0)';
    var k = 240 / state.pw, px = pad3(Math.round(x * k)), py = pad3(Math.round(y * k));
    out.x.forEach(function (e, i) { setText(e, px, 'x' + i); });
    out.y.forEach(function (e, i) { setText(e, py, 'y' + i); });
    setText(out.pxX, px, 'pxx');
    setText(out.pxY, py, 'pxy');
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(render); }

  function refresh() {
    var s = state.sheet, sz = sheetSize(s), ps = paneSize(), changed = false;
    s.style.setProperty('--sw', sz.w + 'px');
    s.style.setProperty('--sh', sz.h + 'px');
    if (ps[0] !== state.pw || ps[1] !== state.ph) {
      state.pw = ps[0]; state.ph = ps[1]; changed = true;
      pane.style.setProperty('--pw', state.pw + 'px');
      pane.style.setProperty('--ph', state.ph + 'px');
      buildDims();
      $('.dimchip--w', pane).textContent = '240';
      $('.dimchip--h', pane).textContent = '180';
    }
    if (!state.placed && sz.w > 0) {
      state.placed = true;
      state.x = Math.round(sz.w * 0.4); state.y = Math.round(sz.h * 0.12);
    }
    var c = clampXY(state.x, state.y);
    state.x = c[0]; state.y = c[1];
    if (changed) applyFilter();
    schedule();
  }

  function setSpec(key, announce) {
    if (!SPECS[key]) return;
    state.spec = key;
    var sp = SPECS[key];
    pane.dataset.spec = key;
    $$('input[name="spec"]').forEach(function (i) { i.checked = i.value === key; });
    $$('[data-spec-row]').forEach(function (r) {
      var on = r.dataset.specRow === key;
      r.classList.toggle('is-active', on);
      $('button', r).setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    out.spec.textContent = sp.full;
    out.n.textContent = sp.n;
    out.pxSpec.textContent = sp.name;
    applyFilter();
    if (announce && live) live.textContent = 'Pane spec: ' + sp.full + '.';
  }

  function placeOn(sheet, cx, cy, announce) {
    if (!sheet || sheet === state.sheet && cx == null) { if (announce && live) live.textContent = 'The pane is already on this sheet.'; return; }
    var oldSheet = state.sheet, rect;
    state.sheet = sheet;
    sheet.appendChild(pane);
    resizeObs.disconnect();
    resizeObs.observe(sheet);
    rect = sheet.getBoundingClientRect();
    var s = sheetSize(sheet);
    if (cx != null) { state.x = cx - rect.left - state.pw / 2; state.y = cy - rect.top - state.ph / 2; }
    else { state.x = (s.w - state.pw) / 2; state.y = (s.h - state.ph) / 2; }
    sheet.style.setProperty('--sw', s.w + 'px');
    sheet.style.setProperty('--sh', s.h + 'px');
    var c = clampXY(state.x, state.y);
    state.x = c[0]; state.y = c[1];
    mountClone();
    schedule();
    if (announce && live) live.textContent = 'Pane placed on ' + (sheet.getAttribute('aria-label') || 'the sheet') + '.';
    return oldSheet;
  }

  function moveBy(dx, dy) {
    var c = clampXY(state.x + dx, state.y + dy);
    state.x = c[0]; state.y = c[1];
    dismissHint();
    schedule();
  }
  function dismissHint() { if (hint && !hint.classList.contains('is-gone')) hint.classList.add('is-gone'); }

  /* Pointer dragging: transform only, the filter is not rebuilt while moving */
  pane.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    state.drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: state.x, oy: state.y };
    try { pane.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    pane.classList.add('is-dragging');
    dismissHint();
    pane.focus({ preventScroll: true });
    e.preventDefault();
  });
  pane.addEventListener('pointermove', function (e) {
    var d = state.drag;
    if (!d || d.id !== e.pointerId) return;
    var c = clampXY(d.ox + e.clientX - d.sx, d.oy + e.clientY - d.sy);
    state.x = c[0]; state.y = c[1];
    schedule();
  });
  function endDrag(e) {
    var d = state.drag;
    if (!d || d.id !== e.pointerId) return;
    state.drag = null;
    pane.classList.remove('is-dragging');
    if (e.type === 'pointerup') {
      var target = sheets.filter(function (s) {
        if (s === state.sheet) return false;
        var r = s.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      })[0];
      if (target) placeOn(target, e.clientX, e.clientY, true);
    }
  }
  pane.addEventListener('pointerup', endDrag);
  pane.addEventListener('pointercancel', endDrag);

  /* Keyboard */
  pane.addEventListener('keydown', function (e) {
    var step = e.shiftKey ? 40 : 8, dx = 0, dy = 0;
    switch (e.key) {
      case 'ArrowLeft': dx = -step; break;
      case 'ArrowRight': dx = step; break;
      case 'ArrowUp': dy = -step; break;
      case 'ArrowDown': dy = step; break;
      case '1': setSpec('clear', true); dismissHint(); return;
      case '2': setSpec('lowiron', true); dismissHint(); return;
      case '3': setSpec('laminated', true); dismissHint(); return;
      default: return;
    }
    e.preventDefault();
    moveBy(dx, dy);
  });

  /* Nudge buttons for touch and pointer users */
  $$('[data-nudge]').forEach(function (b) {
    b.addEventListener('click', function () {
      var m = { left: [-16, 0], right: [16, 0], up: [0, -16], down: [0, 16] }[b.dataset.nudge];
      moveBy(m[0], m[1]);
    });
  });

  /* Spec controls: the radio group and the table drive the same state */
  $$('input[name="spec"]').forEach(function (i) {
    i.addEventListener('change', function () { if (i.checked) setSpec(i.value, true); });
  });
  var visible = new Set();
  if ('IntersectionObserver' in window) {
    var vis = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) visible.add(en.target); else visible.delete(en.target); });
    }, { threshold: 0.25 });
    sheets.forEach(function (s) { vis.observe(s); });
  }
  $$('[data-spec-row]').forEach(function (row) {
    row.addEventListener('click', function () {
      setSpec(row.dataset.specRow, true);
      if (visible.size && !visible.has(state.sheet)) placeOn($('[data-sheet="specimen"]'), null, null, true);
    });
  });
  $$('[data-place]').forEach(function (b) {
    b.addEventListener('click', function () { placeOn($('[data-sheet="' + b.dataset.place + '"]'), null, null, true); dismissHint(); });
  });

  /* Alignment: re-measure on resize of the active sheet and after fonts load */
  var resizeObs = new ResizeObserver(function () { refresh(); });

  function relayout() {
    sheets.forEach(layoutSheet);
    refresh();
    mountClone();
    schedule();
  }
  mqSmall.addEventListener('change', relayout);

  sheets.forEach(layoutSheet);
  refresh();
  setSpec('clear', false);
  mountClone();
  resizeObs.observe(state.sheet);
  render();
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { refresh(); });
  window.addEventListener('load', refresh);
})();
