/* Proof Sheet Ledger. Plate toggle with re-seeded grain, rail index, contents sheet.
   Charts are built as inline SVG at two fixed viewBox sizes (wide and narrow), so every
   label lives inside the SVG and can never push the page wider. Without this script the
   figures keep their data tables (see the noscript rules in index.html). */
(function () {
  'use strict';

  var d = document;
  var root = d.documentElement;
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqNarrow = window.matchMedia('(max-width: 639px)');

  /* ---------- helpers ---------- */
  function f(n) { return String(Math.round(n * 10) / 10); }
  function pad4(n) { return ('0000' + n).slice(-4); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function seedB(s) { return ((s * 7919) % 9973) + 1; }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* ---------- data ---------- */
  var SAV = { q: ['Q1', 'Q2', 'Q3', 'Q4'], a: [27.9, 28.5, 29.1, 29.7], b: [29.6, 30.2, 30.8, 31.2] };
  var LOANS = [
    { n: 'Home repairs', a: 118, b: 142 },
    { n: 'Vehicles', a: 131, b: 131 },
    { n: 'Debt consolidation', a: 96, b: 88 },
    { n: 'Education and training', a: 41, b: 57 },
    { n: 'Emergency', a: 64, b: 52 }
  ];
  var YEARS = [[2021, 3940], [2022, 4115], [2023, 4380], [2024, 4601], [2025, 4812]];

  /* viewBox sizes: [wide, narrow] as [w, h]. Must match the aspect-ratio rules in the CSS. */
  var DIMS = {
    savings: [[760, 270], [360, 340]],
    loans: [[760, 300], [360, 400]],
    members: [[760, 280], [360, 220]]
  };
  function dims(kind, narrow) { return DIMS[kind][narrow ? 1 : 0]; }

  /* ---------- svg building blocks ---------- */
  function filterDef(fid, w, h, seed) {
    return '<filter id="' + fid + '" filterUnits="userSpaceOnUse" x="0" y="0" width="' + w + '" height="' + h + '" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="' + seed + '" result="n"/>' +
      '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="a"/>' +
      '<feComponentTransfer in="a" result="s"><feFuncA type="linear" slope="20" intercept="-12.6"/></feComponentTransfer>' +
      '<feComposite in="SourceGraphic" in2="s" operator="out"/>' +
      '</filter>';
  }

  function wrap(id, w, h, title, desc, seeds, body) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" focusable="false" aria-labelledby="' + id + '-t ' + id + '-d">' +
      '<title id="' + id + '-t">' + title + '</title><desc id="' + id + '-d">' + desc + '</desc>' +
      '<defs>' + filterDef('g-' + id + '-k', w, h, seeds[0]) + filterDef('g-' + id + '-b', w, h, seeds[1]) + '</defs>' +
      body + '</svg>';
  }

  function plates(id, k, b) {
    return '<g class="pl pl-k" filter="url(#g-' + id + '-k)">' + k + '</g>' +
      '<g class="pl pl-b" filter="url(#g-' + id + '-b)">' + b + '</g>';
  }

  /* ---------- Plate A: savings, overprinted bars ---------- */
  function buildSavings(id, narrow, seeds) {
    var wh = dims('savings', narrow), w = wh[0], h = wh[1];
    var L = narrow ? 32 : 42, R = 6, T = 12, B = narrow ? 74 : 62;
    var pw = w - L - R, ph = h - T - B, gw = pw / 4;
    var bw = Math.round(gw * (narrow ? 0.6 : 0.5));
    var base = T + ph;
    function y(v) { return T + ph - (v - 26) / 6 * ph; }

    var grid = '', k = '', b = '', lab = '', i, v;
    for (v = 26; v <= 32; v += 2) {
      grid += '<line class="' + (v === 26 ? 'c-axis' : 'c-grid') + '" x1="' + L + '" x2="' + (w - R) + '" y1="' + f(y(v)) + '" y2="' + f(y(v)) + '"/>' +
        '<text class="c-tick" x="' + (L - 6) + '" y="' + f(y(v) + 4) + '" text-anchor="end">' + v + '</text>';
    }
    for (i = 0; i < 4; i++) {
      var cx = L + gw * (i + 0.5), x = cx - bw / 2;
      k += '<rect x="' + f(x) + '" y="' + f(y(SAV.a[i])) + '" width="' + bw + '" height="' + f(base - y(SAV.a[i])) + '"/>';
      b += '<rect x="' + f(x) + '" y="' + f(y(SAV.b[i])) + '" width="' + bw + '" height="' + f(base - y(SAV.b[i])) + '"/>';
      lab += '<text class="c-xl" x="' + f(cx) + '" y="' + (base + 20) + '" text-anchor="middle">' + SAV.q[i] + '</text>' +
        '<text class="c-vk" x="' + f(cx) + '" y="' + (base + 38) + '" text-anchor="middle">' + SAV.a[i].toFixed(1) + '</text>' +
        '<text class="c-vb" x="' + f(cx) + '" y="' + (base + 54) + '" text-anchor="middle">' + SAV.b[i].toFixed(1) + '</text>';
    }
    lab += '<text class="c-vm" x="' + (L - 4) + '" y="' + (base + 38) + '" text-anchor="end">2024</text>' +
      '<text class="c-vm" x="' + (L - 4) + '" y="' + (base + 54) + '" text-anchor="end">2025</text>';

    return wrap(id, w, h, 'Savings held by quarter, 2024 and 2025',
      'Bars for four quarters, black for 2024 and blue for 2025, printed over each other. Q4 2024 is 29.7 million pounds and Q4 2025 is 31.2 million. The axis starts at 26 million pounds.',
      seeds, grid + plates(id, k, b) + lab);
  }

  /* ---------- Plate B: loans, dot plate ---------- */
  function buildLoans(id, narrow, seeds) {
    var wh = dims('loans', narrow), w = wh[0], h = wh[1];
    var n = LOANS.length, top = 4, rh = (h - top) / n;
    var r = narrow ? 9 : 11, lw = narrow ? 0 : 200, rw = narrow ? 0 : 84;
    var x0 = lw + r + 2, x1 = w - rw - r - 2, p = (x1 - x0) / 13;
    var grid = '', k = '', b = '', lab = '', j, i;
    for (j = 0; j < n; j++) {
      var L = LOANS[j], y0 = top + j * rh;
      var cy = narrow ? y0 + rh - r - 8 : y0 + rh / 2;
      var na = Math.round(L.a / 10), nb = Math.round(L.b / 10);
      if (j > 0) grid += '<line class="c-grid" x1="0" x2="' + w + '" y1="' + f(y0) + '" y2="' + f(y0) + '"/>';
      if (narrow) {
        lab += '<text class="c-rl" x="0" y="' + f(y0 + 20) + '">' + L.n + '</text>' +
          '<text class="c-rc" x="' + w + '" y="' + f(y0 + 20) + '" text-anchor="end">' + L.a + ' \u2192 ' + L.b + '</text>';
      } else {
        lab += '<text class="c-rl" x="0" y="' + f(cy + 5) + '">' + L.n + '</text>' +
          '<text class="c-rc" x="' + w + '" y="' + f(cy + 4) + '" text-anchor="end">' + L.a + ' \u2192 ' + L.b + '</text>';
      }
      for (i = 0; i < na; i++) k += '<circle cx="' + f(x0 + i * p) + '" cy="' + f(cy) + '" r="' + r + '"/>';
      for (i = 0; i < nb; i++) b += '<circle cx="' + f(x0 + i * p) + '" cy="' + f(cy) + '" r="' + r + '"/>';
    }
    return wrap(id, w, h, 'Loans made by purpose, 2024 and 2025',
      'A dot plate where one dot is ten loans. Black dots are 2024 and blue dots are 2025, printed over each other. Home repairs rose from 118 to 142 loans and debt consolidation fell from 96 to 88.',
      seeds, grid + plates(id, k, b) + lab);
  }

  /* ---------- Plate C: members, one dot per hundred ---------- */
  function buildMembers(id, narrow, seeds) {
    var wh = dims('members', narrow), w = wh[0], h = wh[1];
    var pitch = narrow ? 26 : 36, r = narrow ? 10 : 13;
    var ox = r + 4, oy = r + 8;
    var ring = '', k = '', b = '', i, c, row, cx, cy;
    for (i = 0; i < 49; i++) {
      c = i % 8; row = Math.floor(i / 8);
      cx = f(ox + c * pitch); cy = f(oy + row * pitch);
      if (i < 48) ring += '<circle class="c-ring" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
      if (i < 46) k += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
      if (i < 48) b += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
    }
    var rx = ox, ry = oy + 6 * pitch;
    var red = '<circle class="c-red" cx="' + f(rx) + '" cy="' + f(ry) + '" r="' + r + '"/>' +
      '<text class="c-ml" x="' + f(rx + r + 12) + '" y="' + f(ry - 2) + '">4,812th member,</text>' +
      '<text class="c-ml" x="' + f(rx + r + 12) + '" y="' + f(ry + 14) + '">joined 9 October</text>';

    var lx = narrow ? 232 : 360, step = narrow ? 42 : 52, list = '', j;
    for (j = 0; j < YEARS.length; j++) {
      var y0 = 6 + j * step, base = y0 + step * 0.64;
      var cls = YEARS[j][0] === 2024 ? ' is-k' : (YEARS[j][0] === 2025 ? ' is-b' : '');
      list += '<line class="c-grid" x1="' + lx + '" x2="' + (w - 2) + '" y1="' + f(y0) + '" y2="' + f(y0) + '"/>' +
        '<text class="c-yl" x="' + lx + '" y="' + f(base) + '">' + YEARS[j][0] + '</text>' +
        '<text class="c-yv' + cls + '" x="' + (w - 2) + '" y="' + f(base + 1) + '" text-anchor="end" style="font-size:' + (narrow ? 17 : 22) + 'px">' + fmt(YEARS[j][1]) + '</text>';
    }
    return wrap(id, w, h, 'Members, one dot for each hundred',
      'Forty-eight dots for 4,800 members, with one red dot for the 4,812th member. Black dots show the 4,601 members of 2024, blue dots the 4,812 members of 2025.',
      seeds, ring + plates(id, k, b) + red + list);
  }

  var BUILD = { savings: buildSavings, loans: buildLoans, members: buildMembers };

  /* Live-region sentences per chart and plate */
  var SAY = {
    savings: {
      black: 'Black plate only. Savings 2024: \u00A329.7m at the year end.',
      blue: 'Blue plate only. Savings 2025: \u00A331.2m.',
      both: 'Both plates. Overprint shows \u00A329.7m held in both years, with \u00A31.5m of growth in blue.'
    },
    loans: {
      black: 'Black plate only. 2024: 450 loans across the five purposes shown.',
      blue: 'Blue plate only. 2025: 470 loans across the five purposes shown.',
      both: 'Both plates. Home repairs grew from 118 to 142 loans; debt consolidation fell from 96 to 88.'
    },
    members: {
      black: 'Black plate only. 2024: 4,601 members.',
      blue: 'Blue plate only. 2025: 4,812 members, with the 4,812th marked in red.',
      both: 'Both plates. 211 more members than in 2024, shown in blue.'
    }
  };

  /* ---------- the proof pull ---------- */
  var REST = { 'pl-b': [0.4, -0.3], 'pl-k': [0, 0] };

  function setOffset(g, x, y) {
    g.style.setProperty('--mx', f(x) + 'px');
    g.style.setProperty('--my', f(y) + 'px');
  }
  function restOffset(g) {
    var r = g.classList.contains('pl-b') ? REST['pl-b'] : REST['pl-k'];
    setOffset(g, r[0], r[1]);
  }
  function rest(fig) { each(fig.querySelectorAll('.pl'), restOffset); }

  /* Misregistration is an event: jump to a random offset (up to 1.5px), then settle. */
  function nudge(fig) {
    var gs = fig.querySelectorAll('.pl');
    if (!gs.length) return;
    if (mqReduce.matches) { rest(fig); return; }
    each(gs, function (g) {
      var amp = g.classList.contains('pl-b') ? 1.5 : 0.6;
      g.style.transition = 'none';
      setOffset(g, rnd(-amp, amp), rnd(-amp, amp));
    });
    void fig.getBoundingClientRect();
    each(gs, function (g) { g.style.transition = ''; restOffset(g); });
    root.style.setProperty('--rx', f(rnd(-1, 1)) + 'px');
    root.style.setProperty('--ry', f(rnd(-1, 1)) + 'px');
  }

  function applySeed(fig) {
    var st = fig._st;
    var ts = fig.querySelectorAll('feTurbulence');
    if (ts[0]) ts[0].setAttribute('seed', st.seed);
    if (ts[1]) ts[1].setAttribute('seed', seedB(st.seed));
  }

  function updateSlug(fig) {
    var st = fig._st, el = fig.querySelector('[data-slug]');
    if (el) el.textContent = 'Plate: ' + st.plate + ' / Seed ' + pad4(st.seed) + ' / Screen 45\u00B0';
  }

  function render(fig) {
    var st = fig._st;
    var host = fig.querySelector('.proof__chart');
    host.innerHTML = BUILD[st.kind](st.id, mqNarrow.matches, [st.seed, seedB(st.seed)]);
    rest(fig);
  }

  function setPlate(fig, plate, announce) {
    var st = fig._st;
    var now = Date.now();
    st.plate = plate;
    fig.setAttribute('data-plate', plate);
    each(st.buttons, function (btn) {
      var on = btn.getAttribute('data-plate') === plate;
      btn.setAttribute('aria-checked', on ? 'true' : 'false');
      btn.setAttribute('tabindex', on ? '0' : '-1');
    });
    if (now - st.t >= 150) {
      st.t = now;
      st.seed = 1 + Math.floor(Math.random() * 9999);
      applySeed(fig);
      nudge(fig);
    }
    updateSlug(fig);
    if (announce) {
      var live = d.getElementById('plate-status');
      if (live) live.textContent = SAY[st.kind][plate];
    }
  }

  function wireToggle(fig) {
    var group = fig.querySelector('.toggle');
    var buttons = group.querySelectorAll('[role="radio"]');
    fig._st.buttons = buttons;
    each(buttons, function (btn, idx) {
      btn.addEventListener('click', function () { setPlate(fig, btn.getAttribute('data-plate'), true); });
      btn.addEventListener('keydown', function (e) {
        var next = -1, n = buttons.length;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % n;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (idx - 1 + n) % n;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = n - 1;
        if (next < 0) return;
        e.preventDefault();
        buttons[next].focus();
        setPlate(fig, buttons[next].getAttribute('data-plate'), true);
      });
    });
  }

  function initFigures() {
    var figs = d.querySelectorAll('.proof');
    each(figs, function (fig) {
      fig._st = {
        id: fig.id,
        kind: fig.getAttribute('data-chart'),
        plate: fig.getAttribute('data-plate') || 'both',
        seed: parseInt(fig.getAttribute('data-seed'), 10) || 417,
        t: 0,
        buttons: []
      };
      wireToggle(fig);
      render(fig);
    });

    function rerender() { each(figs, render); }
    if (mqNarrow.addEventListener) mqNarrow.addEventListener('change', rerender);
    else if (mqNarrow.addListener) mqNarrow.addListener(rerender);

    /* First time a plate scrolls into view, pull the proof once. */
    if ('IntersectionObserver' in window && !mqReduce.matches) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { nudge(e.target); io.unobserve(e.target); }
        });
      }, { threshold: 0.5 });
      each(figs, function (fig) { io.observe(fig); });
    }
  }

  /* ---------- rail index (current section) ---------- */
  function initIndex() {
    var links = d.querySelectorAll('[data-nav] a');
    var ids = ['top', 'letter', 'plates', 'ledger', 'lending', 'proof', 'join'];
    function setCurrent(id) {
      each(links, function (a) {
        if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) setCurrent(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    ids.forEach(function (id) {
      var el = d.getElementById(id);
      if (el) io.observe(el);
    });
  }

  /* ---------- mobile contents sheet ---------- */
  function initSheet() {
    var sheet = d.querySelector('.sheet details');
    if (!sheet) return;
    var summary = sheet.querySelector('summary');
    each(sheet.querySelectorAll('a'), function (a) {
      a.addEventListener('click', function () { sheet.open = false; });
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sheet.open) { sheet.open = false; if (summary) summary.focus(); }
    });
  }

  /* ---------- go ---------- */
  initFigures();
  initIndex();
  initSheet();
})();
