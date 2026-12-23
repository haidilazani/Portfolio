/* Tilth & Tuesday: torn weekly box
   Plain JavaScript. Pointer Events drag, seeded torn edges, live note and map. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mobileMQ = window.matchMedia('(max-width: 1023.98px)');
  var MAX = 8;
  var STORE = 'tt-box';

  /* ------------------------------------------------------------------
     Torn edges: seeded so every edge is unique but stable between renders
  ------------------------------------------------------------------ */
  function hash(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return (h >>> 0) || 1;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function f(n) { return n.toFixed(2); }

  function edgeOffsets(rnd, n, amp) {
    var out = [0], w = rnd() * amp * 0.5, bite = 4 + Math.floor(rnd() * 3);
    for (var i = 1; i < n; i++) {
      w += (rnd() - 0.5) * amp * 0.7;
      w = Math.max(0, Math.min(amp * 0.9, w));
      var v = w + rnd() * amp * 0.5;
      bite--;
      if (bite <= 0) { v = amp * 1.3 + rnd() * amp * 1.1; bite = 4 + Math.floor(rnd() * 3); }
      out.push(v);
    }
    out.push(0);
    return out;
  }

  function tornPoly(seed) {
    var rnd = mulberry32(hash(seed));
    var n = 26 + Math.floor(rnd() * 9);
    var amp = 1.6 + rnd() * 0.6;
    var t = edgeOffsets(rnd, n, amp), r = edgeOffsets(rnd, n, amp), b = edgeOffsets(rnd, n, amp), l = edgeOffsets(rnd, n, amp);
    var pts = [], i;
    for (i = 0; i <= n; i++) pts.push([i / n * 100, t[i]]);
    for (i = 1; i <= n; i++) pts.push([100 - r[i], i / n * 100]);
    for (i = 1; i <= n; i++) pts.push([100 - i / n * 100, 100 - b[i]]);
    for (i = 1; i < n; i++) pts.push([l[i], 100 - i / n * 100]);
    var inset = 1.2 + rnd() * 0.8;
    var k = 1 - (inset * 2) / 100;
    var a = pts.map(function (p) { return f(p[0]) + '% ' + f(p[1]) + '%'; });
    var bpts = pts.map(function (p) {
      var x = 50 + (p[0] - 50) * k, y = 50 + (p[1] - 50) * k;
      var dx = 50 - x, dy = 50 - y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      var push = rnd() * 0.9;
      return f(x + dx / d * push) + '% ' + f(y + dy / d * push) + '%';
    });
    return { a: 'polygon(' + a.join(',') + ')', b: 'polygon(' + bpts.join(',') + ')' };
  }

  function tornTop(seed, ampPx) {
    var rnd = mulberry32(hash(seed));
    var n = 54, pts = [], w = rnd() * ampPx * 0.5;
    for (var i = 0; i <= n; i++) {
      w += (rnd() - 0.5) * ampPx * 0.8;
      w = Math.max(0, Math.min(ampPx * 0.9, w));
      var y = w + rnd() * ampPx * 0.45;
      if (i % 5 === 3) y += ampPx * 0.5;
      pts.push(f(i / n * 100) + '% ' + f(y) + 'px');
    }
    pts.push('100% 100%', '0 100%');
    return 'polygon(' + pts.join(',') + ')';
  }

  function applyTear(el) {
    var seed = el.getAttribute('data-tear') || 'x';
    if (el.getAttribute('data-tear-edge') === 'top') {
      var amp = el.id === 'desk' ? 7 : 16;
      el.style.setProperty('--tear-top', tornTop(seed, amp));
      return;
    }
    var p = tornPoly(seed);
    el.style.setProperty('--tear-a', p.a);
    el.style.setProperty('--tear-b', p.b);
  }
  $$('[data-tear]').forEach(applyTear);

  /* ------------------------------------------------------------------
     Data
  ------------------------------------------------------------------ */
  var VEG = {
    beet:     { name: 'Beets',           low: 'beets',           bed: '4',    color: '#8E1B4E', line: 'Beets from bed 4. Roast them whole, skins on. The skins slip off after.' },
    chard:    { name: 'Rainbow chard',   low: 'rainbow chard',   bed: '2',    color: '#3F7D4B', line: 'Chard, bed 2. The stems are the best part. Cook them first, leaves last.' },
    delicata: { name: 'Delicata squash', low: 'delicata squash', bed: '7',    color: '#D9801F', line: 'Delicata, bed 7. Do not peel it. The skin goes soft in the oven.' },
    kale:     { name: 'Lacinato kale',   low: 'lacinato kale',   bed: '3',    color: '#2C5A36', line: 'Kale, bed 3. Frost sweetened it. Strip the ribs and rub it with salt.' },
    leek:     { name: 'Leeks',           low: 'leeks',           bed: '5',    color: '#8DB36A', line: 'Leeks, bed 5. Wash between the layers, there is always grit.' },
    carrot:   { name: 'Carrots',         low: 'carrots',         bed: '6',    color: '#C9561C', line: 'Carrots, bed 6. Leave an inch of top on and they keep for weeks.' },
    radish:   { name: 'Radishes',        low: 'radishes',        bed: '1',    color: '#C23B56', line: 'Radishes, bed 1. Butter, salt, bread. That is the recipe.' },
    garlic:   { name: 'Garlic',          low: 'garlic',          bed: 'shed', color: '#B9A98A', line: 'Garlic from the cured shed. Keep it in a paper bag and it lasts to March.' },
    potato:   { name: 'Yukon potatoes',  low: 'Yukon potatoes',  bed: '8',    color: '#8A6A4F', line: 'Yukons, bed 8. Dug Saturday, so they still taste of dirt in a good way.' },
    sage:     { name: 'Sage',            low: 'sage',            bed: '9',    color: '#7E9C86', line: 'Sage, bed 9. Fry a few leaves in butter and go from there.' }
  };
  var COMBOS = [
    { a: 'beet', b: 'chard', key: 'c-beetchard', text: 'Beets and chard are cousins. Cook the greens in the pan you roasted the beets in.' },
    { a: 'beet', b: 'carrot', key: 'c-beetcarrot', text: 'Shave the beets and carrots raw with lemon. Do not overthink it.' },
    { a: 'delicata', b: 'sage', key: 'c-delicatasage', text: 'Delicata and sage: brown butter, twenty minutes, dinner.' },
    { a: 'leek', b: 'potato', key: 'c-leekpotato', text: 'Leeks and potatoes: soup. You already know.' },
    { a: 'kale', b: 'garlic', key: 'c-kalegarlic', text: 'Kale and garlic in a hot pan, two minutes.' }
  ];
  var EMPTY = "Tuesday, early. The box is empty. Pick what you'd actually eat and I'll tell you what to do with it. - Mags";
  var CLOSE = {
    light: 'A light box. Add a few more if you cook a lot.',
    good: 'Good box. Nothing in it will fight with anything else.',
    full: "That's eight. Heavy one. Lift with your knees. - Mags"
  };

  /* ------------------------------------------------------------------
     Elements
  ------------------------------------------------------------------ */
  var desk = $('#desk'), deskBar = $('#deskBar'), deskBody = $('#deskBody'), deskToggle = $('#deskToggle');
  var boxwrap = $('#boxwrap'), slotsUl = $('#slots'), slotEls = $$('.slot', slotsUl);
  var noteEl = $('#note'), weightEl = $('#weight'), statusEl = $('#status');
  var countEls = $$('[data-count]'), clearBtn = $('#clearBtn');
  var mapSvg = $('#farmmap'), mapCaption = $('#mapCaption');
  var formBox = $('#formBox'), boxField = $('#boxField');
  var tableWrap = $('#tableTop');

  var P = {};
  $$('.piece').forEach(function (el) {
    var id = el.getAttribute('data-veg');
    P[id] = {
      id: id,
      pos: el,
      cell: el.closest('.cell'),
      body: $('.piece__body', el),
      add: $('.piece__add', el),
      busy: false
    };
  });

  var added = [];
  var slots = [];
  for (var s = 0; s < MAX; s++) slots.push(null);
  var fullFlag = false, fullTimer = 0;

  /* ------------------------------------------------------------------
     Storage
  ------------------------------------------------------------------ */
  function load() {
    try {
      var raw = sessionStorage.getItem(STORE);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter(function (id, i) { return VEG[id] && arr.indexOf(id) === i; }).slice(0, MAX) : [];
    } catch (e) { return []; }
  }
  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify(added)); } catch (e) { /* storage unavailable */ }
  }

  /* ------------------------------------------------------------------
     Box items in slots
  ------------------------------------------------------------------ */
  var SVGNS = 'http://www.w3.org/2000/svg';
  function makeItem(id, animate) {
    var p = P[id];
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'boxitem paper' + (animate ? ' is-in' : '');
    btn.setAttribute('data-veg', id);
    btn.setAttribute('aria-label', 'Remove ' + VEG[id].low + ' from the box');
    btn.style.setProperty('--face', p.body.style.getPropertyValue('--face'));
    btn.style.setProperty('--tilt', ((hash(id + 'tilt') % 1200) / 100 - 6).toFixed(1) + 'deg');
    btn.setAttribute('data-tear', id + '-mini');
    applyTear(btn);
    var svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var use = document.createElementNS(SVGNS, 'use');
    use.setAttribute('href', '#art-' + id);
    svg.appendChild(use);
    btn.appendChild(svg);
    btn.addEventListener('click', function () { removeFromBox(id); });
    return btn;
  }

  /* ------------------------------------------------------------------
     Flight helpers
  ------------------------------------------------------------------ */
  function dur() { return reduceMQ.matches ? 0 : 900; }
  function setPos(p, dx, dy) {
    p.pos.style.setProperty('--dx', dx + 'px');
    p.pos.style.setProperty('--dy', dy + 'px');
  }
  function getPos(p) {
    return [parseFloat(p.pos.style.getPropertyValue('--dx')) || 0, parseFloat(p.pos.style.getPropertyValue('--dy')) || 0];
  }
  function rect(el) { return el.getBoundingClientRect(); }
  function onScreen(r) { return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight; }
  function trayClosed() { return mobileMQ.matches && !desk.classList.contains('is-open'); }

  function dropRect() {
    var el = mobileMQ.matches ? (desk.classList.contains('is-open') ? desk : deskBar) : boxwrap;
    var r = rect(el), pad = 24;
    return { left: r.left - pad, right: r.right + pad, top: r.top - pad, bottom: r.bottom + pad };
  }

  function flyIn(p, idx) {
    p.busy = true;
    var slot = slotEls[idx];
    var fade = trayClosed();
    var tr = rect(fade ? deskBar : slot);
    var cur = rect(p.body);
    var cx = cur.left + cur.width / 2, cy = cur.top + cur.height / 2;
    var tx = tr.left + tr.width / 2, ty = tr.top + tr.height / 2;
    var bw = p.body.offsetWidth, bh = p.body.offsetHeight;
    var sc = fade ? 0.3 : Math.min(tr.width / bw, tr.height / bh);
    var base = getPos(p);
    var rot = ((Math.random() * 12) - 6).toFixed(1) + 'deg';

    p.pos.classList.remove('is-dragging');
    p.cell.classList.add('is-active', 'is-flying');
    if (fade) p.cell.classList.add('is-fade');
    setPos(p, base[0] + (tx - cx), base[1] + (ty - cy));
    p.body.style.setProperty('--s', sc);
    p.body.style.setProperty('--rot', rot);

    window.setTimeout(function () {
      p.cell.classList.add('is-packed');
      p.cell.classList.remove('is-flying', 'is-fade', 'is-active');
      setPos(p, 0, 0);
      p.body.style.removeProperty('--s');
      p.body.style.removeProperty('--rot');
      if (!slots[idx] || slots[idx] !== p.id) { p.busy = false; return; }
      if (!slotEls[idx].querySelector('.boxitem')) slotEls[idx].appendChild(makeItem(p.id, true));
      p.busy = false;
    }, dur() + 30);
  }

  function returnHome(p) {
    p.pos.classList.remove('is-dragging');
    p.cell.classList.add('is-returning');
    setPos(p, 0, 0);
    window.setTimeout(function () {
      p.cell.classList.remove('is-returning', 'is-active');
    }, dur() + 30);
  }

  function unpack(p, from) {
    p.cell.classList.remove('is-packed');
    if (!from || reduceMQ.matches) { p.busy = false; return; }
    p.busy = true;
    p.cell.classList.add('is-snap', 'is-active');
    setPos(p, 0, 0);
    var r = rect(p.body);
    var c0x = r.left + r.width / 2, c0y = r.top + r.height / 2;
    var s0 = Math.min(from.width / p.body.offsetWidth, from.height / p.body.offsetHeight);
    setPos(p, (from.left + from.width / 2) - c0x, (from.top + from.height / 2) - c0y);
    p.body.style.setProperty('--s', s0);
    p.body.style.setProperty('--rot', ((Math.random() * 12) - 6).toFixed(1) + 'deg');
    void p.cell.offsetWidth;
    p.cell.classList.remove('is-snap');
    p.cell.classList.add('is-returning');
    void p.cell.offsetWidth;
    setPos(p, 0, 0);
    p.body.style.removeProperty('--s');
    p.body.style.removeProperty('--rot');
    window.setTimeout(function () {
      p.cell.classList.remove('is-returning', 'is-active');
      p.busy = false;
    }, dur() + 50);
  }

  /* ------------------------------------------------------------------
     Add and remove
  ------------------------------------------------------------------ */
  function say(text) { statusEl.textContent = text; }

  function tryAdd(id, fromDrag) {
    var p = P[id];
    if (!p || p.busy || added.indexOf(id) > -1) { if (fromDrag && p) returnHome(p); return; }
    if (added.length >= MAX) {
      flashFull();
      if (fromDrag) returnHome(p);
      return;
    }
    added.push(id);
    var idx = slots.indexOf(null);
    slots[idx] = id;
    save();
    render();
    say(VEG[id].name + ' added. ' + added.length + ' of ' + MAX + ' in the box.');
    flyIn(p, idx);
  }

  function removeFromBox(id) {
    var i = added.indexOf(id);
    if (i < 0) return;
    var idx = slots.indexOf(id);
    var item = idx > -1 ? slotEls[idx].querySelector('.boxitem') : null;
    var from = item ? rect(item) : null;
    if (from && (!onScreen(from) || trayClosed())) from = null;
    added.splice(i, 1);
    if (idx > -1) slots[idx] = null;
    if (item) item.remove();
    var p = P[id];
    save();
    render();
    say(VEG[id].name + ' removed. ' + added.length + ' of ' + MAX + ' in the box.');
    unpack(p, from);
  }

  function flashFull() {
    fullFlag = true;
    syncNote(false);
    say("That's eight. Swap one out.");
    window.clearTimeout(fullTimer);
    fullTimer = window.setTimeout(function () { fullFlag = false; syncNote(false); }, 4500);
  }

  clearBtn.addEventListener('click', function () {
    added.slice().forEach(removeFromBox);
  });

  $$('.piece__add').forEach(function (btn) {
    btn.addEventListener('click', function () {
      tryAdd(btn.closest('.piece').getAttribute('data-veg'), false);
    });
  });

  /* ------------------------------------------------------------------
     Note
  ------------------------------------------------------------------ */
  function wantedLines() {
    var out = [];
    if (!added.length) return [{ key: 'empty', text: EMPTY }];
    out.push({ key: 'open', text: "Hi. Here's your week:" });
    added.forEach(function (id) { out.push({ key: 'v-' + id, text: VEG[id].line }); });
    COMBOS.forEach(function (c) {
      if (added.indexOf(c.a) > -1 && added.indexOf(c.b) > -1) out.push({ key: c.key, text: c.text });
    });
    var n = added.length;
    if (n >= MAX) out.push({ key: 'close-full', text: CLOSE.full });
    else if (n >= 4) out.push({ key: 'close-good', text: CLOSE.good });
    else out.push({ key: 'close-light', text: CLOSE.light });
    if (fullFlag) out.push({ key: 'full', text: "That's eight. Swap one out." });
    return out;
  }

  function syncNote(initial) {
    var want = wantedLines();
    var keys = {};
    want.forEach(function (l) { keys[l.key] = true; });
    var existing = {};
    $$('.note__line', noteEl).forEach(function (el) {
      var k = el.getAttribute('data-key');
      if (el.classList.contains('is-leaving')) return;
      if (!keys[k]) {
        if (initial || reduceMQ.matches) { el.remove(); }
        else {
          el.classList.add('is-leaving');
          window.setTimeout(function () { el.remove(); }, 620);
        }
      } else { existing[k] = el; }
    });
    var prev = null;
    want.forEach(function (l) {
      var el = existing[l.key];
      if (!el) {
        el = document.createElement('p');
        el.className = 'note__line';
        el.setAttribute('data-key', l.key);
        el.textContent = l.text;
        if (!initial && !reduceMQ.matches) {
          el.classList.add('is-new');
          el.addEventListener('animationend', function () { el.classList.remove('is-new'); });
        }
        if (prev) prev.after(el); else noteEl.insertBefore(el, noteEl.firstChild);
      }
      prev = el;
    });
  }

  /* ------------------------------------------------------------------
     Map
  ------------------------------------------------------------------ */
  function listPhrase(a) {
    if (a.length === 1) return a[0];
    return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  }
  function syncMap() {
    var nums = [], shed = false;
    $$('.bed', mapSvg).forEach(function (b) {
      var key = b.getAttribute('data-bed');
      var vid = null;
      added.forEach(function (id) { if (VEG[id].bed === key) vid = id; });
      if (vid) {
        b.style.setProperty('--fill', VEG[vid].color);
        b.setAttribute('data-state', 'on');
        if (key === 'shed') shed = true; else nums.push(parseInt(key, 10));
      } else {
        b.setAttribute('data-state', 'off');
      }
    });
    nums.sort(function (a, b) { return a - b; });
    var txt;
    if (!nums.length && !shed) txt = 'Pick something. The map will light up.';
    else {
      txt = nums.length ? (nums.length === 1 ? 'Bed ' : 'Beds ') + listPhrase(nums.map(String)) : '';
      if (shed) txt = txt ? txt + ' and the cured shed' : 'The cured shed';
      txt += ' today.';
    }
    var tape = $('.mapcaption__tape', mapCaption);
    if (tape.textContent !== txt) tape.textContent = txt;
  }

  function buildHatching() {
    var defs = $('defs', mapSvg);
    $$('.bed', mapSvg).forEach(function (b, i) {
      var shape = $('.bed__shape', b), hatch = $('.bed__hatch', b);
      if (!shape || !hatch || !shape.getBBox) return;
      var bb;
      try { bb = shape.getBBox(); } catch (e) { return; }
      var id = 'clip-bed-' + i;
      var cp = document.createElementNS(SVGNS, 'clipPath');
      cp.setAttribute('id', id);
      var cpath = document.createElementNS(SVGNS, 'path');
      cpath.setAttribute('d', shape.getAttribute('d'));
      cp.appendChild(cpath);
      defs.appendChild(cp);
      var d = '', flip = false;
      for (var x = bb.x - bb.height; x < bb.x + bb.width; x += 9) {
        var x1 = x, y1 = bb.y + bb.height, x2 = x + bb.height, y2 = bb.y;
        d += flip ? 'M' + f(x2) + ' ' + f(y2) + 'L' + f(x1) + ' ' + f(y1) : 'M' + f(x1) + ' ' + f(y1) + 'L' + f(x2) + ' ' + f(y2);
        flip = !flip;
      }
      hatch.setAttribute('d', d);
      hatch.setAttribute('pathLength', '1');
      hatch.setAttribute('clip-path', 'url(#' + id + ')');
    });
  }

  /* ------------------------------------------------------------------
     Render (counter, bar, status, form summary, map)
  ------------------------------------------------------------------ */
  function render(initial) {
    var n = added.length;
    countEls.forEach(function (el) { el.textContent = n; });
    syncNote(!!initial);
    weightEl.textContent = n ? 'About ' + (n * 1.3).toFixed(1) + ' lb in the box.' : '';
    syncMap();
    var names = added.map(function (id) { return VEG[id].name; });
    formBox.textContent = n ? 'Your box so far: ' + names.join(', ') + '.' : "Build a box first, or just send your name and we'll pick for you.";
    boxField.value = names.join(', ');
  }

  /* ------------------------------------------------------------------
     Drag with Pointer Events
  ------------------------------------------------------------------ */
  var drag = null;

  function setReady(on) {
    desk.classList.toggle('is-ready', on);
  }

  Object.keys(P).forEach(function (id) {
    var p = P[id];

    p.pos.addEventListener('pointerdown', function (e) {
      if (drag || p.busy || p.cell.classList.contains('is-packed')) return;
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target.closest('.piece__add')) return;
      if (e.pointerType === 'touch' && !e.target.closest('.piece__grip')) return;
      e.preventDefault();
      try { p.pos.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      var base = getPos(p);
      drag = { p: p, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, bx: base[0], by: base[1], raf: 0, over: false };
      p.cell.classList.add('is-active');
      p.pos.classList.add('is-dragging');
    });

    p.pos.addEventListener('pointermove', function (e) {
      if (!drag || drag.p !== p || e.pointerId !== drag.id) return;
      drag.x = e.clientX; drag.y = e.clientY;
      if (!drag.raf) drag.raf = requestAnimationFrame(frame);
    });

    function finish(e, cancelled) {
      if (!drag || drag.p !== p || e.pointerId !== drag.id) return;
      if (drag.raf) { cancelAnimationFrame(drag.raf); drag.raf = 0; }
      drag.x = e.clientX; drag.y = e.clientY;
      try { p.pos.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      var d = dropRect();
      var inside = !cancelled && drag.x >= d.left && drag.x <= d.right && drag.y >= d.top && drag.y <= d.bottom;
      setPos(p, drag.bx + (drag.x - drag.sx), drag.by + (drag.y - drag.sy));
      drag = null;
      setReady(false);
      if (inside) tryAdd(id, true); else returnHome(p);
    }
    p.pos.addEventListener('pointerup', function (e) { finish(e, false); });
    p.pos.addEventListener('pointercancel', function (e) { finish(e, true); });
    p.pos.addEventListener('lostpointercapture', function (e) {
      if (drag && drag.p === p && e.pointerId === drag.id) finish(e, true);
    });
    p.pos.addEventListener('dragstart', function (e) { e.preventDefault(); });
  });

  function frame() {
    if (!drag) return;
    drag.raf = 0;
    setPos(drag.p, drag.bx + (drag.x - drag.sx), drag.by + (drag.y - drag.sy));
    var d = dropRect();
    var over = drag.x >= d.left && drag.x <= d.right && drag.y >= d.top && drag.y <= d.bottom;
    if (over !== drag.over) { drag.over = over; setReady(over); }
  }

  /* ------------------------------------------------------------------
     Mobile tray
  ------------------------------------------------------------------ */
  function setTray(open) {
    desk.classList.toggle('is-open', open);
    deskToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    deskToggle.textContent = open ? 'Close' : 'Open';
    syncInert();
  }
  function syncInert() {
    var closed = mobileMQ.matches && !desk.classList.contains('is-open');
    if (closed) deskBody.setAttribute('inert', ''); else deskBody.removeAttribute('inert');
  }
  deskToggle.addEventListener('click', function () { setTray(!desk.classList.contains('is-open')); });
  mobileMQ.addEventListener('change', function () { setTray(false); });

  /* ------------------------------------------------------------------
     Menu
  ------------------------------------------------------------------ */
  var menu = $('#menu'), menuBtns = [$('#menuBtn'), $('#menuBtn2')], menuTrigger = null;
  function focusables() { return $$('a[href], button', menu).filter(function (el) { return !el.disabled; }); }
  function openMenu(trigger) {
    menuTrigger = trigger;
    menu.removeAttribute('inert');
    menu.setAttribute('aria-hidden', 'false');
    menu.classList.add('is-open');
    menuBtns.forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    var links = $$('.menu__list a', menu);
    window.setTimeout(function () { (links[0] || menu).focus(); }, 60);
  }
  function closeMenu(returnFocus) {
    if (!menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    menu.setAttribute('inert', '');
    menuBtns.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    if (returnFocus !== false && menuTrigger) menuTrigger.focus();
  }
  menuBtns.forEach(function (b) { b.addEventListener('click', function () { openMenu(b); }); });
  $$('[data-close]', menu).forEach(function (el) { el.addEventListener('click', function () { closeMenu(); }); });
  $$('.menu__list a', menu).forEach(function (a) { a.addEventListener('click', function () { closeMenu(false); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (menu.classList.contains('is-open')) { closeMenu(); return; }
      if (mobileMQ.matches && desk.classList.contains('is-open')) { setTray(false); deskToggle.focus(); }
    }
    if (e.key === 'Tab' && menu.classList.contains('is-open')) {
      var list = focusables();
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* sticky wordmark appears once the nav strip scrolls away */
  var tapemark = $('#tapemark'), nav = $('#siteNav');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      tapemark.classList.toggle('is-on', !entries[0].isIntersecting);
    }, { threshold: 0 }).observe(nav);
  }

  /* ------------------------------------------------------------------
     Scroll-triggered reveals (IntersectionObserver)
  ------------------------------------------------------------------ */
  function once(el, cls, threshold) {
    if (!el) return;
    if (!('IntersectionObserver' in window) || reduceMQ.matches) { el.classList.add(cls); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { el.classList.add(cls); io.disconnect(); }
    }, { threshold: threshold });
    io.observe(el);
  }
  once(tableWrap, 'is-in', 0.05);
  once(mapSvg, 'is-drawn', 0.25);
  once($('#week'), 'is-in', 0.2);

  /* ------------------------------------------------------------------
     Form
  ------------------------------------------------------------------ */
  var form = $('#joinForm'), thanks = $('#thanks');
  $$('[data-size]').forEach(function (a) {
    a.addEventListener('click', function () {
      var r = $('input[name="size"][value="' + a.getAttribute('data-size') + '"]', form);
      if (r) r.checked = true;
    });
  });
  function fieldCheck(input, errId, ok) {
    var err = $('#' + errId);
    err.hidden = ok;
    if (ok) input.removeAttribute('aria-invalid'); else input.setAttribute('aria-invalid', 'true');
    return ok;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#f-name'), email = $('#f-email');
    var okName = fieldCheck(name, 'e-name', name.value.trim().length > 0);
    var okMail = fieldCheck(email, 'e-email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()));
    if (!okName) { name.focus(); return; }
    if (!okMail) { email.focus(); return; }
    form.hidden = true;
    thanks.hidden = false;
    thanks.setAttribute('tabindex', '-1');
    thanks.focus();
  });
  $('#f-name').addEventListener('input', function () { if (this.value.trim()) fieldCheck(this, 'e-name', true); });
  $('#f-email').addEventListener('input', function () { fieldCheck(this, 'e-email', true); });

  /* ------------------------------------------------------------------
     Init
  ------------------------------------------------------------------ */
  buildHatching();
  slotEls.forEach(function (li) { li.innerHTML = ''; });
  noteEl.removeAttribute('aria-live');
  noteEl.innerHTML = '';

  var saved = load();
  saved.forEach(function (id) {
    added.push(id);
    var idx = slots.indexOf(null);
    slots[idx] = id;
    slotEls[idx].appendChild(makeItem(id, false));
    P[id].cell.classList.add('is-packed');
  });
  render(true);
  setTray(false);
  syncInert();
  noteEl.setAttribute('aria-live', 'polite');
  document.documentElement.classList.add('js-ready');
})();
