/* ---------------------------------------------------------------------------
 * js/darkroom.js
 * draft-darkroom.html: a contact sheet you search by meaning.
 *
 *   1. Concept index and the search itself (spreading activation, 3 hops,
 *      0.5 decay, noisy-or scoring per frame)
 *   2. The sheet: strips of film built from window.DARKROOM + window.PHOTOS
 *   3. The exposure loop: one rAF that moves a roaming safelight and eases
 *      every frame toward its target exposure (compositor-only: opacity)
 *   4. Readout, grease-pencil marks, "how it works" trace
 *   5. The concept graph (canvas) showing the activation travelling
 *   6. The enlarger (native <dialog>)
 *
 * No dependencies. Reduced motion collapses every loop to a single render.
 * ------------------------------------------------------------------------- */
(function () {
  'use strict';

  var D = window.DARKROOM;
  if (!D) return;

  var doc = document, root = doc.documentElement;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var PH = {};
  (window.PHOTOS || []).forEach(function (p) { PH[p.slug] = p; });

  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var COARSE = window.matchMedia('(pointer: coarse)').matches;
  function reduced() { return reduceMQ.matches || root.getAttribute('data-motion') === 'reduced'; }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fix2(n) { return n.toFixed(2); }
  function el(tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function lev(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      }
      var t = prev; prev = cur; cur = t;
    }
    return prev[n];
  }

  /* ======================================================================
     1. Concept index and search
     ====================================================================== */
  var C = {}, ITEM = {}, adj = {}, lex = {}, itemLex = {}, stopSet = {};
  D.concepts.forEach(function (c) { C[c.id] = c; adj[c.id] = []; });
  D.items.forEach(function (it, i) { it.index = i; ITEM[it.id] = it; });
  D.edges.forEach(function (e) { adj[e[0]].push([e[1], e[2]]); adj[e[1]].push([e[0], e[2]]); });
  D.stop.forEach(function (w) { stopSet[w] = 1; });

  /* A deliberately small stemmer. It only has to make the lexicon and the
     query meet in the middle: hiking/hike, builds/building/build. */
  function stem(w) {
    w = String(w).toLowerCase().replace(/[^a-z0-9]/g, '');
    if (w.length > 3) {
      w = w.replace(/ies$/, 'y');
      if (!/(ss|us|is)$/.test(w)) w = w.replace(/s$/, '');
    }
    if (w.length > 4) w = w.replace(/(ing|ed)$/, '');
    if (w.length > 3) w = w.replace(/e$/, '');
    if (w.length > 3) w = w.replace(/([^aeiou])\1$/, '$1');
    return w;
  }
  function stemPhrase(p) { return p.split(' ').map(stem).join(' '); }
  function addTo(map, key, id) { var a = map[key] || (map[key] = []); if (a.indexOf(id) < 0) a.push(id); }

  D.concepts.forEach(function (c) {
    c.words.forEach(function (w) { addTo(lex, stemPhrase(w), c.id); });
    addTo(lex, stemPhrase(c.label), c.id);
  });
  D.items.forEach(function (it) {
    (it.words || []).forEach(function (w) { addTo(itemLex, stemPhrase(w), it.id); });
    addTo(itemLex, stemPhrase(it.name), it.id);
  });
  var lexKeys = Object.keys(lex).concat(Object.keys(itemLex));

  /* Resolve one stemmed word or phrase to concept hits and item (name) hits. */
  function resolve(st, partialOk) {
    var out = { c: {}, i: {} }, k, s;
    function put(map, id, v) { if (!(map[id] >= v)) map[id] = v; }
    if (lex[st]) lex[st].forEach(function (id) { put(out.c, id, 1); });
    if (itemLex[st]) itemLex[st].forEach(function (id) { put(out.i, id, 1); });
    if (Object.keys(out.c).length || Object.keys(out.i).length) return out;
    if (st.length >= 4 && partialOk) {
      Object.keys(lex).forEach(function (key) {
        if (key.length > st.length && key.indexOf(st) === 0) lex[key].forEach(function (id) { put(out.c, id, 0.7); });
      });
      Object.keys(itemLex).forEach(function (key) {
        if (key.length > st.length && key.indexOf(st) === 0) itemLex[key].forEach(function (id) { put(out.i, id, 0.7); });
      });
    }
    if (!Object.keys(out.c).length && !Object.keys(out.i).length && st.length >= 5 && st.indexOf(' ') < 0) {
      lexKeys.forEach(function (key) {
        if (Math.abs(key.length - st.length) > 2) return;
        var d = lev(st, key);
        s = d <= 1 ? 0.6 : (d <= 2 && st.length >= 8 ? 0.5 : 0);
        if (!s) return;
        (lex[key] || []).forEach(function (id) { put(out.c, id, s); });
        (itemLex[key] || []).forEach(function (id) { put(out.i, id, s); });
      });
    }
    return out;
  }

  function tokenize(q) {
    return q.toLowerCase().split(/[^a-z0-9]+/).filter(function (t) { return t && !stopSet[t]; });
  }

  var DECAY = 0.5, HOPS = 3;

  function search(q) {
    var toks = tokenize(q);
    var seeds = {}, itemSeeds = {}, heard = 0, i;
    for (i = 0; i < toks.length; i++) {
      var st = stem(toks[i]), hit = null, word = toks[i], last = i === toks.length - 1;
      if (i < toks.length - 1) {
        var bi = resolve(st + ' ' + stem(toks[i + 1]), false);
        if (Object.keys(bi.c).length || Object.keys(bi.i).length) { hit = bi; word = toks[i] + ' ' + toks[i + 1]; i++; }
      }
      if (!hit) hit = resolve(st, last);
      var any = false;
      Object.keys(hit.c).forEach(function (id) {
        any = true;
        if (!seeds[id] || seeds[id].s < hit.c[id]) seeds[id] = { s: hit.c[id], word: word };
      });
      Object.keys(hit.i).forEach(function (id) {
        any = true;
        if (!itemSeeds[id] || itemSeeds[id].s < hit.i[id]) itemSeeds[id] = { s: hit.i[id], word: word };
      });
      if (any) heard++;
    }

    var act = {}, parent = {}, depth = {};
    var frontier = Object.keys(seeds);
    frontier.forEach(function (c) { act[c] = seeds[c].s; parent[c] = null; depth[c] = 0; });
    for (var h = 1; h <= HOPS; h++) {
      var next = [];
      frontier.forEach(function (c) {
        adj[c].forEach(function (pair) {
          var n = pair[0], v = act[c] * pair[1] * DECAY;
          if (v > (act[n] || 0) + 1e-6 && !(n in seeds && seeds[n].s >= v)) {
            act[n] = v; parent[n] = c; depth[n] = h; next.push(n);
          }
        });
      });
      frontier = next;
    }

    var scores = D.items.map(function (it) {
      var contrib = [], miss = 1, minDepth = 99;
      Object.keys(it.concepts).forEach(function (c) {
        if (!act[c]) return;
        var v = act[c] * it.concepts[c];
        contrib.push({ c: c, v: v });
        miss *= 1 - Math.min(v, 0.94);   // cap, so a frame matching more of the query always beats one that saturates early
        if (depth[c] < minDepth) minDepth = depth[c];
      });
      if (itemSeeds[it.id]) {
        var nv = itemSeeds[it.id].s;
        contrib.push({ name: itemSeeds[it.id].word, v: nv });
        miss *= 1 - Math.min(nv, 0.94);
        minDepth = Math.min(minDepth, 0);
      }
      contrib.sort(function (a, b) { return b.v - a.v; });
      return { item: it, score: 1 - miss, contrib: contrib, depth: (minDepth === 99 ? 3 : minDepth) + 1 };
    });
    var ranked = scores.slice().sort(function (a, b) { return b.score - a.score; });
    var top = ranked[0].score;
    var conf = Math.min(1, top / 0.5);
    ranked.forEach(function (r, idx) {
      r.rank = idx;
      var ratio = top > 0 ? r.score / top : 0;
      r.e = r.score < 0.05 ? 0.05 : 0.07 + 0.93 * Math.pow(ratio, 1.5) * conf;
    });
    var empty = top < 0.12;
    var matched = empty ? [] : ranked.filter(function (r) { return r.score >= Math.max(0.2, top * 0.4); }).slice(0, 6);

    return {
      q: q, tokens: toks, heard: heard, seeds: seeds, itemSeeds: itemSeeds,
      act: act, parent: parent, depth: depth,
      byId: scores.reduce(function (m, r) { m[r.item.id] = r; return m; }, {}),
      ranked: ranked, matched: matched, top: top, empty: empty
    };
  }

  function chain(res, c) {
    var path = [], cur = c;
    while (cur != null) { path.unshift(cur); cur = res.parent[cur]; }
    var parts = path.map(function (id) { return C[id].label; });
    var seed = res.seeds[path[0]];
    if (seed && stem(seed.word) !== stem(C[path[0]].label)) parts[0] = seed.word + ' = ' + parts[0];
    return parts.join(' > ');
  }
  function traceText(res, r) {
    var bits = [], roots = {};
    r.contrib.forEach(function (x) {
      if (bits.length >= 2) return;
      if (x.name) { bits.push('name: ' + x.name); return; }
      var cur = x.c, root = cur;
      while (res.parent[cur] != null) { cur = res.parent[cur]; }
      root = cur;
      if (roots[root]) return;       // same query word already explained
      roots[root] = 1;
      bits.push(chain(res, x.c));
    });
    return bits.join('   +   ');
  }

  /* ======================================================================
     2. The sheet
     ====================================================================== */
  var KIND_LABEL = { photo: 'photograph', project: 'project', job: 'experience', writing: 'writing', contact: 'contact' };

  /* Value-noise ASCII for the project frames: the site's ASCII terrain, in miniature. */
  function asciiField(cols, rows, seed, ramp, scale, warp) {
    function hash(x, y) { var s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); }
    function vnoise(x, y) {
      var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      var a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    function fbm(x, y) { return vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15; }
    var out = '';
    for (var r = 0; r < rows; r++) {
      var line = '';
      for (var c = 0; c < cols; c++) {
        var x = c * scale, y = r * scale * 1.9;
        if (warp) { var wx = fbm(x + 5.2, y + 1.3), wy = fbm(x + 8.1, y + 2.7); x += (wx - 0.5) * warp; y += (wy - 0.5) * warp; }
        var v = clamp((fbm(x, y) - 0.28) * 1.7, 0, 0.999);
        line += ramp.charAt(Math.floor(v * ramp.length));
      }
      out += line + '\n';
    }
    return out;
  }

  var frames = [];     // {item, cell, btn, cur, searchE, pendingE, pendingAt, hot, introAt, rank}
  var framesById = {};

  function photoImg(it, cls, sizes) {
    var p = PH[it.slug];
    var img = el('img', cls);
    if (!p) return img;
    img.src = p.fallback || p.src;
    if (p.srcset) img.srcset = p.srcset;
    img.sizes = sizes;
    img.alt = '';
    img.width = p.width; img.height = p.height;
    img.decoding = 'async';
    img.loading = 'lazy';
    img.style.objectPosition = it.fit || '50% 50%';
    return img;
  }

  function buildFace(it) {
    var face = el('span', 'frame-face');
    if (it.kind === 'project') {
      var pre = el('pre', 'ascii', asciiField(64, 52, it.ascii.seed, it.ascii.ramp, it.id === 'buttermax' ? 0.075 : 0.1, it.id === 'buttermax' ? 2.2 : 0.9));
      pre.setAttribute('aria-hidden', 'true');
      face.appendChild(pre);
      face.appendChild(el('span', 'face-label', it.label));
      face.appendChild(el('span', 'face-title', it.name));
      face.appendChild(el('span', 'face-blurb', it.blurb));
    } else if (it.kind === 'job') {
      face.className += ' frame-face--job';
      face.appendChild(el('span', 'face-years', it.label));
      var wrap = el('span');
      wrap.appendChild(el('span', 'face-title', it.name));
      wrap.appendChild(el('span', 'face-blurb', it.blurb));
      face.appendChild(wrap);
    } else {
      if (it.kind === 'contact') face.className += ' frame-face--cta';
      face.appendChild(el('span', 'face-label', it.label));
      face.appendChild(el('span', 'face-title', it.kind === 'contact' ? it.blurb : it.name));
      if (it.kind !== 'contact') face.appendChild(el('span', 'face-blurb', it.blurb));
    }
    return face;
  }

  function buildSheet() {
    var host = $('#strips');
    var lampNode = $('.lamp', host);
    var perStrip = 4;
    for (var s = 0; s * perStrip < D.items.length; s++) {
      var strip = el('div', 'strip');
      strip.setAttribute('role', 'list');
      var top = el('div', 'rail rail--top');
      top.setAttribute('aria-hidden', 'true');
      var bottom = el('div', 'rail rail--bottom');
      bottom.setAttribute('aria-hidden', 'true');
      strip.appendChild(top);
      D.items.slice(s * perStrip, s * perStrip + perStrip).forEach(function (it) {
        top.appendChild(el('span', null, 'Aidil 400'));
        var lab = el('span');
        lab.appendChild(el('b', null, pad2(it.index + 1)));
        lab.appendChild(el('em', null, it.name));
        bottom.appendChild(lab);

        var cell = el('div', 'cell');
        cell.setAttribute('role', 'listitem');
        var btn = el('button', 'frame');
        btn.type = 'button';
        btn.setAttribute('aria-haspopup', 'dialog');
        btn.setAttribute('aria-label', it.name + ', ' + KIND_LABEL[it.kind] + '. Open.');
        btn.dataset.id = it.id;
        if (it.kind === 'photo') {
          var media = el('span', 'frame-media');
          var sizes = '(max-width: 760px) 64vw, (max-width: 1100px) 24vw, 21vw';
          media.appendChild(photoImg(it, 'mono', sizes));
          media.appendChild(photoImg(it, 'tone', sizes));
          btn.appendChild(media);
          btn.appendChild(el('span', 'shade'));
        } else {
          btn.appendChild(buildFace(it));
        }
        btn.appendChild(el('span', 'veil'));
        cell.appendChild(btn);

        var svgNS = 'http://www.w3.org/2000/svg';
        var svg = doc.createElementNS(svgNS, 'svg');
        svg.setAttribute('class', 'mark');
        svg.setAttribute('viewBox', '0 0 100 125');
        svg.setAttribute('preserveAspectRatio', 'none');
        svg.setAttribute('aria-hidden', 'true');
        var path = doc.createElementNS(svgNS, 'path');
        path.setAttribute('pathLength', '1');
        path.setAttribute('d', loopPath(it.index + 1));
        svg.appendChild(path);
        cell.appendChild(svg);
        var rm = el('span', 'rank-mark');
        rm.setAttribute('aria-hidden', 'true');
        cell.appendChild(rm);
        strip.appendChild(cell);

        var f = {
          item: it, cell: cell, btn: btn, rm: rm, cur: 0, searchE: 0, pendingE: 0, pendingAt: 0,
          hot: false, introAt: 0, rank: -1, written: -1, rect: null
        };
        frames.push(f);
        framesById[it.id] = f;
        btn.addEventListener('click', function () { openItem(it.id); });
        btn.addEventListener('pointerenter', function () { setHot(it.id, true); });
        btn.addEventListener('pointerleave', function () { setHot(it.id, false); });
        btn.addEventListener('focus', function () { setHot(it.id, true); });
        btn.addEventListener('blur', function () { setHot(it.id, false); });
      });
      strip.appendChild(bottom);
      host.insertBefore(strip, null);
    }
    host.appendChild(lampNode);
  }

  /* A hand-drawn loop: slightly more than one turn, drifting outward. */
  function loopPath(seed) {
    var r = mulberry32(seed * 97 + 3), pts = [], n = 44;
    var start = -0.6 + r() * 1.2, turns = 1.1 + r() * 0.08;
    var rx = 50.5 + r() * 2, ry = 62 + r() * 2;
    for (var i = 0; i <= n * turns; i++) {
      var a = start + (i / n) * Math.PI * 2;
      var k = 1 + (r() - 0.5) * 0.035 + (i / n) * 0.045;
      pts.push((50 + Math.cos(a) * rx * k).toFixed(1) + ' ' + (62.5 + Math.sin(a) * ry * k).toFixed(1));
    }
    return 'M' + pts.join(' L');
  }

  /* ======================================================================
     3. Exposure loop
     ====================================================================== */
  var state = { q: '', res: null, view: 'sheet' };
  var sheetEl = $('#strips'), tableEl = $('#sheet');
  var lampState = { x: 0, y: 0, tx: 0, ty: 0, last: -1e9, seeded: false };
  var raf = 0, lastT = 0, sheetVisible = true, startT = 0;

  function setHot(id, on) {
    var f = framesById[id]; if (!f) return;
    f.hot = on;
    if (reduced()) settleAll(); else requestTick();
  }

  function frameTarget(f, boost, t) {
    var res = state.res, base = COARSE || reduced() ? 0.5 : 0.34, target;
    if (t < f.introAt) return 0;
    if (res) target = Math.max(f.searchE, f.searchE + (0.7 - f.searchE) * boost * 0.55);
    else target = base + (0.95 - base) * boost;
    if (f.hot) target = Math.max(target, 0.97);
    return target;
  }

  function write(f) {
    if (Math.abs(f.cur - f.written) < 0.003) return;
    f.written = f.cur;
    f.btn.style.setProperty('--e', f.cur.toFixed(3));
  }

  function settleAll() {
    var now = performance.now();
    frames.forEach(function (f) {
      f.searchE = f.pendingE;
      f.cur = frameTarget(f, 0, now + 1e6);
      write(f);
    });
  }

  function tick(t) {
    raf = 0;
    if (doc.hidden || state.view !== 'sheet' || !sheetVisible) return;
    var dt = Math.min(64, t - (lastT || t)); lastT = t;
    if (reduced()) { settleAll(); return; }

    var sr = sheetEl.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;

    /* Where is the lamp? The pointer, if it moved recently; otherwise it roams. */
    var idle = t - lampState.last > 3200;
    if (idle) {
      lampState.tx = sr.left + sr.width * (0.5 + 0.44 * Math.sin(t / 2600));
      lampState.ty = vh * (0.52 + 0.3 * Math.sin(t / 3400 + 1.3));
    }
    if (!lampState.seeded) { lampState.x = lampState.tx; lampState.y = lampState.ty; lampState.seeded = true; }
    var kl = 1 - Math.exp(-dt / (idle ? 260 : 70));
    lampState.x += (lampState.tx - lampState.x) * kl;
    lampState.y += (lampState.ty - lampState.y) * kl;
    sheetEl.style.setProperty('--lx', (lampState.x - sr.left).toFixed(0) + 'px');
    sheetEl.style.setProperty('--ly', (lampState.y - sr.top).toFixed(0) + 'px');

    var R = COARSE ? 190 : 270, moving = false, i, f, r, d, b, target, k;
    for (i = 0; i < frames.length; i++) frames[i].rect = frames[i].btn.getBoundingClientRect();
    for (i = 0; i < frames.length; i++) {
      f = frames[i]; r = f.rect;
      if (f.pendingAt && t >= f.pendingAt) { f.searchE = f.pendingE; f.pendingAt = 0; }
      if (r.bottom < -R || r.top > vh + R || r.right < -R || r.left > vw + R) { b = 0; }
      else {
        d = Math.hypot(r.left + r.width / 2 - lampState.x, r.top + r.height / 2 - lampState.y);
        b = smooth(1 - d / R);
      }
      target = frameTarget(f, b, t);
      k = 1 - Math.exp(-dt / 240);
      if (Math.abs(target - f.cur) > 0.002) { f.cur += (target - f.cur) * k; moving = true; }
      write(f);
    }
    raf = requestAnimationFrame(tick);   // the lamp roams forever; stopped by visibility
  }
  function requestTick() { if (!raf && !reduced()) raf = requestAnimationFrame(tick); else if (reduced()) settleAll(); }

  window.addEventListener('pointermove', function (e) {
    lampState.tx = e.clientX; lampState.ty = e.clientY; lampState.last = performance.now();
  }, { passive: true });
  doc.addEventListener('visibilitychange', function () { lastT = 0; requestTick(); graph.kick(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { sheetVisible = es[0].isIntersecting; if (sheetVisible) { lastT = 0; requestTick(); } }, { rootMargin: '200px' }).observe(sheetEl);
  }
  reduceMQ.addEventListener && reduceMQ.addEventListener('change', function () { settleAll(); requestTick(); });

  /* ======================================================================
     4. Console: search, readout, marks, trace
     ====================================================================== */
  var input = $('#q'), clearBtn = $('#clear'), chipsEl = $('#chips'), readout = $('#readout');
  var countEl = $('#count'), howTrace = $('#how-trace');
  var liveEl = el('p', 'sr-only'); liveEl.setAttribute('role', 'status'); doc.body.appendChild(liveEl);
  readout.removeAttribute('aria-live');
  var urlTimer = 0;

  D.examples.forEach(function (ex) {
    var b = el('button', 'chip', ex);
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { setQuery(ex, true); });
    chipsEl.appendChild(b);
  });

  function setQuery(q, focusSheet) {
    input.value = q;
    run(q);
    if (focusSheet && window.innerWidth <= 1100) {
      var t = $('#sheet'); if (t) t.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function nearestWord(tokens) {
    var best = null, bd = 99;
    tokens.forEach(function (t) {
      var st = stem(t);
      if (st.length < 3) return;
      lexKeys.forEach(function (k) {
        if (k.indexOf(' ') >= 0) return;
        var d = lev(st, k);
        if (d < bd && d <= Math.max(2, Math.floor(st.length / 3))) { bd = d; best = k; }
      });
    });
    if (!best) return null;
    var hit = (lex[best] && C[lex[best][0]].label) || (itemLex[best] && ITEM[itemLex[best][0]].name);
    return hit || best;
  }

  function renderReadout() {
    var res = state.res;
    readout.textContent = '';
    if (!res) {
      readout.appendChild(el('p', 'readout-idle', '20 frames on the sheet. Move the light across them, or click one to enlarge it.'));
      return;
    }
    if (res.empty) {
      var box = el('div', 'readout-empty');
      box.appendChild(el('strong', null, 'Underexposed.'));
      box.appendChild(el('p', null, 'Nothing on the sheet matches “' + res.q + '”.'));
      var guess = nearestWord(res.tokens);
      if (guess) {
        var p = el('p', null, 'Closest word I know: ');
        var gb = el('button', null, guess);
        gb.type = 'button';
        gb.addEventListener('click', function () { setQuery(guess); });
        p.appendChild(gb);
        box.appendChild(p);
      } else {
        box.appendChild(el('p', null, 'Try a place, a mood or a skill. Malay works too.'));
      }
      readout.appendChild(box);
      return;
    }
    var seedNames = Object.keys(res.seeds).map(function (c) { return C[c].label; });
    var head = el('p', 'readout-head');
    if (seedNames.length) {
      head.appendChild(doc.createTextNode('Read as '));
      head.appendChild(el('b', null, seedNames.slice(0, 5).join(', ')));
      head.appendChild(doc.createTextNode('. '));
    }
    head.appendChild(doc.createTextNode(res.matched.length + (res.matched.length === 1 ? ' frame' : ' frames') + ' developed.'));
    readout.appendChild(head);
    var list = el('ol', 'readout-list');
    res.matched.forEach(function (r, i) {
      var li = el('li');
      var b = el('button', 'hit');
      b.type = 'button';
      b.appendChild(el('span', 'hit-rank', String(i + 1)));
      var body = el('span');
      var nm = el('span', 'hit-name', r.item.name);
      nm.appendChild(el('span', 'hit-kind', KIND_LABEL[r.item.kind]));
      body.appendChild(nm);
      body.appendChild(el('span', 'hit-trace', traceText(res, r)));
      b.appendChild(body);
      b.addEventListener('click', function () { openItem(r.item.id); });
      b.addEventListener('pointerenter', function () { setHot(r.item.id, true); });
      b.addEventListener('pointerleave', function () { setHot(r.item.id, false); });
      b.addEventListener('focus', function () { setHot(r.item.id, true); });
      b.addEventListener('blur', function () { setHot(r.item.id, false); });
      li.appendChild(b);
      list.appendChild(li);
    });
    readout.appendChild(list);
  }

  function applyExposure(res) {
    var now = performance.now();
    frames.forEach(function (f) {
      f.rank = -1;
      var mark = false;
      if (!res) { f.pendingE = 0; f.pendingAt = 0; f.searchE = 0; }
      else {
        var r = res.byId[f.item.id];
        f.pendingE = res.empty ? 0.1 : r.e;
        /* Losers darken at once; winners develop in rank order. */
        f.pendingAt = !reduced() && f.pendingE > 0.45 ? now + 220 + r.rank * 110 : 0;
        if (!f.pendingAt) f.searchE = f.pendingE;
        var mi = res.empty ? -1 : res.matched.indexOf(r);
        if (mi > -1 && mi < 3 && r.score >= 0.3) { mark = true; f.rank = mi; }
      }
      f.cell.classList.toggle('is-marked', mark);
      if (mark) {
        f.cell.style.setProperty('--mark-delay', (reduced() ? 0 : 0.5 + f.rank * 0.28).toFixed(2) + 's');
        f.rm.textContent = String(f.rank + 1);
      }
      f.btn.setAttribute('aria-label', f.item.name + ', ' + KIND_LABEL[f.item.kind] + (mark ? ', match ' + (f.rank + 1) : '') + '. Open.');
    });
    if (reduced()) settleAll(); else requestTick();
  }

  function renderHow(res, isExample) {
    howTrace.textContent = '';
    if (!res || res.empty) { res = exampleRes; isExample = true; }
    var q = el('p', 'trace-q', res.q);
    howTrace.appendChild(q);
    if (isExample) q.appendChild(el('span', null, '   (example)')).style.color = 'var(--faint)';

    function group(title, rows) {
      var g = el('div', 'trace-group');
      g.appendChild(el('h3', null, title));
      var ul = el('ul', 'trace-rows');
      rows.forEach(function (r) {
        var li = el('li');
        li.appendChild(el('span', 'n', r[0]));
        li.appendChild(el('span', 'l', r[1]));
        li.appendChild(el('span', 'h', r[2]));
        ul.appendChild(li);
      });
      g.appendChild(ul);
      howTrace.appendChild(g);
    }
    var seedRows = Object.keys(res.seeds).sort(function (a, b) { return res.seeds[b].s - res.seeds[a].s; })
      .map(function (c) { return [fix2(res.seeds[c].s), C[c].label, 'from "' + res.seeds[c].word + '"']; });
    if (seedRows.length) group('Words matched to concepts', seedRows);
    var reach = Object.keys(res.act).filter(function (c) { return res.depth[c] > 0; })
      .sort(function (a, b) { return res.act[b] - res.act[a]; }).slice(0, 6)
      .map(function (c) { return [fix2(res.act[c]), C[c].label, 'hop ' + res.depth[c] + ' via ' + C[res.parent[c]].label]; });
    if (reach.length) group('Concepts reached', reach);
    var fr = res.ranked.slice(0, 5).filter(function (r) { return r.score > 0.05; })
      .map(function (r) { return [fix2(r.score), r.item.name, KIND_LABEL[r.item.kind]]; });
    if (fr.length) group('Frames, by score', fr);
  }

  var exampleRes = search(D.examples[0]);

  function run(q, opts) {
    q = (q || '').trim();
    state.q = q;
    state.res = q ? search(q) : null;
    clearBtn.hidden = !input.value;
    Array.prototype.forEach.call(chipsEl.children, function (c) { c.setAttribute('aria-pressed', String(c.textContent === q)); });
    renderReadout();
    applyExposure(state.res);
    graph.setResult(state.res);
    renderHow(state.res, false);
    var n = state.res && !state.res.empty ? state.res.matched.length : 0;
    countEl.textContent = !state.res ? '20 frames, underexposed' : (state.res.empty ? 'No frames developed' : n + ' of 20 frames developed');
    liveEl.textContent = !state.res ? '' : (state.res.empty ? 'Nothing matches. Underexposed.' :
      n + ' frames developed. Best match: ' + state.res.matched[0].item.name + '.');
    if (!(opts && opts.silentUrl)) {
      clearTimeout(urlTimer);
      urlTimer = setTimeout(function () {
        try { history.replaceState(null, '', q ? '?q=' + encodeURIComponent(q) : location.pathname); } catch (e) { }
      }, 400);
    }
  }

  var typeTimer = 0;
  input.addEventListener('input', function () {
    clearTimeout(typeTimer);
    clearBtn.hidden = !input.value;
    typeTimer = setTimeout(function () { run(input.value); }, 160);
  });
  $('#finder').addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(typeTimer); run(input.value); input.blur(); });
  clearBtn.addEventListener('click', function () { input.value = ''; run(''); input.focus(); });
  input.addEventListener('keydown', function (e) { if (e.key === 'Escape' && input.value) { input.value = ''; run(''); } });
  doc.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if ($('#enlarger').open) return;
    e.preventDefault(); input.focus(); input.select();
  });
  $('#how-run').addEventListener('click', function () {
    setQuery(D.examples[0]);
    var r = $('.room'); if (r) r.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  });

  /* Placeholder typewriter. It stops the moment you focus or type. */
  (function () {
    if (reduced()) { input.placeholder = D.examples[0]; return; }
    var ei = 0, ci = 0, dir = 1, hold = 0;
    function step() {
      if (input.value || doc.activeElement === input) { setTimeout(step, 900); return; }
      var word = D.examples[ei];
      if (dir === 1) {
        ci++;
        input.placeholder = word.slice(0, ci);
        if (ci >= word.length) { dir = -1; hold = 1700; }
      } else {
        ci--;
        input.placeholder = word.slice(0, Math.max(ci, 0)) || ' ';
        if (ci <= 0) { dir = 1; ei = (ei + 1) % D.examples.length; hold = 350; }
      }
      var wait = hold || (dir === 1 ? 62 : 26); hold = 0;
      setTimeout(step, wait);
    }
    setTimeout(step, 1600);
  })();

  /* ======================================================================
     5. Concept graph
     ====================================================================== */
  var graph = (function () {
    var wrap = $('#graph'), cv = $('#graph-canvas'), tip = $('#graph-tip'), ctx = cv.getContext('2d');
    var nodes = [], byKey = {}, links = [], W = 0, H = 0, dpr = 1, ready = false, raf2 = 0;
    var hover = null, res = null, t0 = 0, thumbs = {}, PAD = 64;
    var DEFAULT_TIP = 'Click a concept to search it. Click a frame to enlarge it.';

    function build() {
      var rnd = mulberry32(11);
      D.concepts.forEach(function (c) { add({ key: 'c:' + c.id, id: c.id, type: 'c', label: c.label }); });
      D.items.forEach(function (it) { add({ key: 'i:' + it.id, id: it.id, type: 'i', item: it }); });
      function add(n) {
        var a = rnd() * Math.PI * 2, r = 0.2 + rnd() * 0.25;
        n.x = 0.5 + Math.cos(a) * r; n.y = 0.5 + Math.sin(a) * r; n.vx = 0; n.vy = 0; n.phase = rnd() * 6.28;
        byKey[n.key] = n; nodes.push(n);
      }
      D.edges.forEach(function (e) { links.push({ a: byKey['c:' + e[0]], b: byKey['c:' + e[1]], w: e[2], kind: 'cc', ca: e[0], cb: e[1] }); });
      D.items.forEach(function (it) {
        Object.keys(it.concepts).forEach(function (c) { links.push({ a: byKey['i:' + it.id], b: byKey['c:' + c], w: it.concepts[c], kind: 'ic', item: it.id, c: c }); });
      });
      layout();
    }

    function layout() {
      var N = nodes.length, i, j, it, a, b, dx, dy, d2, d, f, L;
      for (it = 0; it < 700; it++) {
        var cool = 1 - it / 700;
        for (i = 0; i < N; i++) { nodes[i].fx = (0.5 - nodes[i].x) * 0.012; nodes[i].fy = (0.5 - nodes[i].y) * 0.012; }
        for (i = 0; i < N; i++) {
          for (j = i + 1; j < N; j++) {
            a = nodes[i]; b = nodes[j];
            dx = a.x - b.x; dy = a.y - b.y; d2 = dx * dx + dy * dy + 0.0004; d = Math.sqrt(d2);
            f = (a.type === 'i' || b.type === 'i' ? 0.0013 : 0.0006) / d2;
            if (f > 0.05) f = 0.05;
            a.fx += dx / d * f; a.fy += dy / d * f; b.fx -= dx / d * f; b.fy -= dy / d * f;
          }
        }
        links.forEach(function (l) {
          dx = l.b.x - l.a.x; dy = l.b.y - l.a.y; d = Math.sqrt(dx * dx + dy * dy) + 1e-6;
          L = l.kind === 'cc' ? 0.05 + (1 - l.w) * 0.07 : 0.06 + (1 - l.w) * 0.09;
          f = (d - L) * 0.05 * (0.4 + l.w);
          l.a.fx += dx / d * f; l.a.fy += dy / d * f; l.b.fx -= dx / d * f; l.b.fy -= dy / d * f;
        });
        var cap = 0.012 * cool + 0.0015;
        for (i = 0; i < N; i++) {
          a = nodes[i];
          a.vx = (a.vx + a.fx) * 0.78; a.vy = (a.vy + a.fy) * 0.78;
          a.x += clamp(a.vx, -cap, cap); a.y += clamp(a.vy, -cap, cap);
        }
      }
      var minx = 9, maxx = -9, miny = 9, maxy = -9;
      nodes.forEach(function (n) { minx = Math.min(minx, n.x); maxx = Math.max(maxx, n.x); miny = Math.min(miny, n.y); maxy = Math.max(maxy, n.y); });
      nodes.forEach(function (n) { n.x = (n.x - minx) / (maxx - minx); n.y = (n.y - miny) / (maxy - miny); });
    }

    function loadThumbs() {
      D.items.forEach(function (it) {
        if (it.kind !== 'photo' || thumbs[it.id]) return;
        var p = PH[it.slug]; if (!p) return;
        var img = new Image();
        img.onload = function () { thumbs[it.id] = img; kick(); };
        img.src = (p.srcset ? p.srcset.split(',')[0].trim().split(' ')[0] : p.src);
      });
    }

    function resize() {
      var r = wrap.getBoundingClientRect();
      W = Math.max(280, r.width); H = Math.max(320, r.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      PAD = W < 640 ? 34 : 64;
      kick();
    }

    function reveal(depth, now) {
      if (reduced()) return 1;
      return smooth((now - t0 - depth * 300) / 460);
    }

    function pos(n, now) {
      var fl = reduced() ? 0 : 1;
      n.px = PAD + n.x * (W - PAD * 2) + Math.sin(now / 1500 + n.phase) * 2.6 * fl;
      n.py = PAD * 0.7 + n.y * (H - PAD * 1.4) + Math.cos(now / 1900 + n.phase * 1.3) * 2.6 * fl;
    }

    function draw(now) {
      raf2 = 0;
      if (state.view !== 'graph' || doc.hidden) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#120e0c'; ctx.fillRect(0, 0, W, H);
      var i, n, l;
      nodes.forEach(function (nn) { pos(nn, now); });

      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(236,229,218,0.075)';
      ctx.beginPath();
      links.forEach(function (lk) { ctx.moveTo(lk.a.px, lk.a.py); ctx.lineTo(lk.b.px, lk.b.py); });
      ctx.stroke();

      var live = [];
      if (res && !res.empty) {
        links.forEach(function (lk) {
          var s = 0, dep = 0;
          if (lk.kind === 'cc') {
            if (res.parent[lk.cb] === lk.ca) { s = res.act[lk.cb]; dep = res.depth[lk.cb]; }
            else if (res.parent[lk.ca] === lk.cb) { s = res.act[lk.ca]; dep = res.depth[lk.ca]; }
          } else {
            var r = res.byId[lk.item], c = r.contrib.filter(function (x) { return x.c === lk.c; })[0];
            if (c && c.v > 0.06) { s = c.v; dep = r.depth - 0.4; }
          }
          if (s > 0.04) live.push({ lk: lk, s: s * reveal(dep, now), dep: dep });
        });
        live.forEach(function (x) {
          if (x.s <= 0.01) return;
          ctx.strokeStyle = 'rgba(255,75,43,' + clamp(0.18 + x.s * 0.8, 0, 0.95).toFixed(2) + ')';
          ctx.lineWidth = 1 + x.s * 2;
          ctx.beginPath(); ctx.moveTo(x.lk.a.px, x.lk.a.py); ctx.lineTo(x.lk.b.px, x.lk.b.py); ctx.stroke();
          if (!reduced()) {
            var ph = ((now / 1500) + x.dep * 0.17) % 1;
            var from = x.lk.kind === 'cc' ? (res.parent[x.lk.cb] === x.lk.ca ? x.lk.a : x.lk.b) : x.lk.b;
            var to = from === x.lk.a ? x.lk.b : x.lk.a;
            ctx.fillStyle = '#ff4b2b';
            ctx.beginPath();
            ctx.arc(from.px + (to.px - from.px) * ph, from.py + (to.py - from.py) * ph, 1.8 + x.s * 1.6, 0, 6.283);
            ctx.fill();
          }
        });
      }

      ctx.textBaseline = 'middle';
      ctx.font = '11px "JetBrains Mono", ui-monospace, monospace';
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        if (n.type !== 'c') continue;
        var a = res && res.act[n.id] ? res.act[n.id] * reveal(res.depth[n.id], now) : 0;
        var isSeed = res && res.seeds[n.id];
        var hot = hover === n;
        ctx.beginPath();
        ctx.arc(n.px, n.py, 2.4 + a * 7 + (hot ? 2 : 0), 0, 6.283);
        ctx.fillStyle = a > 0.02 ? 'rgba(255,75,43,' + clamp(0.35 + a * 0.65, 0, 1).toFixed(2) + ')' : (hot ? '#ece5da' : 'rgba(236,229,218,0.4)');
        ctx.fill();
        if (isSeed && reveal(0, now) > 0.2) { ctx.strokeStyle = '#ff4b2b'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(n.px, n.py, 10 + a * 6, 0, 6.283); ctx.stroke(); }
        var la = hot ? 1 : a > 0.08 ? 0.95 : (res ? 0.28 : 0.5);
        ctx.fillStyle = a > 0.08 ? 'rgba(255,120,92,' + la + ')' : 'rgba(236,229,218,' + la + ')';
        ctx.textAlign = 'left';
        ctx.fillText(n.label, n.px + 9 + a * 6, n.py);
      }

      var SZ = W < 640 ? 24 : 32;
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        if (n.type !== 'i') continue;
        var r2 = res && !res.empty ? res.byId[n.id] : null;
        var e = !res ? 0.62 : (res.empty ? 0.12 : 0.12 + (r2.e - 0.12) * reveal(r2.depth, now));
        if (res && !res.empty && r2.e < 0.2) e = 0.12;
        if (hover === n) e = 1;
        var x = n.px - SZ / 2, y = n.py - SZ / 2;
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, SZ, SZ); ctx.clip();
        var img = thumbs[n.id];
        if (img) {
          var ar = img.width / img.height, sw = img.width, sh = img.height, sx = 0, sy = 0;
          if (ar > 1) { sw = img.height; sx = (img.width - sw) / 2; } else { sh = img.width; sy = (img.height - sh) * 0.35; }
          ctx.drawImage(img, sx, sy, sw, sh, x, y, SZ, SZ);
        } else {
          ctx.fillStyle = '#1d1411'; ctx.fillRect(x, y, SZ, SZ);
          ctx.fillStyle = '#ece5da'; ctx.textAlign = 'center'; ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillText(n.item.name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase(), n.px, n.py + 1);
        }
        ctx.fillStyle = 'rgba(14,4,2,' + (0.9 * (1 - e)).toFixed(2) + ')'; ctx.fillRect(x, y, SZ, SZ);
        ctx.fillStyle = 'rgba(179,32,15,' + (0.55 * (1 - e)).toFixed(2) + ')'; ctx.fillRect(x, y, SZ, SZ);
        ctx.restore();
        var marked = r2 && res.matched.indexOf(r2) > -1 && res.matched.indexOf(r2) < 3 && r2.score >= 0.3 && reveal(r2.depth, now) > 0.6;
        ctx.lineWidth = marked ? 2.2 : 1;
        ctx.strokeStyle = marked ? '#ff4b2b' : (hover === n ? '#ece5da' : 'rgba(236,229,218,0.28)');
        ctx.strokeRect(x - 0.5, y - 0.5, SZ + 1, SZ + 1);
        ctx.font = '10px "JetBrains Mono", ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(236,229,218,' + clamp(0.3 + e * 0.7, 0, 1).toFixed(2) + ')';
        ctx.fillText(n.item.name, n.px, y + SZ + 10);
      }
      if (!reduced()) raf2 = requestAnimationFrame(draw);
    }

    function kick() { if (state.view === 'graph' && !raf2) raf2 = requestAnimationFrame(draw); }

    function nearest(mx, my) {
      var best = null, bd = 1e9;
      nodes.forEach(function (n) {
        var d = Math.hypot(n.px - mx, n.py - my), lim = n.type === 'i' ? 24 : 16;
        if (d < lim && d < bd) { bd = d; best = n; }
      });
      return best;
    }
    function localXY(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

    cv.addEventListener('pointermove', function (e) {
      var p = localXY(e), n = nearest(p[0], p[1]);
      if (n === hover) return;
      hover = n; cv.style.cursor = n ? 'pointer' : 'default';
      if (!n) tip.textContent = DEFAULT_TIP;
      else if (n.type === 'i') {
        var r = res && !res.empty ? res.byId[n.id] : null;
        tip.textContent = n.item.name + ', ' + KIND_LABEL[n.item.kind] + (r && r.score > 0.05 ? ', score ' + fix2(r.score) : '') + '. Click to enlarge.';
      } else {
        var a = res && res.act[n.id];
        tip.textContent = n.label + (a ? ', activation ' + fix2(a) : '') + '. Click to search it.';
      }
      kick();
    });
    cv.addEventListener('pointerleave', function () { hover = null; tip.textContent = DEFAULT_TIP; kick(); });
    cv.addEventListener('click', function (e) {
      var p = localXY(e), n = nearest(p[0], p[1]);
      if (!n) return;
      if (n.type === 'i') openItem(n.id); else setQuery(n.label);
    });

    return {
      show: function () {
        if (!ready) { build(); loadThumbs(); ready = true; if ('ResizeObserver' in window) new ResizeObserver(resize).observe(wrap); }
        resize(); tip.textContent = DEFAULT_TIP; t0 = performance.now(); kick();
      },
      setResult: function (r) { res = r; t0 = performance.now(); kick(); },
      kick: kick
    };
  })();

  /* View toggle */
  var viewBtns = tableEl.querySelectorAll('.view button');
  Array.prototype.forEach.call(viewBtns, function (b) {
    b.addEventListener('click', function () {
      var v = b.dataset.view;
      if (v === state.view) return;
      state.view = v;
      Array.prototype.forEach.call(viewBtns, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      sheetEl.hidden = v !== 'sheet';
      $('#graph').hidden = v !== 'graph';
      if (v === 'graph') graph.show(); else { lastT = 0; requestTick(); }
    });
  });

  /* ======================================================================
     6. The enlarger
     ====================================================================== */
  var dlg = $('#enlarger'), enMedia = $('#en-media'), enKicker = $('#en-kicker'), enTitle = $('#en-title');
  var enBody = $('#en-body'), enWhy = $('#en-why'), enTags = $('#en-tags'), enLinks = $('#en-links');
  var curIndex = 0;

  function para(text, cls) { return el('p', cls || null, text); }

  function openItem(id) {
    var it = ITEM[id]; if (!it) return;
    curIndex = it.index;
    var d = it.detail || {}, p = PH[it.slug];

    enMedia.textContent = '';
    enBody.textContent = ''; enLinks.textContent = ''; enTags.textContent = '';
    if (it.kind === 'photo' && p) {
      var img = el('img');
      img.src = p.fallback || p.src; img.srcset = p.srcset || ''; img.sizes = '(max-width: 760px) 94vw, 520px';
      img.alt = p.alt; img.width = p.width; img.height = p.height;
      if (it.id !== 'portrait') img.style.objectFit = 'contain'; else img.style.objectPosition = '50% 20%';
      enMedia.appendChild(img);
      enKicker.textContent = p.caption;
      enTitle.textContent = it.name;
      if (it.bio) enBody.appendChild(para(it.bio, 'lede'));
      enBody.appendChild(para(p.alt));
      enLinks.appendChild(linkEl('More photographs', 'photography.html'));
    } else {
      var face = el('div', 'en-face');
      if (it.kind === 'project') {
        var pre = el('pre', 'ascii', asciiField(70, 84, it.ascii.seed, it.ascii.ramp, it.id === 'buttermax' ? 0.075 : 0.1, it.id === 'buttermax' ? 2.2 : 0.9));
        pre.setAttribute('aria-hidden', 'true');
        face.appendChild(pre);
      }
      if (it.kind === 'job') face.appendChild(el('div', 'en-years', it.label));
      enMedia.appendChild(face);
      enKicker.textContent = it.kind === 'job' ? 'Experience, ' + it.label : it.label;
      enTitle.textContent = d.title || it.name;
      if (d.lede) enBody.appendChild(para(d.lede, 'lede'));
      (d.blocks || []).forEach(function (b) { enBody.appendChild(el('h3', null, b[0])); enBody.appendChild(para(b[1])); });
      if (d.list) {
        var ol = el('ol');
        d.list.forEach(function (t) { ol.appendChild(el('li', null, t)); });
        enBody.appendChild(ol);
      }
      if (d.stack && d.stack.length) enBody.appendChild(para('Built with ' + d.stack.join(', ') + '.'));
      if (d.note) enBody.appendChild(para(d.note));
      (d.links || []).forEach(function (l) { enLinks.appendChild(linkEl(l[0], l[1])); });
    }

    var res = state.res, r = res && res.byId[id];
    if (r && r.score > 0.08 && !res.empty) {
      enWhy.hidden = false;
      enWhy.textContent = 'Matched your search through ' + traceText(res, r) + '.';
    } else enWhy.hidden = true;

    Object.keys(it.concepts).sort(function (a, b) { return it.concepts[b] - it.concepts[a]; }).slice(0, 6).forEach(function (c) {
      var b = el('button', 'chip', C[c].label);
      b.type = 'button';
      b.addEventListener('click', function () { dlg.close(); setQuery(C[c].label, true); });
      enTags.appendChild(b);
    });

    if (!dlg.open) { dlg.showModal(); root.classList.add('is-locked'); }
    dlg.scrollTop = 0;
  }
  function linkEl(label, href) {
    var a = el('a', null, label);
    a.href = href;
    if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  function step(dir) { openItem(D.items[(curIndex + dir + D.items.length) % D.items.length].id); }
  $('#en-prev').addEventListener('click', function () { step(-1); });
  $('#en-next').addEventListener('click', function () { step(1); });
  $('#en-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { root.classList.remove('is-locked'); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });

  /* ======================================================================
     Boot
     ====================================================================== */
  var statEl = $('[data-stat="concepts"]'); if (statEl) statEl.textContent = String(D.concepts.length);

  buildSheet();
  startT = performance.now();
  frames.forEach(function (f, i) { f.introAt = reduced() ? 0 : startT + 450 + i * 75; });

  var q0 = '';
  try { q0 = new URLSearchParams(location.search).get('q') || ''; } catch (e) { }
  if (q0) { input.value = q0.slice(0, 80); run(input.value, { silentUrl: true }); } else { renderHow(null, true); }
  clearBtn.hidden = !input.value;
  requestTick();
  if (reduced()) settleAll();
})();
