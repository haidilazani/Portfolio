/* Bleed and Fix: Ninefold Dyeworks
   Plain JavaScript. One animated mask at a time, nothing runs off screen. */
(function () {
  'use strict';

  var root = document.documentElement;
  var NS = 'http://www.w3.org/2000/svg';
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduced = function () { return mqReduce.matches; };

  var GROW = 1600, SETTLE = 3200, REST = 0.38;
  var EASE_GROW = 'cubic-bezier(.22,.61,.36,1)';
  var EASE_SETTLE = 'cubic-bezier(.45,.05,.25,1)';
  var STORE = 'ninefold.fixed';

  /* ---------- tiny helpers ---------- */
  function h(name, attrs, kids) {
    var e = document.createElementNS(NS, name);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (kids) kids.forEach(function (c) { e.appendChild(c); });
    return e;
  }
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ---------- the cloth: one inline SVG per strip ---------- */
  var uid = 0;

  function Layer(cloth, color, seed, index) {
    var k = cloth.id + '-' + index;
    this.cloth = cloth;
    this.anims = [];
    this.tideAnim = null;
    this.target = 0;

    var filt = h('filter', { id: 'wick-' + k, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB', x: -40, y: -40, width: 400, height: 300 }, [
      h('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.006 0.08', numOctaves: 3, seed: seed, result: 'fibre' }),
      h('feDisplacementMap', { 'in': 'SourceGraphic', in2: 'fibre', scale: 70, xChannelSelector: 'R', yChannelSelector: 'G', result: 'd1' }),
      h('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.7', numOctaves: 2, seed: seed, result: 'grain' }),
      h('feDisplacementMap', { 'in': 'd1', in2: 'grain', scale: 9, xChannelSelector: 'G', yChannelSelector: 'B', result: 'd2' }),
      h('feGaussianBlur', { 'in': 'd2', stdDeviation: 1.6 })
    ]);

    this.wash = h('ellipse', { 'class': 'wash', fill: '#fff', cx: 0, cy: 0, rx: 10, ry: 10 });
    this.wash.style.transform = 'scale(0.001)';
    var maskG = h('g', { 'class': 'wash-g', filter: 'url(#wick-' + k + ')' }, [this.wash]);
    this.mask = h('mask', { id: 'm-' + k, maskUnits: 'userSpaceOnUse', maskContentUnits: 'userSpaceOnUse', x: 0, y: 0, width: 100, height: 100 }, [maskG]);

    this.dye = h('rect', { 'class': 'dye', x: 0, y: 0, width: 100, height: 100, fill: color, mask: 'url(#m-' + k + ')' });
    this.tide = h('ellipse', { 'class': 'tide', fill: 'none', stroke: color, cx: 0, cy: 0, rx: 10, ry: 10 });
    this.tide.style.transform = 'scale(0.001)';
    this.tide.style.setProperty('--dye', color);
    var tideG = h('g', { mask: 'url(#m-' + k + ')' }, [
      h('g', { 'class': 'tide-g', filter: 'url(#wick-' + k + ')' }, [this.tide])
    ]);

    this.filt = filt;
    cloth.defs.appendChild(filt);
    cloth.defs.appendChild(this.mask);
    cloth.svg.appendChild(this.dye);
    cloth.svg.appendChild(tideG);
  }

  Layer.prototype.geometry = function (w, hgt) {
    var rx = 1.3 * w, ry = Math.max(0.55 * w, 1.3 * hgt);
    this.filt.setAttribute('x', -40); this.filt.setAttribute('y', -40);
    this.filt.setAttribute('width', w + 80); this.filt.setAttribute('height', hgt + 80);
    this.mask.setAttribute('width', w); this.mask.setAttribute('height', hgt);
    this.dye.setAttribute('width', w); this.dye.setAttribute('height', hgt);
    [this.wash, this.tide].forEach(function (e) { e.setAttribute('rx', rx); e.setAttribute('ry', ry); });
    if (!this.placed) this.center(w * 0.5, hgt * 0.5);
  };

  Layer.prototype.center = function (x, y) {
    this.placed = true;
    [this.wash, this.tide].forEach(function (e) { e.setAttribute('cx', x); e.setAttribute('cy', y); });
  };

  Layer.prototype.current = function () {
    try {
      var m = getComputedStyle(this.wash).transform;
      if (m && m !== 'none') {
        var v = /matrix\(([^)]+)\)/.exec(m);
        if (v) return parseFloat(v[1].split(',')[0]);
      }
    } catch (e) { /* fall through */ }
    return this.target;
  };

  Layer.prototype.setInline = function (s) {
    var t = 'scale(' + Math.max(s, 0.001) + ')';
    this.wash.style.transform = t;
    this.tide.style.transform = t;
  };

  Layer.prototype.cancel = function () {
    this.anims.forEach(function (a) { a.cancel(); });
    this.anims = [];
  };

  Layer.prototype.to = function (target, dur, ease) {
    var self = this;
    var from = this.current();
    this.setInline(from);
    this.cancel();
    this.target = target;

    if (reduced() || !dur || Math.abs(from - target) < 0.002) {
      this.setInline(target);
      if (reduced() && Math.abs(from - target) > 0.01 && this.dye.animate) {
        this.dye.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'linear' });
      }
      return;
    }

    var kf = [{ transform: 'scale(' + Math.max(from, 0.001) + ')' }, { transform: 'scale(' + Math.max(target, 0.001) + ')' }];
    var opts = { duration: dur, easing: ease || EASE_GROW, fill: 'forwards' };
    this.anims = [this.wash, this.tide].map(function (e) {
      var a = e.animate(kf, opts);
      a.onfinish = function () { e.style.transform = 'scale(' + Math.max(target, 0.001) + ')'; a.cancel(); };
      return a;
    });

    /* the tidemark pools at the edge, then settles */
    if (from < 0.06 && target > from) {
      if (this.tideAnim) this.tideAnim.cancel();
      var ta = this.tide.animate([{ opacity: 0.5 }, { opacity: 0.12 }], { duration: 2400, easing: EASE_SETTLE, fill: 'forwards' });
      ta.onfinish = function () { self.tide.style.opacity = '0.12'; ta.cancel(); };
      this.tideAnim = ta;
    }
  };

  function Cloth(host, colors, seedBase) {
    var self = this;
    this.id = ++uid;
    this.host = host;
    this.w = 0; this.h = 0;
    this.svg = h('svg', { 'class': 'cloth', 'aria-hidden': 'true', focusable: 'false' });
    this.defs = h('defs');
    this.svg.appendChild(this.defs);
    this.layers = colors.map(function (c, i) { return new Layer(self, c, seedBase + i * 7, i); });
    host.appendChild(this.svg);

    var apply = function (w, hh) {
      if (!w || !hh) return;
      self.w = w; self.h = hh;
      self.svg.setAttribute('viewBox', '0 0 ' + w + ' ' + hh);
      self.layers.forEach(function (L) { L.geometry(w, hh); });
    };
    apply(host.clientWidth, host.clientHeight);
    if ('ResizeObserver' in window) {
      new ResizeObserver(function (es) {
        var r = es[0].contentRect;
        apply(Math.round(r.width), Math.round(r.height));
      }).observe(host);
    }
  }

  /* ---------- state ---------- */
  var fixedSet = {};
  function loadFixed() {
    try {
      var raw = sessionStorage.getItem(STORE);
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  }
  function saveFixed() {
    try {
      var ids = Object.keys(fixedSet).filter(function (k) { return fixedSet[k]; }).map(Number);
      sessionStorage.setItem(STORE, JSON.stringify(ids));
    } catch (e) { /* private mode: the visit still works */ }
  }
  function countFixed() {
    return Object.keys(fixedSet).filter(function (k) { return fixedSet[k]; }).length;
  }

  /* ---------- baths ---------- */
  var baths = [];

  function initBath(article) {
    var id = Number(article.dataset.bath);
    var host = $('.strip', article);
    var btn = $('.fix', article);
    var cloth = new Cloth($('.strip__cloth', host), [article.dataset.dye], id * 11);
    var layer = cloth.layers[0];
    var s = { id: id, fixed: false, hover: false, focus: false, armed: false, ptype: 'mouse' };

    function cover(high) { host.dataset.cover = high ? 'high' : 'low'; }

    function local(e) {
      var r = host.getBoundingClientRect();
      return { x: Math.max(0, Math.min(r.width, e.clientX - r.left)), y: Math.max(0, Math.min(r.height, e.clientY - r.top)) };
    }

    function bleed(x, y) {
      if (s.fixed) return;
      if (layer.current() < 0.06) layer.center(x, y);
      cover(true);
      layer.to(1, GROW, EASE_GROW);
    }

    function settle() {
      if (s.fixed || s.hover || s.focus) return;
      var cur = layer.current();
      if (cur <= REST) { layer.to(cur, 0); cover(false); return; }
      cover(false);
      layer.to(REST, SETTLE, EASE_SETTLE);
    }

    function setFixed(v, instant) {
      s.fixed = v;
      host.dataset.fixed = String(v);
      article.dataset.fixed = String(v);
      host.setAttribute('aria-pressed', String(v));
      btn.setAttribute('aria-pressed', String(v));
      btn.textContent = v ? 'Rinse' : 'Fix this bath';
      fixedSet[id] = v;
      if (v) {
        if (layer.current() < 0.06) layer.center(cloth.w * 0.5, cloth.h * 0.5);
        cover(true);
        layer.to(1, instant ? 0 : GROW, EASE_GROW);
      } else {
        cover(false);
        layer.to(REST, instant ? 0 : SETTLE, EASE_SETTLE);
      }
      saveFixed();
      document.dispatchEvent(new CustomEvent('bath:change'));
    }

    function toggle() { setFixed(!s.fixed); }

    host.addEventListener('pointerenter', function (e) {
      s.ptype = e.pointerType;
      if (e.pointerType === 'touch') return;
      s.hover = true;
      var p = local(e);
      bleed(p.x, p.y);
    });
    host.addEventListener('pointerdown', function (e) {
      s.ptype = e.pointerType;
      s.armed = s.fixed || layer.current() > 0.5;
      if (e.pointerType === 'touch') {
        s.hover = true;
        var p = local(e);
        bleed(p.x, p.y);
      }
    });
    var leave = function () { s.hover = false; settle(); };
    host.addEventListener('pointerleave', leave);
    host.addEventListener('pointercancel', leave);
    host.addEventListener('click', function () {
      /* on touch, the first tap bleeds, the second fixes */
      if (s.ptype === 'touch' && !s.armed) return;
      toggle();
    });
    host.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        s.ptype = 'key';
        toggle();
      }
    });
    host.addEventListener('focus', function () {
      s.focus = true;
      if (host.matches(':focus-visible')) bleed(cloth.w * 0.5, cloth.h * 0.5);
    });
    host.addEventListener('blur', function () { s.focus = false; settle(); });
    btn.addEventListener('click', toggle);

    s.setFixed = setFixed;
    baths.push(s);
  }

  /* ---------- hero strip ---------- */
  function initHero() {
    var host = $('[data-hero]');
    if (!host) return;
    var HERO_REST = 0.45;
    var cloth = new Cloth($('.strip__cloth', host), [host.dataset.dye], 5);
    var layer = cloth.layers[0];
    var touched = false;
    var hover = false;

    function local(e) {
      var r = host.getBoundingClientRect();
      return { x: Math.max(0, Math.min(r.width, e.clientX - r.left)), y: Math.max(0, Math.min(r.height, e.clientY - r.top)) };
    }
    function grab(e) {
      touched = true; hover = true;
      var p = local(e);
      if (layer.current() < 0.06) layer.center(p.x, p.y);
      layer.to(1, GROW, EASE_GROW);
    }
    function drop() {
      hover = false;
      var cur = layer.current();
      if (cur <= HERO_REST) layer.to(cur, 0);
      else layer.to(HERO_REST, SETTLE, EASE_SETTLE);
    }
    host.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') grab(e); });
    host.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') grab(e); });
    host.addEventListener('pointerleave', drop);
    host.addEventListener('pointercancel', drop);

    /* the wash that teaches the gesture */
    if (reduced()) {
      layer.setInline(HERO_REST); layer.target = HERO_REST;
      return;
    }
    setTimeout(function () {
      if (touched) return;
      layer.to(HERO_REST, 4200, EASE_GROW);
      sampleFrames();
    }, 900);
  }

  /* if the wash janks, drop the displacement and keep only a soft blur */
  function sampleFrames() {
    if (reduced() || document.hidden) return;
    var n = 0, last = performance.now(), sum = 0;
    function tick(t) {
      if (n > 0) sum += t - last;
      last = t; n++;
      if (n < 21) { requestAnimationFrame(tick); return; }
      if (!document.hidden && sum / 20 > 24) root.setAttribute('data-lite', 'true');
    }
    requestAnimationFrame(tick);
  }

  /* ---------- overdye ---------- */
  function initOverdye() {
    var minis = {};
    $$('[data-mini]').forEach(function (host) {
      var kind = host.dataset.mini;
      var colors = kind === 'green' ? ['#6C9AB5', '#C9A23F'] : [host.dataset.dye];
      var cloth = new Cloth($('.strip__cloth', host), colors, kind === 'green' ? 31 : (kind === 'indigo' ? 17 : 23));
      minis[kind] = { host: host, cloth: cloth };
    });
    if (!minis.indigo) return;
    var timer = null;

    function sampleState(m, on, instant) {
      var L = m.cloth.layers[0];
      m.host.dataset.state = on ? 'dyed' : 'waiting';
      m.host.dataset.cover = on ? 'high' : 'low';
      if (L.current() < 0.06) L.center(m.cloth.w * 0.3, m.cloth.h * 0.5);
      L.to(on ? 1 : 0, instant ? 0 : (on ? GROW : 1400), on ? EASE_GROW : EASE_SETTLE);
    }

    function sync(instant) {
      var f3 = !!fixedSet[3], f2 = !!fixedSet[2];
      sampleState(minis.indigo, f3, instant);
      sampleState(minis.weld, f2, instant);
      var g = minis.green;
      var both = f3 && f2;
      clearTimeout(timer);
      g.host.dataset.state = both ? 'ready' : 'waiting';
      g.host.dataset.cover = both ? 'high' : 'low';
      var a = g.cloth.layers[0], b = g.cloth.layers[1];
      [a, b].forEach(function (L) { if (L.current() < 0.06) L.center(g.cloth.w * 0.3, g.cloth.h * 0.5); });
      if (both) {
        a.to(1, instant ? 0 : GROW, EASE_GROW);
        timer = setTimeout(function () { b.to(1, GROW, EASE_GROW); }, instant ? 0 : 900);
        if (instant) b.to(1, 0);
      } else {
        a.to(0, instant ? 0 : 1400, EASE_SETTLE);
        b.to(0, instant ? 0 : 1400, EASE_SETTLE);
      }
    }
    document.addEventListener('bath:change', function () { sync(false); });
    sync(true);
  }

  /* ---------- tally and sample book ---------- */
  var DYES = ['#A5473F', '#C9A23F', '#2F4262', '#5B4332', '#D58B45', '#B8A04C', '#7A5C47', '#6B4F67', '#3A3A3C'];

  function initSamples() {
    var cells = [];
    $$('[data-sw]').forEach(function (sw) {
      for (var i = 0; i < 9; i++) {
        var c = document.createElement('i');
        c.style.setProperty('--c', DYES[i]);
        sw.appendChild(c);
        cells.push({ el: c, id: i + 1 });
      }
    });
    var n = $('#tallyN'), sr = $('#tallySr');
    function update() {
      var count = countFixed();
      if (n) n.textContent = String(count);
      if (sr) sr.textContent = count + ' of 9 baths fixed';
      cells.forEach(function (c) { c.el.classList.toggle('is-dyed', !!fixedSet[c.id]); });
    }
    document.addEventListener('bath:change', update);
    update();
  }

  /* ---------- spine thread ---------- */
  function initSpine() {
    var spine = $('#spine');
    if (!spine) return;
    if (reduced() || !('IntersectionObserver' in window)) { spine.classList.add('is-drawn'); return; }
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { spine.classList.add('is-drawn'); io.disconnect(); }
    }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(spine);
  }

  /* ---------- index sheet ---------- */
  function initSheet() {
    var toggle = $('#navToggle'), sheet = $('#sheet');
    if (!toggle || !sheet) return;
    var label = $('.nav-toggle__t', toggle);
    var open = false;
    sheet.inert = true;

    function set(o, returnFocus) {
      open = o;
      sheet.classList.toggle('is-open', o);
      sheet.inert = !o;
      toggle.setAttribute('aria-expanded', String(o));
      label.textContent = o ? 'Close' : 'Index';
      root.classList.toggle('sheet-open', o);
      if (o) {
        var first = $('a', sheet);
        if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 60);
      } else if (returnFocus) {
        toggle.focus();
      }
    }
    toggle.addEventListener('click', function () { set(!open, true); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && open) { e.preventDefault(); set(false, true); }
    });
    $$('a', sheet).forEach(function (a) { a.addEventListener('click', function () { set(false, false); }); });
    sheet.addEventListener('focusout', function (e) {
      if (!open) return;
      var to = e.relatedTarget;
      if (to && !sheet.contains(to) && to !== toggle) set(false, false);
    });
  }

  /* ---------- shop buttons: honest, no checkout yet ---------- */
  function initOrders() {
    $$('[data-order]').forEach(function (b) {
      b.addEventListener('click', function () {
        window.location.href = 'mailto:hello@ninefold.example?subject=' + encodeURIComponent('Order for the next batch');
      });
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    $$('.bath').forEach(initBath);
    initHero();
    initOverdye();
    initSamples();
    initSpine();
    initSheet();
    initOrders();

    var saved = loadFixed();
    saved.forEach(function (id) {
      var b = baths.filter(function (x) { return x.id === id; })[0];
      if (b) b.setFixed(true, true);
    });
    if (!saved.length) document.dispatchEvent(new CustomEvent('bath:change'));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
