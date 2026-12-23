/* Lights Down: the lamp.
   Each print is two stacked copies of one SVG scene. The lit copy is masked by a radial
   gradient driven by --x, --y (set directly) and --r (registered, eased in CSS). */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  root.classList.add('js');

  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqFine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var live = doc.getElementById('live');
  var dotEl = doc.getElementById('dot');
  var rooms = [].slice.call(doc.querySelectorAll('.room'));
  var shop = doc.getElementById('shop');
  var sections = rooms.concat(shop ? [shop] : []);
  var counter = doc.querySelector('.counter');
  var cnum = doc.getElementById('cnum');
  var ticks = [].slice.call(doc.querySelectorAll('.counter__tick'));
  var toggles = [].slice.call(doc.querySelectorAll('.light-toggle'));

  var MIN = 8, MAX = 30;
  var size = 15;          // lamp radius in vmin
  var activeIdx = 0;
  var lastCX = -1, lastCY = -1;
  var fields = [];
  var introHint = null, introTimer = 0;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isFull() { return root.getAttribute('data-light') === 'full'; }
  function say(msg) {
    if (!live) return;
    live.textContent = '';
    window.setTimeout(function () { live.textContent = msg; }, 40);
  }

  /* ---------- Field: anything the lamp can light ---------- */
  function Field(el, opts) {
    this.el = el;
    this.lockable = !!opts.lockable;
    this.useDot = !!opts.dot;
    this.lit = false;
    this.locked = false;
    this.over = false;
    this.x = null;
    this.y = null;
    this.touchT = 0;
    this.hintT = 0;
    this.hint = el.querySelector('.hint');
    this.plate = el.getAttribute('data-plate') || '';
  }
  Field.prototype.place = function (x, y) {
    this.x = x; this.y = y;
    this.el.style.setProperty('--x', x + 'px');
    this.el.style.setProperty('--y', y + 'px');
  };
  Field.prototype.placeClient = function (cx, cy) {
    var r = this.el.getBoundingClientRect();
    this.place(clamp(cx - r.left, 0, r.width), clamp(cy - r.top, 0, r.height));
  };
  Field.prototype.ensurePos = function () {
    if (this.x === null) {
      var r = this.el.getBoundingClientRect();
      this.place(r.width * 0.5, r.height * 0.55);
    }
  };
  Field.prototype.radius = function () { return this.locked ? size * 0.92 : size; };
  Field.prototype.show = function () {
    this.lit = true;
    this.el.setAttribute('data-on', '1');
    this.el.style.setProperty('--rv', this.radius());
  };
  Field.prototype.hide = function () {
    if (this.locked) return;
    this.lit = false;
    this.el.setAttribute('data-on', '0');
    this.el.style.setProperty('--rv', 0);
  };
  Field.prototype.flash = function (text, ms) {
    if (!this.hint) return;
    var h = this.hint;
    window.clearTimeout(this.hintT);
    h.textContent = text;
    h.classList.remove('is-center');
    h.classList.add('is-on');
    this.hintT = window.setTimeout(function () { h.classList.remove('is-on'); }, ms || 2800);
  };
  Field.prototype.toggle = function () {
    if (!this.lockable) return;
    this.ensurePos();
    var touch = !mqFine.matches;
    if (!this.locked) {
      this.locked = true;
      window.clearTimeout(this.touchT);
      this.el.setAttribute('data-locked', 'true');
      this.el.setAttribute('aria-pressed', 'true');
      this.show();
      this.flash(touch ? 'Light held. Tap again to release.' : 'Light held. Click again to release.');
      say('Light held on plate ' + this.plate + '.');
    } else {
      this.locked = false;
      this.el.removeAttribute('data-locked');
      this.el.setAttribute('aria-pressed', 'false');
      if (this.over && !isFull()) { this.show(); } else { this.hide(); }
      this.flash('Light released.', 1600);
      say('Light released on plate ' + this.plate + '.');
    }
  };

  /* ---------- one rAF writes lamp position + cursor dot ---------- */
  var pend = null, raf = 0, dotX = 0, dotY = 0;
  function frame() {
    raf = 0;
    if (pend) { pend.f.placeClient(pend.cx, pend.cy); pend = null; }
    if (dotEl) dotEl.style.transform = 'translate3d(' + (dotX - 3) + 'px,' + (dotY - 3) + 'px,0)';
  }
  function schedule() { if (!raf) raf = window.requestAnimationFrame(frame); }
  function dotOn(on) { if (dotEl) dotEl.classList.toggle('is-on', !!on && !isFull()); }

  function endIntro() {
    if (!introHint) return;
    window.clearTimeout(introTimer);
    introHint.classList.remove('is-on');
    introHint = null;
  }

  function bind(f) {
    var el = f.el;

    el.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'touch') return;
      f.over = true;
      if (isFull()) return;
      if (f.useDot) { dotX = e.clientX; dotY = e.clientY; dotOn(true); schedule(); }
      if (!f.locked) { f.placeClient(e.clientX, e.clientY); f.show(); }
    });

    el.addEventListener('pointermove', function (e) {
      lastCX = e.clientX; lastCY = e.clientY;
      endIntro();
      if (e.pointerType === 'touch') {
        if (!f.locked && !isFull()) { pend = { f: f, cx: e.clientX, cy: e.clientY }; schedule(); }
        return;
      }
      if (isFull()) return;
      if (f.useDot) { dotX = e.clientX; dotY = e.clientY; }
      if (!f.locked) {
        if (!f.lit) f.show();
        pend = { f: f, cx: e.clientX, cy: e.clientY };
      }
      schedule();
    });

    el.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'touch') return;
      f.over = false;
      if (f.useDot) dotOn(false);
      f.hide();
    });

    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch' || isFull()) return;
      endIntro();
      window.clearTimeout(f.touchT);
      if (!f.locked) { f.placeClient(e.clientX, e.clientY); f.show(); }
    });
    function touchEnd(e) {
      if (e.pointerType !== 'touch' || f.locked) return;
      window.clearTimeout(f.touchT);
      f.touchT = window.setTimeout(function () { f.hide(); }, 1600);
    }
    el.addEventListener('pointerup', touchEnd);
    el.addEventListener('pointercancel', touchEnd);

    if (f.lockable) {
      el.addEventListener('click', function (e) {
        if (isFull()) return;
        if (e.detail > 0 && e.clientX) f.placeClient(e.clientX, e.clientY);
        f.toggle();
      });
      el.addEventListener('keydown', function (e) {
        var k = e.key;
        if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
          e.preventDefault(); e.stopPropagation();
          if (!isFull()) f.toggle();
          return;
        }
        var step = e.shiftKey ? 0.12 : 0.04;
        var dx = 0, dy = 0;
        if (k === 'ArrowLeft') dx = -step;
        else if (k === 'ArrowRight') dx = step;
        else if (k === 'ArrowUp') dy = -step;
        else if (k === 'ArrowDown') dy = step;
        else return;
        e.preventDefault(); e.stopPropagation();
        if (isFull()) return;
        var r = el.getBoundingClientRect();
        f.ensurePos();
        f.place(clamp(f.x + dx * r.width, 0, r.width), clamp(f.y + dy * r.height, 0, r.height));
        if (!f.lit) f.show();
        endIntro();
      });
      el.addEventListener('focus', function () {
        if (isFull() || f.locked || f.lit) return;
        if (!el.matches(':focus-visible')) return;
        f.ensurePos();
        f.show();
      });
      el.addEventListener('blur', function () {
        if (!f.over) f.hide();
      });
    }
  }

  var prints = [].slice.call(doc.querySelectorAll('.print'));
  prints.forEach(function (el) {
    var f = new Field(el, { lockable: true, dot: true });
    fields.push(f);
    bind(f);
  });

  /* The Print Shop: the lamp acts on the text. A bright copy sits over the dim copy. */
  var shopCopy = doc.querySelector('.shop-copy');
  if (shopCopy) {
    var base = shopCopy.querySelector('.shop-base');
    var lit = base.cloneNode(true);
    lit.className = 'shop-lit';
    lit.setAttribute('aria-hidden', 'true');
    lit.setAttribute('inert', '');
    [].slice.call(lit.querySelectorAll('[id]')).forEach(function (n) { n.removeAttribute('id'); });
    [].slice.call(lit.querySelectorAll('a')).forEach(function (n) { n.setAttribute('tabindex', '-1'); });
    shopCopy.appendChild(lit);
    var sf = new Field(shopCopy, { lockable: false, dot: false });
    sf.shop = true;
    fields.push(sf);
    bind(sf);
  }

  /* ---------- lamp size ---------- */
  function setSize(v) {
    size = clamp(v, MIN, MAX);
    fields.forEach(function (f) { if (f.lit) f.el.style.setProperty('--rv', f.radius()); });
  }
  var mainEl = doc.getElementById('main');
  mainEl.addEventListener('wheel', function (e) {
    if (!e.altKey) return;
    if (!e.target.closest || !e.target.closest('.print, .shop-copy')) return;
    e.preventDefault();
    setSize(size + (e.deltaY < 0 ? 1.5 : -1.5));
  }, { passive: false });

  /* ---------- light toggle (also the full exposure fallback) ---------- */
  function setLight(mode, announce) {
    root.setAttribute('data-light', mode);
    toggles.forEach(function (b) {
      var v = b.querySelector('.lt-v');
      if (v) v.textContent = mode === 'full' ? 'Full' : 'Lamp';
    });
    if (mode === 'full') dotOn(false);
    try { window.localStorage.setItem('noor-light', mode); } catch (err) { /* private mode */ }
    if (announce) say(mode === 'full' ? 'Light: full exposure.' : 'Light: lamp.');
  }
  toggles.forEach(function (b) {
    b.addEventListener('click', function () { setLight(isFull() ? 'lamp' : 'full', true); });
  });
  try {
    if (window.localStorage.getItem('noor-light') === 'full') setLight('full', false);
  } catch (err) { /* ignore */ }

  /* ---------- navigation ---------- */
  function go(i) {
    var t = sections[clamp(i, 0, sections.length - 1)];
    if (!t) return;
    t.scrollIntoView({ block: 'start', behavior: mqReduce.matches ? 'auto' : 'smooth' });
  }
  ticks.forEach(function (b) {
    b.addEventListener('click', function () { go(parseInt(b.getAttribute('data-go'), 10)); });
  });

  function setActive(i) {
    activeIdx = i;
    rooms.forEach(function (r, k) { r.classList.toggle('is-active', k === i); });
    if (i < rooms.length) {
      counter.classList.remove('is-off');
      cnum.textContent = pad(i + 1);
      ticks.forEach(function (t, k) {
        if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      });
    } else {
      counter.classList.add('is-off');
    }
  }

  /* a pointer resting on a print while the page scrolls under it */
  function checkUnder(i) {
    if (!mqFine.matches || lastCX < 0 || isFull()) return;
    var f = fields[i];
    if (!f || i >= prints.length) return;
    var r = f.el.getBoundingClientRect();
    if (lastCX >= r.left && lastCX <= r.right && lastCY >= r.top && lastCY <= r.bottom) {
      f.over = true;
      dotX = lastCX; dotY = lastCY; dotOn(true); schedule();
      if (!f.locked) { f.placeClient(lastCX, lastCY); f.show(); }
    }
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var need = en.target === shop ? 0.25 : 0.6;
        if (en.isIntersecting && en.intersectionRatio >= need) {
          var i = sections.indexOf(en.target);
          setActive(i);
          checkUnder(i);
        }
      });
    }, { threshold: [0.25, 0.6] });
    sections.forEach(function (s) { io.observe(s); });
  }
  window.addEventListener('scrollend', function () { checkUnder(activeIdx); });
  window.addEventListener('pointermove', function (e) {
    lastCX = e.clientX; lastCY = e.clientY;
    if (!e.target.closest || !e.target.closest('.print')) { dotOn(false); }
  }, { passive: true });

  /* ---------- keyboard ---------- */
  doc.addEventListener('keydown', function (e) {
    if (dlg && dlg.open) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, dialog')) return;
    var k = e.key;
    if (k === '[') { setSize(size - 2); return; }
    if (k === ']') { setSize(size + 2); return; }
    var next = (k === 'j' || k === 'J' || k === 'ArrowDown');
    var prev = (k === 'k' || k === 'K' || k === 'ArrowUp');
    if (!next && !prev) return;
    if (t && t.closest && t.closest('.print')) return;   // the print owns the arrows
    e.preventDefault();
    if (next) {
      if (activeIdx >= sections.length - 1) {
        window.scrollTo({ top: doc.documentElement.scrollHeight, behavior: mqReduce.matches ? 'auto' : 'smooth' });
      } else { go(activeIdx + 1); }
    } else { go(activeIdx - 1); }
  });

  /* ---------- index dialog ---------- */
  var dlg = doc.getElementById('index');
  var openBtn = doc.getElementById('index-open');
  var closeBtn = doc.getElementById('index-close');
  if (dlg && typeof dlg.showModal === 'function') {
    openBtn.addEventListener('click', function () {
      root.classList.add('is-locked');
      dlg.showModal();
    });
    closeBtn.addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('close', function () { root.classList.remove('is-locked'); });
    [].slice.call(dlg.querySelectorAll('.row')).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = parseInt(b.getAttribute('data-go'), 10);
        dlg.close();
        window.requestAnimationFrame(function () { go(i); });
      });
    });
  } else if (openBtn) {
    openBtn.hidden = true;
  }

  /* ---------- first load: the intro sweep and the line ---------- */
  var first = fields[0];
  if (first) {
    var h = first.hint;
    var touch = !mqFine.matches;
    var r0 = first.el.getBoundingClientRect();
    first.place(r0.width * 0.6, r0.height * 0.66);
    if (h) {
      h.textContent = touch ? 'Drag to move the light. Tap to hold it.' : 'Move the light. Click to hold it.';
      h.classList.add('is-center');
      introHint = h;
      window.requestAnimationFrame(function () { h.classList.add('is-on'); });
      introTimer = window.setTimeout(endIntro, 6000);
    }
    if (mqReduce.matches) {
      size = 14;
      first.show();
    } else {
      first.el.classList.add('is-intro');
      size = 14;
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          first.show();
          window.setTimeout(function () { first.el.classList.remove('is-intro'); size = 15; }, 1300);
        });
      });
    }
  }
})();
