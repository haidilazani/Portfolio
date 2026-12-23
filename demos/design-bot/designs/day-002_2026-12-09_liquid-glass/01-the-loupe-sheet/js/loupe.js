/* The loupe. A round glass you drag over the sheet.
   Mechanism: a clone of .field sits inside a fixed circular lens and is scaled and
   offset so it lines up with the page beneath. The clone has .is-clone, which turns
   the hidden micro-engraving on. Only transforms change while moving.
   No JS means no lens, and the sheet still reads complete. */
(function () {
  'use strict';

  var field = document.getElementById('field');
  if (!field || !field.cloneNode || !window.requestAnimationFrame) return;

  var body = document.body;
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqCoarse = window.matchMedia('(pointer: coarse)');
  var live = document.getElementById('live');

  var Z_MIN = 1.6;
  var Z_MAX = 4;
  var SNAP_RADIUS = 140;

  var frames = Array.prototype.slice.call(field.querySelectorAll('.frame[data-frame]'));
  var toggles = Array.prototype.slice.call(document.querySelectorAll('[data-loupe-toggle]'));

  var state = { x: 0, y: 0, z: 2.2, on: true, snapped: null, hold: 0 };
  var R = 84;
  var size = 168;
  var tabW = 240;
  var tabH = 80;
  var raf = 0;
  var tweenRaf = 0;
  var dragging = false;
  var dragDX = 0;
  var dragDY = 0;
  var rebuildTimer = 0;
  var bulgeSize = 0;

  /* ---------- Build the lens ---------- */
  var lens = document.createElement('div');
  lens.className = 'lens';
  lens.hidden = true;
  lens.innerHTML =
    '<div class="lens-view" aria-hidden="true"><div class="lens-bulge"><div class="lens-inner"></div></div></div>' +
    '<div class="lens-rim" aria-hidden="true"></div>' +
    '<div class="lens-glint" aria-hidden="true"></div>' +
    '<span class="tick t" aria-hidden="true"></span><span class="tick b" aria-hidden="true"></span>' +
    '<span class="tick l" aria-hidden="true"></span><span class="tick r" aria-hidden="true"></span>' +
    '<button type="button" class="lens-grab" aria-label="Loupe. Drag to move it. Arrow keys move it, keys 1 to 5 snap to frames, plus and minus change the zoom."></button>' +
    '<div class="lens-tab" role="group" aria-label="Loupe readout and zoom">' +
      '<p class="readout"></p>' +
      '<div class="zoomrow">' +
        '<button type="button" data-zoom-out aria-label="Zoom out">-</button>' +
        '<input type="range" min="' + Z_MIN + '" max="' + Z_MAX + '" step="0.1" aria-label="Magnification">' +
        '<button type="button" data-zoom-in aria-label="Zoom in">+</button>' +
      '</div>' +
    '</div>';
  body.appendChild(lens);

  var bulgeBox = lens.querySelector('.lens-bulge');
  var inner = lens.querySelector('.lens-inner');
  var grab = lens.querySelector('.lens-grab');
  var tab = lens.querySelector('.lens-tab');
  var readout = lens.querySelector('.readout');
  var range = lens.querySelector('input[type="range"]');
  var btnIn = lens.querySelector('[data-zoom-in]');
  var btnOut = lens.querySelector('[data-zoom-out]');

  var clone = null;

  /* ---------- Helpers ---------- */
  function clamp(v, a, b) { return Math.min(Math.max(v, a), b); }

  function readSize() {
    var w = lens.offsetWidth;
    if (w > 0) { size = w; R = w / 2; }
  }

  function clampPos(x, y) {
    return [
      clamp(x, R, Math.max(R, window.innerWidth - R)),
      clamp(y, R, Math.max(R, window.innerHeight - R))
    ];
  }

  function centerOf(frame) {
    var el = frame.querySelector('.plate') || frame;
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function say(text) {
    if (live) live.textContent = text;
  }

  /* ---------- Clone of the sheet ---------- */
  function rebuildClone() {
    var c = field.cloneNode(true);
    c.removeAttribute('id');
    c.classList.add('is-clone');
    c.setAttribute('aria-hidden', 'true');
    c.setAttribute('inert', '');

    // Strip ids on HTML nodes. SVG ids stay, so filter and gradient references
    // keep resolving to the originals.
    var withId = c.querySelectorAll('[id]');
    for (var i = 0; i < withId.length; i++) {
      if (!(withId[i] instanceof SVGElement)) withId[i].removeAttribute('id');
    }
    var named = c.querySelectorAll('[name]');
    for (var j = 0; j < named.length; j++) named[j].removeAttribute('name');
    var focus = c.querySelectorAll('a, button, input, select, textarea, [tabindex]');
    for (var k = 0; k < focus.length; k++) focus[k].setAttribute('tabindex', '-1');

    var w = field.offsetWidth;
    inner.style.width = w + 'px';
    c.style.width = w + 'px';
    inner.textContent = '';
    inner.appendChild(c);
    clone = c;

    if (state.snapped) markFrame(state.snapped.getAttribute('data-frame'), true);
    schedule();
  }

  function scheduleRebuild() {
    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(rebuildClone, 200);
  }

  /* ---------- Static barrel bend (enhancement) ---------- */
  function isSafari() {
    var ua = navigator.userAgent;
    return /safari/i.test(ua) && !/chrome|chromium|android|crios|fxios/i.test(ua);
  }

  function setupBulge() {
    if (mqReduce.matches || mqCoarse.matches || isSafari()) {
      bulgeBox.style.filter = '';
      lens.classList.remove('has-bulge');
      return;
    }
    if (bulgeSize === size) return;
    try {
      var cv = document.createElement('canvas');
      cv.width = size;
      cv.height = size;
      var ctx = cv.getContext('2d');
      var img = ctx.createImageData(size, size);
      var d = img.data;
      var half = size / 2;
      for (var y = 0; y < size; y++) {
        for (var x = 0; x < size; x++) {
          var dx = (x + 0.5 - half) / half;
          var dy = (y + 0.5 - half) / half;
          var r = Math.sqrt(dx * dx + dy * dy);
          var rr = 0.5;
          var gg = 0.5;
          if (r > 0 && r < 1) {
            var g = 6.75 * r * r * (1 - r);
            rr = 0.5 - 0.5 * g * (dx / r);
            gg = 0.5 - 0.5 * g * (dy / r);
          }
          var o = (y * size + x) * 4;
          d[o] = Math.round(rr * 255);
          d[o + 1] = Math.round(gg * 255);
          d[o + 2] = 128;
          d[o + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      var url = cv.toDataURL('image/png');
      var id = 'bulge-' + size;
      if (!document.getElementById(id)) {
        var holder = document.createElement('div');
        holder.innerHTML =
          '<svg class="defs" width="0" height="0" aria-hidden="true" focusable="false">' +
          '<filter id="' + id + '" filterUnits="userSpaceOnUse" x="0" y="0" width="' + size + '" height="' + size + '" color-interpolation-filters="sRGB">' +
          '<feImage href="' + url + '" xlink:href="' + url + '" x="0" y="0" width="' + size + '" height="' + size + '" preserveAspectRatio="none" result="map"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="map" scale="12" xChannelSelector="R" yChannelSelector="G"/>' +
          '</filter></svg>';
        body.appendChild(holder.firstChild);
      }
      bulgeBox.style.filter = 'url(#' + id + ')';
      lens.classList.add('has-bulge');
      bulgeSize = size;
    } catch (err) {
      bulgeBox.style.filter = '';
      lens.classList.remove('has-bulge');
    }
  }

  /* ---------- Render: one transform write per frame ---------- */
  function positionTab() {
    var left = state.x - tabW / 2;
    var min = 8;
    var max = window.innerWidth - tabW - 8;
    var l = clamp(left, min, Math.max(min, max));
    tab.style.setProperty('--tab-shift', (l - left) + 'px');
    var fitsBelow = state.y + R + 14 + tabH + 8 <= window.innerHeight;
    lens.classList.toggle('tab-up', !fitsBelow);
  }

  function checkUnsnap() {
    if (!state.snapped || dragging) return;
    if (performance.now() < state.hold) return;
    var c = centerOf(state.snapped);
    if (Math.hypot(c.x - state.x, c.y - state.y) > SNAP_RADIUS + 20) setSnapped(null);
  }

  function render() {
    raf = 0;
    if (!state.on) return;
    lens.style.transform = 'translate3d(' + (state.x - R) + 'px,' + (state.y - R) + 'px,0)';
    var fr = field.getBoundingClientRect();
    var tx = R - (state.x - fr.left) * state.z;
    var ty = R - (state.y - fr.top) * state.z;
    inner.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) scale(' + state.z + ')';
    positionTab();
    checkUnsnap();
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(render);
  }

  /* ---------- Readout, zoom, snap state ---------- */
  function measureTab() {
    tabW = tab.offsetWidth || tabW;
    tabH = tab.offsetHeight || tabH;
  }

  function readoutText() {
    if (state.snapped) {
      return 'Frame ' + state.snapped.getAttribute('data-frame') + ' · ' + state.snapped.getAttribute('data-readout');
    }
    return 'Loupe ' + state.z.toFixed(1) + '×. Drag to read';
  }

  function updateReadout() {
    readout.textContent = readoutText();
    range.value = String(state.z);
    range.setAttribute('aria-valuetext', state.z.toFixed(1) + ' times');
    measureTab();
  }

  function markFrame(id, on) {
    var sel = '[data-frame="' + id + '"]';
    var a = field.querySelector(sel);
    if (a) a.classList.toggle('is-snapped', on);
    if (clone) {
      var b = clone.querySelector(sel);
      if (b) b.classList.toggle('is-snapped', on);
    }
  }

  function setSnapped(frame, silent) {
    if (state.snapped === frame) { updateReadout(); return; }
    if (state.snapped) markFrame(state.snapped.getAttribute('data-frame'), false);
    state.snapped = frame;
    if (frame) {
      markFrame(frame.getAttribute('data-frame'), true);
      if (!silent) {
        say('Loupe snapped to frame ' + frame.getAttribute('data-frame') + ', ' + frame.getAttribute('data-name') +
          '. Lens ' + frame.getAttribute('data-readout') + '.');
      }
    }
    updateReadout();
  }

  function setZoom(z) {
    state.z = clamp(Math.round(z * 10) / 10, Z_MIN, Z_MAX);
    updateReadout();
    schedule();
  }

  /* ---------- Motion between positions ---------- */
  function easeOutBack(t) {
    var c1 = 1.0;
    var u = t - 1;
    return 1 + (c1 + 1) * u * u * u + c1 * u * u;
  }

  function stopTween() {
    if (tweenRaf) { cancelAnimationFrame(tweenRaf); tweenRaf = 0; }
  }

  function animateTo(x, y, z, dur) {
    stopTween();
    var p = clampPos(x, y);
    if (mqReduce.matches) {
      state.x = p[0]; state.y = p[1]; state.z = z;
      updateReadout();
      schedule();
      return;
    }
    var sx = state.x, sy = state.y, sz = state.z;
    var t0 = performance.now();
    var d = dur || 320;
    function step(now) {
      var t = clamp((now - t0) / d, 0, 1);
      var e = easeOutBack(t);
      var q = clampPos(sx + (p[0] - sx) * e, sy + (p[1] - sy) * e);
      state.x = q[0];
      state.y = q[1];
      state.z = clamp(sz + (z - sz) * e, Z_MIN, Z_MAX);
      render();
      if (t < 1) {
        tweenRaf = requestAnimationFrame(step);
      } else {
        tweenRaf = 0;
        state.z = z;
        updateReadout();
        schedule();
      }
    }
    tweenRaf = requestAnimationFrame(step);
  }

  /* ---------- Snap ---------- */
  function nearestFrame() {
    var best = null;
    var bd = SNAP_RADIUS;
    for (var i = 0; i < frames.length; i++) {
      var c = centerOf(frames[i]);
      var dist = Math.hypot(c.x - state.x, c.y - state.y);
      if (dist < bd) { bd = dist; best = frames[i]; }
    }
    return best;
  }

  function snapNear() {
    var f = nearestFrame();
    if (!f) { setSnapped(null); return; }
    var c = centerOf(f);
    var z = parseFloat(f.getAttribute('data-zoom')) || state.z;
    state.hold = performance.now() + 500;
    setSnapped(f);
    animateTo(c.x, c.y, z, 320);
  }

  function jumpTo(index) {
    var f = frames[index];
    if (!f) return;
    if (!state.on) setOn(true);
    var el = f.querySelector('.plate') || f;
    var r = el.getBoundingClientRect();
    var cx = r.left + r.width / 2;
    var cyDoc = r.top + r.height / 2 + window.scrollY;
    var maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    var top = clamp(cyDoc - window.innerHeight / 2, 0, maxY);
    var z = parseFloat(f.getAttribute('data-zoom')) || state.z;
    state.hold = performance.now() + 1600;
    setSnapped(f);
    window.scrollTo({ top: top, behavior: mqReduce.matches ? 'auto' : 'smooth' });
    animateTo(cx, cyDoc - top, z, mqReduce.matches ? 0 : 600);
    setTimeout(schedule, 1700);
  }

  /* ---------- On and off ---------- */
  function setOn(on) {
    state.on = on;
    lens.hidden = !on;
    for (var i = 0; i < toggles.length; i++) {
      toggles[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      toggles[i].textContent = on ? 'Loupe: on' : 'Loupe: off';
    }
    if (on) { measureTab(); schedule(); }
    say(on ? 'Loupe on.' : 'Loupe off.');
  }

  /* ---------- Initial dock ---------- */
  function dock() {
    readSize();
    var anchor = field.querySelector('[data-dock]');
    var placed = false;
    if (anchor && window.innerWidth >= 900) {
      var r = anchor.getBoundingClientRect();
      if (r.top > R && r.top < window.innerHeight - R) {
        state.x = r.left + r.width / 2;
        state.y = r.top + r.height / 2;
        placed = true;
      }
    }
    if (!placed) {
      state.x = window.innerWidth - R - 16;
      state.y = window.innerHeight - R - tabH - 32;
    }
    var p = clampPos(state.x, state.y);
    state.x = p[0];
    state.y = p[1];
  }

  /* ---------- Pointer, wheel and keyboard ---------- */
  grab.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    stopTween();
    dragging = true;
    dragDX = e.clientX - state.x;
    dragDY = e.clientY - state.y;
    try { grab.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    lens.classList.add('is-drag');
    body.classList.add('dragged');
    e.preventDefault();
  });

  grab.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var p = clampPos(e.clientX - dragDX, e.clientY - dragDY);
    state.x = p[0];
    state.y = p[1];
    schedule();
  });

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    lens.classList.remove('is-drag');
    try { grab.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    snapNear();
  }
  grab.addEventListener('pointerup', endDrag);
  grab.addEventListener('pointercancel', endDrag);

  grab.addEventListener('wheel', function (e) {
    e.preventDefault();
    setZoom(state.z - Math.sign(e.deltaY) * 0.2);
  }, { passive: false });

  grab.addEventListener('keydown', function (e) {
    var step = e.shiftKey ? 96 : 24;
    var k = e.key;
    var handled = true;
    if (k === 'ArrowLeft') nudge(-step, 0);
    else if (k === 'ArrowRight') nudge(step, 0);
    else if (k === 'ArrowUp') nudge(0, -step);
    else if (k === 'ArrowDown') nudge(0, step);
    else if (/^[1-5]$/.test(k)) jumpTo(parseInt(k, 10) - 1);
    else if (k === '+' || k === '=') setZoom(state.z + 0.2);
    else if (k === '-' || k === '_') setZoom(state.z - 0.2);
    else handled = false;
    if (handled) e.preventDefault();
    body.classList.add('dragged');
  });

  function nudge(dx, dy) {
    stopTween();
    var p = clampPos(state.x + dx, state.y + dy);
    state.x = p[0];
    state.y = p[1];
    schedule();
  }

  btnIn.addEventListener('click', function () { setZoom(state.z + 0.2); });
  btnOut.addEventListener('click', function () { setZoom(state.z - 0.2); });
  range.addEventListener('input', function () { setZoom(parseFloat(range.value)); });

  var jumpBtns = document.querySelectorAll('[data-jump]');
  for (var i = 0; i < jumpBtns.length; i++) {
    jumpBtns[i].addEventListener('click', function () {
      jumpTo(parseInt(this.getAttribute('data-jump'), 10));
    });
  }

  for (var t = 0; t < toggles.length; t++) {
    toggles[t].addEventListener('click', function () { setOn(!state.on); });
  }

  /* ---------- Scroll, resize, fonts ---------- */
  window.addEventListener('scroll', schedule, { passive: true });

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    readSize();
    var p = clampPos(state.x, state.y);
    state.x = p[0];
    state.y = p[1];
    schedule();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      readSize();
      setupBulge();
      measureTab();
      rebuildClone();
    }, 200);
  });

  if ('ResizeObserver' in window) {
    var lastH = 0;
    var ro = new ResizeObserver(function () {
      var h = field.offsetHeight;
      if (h !== lastH) { lastH = h; scheduleRebuild(); }
    });
    ro.observe(field);
  }

  // Until the visitor first touches the lens, keep it docked on the plate as layout settles.
  function redockIfUntouched() {
    if (!body.classList.contains('dragged') && !state.snapped && window.scrollY < 40) {
      dock();
      schedule();
    }
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      rebuildClone();
      redockIfUntouched();
    });
  }
  window.addEventListener('load', function () {
    rebuildClone();
    redockIfUntouched();
  });

  if (mqReduce.addEventListener) {
    mqReduce.addEventListener('change', function () { bulgeSize = 0; setupBulge(); });
  }

  /* ---------- Start ---------- */
  lens.hidden = false;
  readSize();
  setupBulge();
  updateReadout();
  rebuildClone();
  dock();
  render();
})();
