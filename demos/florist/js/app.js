/* app.js — UI, drag & drop, animation loop */
(function () {
  'use strict';
  const { FLOWERS, ORDER, COLORS, COLOR_ORDER, FOLIAGE_COLORS, cssColor, makeRn, prepare, drawStem, drawHead, renderThumb, clamp } = Flowers;
  const DW = 1000, DH = 980;
  const $ = s => document.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } } };
  const nowT = () => performance.now() / 1000;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = innerWidth < 820;

  const ICON = {
    dice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
    front: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="9" width="12" height="12" rx="2"/><path d="M9 5h10a2 2 0 0 1 2 2v10"/></svg>',
  };

  /* ------------------------------------------------------------ settings */
  const S = Object.assign({
    cols: small ? 100 : 170, glyph: 'letters', glow: true, spark: !reduce, wind: reduce ? 0.2 : 1,
    shimmer: reduce ? 0 : 0.3, speed: 1, shape: 'bulb', mat: 'glass',
  }, store.get('af.settings') || {});
  if (!Vase.SHAPES[S.shape]) S.shape = 'bulb';
  if (!Vase.MATS[S.mat]) S.mat = 'glass';

  const state = { stems: [], sel: null, preview: null, V: Vase.metrics(S.shape), note: '', hoverId: null };
  let nextId = 1;
  const particles = [];

  /* -------------------------------------------------------------- stems */
  function hydrate(s) {
    s.id = s.id || nextId++;
    s.rn = makeRn(s.seed);
    s.growDur = 1.2 + (s.seed * 7 % 1) * 0.6;
    s.bloomDur = 1.8 + (s.seed * 13 % 1) * 0.8;
    if (s.t0 == null) s.t0 = nowT();
    s._bloomed = s.t0 < -100;
    return s;
  }
  function clampHead(s) {
    const def = FLOWERS[s.type], R = def.r * s.scale, V = state.V;
    const mx = R * 0.6 + 26;
    s.x = clamp(s.x, mx, DW - mx);
    s.y = clamp(s.y, 40 + R * (0.6 + def.ay * 0.9), V.mouthY - 40 - R * (0.3 + def.ay));
  }
  function addStem(type, color, x, y, o = {}) {
    const s = hydrate({ type, color, x, y, scale: o.scale || 0.95 + Math.random() * 0.12, seed: Math.random(), t0: nowT() + (o.delay || 0) });
    clampHead(s);
    if (FLOWERS[type].role === 'foliage') {
      const i = state.stems.findIndex(t => FLOWERS[t.type].role !== 'foliage');
      state.stems.splice(i < 0 ? state.stems.length : i, 0, s);
    } else state.stems.push(s);
    return s;
  }
  const selected = () => state.stems.find(s => s.id === state.sel) || null;
  const bumpEdge = s => { s.t0 = -999; s._bloomed = true; };

  /* ------------------------------------------------------------- history */
  const hist = { undo: [], redo: [] };
  const serialize = () => ({ v: 1, s: S.shape, m: S.mat, f: state.stems.map(s => [s.type, s.color, Math.round(s.x), Math.round(s.y), +s.scale.toFixed(2), Math.round(s.seed * 100000) / 100000]) });
  function pushHistory() { hist.undo.push(JSON.stringify(serialize())); if (hist.undo.length > 50) hist.undo.shift(); hist.redo.length = 0; updateButtons(); }
  function loadData(d, animate) {
    if (!d || !Array.isArray(d.f)) return false;
    if (Vase.SHAPES[d.s]) S.shape = d.s;
    if (Vase.MATS[d.m]) S.mat = d.m;
    state.V = Vase.metrics(S.shape);
    const base = nowT();
    state.stems = d.f.filter(a => FLOWERS[a[0]]).map((a, i) => hydrate({ type: a[0], color: COLORS[a[1]] ? a[1] : 'pink', x: a[2], y: a[3], scale: a[4], seed: a[5], t0: animate ? base + 0.1 + i * 0.12 : -999 }));
    state.sel = null;
    syncControls();
    return true;
  }
  function undo() { if (!hist.undo.length) return; hist.redo.push(JSON.stringify(serialize())); loadData(JSON.parse(hist.undo.pop()), false); changed(); }
  function redo() { if (!hist.redo.length) return; hist.undo.push(JSON.stringify(serialize())); loadData(JSON.parse(hist.redo.pop()), false); changed(); }

  let saveTimer = 0;
  function changed() {
    updateBouquet(); updateInspector(); updateButtons(); tip.hidden = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => store.set('af.state', serialize()), 350);
  }

  /* -------------------------------------------------------------- views */
  const stage = $('#stage'), canvas = $('#ascii'), glowEl = $('#glow');
  const view = new AsciiView({ canvas, buf: glowEl, designW: DW, designH: DH, K: 3, glyph: S.glyph, shimmer: S.shimmer });
  const dprOf = () => Math.min(window.devicePixelRatio || 1, 2);
  function resizeMain() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    view.resize(w, h, S.cols, dprOf());
  }
  new ResizeObserver(resizeMain).observe(stage);

  /* ----------------------------------------------------- scene rendering */
  function updateStems(now) {
    const o = { wind: S.wind, speed: S.speed };
    for (const s of state.stems) {
      prepare(s, state.V, now, o);
      if (!s._bloomed && s._st.b >= 1) { s._bloomed = true; if (S.spark) burst(s); }
    }
    const p = state.preview;
    if (p) prepare(p, state.V, now, { wind: 0, speed: 1 });
  }
  const alphaOf = s => (s._ghost ? 0.32 : s.preview ? 0.78 : 1);

  function floorPetals(ctx) {
    let n = 0;
    for (const s of state.stems) {
      if (n >= 8) break;
      if (FLOWERS[s.type].role === 'foliage' || !s._st || s._st.b < 1) continue;
      const rn = s.rn;
      const x = 500 + (rn[3] - 0.5) * 2 * (state.V.maxHW + 150), y = Vase.FLOOR + 6 + rn[4] * 14;
      ctx.save(); ctx.translate(x, y); ctx.rotate((rn[5] - 0.5) * 1.2);
      ctx.beginPath(); ctx.ellipse(0, 0, 20, 8.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = s._st.pal.col(0, 0, 0.9); ctx.fill();
      ctx.restore(); n++;
    }
  }

  function drawScene(ctx, now) {
    const V = state.V;
    Vase.drawBack(ctx, V, S.mat);
    floorPetals(ctx);
    for (const s of state.stems) { drawStem(ctx, s, alphaOf(s)); if (FLOWERS[s.type].role === 'foliage') drawHead(ctx, s, alphaOf(s), now); }
    const p = state.preview;
    if (p) { drawStem(ctx, p, alphaOf(p)); if (FLOWERS[p.type].role === 'foliage') drawHead(ctx, p, alphaOf(p), now); }
    Vase.drawFront(ctx, V, S.mat, now);
    for (const s of state.stems) if (FLOWERS[s.type].role !== 'foliage') drawHead(ctx, s, alphaOf(s), now);
    if (p && FLOWERS[p.type].role !== 'foliage') drawHead(ctx, p, alphaOf(p), now);
  }

  /* ----------------------------------------------------------- particles */
  const SPARK = ['*', '+', '.', "'", '`', 'o', '·'];
  function burst(s) {
    const S_ = s._st; if (!S_ || particles.length > 150) return;
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 90;
      particles.push({ x: S_.hx, y: S_.hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: 0.9 + Math.random() * 0.8, max: 1.7, ch: SPARK[(Math.random() * SPARK.length) | 0], col: S_.pal.col(20, -6), a: 1 });
    }
  }
  function updateParticles(dt) {
    if (!S.spark) { particles.length = 0; return; }
    if (Math.random() < dt * 7 && particles.length < 120) {
      const c = state.stems.filter(s => s._st && s._st.b >= 1 && FLOWERS[s.type].role !== 'foliage');
      if (c.length) {
        const s = c[(Math.random() * c.length) | 0], R = s._st.R;
        particles.push({ x: s._st.hx + (Math.random() - 0.5) * R, y: s._st.hy + (Math.random() - 0.5) * R * 0.6, vx: (Math.random() - 0.5) * 16, vy: -(22 + Math.random() * 26), life: 2.6, max: 2.6, ch: Math.random() < 0.5 ? '.' : '*', col: s._st.pal.col(26, -10), a: 1 });
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt; if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 0.8 * dt; p.vy *= 1 - 0.5 * dt;
      p.a = clamp(p.life / p.max * 1.8, 0, 1);
    }
  }

  /* ------------------------------------------------------- coordinates */
  const rectOf = () => stage.getBoundingClientRect();
  function toDesign(cx, cy) { const r = rectOf(); return { x: (cx - r.left) / r.width * DW, y: (cy - r.top) / r.height * DH }; }
  const inStage = (cx, cy, pad = 0) => { const r = rectOf(); return cx >= r.left - pad && cx <= r.right + pad && cy >= r.top - pad && cy <= r.bottom + pad; };
  function pickAt(p) {
    for (let i = state.stems.length - 1; i >= 0; i--) {
      const s = state.stems[i];
      if (!s._st || s._st.g < 0.55) continue;
      if (Math.hypot(s._hx - p.x, s._hy - p.y) < s._hr * 0.95) return s;
    }
    return null;
  }

  /* ----------------------------------------------------- stage pointer */
  const tip = $('#tip'), ring = $('#ring'), selBar = $('#selBar');
  let drag = null;
  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('.sel-bar')) return;
    const p = toDesign(e.clientX, e.clientY), s = pickAt(p);
    stage.focus({ preventScroll: true });
    if (!s) { if (state.sel) { state.sel = null; changed(); } return; }
    stage.setPointerCapture(e.pointerId);
    if (state.sel !== s.id) { state.sel = s.id; changed(); }
    drag = { id: s.id, dx: s._hx - p.x, dy: s._hy - p.y, moved: false, startX: e.clientX, startY: e.clientY, pid: e.pointerId };
    tip.hidden = true;
  });
  stage.addEventListener('pointermove', e => {
    const p = toDesign(e.clientX, e.clientY);
    if (drag) {
      const s = state.stems.find(t => t.id === drag.id); if (!s) return;
      if (!drag.moved) {
        if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 4) return;
        drag.moved = true; pushHistory(); stage.classList.add('dragging'); document.body.classList.add('is-dragging');
        const i = state.stems.indexOf(s); state.stems.splice(i, 1);
        if (FLOWERS[s.type].role === 'foliage') { const j = state.stems.findIndex(t => FLOWERS[t.type].role !== 'foliage'); state.stems.splice(j < 0 ? state.stems.length : j, 0, s); } else state.stems.push(s);
      }
      const out = !inStage(e.clientX, e.clientY, 6);
      drag.remove = out; s._ghost = out; stage.classList.toggle('danger', out);
      s.x = p.x + drag.dx; s.y = p.y + drag.dy;
      const def = FLOWERS[s.type], R = def.r * s.scale;
      // keep the flower's centre where the pointer drags it; stem tip derives from it
      const mx = R * 0.6 + 26;
      s.x = clamp(s.x, mx, DW - mx);
      s.y = clamp(s.y, 40 + R * (0.6 + def.ay * 0.9), state.V.mouthY - 40 - R * (0.3 + def.ay));
      return;
    }
    // hover
    const s = pickAt(p);
    state.stems.forEach(t => (t._hover = false));
    if (s) {
      s._hover = true; stage.classList.add('hover');
      const d = FLOWERS[s.type], r = rectOf();
      tip.innerHTML = `<b>${d.name} · ${COLORS[s.color].label}</b><span>${d.meaning}</span>`;
      tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; tip.hidden = false;
    } else { stage.classList.remove('hover'); tip.hidden = true; }
  });
  function endDrag(e) {
    if (!drag) return;
    const s = state.stems.find(t => t.id === drag.id);
    if (s && drag.moved && drag.remove) { state.stems = state.stems.filter(t => t !== s); state.sel = null; toast('Removed ' + FLOWERS[s.type].name.toLowerCase()); }
    if (s) s._ghost = false;
    stage.classList.remove('dragging', 'danger'); document.body.classList.remove('is-dragging');
    if (drag.moved) changed();
    drag = null;
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('pointerleave', () => { tip.hidden = true; stage.classList.remove('hover'); state.stems.forEach(t => (t._hover = false)); });
  stage.addEventListener('wheel', e => {
    const p = toDesign(e.clientX, e.clientY), s = pickAt(p);
    if (!s) return;
    e.preventDefault();
    if (!e.__push && !stage._wheelT) pushHistory();
    clearTimeout(stage._wheelT); stage._wheelT = setTimeout(() => { stage._wheelT = 0; changed(); }, 250);
    s.scale = clamp(s.scale * (e.deltaY < 0 ? 1.05 : 0.95), 0.45, 1.9); clampHead(s);
    state.sel = s.id;
  }, { passive: false });
  stage.addEventListener('dblclick', e => { const s = pickAt(toDesign(e.clientX, e.clientY)); if (s) removeStem(s); });
  stage.addEventListener('contextmenu', e => { const s = pickAt(toDesign(e.clientX, e.clientY)); if (s) { e.preventDefault(); removeStem(s); } });

  function removeStem(s) { pushHistory(); state.stems = state.stems.filter(t => t !== s); if (state.sel === s.id) state.sel = null; changed(); }
  window.addEventListener('keydown', e => {
    if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range') return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && selected()) { e.preventDefault(); removeStem(selected()); }
    else if (e.key === 'Escape' && state.sel) { state.sel = null; changed(); }
  });

  /* selection overlay + floating toolbar */
  selBar.querySelector('[data-act="front"]').innerHTML = ICON.front;
  selBar.querySelector('[data-act="remove"]').innerHTML = ICON.trash;
  selBar.addEventListener('pointerdown', e => e.stopPropagation());
  selBar.addEventListener('click', e => {
    const b = e.target.closest('button'), s = selected(); if (!b || !s) return;
    const a = b.dataset.act;
    if (a === 'remove') return removeStem(s);
    pushHistory();
    if (a === 'bigger') { s.scale = clamp(s.scale * 1.12, 0.45, 1.9); clampHead(s); }
    if (a === 'smaller') { s.scale = clamp(s.scale / 1.12, 0.45, 1.9); clampHead(s); }
    if (a === 'front') { state.stems = state.stems.filter(t => t !== s); state.stems.push(s); }
    changed();
  });
  function updateOverlay() {
    const s = selected();
    if (!s || !s._st || drag) { ring.hidden = true; selBar.hidden = true; return; }
    const w = view.cssW, h = view.cssH;
    const x = s._hx / DW * w, y = s._hy / DH * h, d = s._hr * 2.25 / DW * w;
    ring.hidden = false;
    ring.style.width = ring.style.height = d + 'px';
    ring.style.left = x + 'px'; ring.style.top = y + 'px';
    selBar.hidden = false;
    const by = Math.min(h - 44, y + d / 2 + 8);
    selBar.style.left = clamp(x, 70, w - 70) + 'px'; selBar.style.top = by + 'px';
  }

  /* ------------------------------------------------------ shelf (cards) */
  const cards = [];
  const cardsEl = $('#cards');
  const FILTERS = [['all', 'All'], ['focal', 'Showpieces'], ['support', 'Supporting'], ['green', 'Fillers & greens']];
  function buildShelf() {
    const fe = $('#filters');
    FILTERS.forEach(([k, label], i) => {
      const b = el('button', 'filter', label); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === 0);
      b.onclick = () => { fe.querySelectorAll('.filter').forEach(x => x.setAttribute('aria-selected', x === b)); cards.forEach(c => { const r = FLOWERS[c.type].role; c.el.style.display = k === 'all' || (k === 'focal' && r === 'focal') || (k === 'support' && (r === 'mid' || r === 'spike')) || (k === 'green' && (r === 'filler' || r === 'foliage')) ? '' : 'none'; }); };
      fe.appendChild(b);
    });
    ORDER.forEach(type => {
      const def = FLOWERS[type];
      const c = { type, color: def.colors[0], el: el('div', 'card') };
      c.el.tabIndex = 0; c.el.setAttribute('role', 'button'); c.el.setAttribute('aria-label', `${def.name}: ${def.meaning}. Press Enter to add.`);
      const cv = el('canvas'); c.canvas = cv;
      c.el.appendChild(cv);
      c.el.appendChild(el('div', 'nm', `<span>${def.name}</span><small>${def.role === 'focal' ? 'star' : def.role}</small>`));
      c.el.appendChild(el('div', 'mn', def.meaning));
      const dots = el('div', 'dots');
      def.colors.slice(0, 6).forEach(cn => {
        const d = el('button', 'dot'); d.type = 'button'; d.style.background = cssColor(cn); d.title = COLORS[cn].label; d.setAttribute('aria-label', COLORS[cn].label); d.setAttribute('aria-pressed', cn === c.color);
        d.addEventListener('pointerdown', e => e.stopPropagation());
        d.onclick = e => { e.stopPropagation(); c.color = cn; dots.querySelectorAll('.dot').forEach(x => x.setAttribute('aria-pressed', x === d)); renderCard(c, 1); };
        dots.appendChild(d);
      });
      c.el.appendChild(dots);
      c.view = new AsciiView({ canvas: cv, designW: 260, designH: 300, K: 3, glyph: 'letters', shimmer: 0 });
      c.el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') c.anim = nowT(); });
      c.el.addEventListener('pointerleave', () => { if (c.anim) { c.anim = 0; renderCard(c, 1); } });
      c.el.addEventListener('pointerdown', e => startCardDrag(e, c));
      c.el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); quickAdd(c.type, c.color); } });
      cardsEl.appendChild(c.el);
      cards.push(c);
    });
  }
  function layoutCards() {
    cards.forEach(c => {
      const w = Math.max(80, c.el.clientWidth - 12);
      c.view.resize(w, w * 300 / 260, Math.round(clamp(w / 3.3, 30, 50)), dprOf());
      renderCard(c, 1);
    });
  }
  function renderCard(c, force) { const t = nowT(); c.view.render(ctx => renderThumb(ctx, c.type, c.color, force, t), t, null); }

  /* --------------------------------------------------------- card drag */
  const ghost = $('#ghost'), ghostCv = ghost.querySelector('canvas'), ghostCtx = ghostCv.getContext('2d');
  function startCardDrag(e, c) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    let dragging = false;
    const preview = hydrate({ type: c.type, color: c.color, x: 500, y: 300, scale: 1, seed: 0.31, t0: -999, force: 1, preview: true });
    const move = ev => {
      if (ev.pointerId !== start.id) return;
      if (!dragging && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 7) {
        dragging = true; document.body.classList.add('is-dragging');
        ghostCtx.clearRect(0, 0, 140, 160); ghostCtx.drawImage(c.canvas, 0, 0, 140, 160); ghost.classList.add('on');
      }
      if (!dragging) return;
      ev.preventDefault();
      ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
      const over = inStage(ev.clientX, ev.clientY);
      stage.classList.toggle('dropping', over); ghost.classList.toggle('hidden', over);
      if (over) {
        const p = toDesign(ev.clientX, ev.clientY);
        preview.type = c.type; preview.color = c.color; preview.x = p.x; preview.y = p.y; clampHead(preview);
        state.preview = preview;
      } else state.preview = null;
    };
    const finish = ev => {
      if (ev.pointerId !== start.id) return;
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', finish); window.removeEventListener('pointercancel', finish);
      document.body.classList.remove('is-dragging'); ghost.classList.remove('on', 'hidden'); stage.classList.remove('dropping');
      const over = dragging && ev.type === 'pointerup' && inStage(ev.clientX, ev.clientY);
      state.preview = null;
      if (over) {
        const p = toDesign(ev.clientX, ev.clientY);
        pushHistory();
        const s = addStem(c.type, c.color, p.x, p.y);
        state.sel = s.id; changed(); toast(`${FLOWERS[c.type].name} added: ${FLOWERS[c.type].meaning.toLowerCase()}`);
      } else if (!dragging && ev.type === 'pointerup') quickAdd(c.type, c.color);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  }
  function quickAdd(type, color) {
    const def = FLOWERS[type];
    pushHistory();
    const spot = Bloomer.bestSpot(def, 1, state.stems, state.V);
    const s = addStem(type, color, spot.x, spot.y);
    state.sel = s.id; changed();
    toast(`${def.name} added · ${def.meaning}`);
  }

  /* ---------------------------------------------------------- controls */
  const shapeRow = $('#shapeRow'), matRow = $('#matRow'), glyphRow = $('#glyphRow');
  const GLYPH_LABEL = { classic: 'Classic', letters: 'Letters', code: 'Code', binary: 'Binary', words: 'My words' };
  function buildControls() {
    Vase.SHAPE_ORDER.forEach(k => {
      const b = el('button', 'shape-btn', `<svg viewBox="0 0 44 48"><path d="${Vase.svgPath(k)}"/></svg><span>${Vase.SHAPES[k].label}</span>`);
      b.type = 'button'; b.dataset.k = k; b.title = Vase.SHAPES[k].label + ' vase';
      b.onclick = () => { pushHistory(); setVase({ shape: k }); changed(); };
      shapeRow.appendChild(b);
    });
    Vase.MAT_ORDER.forEach(k => {
      const b = el('button', 'sw'); b.type = 'button'; b.dataset.k = k; b.title = Vase.MATS[k].label; b.setAttribute('aria-label', Vase.MATS[k].label + ' material');
      b.style.background = Vase.MATS[k].glass ? 'linear-gradient(135deg, #bfe3ff 0 45%, #5aa0e8 45%)' : Vase.matCss(k);
      b.onclick = () => { setVase({ mat: k }); changed(); };
      matRow.appendChild(b);
    });
    GLYPH_SETS.forEach(k => { const b = el('button', null, GLYPH_LABEL[k]); b.type = 'button'; b.dataset.k = k; b.onclick = () => { S.glyph = k; view.glyph = k; syncControls(); saveSettings(); }; glyphRow.appendChild(b); });
    const bind = (id, key, fmt, apply) => {
      const i = $('#' + id), o = $('#' + id + 'Out');
      i.value = S[key]; o.textContent = fmt(S[key]);
      i.addEventListener('input', () => { S[key] = +i.value; o.textContent = fmt(S[key]); if (apply) apply(); saveSettings(); });
    };
    bind('detail', 'cols', v => v, resizeMain);
    bind('wind', 'wind', v => v.toFixed(1));
    bind('shimmer', 'shimmer', v => v.toFixed(2), () => (view.shimmer = S.shimmer));
    bind('speed', 'speed', v => v.toFixed(1) + '×');
    const gt = $('#glowToggle'), st = $('#sparkToggle');
    gt.checked = S.glow; st.checked = S.spark;
    gt.onchange = () => { S.glow = gt.checked; glowEl.classList.toggle('off', !S.glow); saveSettings(); };
    st.onchange = () => { S.spark = st.checked; saveSettings(); };
    glowEl.classList.toggle('off', !S.glow);
    $('#surpriseBtn').innerHTML = ICON.dice;
  }
  const saveSettings = () => store.set('af.settings', S);
  function setVase(o) {
    if (o.shape) { S.shape = o.shape; state.V = Vase.metrics(S.shape); state.stems.forEach(clampHead); }
    if (o.mat) S.mat = o.mat;
    syncControls(); saveSettings();
  }
  function syncControls() {
    shapeRow.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === S.shape));
    matRow.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === S.mat));
    glyphRow.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === S.glyph));
    view.glyph = S.glyph;
  }

  /* ---------------------------------------------------------- inspector */
  function updateInspector() {
    const s = selected(), body = $('#inspectorBody');
    if (!s) { body.className = 'inspector-empty'; body.textContent = 'Click a flower in the bouquet to recolour, resize or remove it. Drag to move it, or drag it off the canvas to remove it.'; return; }
    const def = FLOWERS[s.type];
    body.className = '';
    body.innerHTML = `<div class="insp-title"><b>${def.name}</b><span>${COLORS[s.color].label}</span></div>
      <div class="insp-meaning">${def.meaning} · ${def.season}</div>
      <div class="swatch-row" id="inspSw" style="margin:0 0 12px"></div>
      <label class="slider-inline"><span>Size</span><input type="range" id="inspSize" min="0.45" max="1.9" step="0.02"></label>
      <div class="insp-actions"><button class="btn" data-a="dup">Duplicate</button><button class="btn" data-a="front">To front</button><button class="btn" data-a="del">Remove</button></div>`;
    const sw = body.querySelector('#inspSw');
    (def.role === 'foliage' ? FOLIAGE_COLORS : COLOR_ORDER).forEach(cn => {
      const b = el('button', 'sw'); b.type = 'button'; b.style.background = cssColor(cn); b.title = COLORS[cn].label; b.setAttribute('aria-label', COLORS[cn].label); b.setAttribute('aria-pressed', cn === s.color);
      b.onclick = () => { pushHistory(); s.color = cn; changed(); };
      sw.appendChild(b);
    });
    const sz = body.querySelector('#inspSize'); sz.value = s.scale;
    sz.addEventListener('pointerdown', () => pushHistory());
    sz.addEventListener('input', () => { s.scale = +sz.value; clampHead(s); });
    body.querySelector('.insp-actions').onclick = e => {
      const a = e.target.dataset.a; if (!a) return;
      if (a === 'del') return removeStem(s);
      pushHistory();
      if (a === 'front') { state.stems = state.stems.filter(t => t !== s); state.stems.push(s); }
      if (a === 'dup') { const n = addStem(s.type, s.color, s.x + 46, s.y + 34, { scale: s.scale }); state.sel = n.id; }
      changed();
    };
  }

  /* ------------------------------------------------- bouquet + readout */
  function updateBouquet() {
    const sum = Bloomer.summarize(state.stems), box = $('#bouquetList');
    box.innerHTML = '';
    if (!sum.length) box.innerHTML = '<div class="inspector-empty">The vase is empty. Describe a bouquet above, or drag a flower in.</div>';
    sum.forEach(r => box.appendChild(el('div', 'row', `<i style="background:${cssColor(r.color)}"></i><b>${r.n}×</b><span>${COLORS[r.color].label.toLowerCase()} ${FLOWERS[r.type].name.toLowerCase()}</span>`)));
    const ro = $('#readout');
    const tags = sum.map(r => `<span class="tag"><i style="background:${cssColor(r.color)}"></i>${r.n} × ${COLORS[r.color].label.toLowerCase()} ${FLOWERS[r.type].name.toLowerCase()}</span>`).join('');
    const vase = `<span class="tag"><i style="background:${Vase.matCss(S.mat)}"></i>${Vase.MATS[S.mat].label.toLowerCase()} ${Vase.SHAPES[S.shape].label.toLowerCase()} ${S.shape === 'wrap' ? 'paper' : 'vase'}</span>`;
    ro.innerHTML = (sum.length ? tags + vase : '') + (state.note ? `<span class="note">${state.note}</span>` : '');
    canvas.setAttribute('aria-label', 'ASCII bouquet: ' + (sum.map(r => `${r.n} ${COLORS[r.color].label} ${FLOWERS[r.type].name}`).join(', ') || 'empty vase'));
    view.text = [...new Set(sum.map(r => FLOWERS[r.type].name))].join(' ') + ' ' + (lastPrompt || '');
  }
  function updateButtons() {
    $('#undoBtn').disabled = !hist.undo.length; $('#redoBtn').disabled = !hist.redo.length; $('#clearBtn').disabled = !state.stems.length;
  }

  /* ------------------------------------------------------------- prompt */
  let lastPrompt = '';
  const input = $('#promptInput');
  function bloomFromText(text) {
    text = text.trim().replace(/\s+/g, ' ');
    const spec = Bloomer.parse(text);
    pushHistory();
    if (spec.vase.shape || spec.vase.mat) setVase(spec.vase);
    const ex = Bloomer.expand(spec);
    const laid = Bloomer.layout(ex.list, state.V);
    const base = nowT();
    state.stems = laid.map(l => hydrate({ ...l, t0: base + l.t0 }));
    state.sel = null; lastPrompt = text;
    if (!spec.items.length && !spec.moods.length) state.note = "I didn't spot a flower name, so here is a surprise bouquet. Try “red roses”, “spring tulips” or “wild meadow”.";
    else if (!spec.items.length && spec.moods.length) state.note = `Mood read as “${spec.moods.join(' + ')}” — flowers picked to match.`;
    else state.note = '';
    changed();
  }
  $('#promptForm').addEventListener('submit', e => { e.preventDefault(); const v = input.value.trim(); bloomFromText(v || Bloomer.EXAMPLES[(Math.random() * Bloomer.EXAMPLES.length) | 0]); if (!v) input.value = lastPrompt; });
  $('#surpriseBtn').addEventListener('click', () => { const t = Bloomer.EXAMPLES[(Math.random() * Bloomer.EXAMPLES.length) | 0]; input.value = t; bloomFromText(t); });
  const chipsEl = $('#chips');
  Bloomer.EXAMPLES.slice(0, 9).forEach(t => { const b = el('button', 'chip', t.length > 34 ? t.slice(0, 32).replace(/\s\S*$/, '') + '…' : t); b.type = 'button'; b.title = t; b.onclick = () => { input.value = t; bloomFromText(t); }; chipsEl.appendChild(b); });
  let phI = 0;
  setInterval(() => { if (document.activeElement !== input) { phI = (phI + 1) % Bloomer.EXAMPLES.length; input.placeholder = Bloomer.EXAMPLES[phI]; } }, 3800);

  /* ----------------------------------------------------------- actions */
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2200); }
  $('#undoBtn').onclick = undo; $('#redoBtn').onclick = redo;
  $('#replayBtn').onclick = () => { const b = nowT() + 0.1; state.stems.forEach((s, i) => { s.t0 = b + i * 0.11; s._bloomed = false; }); particles.length = 0; };
  $('#clearBtn').onclick = () => { pushHistory(); state.stems = []; state.sel = null; state.note = ''; changed(); };
  const encode = () => btoa(unescape(encodeURIComponent(JSON.stringify(serialize())))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const decode = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return JSON.parse(decodeURIComponent(escape(atob(s)))); };
  async function copy(text, ok) { try { await navigator.clipboard.writeText(text); toast(ok); } catch (e) { window.prompt('Copy this:', text); } }
  $('#shareBtn').onclick = () => copy(location.origin + location.pathname + '#b=' + encode(), 'Link copied. Anyone opening it sees your bouquet.');
  $('#copyBtn').onclick = () => copy(view.toText(), 'ASCII copied as plain text');
  $('#pngBtn').onclick = () => {
    const c = document.createElement('canvas');
    const v = new AsciiView({ canvas: c, designW: DW, designH: DH, K: 3, glyph: S.glyph, shimmer: 0 });
    v.text = view.text;
    v.resize(view.cssW, view.cssH, view.cols, Math.max(2, 2000 / view.cssW));
    const t = nowT(); v.render(ctx => drawScene(ctx, t), t, S.spark ? particles : null);
    const out = document.createElement('canvas'); out.width = c.width; out.height = c.height;
    const o = out.getContext('2d'); o.fillStyle = '#050406'; o.fillRect(0, 0, out.width, out.height);
    if (S.glow && 'filter' in o) { o.filter = `blur(${out.width / 70}px) saturate(1.35) brightness(1.1)`; o.globalAlpha = 0.6; o.globalCompositeOperation = 'screen'; o.drawImage(v.buf, 0, 0, out.width, out.height); o.filter = 'none'; o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; }
    o.drawImage(c, 0, 0);
    out.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'ascii-bouquet.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('Saved ascii-bouquet.png'); });
  };

  /* --------------------------------------------------------- main loop */
  let last = 0, ema = 0, skip = false, fn = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    const now = ts / 1000; fn++;
    if (skip && fn % 2) return;
    const t0 = performance.now(), dt = Math.min(0.06, now - last || 0.016); last = now;
    if (!view.cols) return;
    updateStems(now); updateParticles(dt);
    view.render(ctx => drawScene(ctx, now), now, S.spark ? particles : null);
    updateOverlay();
    const hc = cards.find(c => c.anim);
    if (hc) { const k = ((now - hc.anim) % 3.2) / 1.9; renderCard(hc, clamp(k, 0, 1)); }
    ema = ema * 0.92 + (performance.now() - t0) * 0.08; skip = ema > 14;
  }

  /* -------------------------------------------------------------- init */
  buildShelf(); buildControls(); syncControls(); updateButtons();
  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(layoutCards, 150); });
  const ready = () => {
    layoutCards(); resizeMain();
    let loaded = false;
    const h = location.hash.match(/#b=([\w-]+)/);
    if (h) { try { loaded = loadData(decode(h[1]), true); } catch (e) { /* ignore */ } }
    if (!loaded) { const d = store.get('af.state'); if (d && d.f && d.f.length) loaded = loadData(d, true); }
    if (!loaded) { const t = 'nine lilies in pink, red, white, orange, yellow and purple with a little baby\'s breath'; input.value = t; bloomFromText(t); hist.undo.length = 0; }
    changed(); updateButtons();
    requestAnimationFrame(frame);
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => requestAnimationFrame(ready)); else requestAnimationFrame(ready);

  window.AF = { state, S, bloomFromText, view, addStem, drawScene };
})();
