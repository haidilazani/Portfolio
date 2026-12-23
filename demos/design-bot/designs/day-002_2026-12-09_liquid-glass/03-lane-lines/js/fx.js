/* Lane Lines: decorative water only.
   1. Bake a seamless caustic tile once; CSS drifts two copies with transforms.
   2. Gently step the ripple filter on three small hero tiles while visible.
   No filter is ever applied to the timetable, tabs, prices or copy. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* tileable cellular noise: bright net where two cells meet */
  function bake() {
    var S = 256, c = document.createElement('canvas');
    c.width = c.height = S;
    var ctx = c.getContext('2d');
    if (!ctx) return;
    var img = ctx.createImageData(S, S), d = img.data;
    function points(n, seed) {
      var r = rng(seed), p = [];
      for (var i = 0; i < n; i++) p.push([r() * S, r() * S]);
      return p;
    }
    var layers = [points(22, 7), points(40, 19)], weights = [1, 0.6];
    for (var y = 0; y < S; y++) {
      for (var x = 0; x < S; x++) {
        var val = 0;
        for (var l = 0; l < layers.length; l++) {
          var f1 = 1e9, f2 = 1e9, pts = layers[l];
          for (var i = 0; i < pts.length; i++) {
            var dx = Math.abs(x - pts[i][0]), dy = Math.abs(y - pts[i][1]);
            if (dx > S / 2) dx = S - dx;
            if (dy > S / 2) dy = S - dy;
            var dd = dx * dx + dy * dy;
            if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd;
          }
          var edge = Math.sqrt(f2) - Math.sqrt(f1);
          var k = 1 - Math.min(edge / 5, 1);
          val += k * k * weights[l];
        }
        var a = Math.min(val, 1);
        var o = (y * S + x) * 4;
        d[o] = 255; d[o + 1] = 255; d[o + 2] = 255; d[o + 3] = Math.round(a * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    function apply(url) { root.style.setProperty('--caustic', 'url(' + url + ')'); }
    if (c.toBlob && window.URL && URL.createObjectURL) {
      c.toBlob(function (b) { if (b) apply(URL.createObjectURL(b)); else apply(c.toDataURL('image/png')); });
    } else apply(c.toDataURL('image/png'));
  }
  var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 60); };
  idle(bake);

  /* pause drift offscreen */
  var zones = document.querySelectorAll('[data-live-zone]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('is-live', e.isIntersecting); });
    }, { rootMargin: '80px' });
    zones.forEach(function (z) { io.observe(z); });
  } else {
    zones.forEach(function (z) { z.classList.add('is-live'); });
  }

  /* ripple: modulate turbulence at ~10fps while the hero tiles are visible */
  var turb = document.getElementById('ripple-turb'), tiles = document.querySelector('.tiles');
  if (!turb || !tiles || !('IntersectionObserver' in window)) return;
  var visible = false, raf = 0, last = 0, t = 0;
  function loop(ts) {
    raf = 0;
    if (!visible || document.hidden || reduce.matches) return;
    if (ts - last >= 100) {
      last = ts; t += 0.1;
      turb.setAttribute('baseFrequency', (0.012 + 0.0025 * Math.sin(t * 0.8)).toFixed(5) + ' ' + (0.03 + 0.005 * Math.cos(t * 0.6)).toFixed(5));
    }
    raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && visible && !document.hidden && !reduce.matches) raf = requestAnimationFrame(loop); }
  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; kick(); }).observe(tiles);
  document.addEventListener('visibilitychange', kick);
  if (reduce.addEventListener) reduce.addEventListener('change', kick);
})();
