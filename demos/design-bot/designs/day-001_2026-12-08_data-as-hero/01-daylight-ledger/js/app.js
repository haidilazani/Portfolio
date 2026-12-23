/* Commonwatt · Daylight Ledger · instrument
   Scroll is the clock: the reading line (viewport middle) maps to a minute,
   piecewise through five chapters whose heights are proportional to time. */
(function () {
  'use strict';

  var L = window.Ledger;
  if (!L) return;

  var S = L.series, ST = L.stats, B = L.B;
  var T = L.fmtTime, f2 = L.f2, pad = L.pad;
  var doc = document, root = doc.documentElement, body = doc.body;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  var mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  var mqFine = matchMedia('(pointer: fine)');
  var mqSmall = matchMedia('(max-width: 767px)');

  var SRC = ['sun', 'wind', 'river', 'prunings', 'grid'];
  var MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  var META = {
    sun:      { name: 'the sun',          meters: 'SOL-A, SOL-R',          tag: 'SOL-A+R',   word: 'sun' },
    wind:     { name: 'the ridge wind',   meters: 'WND-01, WND-02, WND-03', tag: 'WND-01–03', word: 'ridge wind' },
    river:    { name: 'the river',        meters: 'HYD-01',                tag: 'HYD-01',    word: 'river' },
    prunings: { name: 'orchard prunings', meters: 'BIO-01',                tag: 'BIO-01',    word: 'prunings' },
    grid:     { name: 'the regional grid', meters: 'GRD-PW',               tag: 'GRD-PW',    word: 'grid' }
  };

  // per-asset series (pooled sun split by nameplate)
  S.sola = S.sun.map(function (v) { return v * 4.5 / 7.4; });
  S.solr = S.sun.map(function (v) { return v * 2.9 / 7.4; });
  // band key -> [colour key, positive series, negative series]
  var ASSET = {
    sun: ['sun', 'sun', null], wind: ['wind', 'wind', null], river: ['river', 'river', null],
    prunings: ['prunings', 'prunings', null], grid: ['grid', 'imp', 'exp'],
    sola: ['sun', 'sola', null], solr: ['sun', 'solr', null]
  };

  /* ---------------- clock ---------------- */
  var frozen = null;
  var atParam = new URLSearchParams(location.search).get('at');
  if (atParam && /^\d{1,2}:\d{2}$/.test(atParam)) {
    var hm = atParam.split(':');
    var hh = +hm[0], mi = +hm[1];
    if (hh < 24 && mi < 60) frozen = hh * 60 + mi;
  }
  var t0 = Date.now();
  function clock() {
    var d = new Date(Date.now() + 11 * 3600e3);
    var m = d.getUTCHours() * 60 + d.getUTCMinutes();
    var sec = d.getUTCSeconds();
    if (frozen !== null) { m = frozen; sec = Math.floor((Date.now() - t0) / 1000) % 60; }
    return { m: m, sec: sec, d: d };
  }
  var c0 = clock();
  var dateLabel = c0.d.getUTCDate() + ' ' + MONTHS[c0.d.getUTCMonth()] + ' ' + c0.d.getUTCFullYear();

  /* ---------------- state ---------------- */
  var st = {
    now: c0.m, W: 0, VH: 0, navH: 56, chromeH: 0, small: false,
    instrTop: 0, instrBottom: 0, ledgerTop: 0, ledgerBottom: 0,
    chapters: [], bands: [],
    minute: -1, mode: '', ci: -2, on: false
  };

  /* ---------------- elements ---------------- */
  var instrument = $('#instrument'), chrome = $('#chrome'), nav = $('.nav__in');
  var cursor = $('#cursor'), flag = $('#flag'), rline = $('#rline');
  var tagsBox = $('#tags'), minimap = $('#minimap'), slider = $('#scrub');
  var announceEl = $('#announce');
  var chapterEls = $$('.chapter');
  var chapterBands = chapterEls.map(function (c) { return $('.band', c); });
  var mini = $('#mini');

  function reading(el) {
    return {
      el: el, time: $('.r-time', el), pre: $('.r-pre', el), post: $('.r-post', el),
      subj: $('.subj', el), key: $('.subj', el).dataset.source, phrase: $('.subj__in', el).textContent
    };
  }
  var hero = reading($('#reading'));
  var bar = reading($('#rbar-s'));
  var barMono = $('#rbar-m');

  /* ---------------- band rendering ---------------- */
  var maxCache = new Map();
  function maxOf(a) {
    var v = maxCache.get(a);
    if (v === undefined) { v = 0; for (var i = 0; i < a.length; i++) if (a[i] > v) v = a[i]; maxCache.set(a, v); }
    return v;
  }
  function nowX(W) { return +(st.now / 1440 * W).toFixed(2); }
  function stepFor(W) { return W >= 1000 ? 2 : W >= 300 ? 4 : 10; }

  function layerD(arr, k, W, H, base, dir, step) {
    var d = 'M0 ' + base;
    for (var m = 0; m <= 1440; m += step) {
      var v = arr[m] - k * B;
      v = v < 0 ? 0 : v > B ? B : v;
      d += 'L' + (m / 1440 * W).toFixed(1) + ' ' + (base + dir * v / B * H).toFixed(2);
    }
    return d + 'L' + W + ' ' + base + 'Z';
  }
  function layers(ck, arr, W, H, base, dir, step, hatch) {
    var s = '', mx = maxOf(arr);
    for (var k = 0; k < 3; k++) {
      if (mx <= k * B) break;
      s += '<path class="' + (hatch ? 'hx-' + k : 'h-' + ck + '-' + k) + '" d="' + layerD(arr, k, W, H, base, dir, step) + '"/>';
    }
    return s;
  }
  function bandBody(ck, pos, neg, W, H, id, step, withBase) {
    if (neg) {
      var half = H / 2;
      var up = layers(ck, pos, W, half, half, -1, step, false);
      var dn = layers(ck, neg, W, half, half, 1, step, true);
      return '<g clip-path="url(#cm' + id + ')">' + up + dn + '</g>' +
        '<g clip-path="url(#cf' + id + ')"><g mask="url(#fc)">' + up + '</g><g opacity=".45">' + dn + '</g></g>' +
        (withBase ? '<line class="base" x1="0" x2="' + W + '" y1="' + half + '" y2="' + half + '"/>' : '');
    }
    var ls = layers(ck, pos, W, H, H, -1, step, false);
    return '<g clip-path="url(#cm' + id + ')">' + ls + '</g>' +
      '<g clip-path="url(#cf' + id + ')" mask="url(#fc)">' + ls + '</g>' +
      (withBase ? '<line class="base" x1="0" x2="' + W + '" y1="' + (H - 0.5) + '" y2="' + (H - 0.5) + '"/>' : '');
  }
  function clipDefs(id, W, H) {
    var nx = nowX(W);
    return '<defs><clipPath id="cm' + id + '"><rect class="clip-m" x="0" y="-4" width="' + nx + '" height="' + (H + 8) + '"/></clipPath>' +
      '<clipPath id="cf' + id + '"><rect class="clip-f" x="' + nx + '" y="-4" width="' + (W - nx) + '" height="' + (H + 8) + '"/></clipPath></defs>';
  }
  function nowLine(W, H) {
    var nx = nowX(W);
    return '<line class="nowline" x1="' + nx + '" x2="' + nx + '" y1="0" y2="' + H + '"/>';
  }

  var uid = 0, nowSvgs = [];
  function renderBand(el) {
    var svg = el.tagName.toLowerCase() === 'svg' ? el : $('svg', el);
    var key = el.dataset.band, a = ASSET[key];
    var W = Math.round(el.clientWidth), H = Math.round(el.clientHeight);
    if (!W || !H || !a) return;
    var id = 'b' + (uid++);
    var small = H < 20;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = clipDefs(id, W, H) + bandBody(a[0], S[a[1]], a[2] ? S[a[2]] : null, W, H, id, stepFor(W), !small) + (small ? '' : nowLine(W, H));
    nowSvgs.push({ svg: svg, W: W });
  }
  function renderStrips(el) {
    var svg = $('svg', el);
    var sh = st.small ? +(el.dataset.hs || el.dataset.h) : +el.dataset.h;
    var gap = +el.dataset.gap;
    var W = Math.round(el.clientWidth);
    if (!W) return;
    var H = sh * 5 + gap * 4;
    var id = 's' + (uid++);
    var s = clipDefs(id, W, sh);
    SRC.forEach(function (src, i) {
      var a = ASSET[src];
      s += '<g transform="translate(0 ' + (i * (sh + gap)) + ')">' + bandBody(a[0], S[a[1]], a[2] ? S[a[2]] : null, W, sh, id, stepFor(W), sh >= 10) + '</g>';
    });
    if (el.dataset.now !== 'off') s += nowLine(W, H);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.style.height = H + 'px';
    svg.innerHTML = s;
    nowSvgs.push({ svg: svg, W: W });
  }

  /* ---------------- annotations ---------------- */
  function topFrac(v) {
    if (v <= 0) return 0;
    if (v >= 3 * B) return 1;
    var r = v % B;
    return r === 0 ? 1 : r / B;
  }
  function pointY(key, m, H) {
    if (key === 'grid') {
      var half = H / 2, g = S.grid[m], fr = topFrac(Math.abs(g));
      return g >= 0 ? half - fr * half : half + fr * half;
    }
    return H - topFrac(S[ASSET[key][1]][m]) * H;
  }
  var CH_ANNOT = {
    wind: function () { return [ST.nightHigh.m, T(ST.nightHigh.m) + ' · ' + f2(ST.nightHigh.v) + ' MW · NIGHT’S HIGH']; },
    river: function () { return [420, 'FLOW 6.1 M³/S · STEADY ±0.5%']; },
    sun: function () { return [ST.exportHigh.m, T(ST.exportHigh.m) + ' · ' + f2(ST.exportHigh.v) + ' MW EXPORT · DAY’S HIGH']; },
    prunings: function () { return [ST.lit, T(ST.lit) + ' · LIT']; },
    grid: function () { return [ST.importPeak.m, T(ST.importPeak.m) + ' · ' + f2(ST.importPeak.v) + ' MW BOUGHT · EVENING PEAK']; }
  };
  var SIDE_ANNOT = {
    notch: function () { return [ST.notch.m, T(ST.notch.m) + ' · CLOUD BANK, 34 MIN']; },
    lit: function () { return [ST.lit + 10, 'PRUNINGS LIT ' + T(ST.lit)]; },
    import: function () { return [ST.importPeak.m, T(ST.importPeak.m) + ' · PEAK IMPORT ' + f2(ST.importPeak.v) + ' MW']; }
  };
  function placeAnnot(band, def, side) {
    var el = $('.annot', band);
    if (!el) return;
    var W = band.clientWidth, H = band.clientHeight;
    var m = def[0], x = m / 1440 * W, y = pointY(band.dataset.band, m, H);
    if (side) y = Math.max(10, Math.min(H - 10, y));
    var lb = $('.annot__lb', el);
    el.style.setProperty('--ax', x.toFixed(1) + 'px');
    el.style.setProperty('--ay', y.toFixed(1) + 'px');
    lb.textContent = def[1];
    el.hidden = false;
    // keep the label inside the page margin: measure once, then pick a side or clamp
    var lw = lb.offsetWidth, pad = Math.min(56, Math.max(16, W * 0.04));
    var lo = pad, hi = Math.max(pad, W - pad - lw), start;
    if (side) {
      var right = x + 32, left = x - 32 - lw, preferRight = x < W * 0.6;
      if (preferRight && right <= hi) start = right;
      else if (!preferRight && left >= lo) start = left;
      else if (right <= hi) start = right;
      else if (left >= lo) start = left;
      else start = Math.min(hi, Math.max(lo, preferRight ? right : left));
      el.classList.toggle('is-right', start >= x);
    } else {
      start = x > W * 0.7 ? x - lw : x;
      start = Math.min(hi, Math.max(lo, start));
    }
    lb.style.left = (start - x).toFixed(1) + 'px';
    lb.style.right = 'auto';
  }
  function placeAnnots() {
    chapterBands.forEach(function (b) { placeAnnot(b, CH_ANNOT[b.dataset.annot](), false); });
    $$('[data-sannot]').forEach(function (b) { placeAnnot(b, SIDE_ANNOT[b.dataset.sannot](), true); });
  }

  /* ---------------- fold diagram ---------------- */
  function renderFold() {
    var base = 250;
    function slice(k) {
      var y0 = base - 80 * k, d = 'M0 ' + y0;
      for (var m = 0; m <= 1440; m += 4) {
        var v = S.sun[m] - k * B;
        v = v < 0 ? 0 : v > B ? B : v;
        d += 'L' + (m / 2).toFixed(1) + ' ' + (y0 - v * 32).toFixed(1);
      }
      return d + 'L720 ' + y0 + 'Z';
    }
    var inner = [0, 1, 2].map(function (k) { return '<path class="s s' + k + '" d="' + slice(k) + '"/>'; }).join('') +
      '<g class="cuts"><line x1="0" x2="720" y1="170" y2="170"/><line x1="0" x2="720" y1="90" y2="90"/></g>' +
      '<line class="fbase" x1="0" x2="720" y1="250.5" y2="250.5"/>';
    $$('.fold svg').forEach(function (svg) { svg.innerHTML = inner; });
  }

  function renderAll() {
    nowSvgs = [];
    uid = 0;
    st.small = mqSmall.matches;
    $$('.band').forEach(renderBand);
    $$('.reg__strip').forEach(renderBand);
    $$('.js-strips').forEach(renderStrips);
    placeAnnots();
    mini.style.setProperty('--now-pct', (st.now / 1440 * 100) + '%');
  }

  /* ---------------- sentences ---------------- */
  function tenseOf(m) { return m < st.now - 1 ? 0 : m <= st.now + 1 ? 1 : 2; }
  function pct(src, m) { return Math.round(L.share(src, m) * 100); }
  function fig(s) { return '<span class="fig">' + s + '</span>'; }

  function sentence(src, m, tense) {
    var t = T(m);
    if (src === 'grid') {
      var g = S.grid[m];
      if (g > 0.005) {
        return { t: t, key: 'grid', phrase: 'the regional grid',
          pre: 'we ' + ['bought', 'are buying', 'should buy'][tense] + ' ' + fig(pct('grid', m)) + '% from ', post: '.' };
      }
      return { t: t, key: 'grid', phrase: 'over the hill',
        pre: 'the valley ' + ['sent', 'is sending', 'should send'][tense] + ' ' + fig(f2(-g)) + ' MW back ', post: '.' };
    }
    if (src === 'prunings' && S.prunings[m] < 0.005) {
      return { t: t, key: 'prunings', phrase: 'the boiler', pre: '',
        post: ' ' + ['was cold', 'is cold', 'should be cold'][tense] + '. Prunings: ' + fig('0') + '%.' };
    }
    return { t: t, key: src, phrase: META[src].name, pre: '',
      post: ' ' + ['carried', 'is carrying', 'should carry'][tense] + ' ' + fig(pct(src, m)) + '% of the valley.' };
  }
  var settledSentence = {
    t: '', key: 'valley', phrase: 'the valley', pre: 'Today ',
    post: ' made ' + fig(Math.round(ST.local)) + ' MWh and used ' + fig(Math.round(ST.demand)) + '.'
  };
  function strip(h) { return h.replace(/<[^>]+>/g, ''); }
  function plain(s) { return (s.t ? s.t + ' — ' : '') + strip(s.pre) + s.phrase + strip(s.post); }

  function setSubject(r, key, phrase, animate) {
    if (r.key === key && r.phrase === phrase) return;
    var box = r.subj;
    $$('.subj__in.out', box).forEach(function (n) { n.remove(); });
    var cur = $('.subj__in', box);
    var keyChanged = r.key !== key;
    r.key = key; r.phrase = phrase;
    box.dataset.source = key;
    if (!animate || mqReduce.matches || !keyChanged || !cur) {
      if (cur) { cur.textContent = phrase; cur.className = 'subj__in'; }
      return;
    }
    var neu = doc.createElement('span');
    neu.className = 'subj__in in';
    neu.textContent = phrase;
    cur.className = 'subj__in out';
    box.appendChild(neu);
    setTimeout(function () { if (cur.parentNode) cur.parentNode.removeChild(cur); }, 280);
  }
  function renderSentence(r, s, animate) {
    r.time.textContent = s.t;
    r.el.classList.toggle('no-time', !s.t);
    r.pre.innerHTML = s.pre;
    r.post.innerHTML = s.post;
    setSubject(r, s.key, s.phrase, animate);
  }

  function monoLine(m, tense) {
    var g = S.grid[m];
    return '<span class="m-vals">SUN ' + f2(S.sun[m]) + ' · WIND ' + f2(S.wind[m]) + ' · RIVER ' + f2(S.river[m]) +
      ' · PRUNINGS ' + f2(S.prunings[m]) + ' · GRID ' + f2(g) + ' MW (' + (g < 0 ? 'SOLD' : 'BOUGHT') + ') · </span>' +
      '<span class="m-time">' + T(m) + ' UTC+11 · ' + ['METERED', 'LIVE', 'FORECAST · FCST-0500'][tense] + '</span>';
  }
  function settledMono() {
    var net = ST.local - ST.demand;
    return '<span class="m-vals">MADE ' + ST.local.toFixed(1) + ' MWH · USED ' + ST.demand.toFixed(1) + ' MWH · NET ' +
      Math.abs(net).toFixed(1) + ' MWH ' + (net >= 0 ? 'SOLD' : 'BOUGHT') + ' · </span><span class="m-time">00:00–24:00 UTC+11' +
      (st.now < 1440 ? ' · FORECAST-INCLUSIVE' : '') + '</span>';
  }

  function tagText(src, m, short) {
    var fc = m > st.now + 1 ? ' · FCST' : '';
    if (src === 'grid') {
      var g = S.grid[m];
      return f2(Math.abs(g)) + ' MW ' + (g < 0 ? 'SOLD' : 'BOUGHT') + (short ? '' : ' · GRD-PW') + ' · ' + T(m) + fc;
    }
    var key = ASSET[src] ? ASSET[src][1] : src;
    return f2(S[key][m]) + ' MW' + (short ? '' : ' · ' + META[src].tag) + ' · ' + T(m) + fc;
  }

  /* ---------------- hero (live) ---------------- */
  var heroAnimate = false;
  function updateHero() {
    var src = L.leading(st.now);
    renderSentence(hero, sentence(src, st.now, 1), heroAnimate);
    $('#hero-prov').textContent = dateLabel + ' · ' + T(st.now) + ' UTC+11 · 1-MIN AVG · METERS ' + META[src].meters + ' · SHARE OF SUPPLY';
  }

  var liveHM = $$('[data-live-hm]'), liveS = $$('[data-live-s]'), liveDemand = $$('[data-live-demand]');
  var keyNow = {};
  $$('[data-now]').forEach(function (e) { keyNow[e.dataset.now] = e; });
  function updateLive(c) {
    var m = c.m, sec = c.sec;
    var v = {
      sun: L.live('sun', m, sec), wind: L.live('wind', m, sec), river: L.live('river', m, sec),
      prunings: L.live('prunings', m, sec), demand: L.live('demand', m, sec)
    };
    v.grid = v.demand - (v.sun + v.wind + v.river + v.prunings);
    liveDemand.forEach(function (e) { e.textContent = f2(v.demand); });
    SRC.forEach(function (s) { if (keyNow[s]) keyNow[s].textContent = f2(v[s]); });
  }
  function updateClock(c) {
    liveHM.forEach(function (e) { e.textContent = T(c.m); });
    liveS.forEach(function (e) { e.textContent = pad(c.sec); });
  }

  function updateNow() {
    nowSvgs.forEach(function (o) {
      var nx = nowX(o.W);
      $$('.clip-m', o.svg).forEach(function (r) { r.setAttribute('width', nx); });
      $$('.clip-f', o.svg).forEach(function (r) { r.setAttribute('x', nx); r.setAttribute('width', Math.max(0, o.W - nx)); });
      $$('.nowline', o.svg).forEach(function (l) { l.setAttribute('x1', nx); l.setAttribute('x2', nx); });
    });
    mini.style.setProperty('--now-pct', (st.now / 1440 * 100) + '%');
    updateHero();
    $('#ltable-cap').textContent = dateLabel + ' · 00:00–24:00 UTC+11 · MWH = MEGAWATT-HOURS · ' +
      (st.now < 1439 ? 'FORECAST AFTER ' + T(st.now) : 'ALL METERED');
  }

  /* ---------------- tables ---------------- */
  function renderTables() {
    var supply = ST.local + ST.imp;
    var rows = [
      ['sun', 'Sun', ST.made.sun, ST.peak.sun, 'SOL-A, SOL-R'],
      ['wind', 'Ridge wind', ST.made.wind, ST.peak.wind, 'WND-01–03'],
      ['river', 'River', ST.made.river, ST.peak.river, 'HYD-01'],
      ['prunings', 'Prunings', ST.made.prunings, ST.peak.prunings, 'BIO-01'],
      ['grid', 'Regional grid, bought', ST.imp, ST.peak.imp, 'GRD-PW']
    ];
    $('#ltable-body').innerHTML = rows.map(function (r) {
      return '<tr><th scope="row"><span class="sw sw--sm" style="--c: var(--' + r[0] + ')" aria-hidden="true"></span>' + r[1] + '</th>' +
        '<td class="num">' + r[2].toFixed(1) + '</td>' +
        '<td class="num">' + Math.round(r[2] / supply * 100) + '%</td>' +
        '<td class="num">' + f2(r[3].v) + ' @ ' + T(r[3].m) + '</td>' +
        '<td class="meter mono">' + r[4] + '</td></tr>';
    }).join('');
    var net = ST.local - ST.demand;
    $('#ltable-foot').innerHTML =
      '<tr><th scope="row">Made locally</th><td class="num">' + ST.local.toFixed(1) + '</td><td class="num"></td><td class="num"></td><td class="meter mono">ALL LOCAL METERS</td></tr>' +
      '<tr><th scope="row">Used by the valley</th><td class="num">' + ST.demand.toFixed(1) + '</td><td class="num"></td><td class="num"></td><td class="meter mono">GRD-PW + LOCAL</td></tr>' +
      '<tr><th scope="row">Net to the regional grid</th><td class="num">' + Math.abs(net).toFixed(1) + (net >= 0 ? ' sold' : ' bought') + '</td><td class="num"></td><td class="num"></td><td class="meter mono">GRD-PW</td></tr>';

    var h = '';
    for (var i = 0; i < 24; i++) {
      var m = i * 60, g = S.grid[m];
      h += '<tr><th scope="row">' + T(m) + '</th><td>' + f2(S.sun[m]) + '</td><td>' + f2(S.wind[m]) + '</td><td>' + f2(S.river[m]) +
        '</td><td>' + f2(S.prunings[m]) + '</td><td>' + f2(S.demand[m]) + '</td><td>' + (g > 0.005 ? '+' : '') + f2(g) + '</td></tr>';
    }
    $('#htable-body').innerHTML = h;

    $('#settled-sum').textContent = 'Today the valley made ' + Math.round(ST.local) + ' MWh and used ' + Math.round(ST.demand) + '.' +
      (st.now < 1439 ? ' Forecast-inclusive after ' + T(st.now) + '.' : '');
    $$('[data-fill="export-time"]').forEach(function (e) { e.textContent = T(ST.exportHigh.m); });
    $$('[data-fill="export-mw"]').forEach(function (e) { e.textContent = f2(ST.exportHigh.v); });
  }

  /* ---------------- measure ---------------- */
  function measure() {
    var sy = window.scrollY;
    st.W = root.clientWidth;
    st.VH = window.innerHeight;
    st.small = mqSmall.matches;
    st.navH = nav.getBoundingClientRect().height;
    st.chromeH = chrome.getBoundingClientRect().height;
    var ir = instrument.getBoundingClientRect();
    st.instrTop = ir.top + sy;
    st.instrBottom = ir.bottom + sy;
    st.chapters = chapterEls.map(function (el) {
      var r = el.getBoundingClientRect();
      return { top: r.top + sy, height: r.height, start: +el.dataset.start, end: +el.dataset.end, src: el.dataset.source };
    });
    st.ledgerTop = st.chapters[0].top;
    var last = st.chapters[st.chapters.length - 1];
    st.ledgerBottom = last.top + last.height;
    st.bands = chapterBands.map(function (b) {
      var r = b.getBoundingClientRect();
      return { top: r.top + sy, h: r.height };
    });
  }

  function yForMinute(m) {
    if (m >= 1440) return st.ledgerBottom + 2;
    var cs = st.chapters;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      if (m < c.end || i === cs.length - 1) return c.top + (Math.max(m, c.start) - c.start) / (c.end - c.start) * c.height;
    }
    return st.ledgerTop;
  }
  function scrollToMinute(m, instant) {
    measure();
    var top = Math.max(0, yForMinute(m) - st.VH * 0.5 + 0.5);
    window.scrollTo({ top: top, behavior: instant || mqReduce.matches ? 'instant' : 'smooth' });
  }

  /* ---------------- frame ---------------- */
  var tags = chapterEls.map(function () {
    var t = doc.createElement('span');
    t.className = 'tag';
    tagsBox.appendChild(t);
    return t;
  });
  var visible = new Set();
  var dragging = false, lastInput = 0, glideT = 0, idleT = 0, lastAnnounced = '', annCi = -3;

  function glide() {
    cursor.classList.add('glide');
    flag.classList.add('glide');
    clearTimeout(glideT);
    glideT = setTimeout(function () {
      cursor.classList.remove('glide');
      flag.classList.remove('glide');
    }, 720);
  }

  function announce(text) {
    if (text === lastAnnounced) return;
    lastAnnounced = text;
    announceEl.textContent = text;
  }

  function updateReading(mode, m, ci) {
    var s, mono, tense = 1;
    if (mode === 'settled') { s = settledSentence; mono = settledMono(); }
    else if (mode === 'live') { s = sentence(L.leading(st.now), st.now, 1); mono = monoLine(st.now, 1); }
    else {
      tense = tenseOf(m);
      s = sentence(st.chapters[ci].src, m, tense);
      mono = monoLine(m, tense);
    }
    renderSentence(bar, s, true);
    barMono.innerHTML = mono;
    flag.textContent = T(m);

    if (mode === 'scrub') {
      for (var i = 0; i < tags.length; i++) tags[i].textContent = tagText(st.chapters[i].src, Math.min(m, 1440), st.small);
      var src = st.chapters[ci].src;
      var vt = T(m) + ', ' + META[src].word + ' ' + (src === 'grid'
        ? f2(Math.abs(S.grid[m])) + ' megawatts ' + (S.grid[m] < 0 ? 'sold' : 'bought')
        : f2(S[src][m]) + ' megawatts');
      slider.setAttribute('aria-valuetext', vt);
    } else {
      slider.setAttribute('aria-valuetext', mode === 'settled' ? '24:00, the day settled' : T(st.now) + ', now');
    }

    var text = plain(s);
    clearTimeout(idleT);
    if (mode !== 'live' && ci !== annCi) { annCi = ci; announce(text); }
    else if (mode !== 'live') idleT = setTimeout(function () { announce(text); }, 600);
    else annCi = -3;
  }

  var ticking = false;
  function requestFrame() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }
  function frame() {
    ticking = false;
    var sy = window.scrollY, VH = st.VH, y = sy + VH * 0.5;
    var mode, m, ci = -1, cs = st.chapters;
    if (y < st.ledgerTop) { mode = 'live'; m = st.now; }
    else if (y >= st.ledgerBottom) { mode = 'settled'; m = 1440; }
    else {
      mode = 'scrub';
      for (var i = 0; i < cs.length; i++) { if (y < cs[i].top + cs[i].height) { ci = i; break; } }
      if (ci < 0) ci = cs.length - 1;
      var c = cs[ci];
      m = Math.round(c.start + (y - c.top) / c.height * (c.end - c.start));
      m = Math.max(c.start, Math.min(c.end, m));
    }

    var on = mode !== 'live' && y < st.instrBottom;
    if (on !== st.on) { st.on = on; body.classList.toggle('instr-on', on); }

    if (mode !== st.mode) {
      if (st.mode === 'live' && mode === 'scrub' && !mqReduce.matches) glide();
      st.mode = mode;
      st.minute = -1;
    }

    var W = st.W;
    var cx = Math.min(m / 1440 * W, W - 1);
    var chromeTop = Math.min(Math.max(st.navH, st.instrTop - sy), st.instrBottom - sy - st.chromeH);
    var cy = chromeTop + st.chromeH;
    cursor.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
    flag.style.transform = 'translateX(' + Math.max(0, Math.min(W - 52, cx - 26)).toFixed(1) + 'px)';

    if (m !== st.minute || ci !== st.ci) {
      st.minute = m; st.ci = ci;
      updateReading(mode, m, ci);
    }

    // reading tags: one per visible chapter band, no layout reads
    var flip = cx > W * (st.small ? 0.5 : 0.72);
    for (var k = 0; k < tags.length; k++) {
      var tg = tags[k], b = st.bands[k], show = on && mode === 'scrub' && visible.has(k) && (!st.small || k === ci);
      var ty = 0;
      if (show) {
        var top = b.top - sy;
        if (top + b.h < cy + 30 || top > VH - 72) show = false;
        else ty = Math.max(top + 6, cy + 6);
      }
      if (show) {
        tg.style.transform = flip
          ? 'translate(calc(' + (cx - 8).toFixed(1) + 'px - 100%),' + ty.toFixed(1) + 'px)'
          : 'translate(' + (cx + 8).toFixed(1) + 'px,' + ty.toFixed(1) + 'px)';
      }
      if (show !== tg._on) { tg._on = show; tg.classList.toggle('is-on', show); }
    }

    if (!dragging && performance.now() - lastInput > 250) {
      var v = Math.round(m / 5) * 5;
      if (+slider.value !== v) slider.value = v;
    }
  }

  /* ---------------- interactions ---------------- */
  function minuteAt(clientX) { return Math.max(0, Math.min(1440, Math.round(clientX / st.W * 1440))); }
  $$('.band').forEach(function (band) {
    var ghost = $('.band__ghost', band), gt = ghost && $('span', ghost), key = band.dataset.band, lastM = -1;
    if (!ghost) return;
    band.addEventListener('pointermove', function (e) {
      if (!mqFine.matches || e.pointerType === 'touch') return;
      var m = minuteAt(e.clientX);
      ghost.style.transform = 'translateX(' + e.clientX + 'px)';
      ghost.classList.toggle('is-flip', e.clientX > st.W * 0.72);
      if (m !== lastM) { lastM = m; gt.textContent = tagText(key, m); }
      ghost.classList.add('is-on');
    });
    band.addEventListener('pointerleave', function () { ghost.classList.remove('is-on'); });
    band.addEventListener('click', function (e) { scrollToMinute(minuteAt(e.clientX)); });
  });

  slider.addEventListener('pointerdown', function () { dragging = true; });
  window.addEventListener('pointerup', function () { dragging = false; });
  window.addEventListener('pointercancel', function () { dragging = false; });
  slider.addEventListener('input', function () {
    lastInput = performance.now();
    scrollToMinute(+slider.value, true);
  });
  slider.addEventListener('keydown', function (e) {
    var v = +slider.value;
    if (e.key === 'PageUp') v += 60;
    else if (e.key === 'PageDown') v -= 60;
    else return;
    e.preventDefault();
    v = Math.max(0, Math.min(1440, v));
    slider.value = v;
    lastInput = performance.now();
    scrollToMinute(v, true);
  });

  $('#live').addEventListener('click', function () { scrollToMinute(st.now); });

  var menuBtn = $('.menu-btn'), sheet = $('#sheet');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    sheet.hidden = !open;
    menuBtn.textContent = open ? 'Close' : 'Menu';
  }
  menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
  $$('a', sheet).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !sheet.hidden) { setMenu(false); menuBtn.focus(); }
  });
  $$('[data-to-ledger]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); setMenu(false); scrollToMinute(0); });
  });

  /* ---------------- observers ---------------- */
  var bandIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var i = chapterBands.indexOf(en.target);
      if (en.isIntersecting) visible.add(i); else visible.delete(i);
    });
    requestFrame();
  });
  chapterBands.forEach(function (b) { bandIO.observe(b); });

  new IntersectionObserver(function (entries) {
    chrome.classList.toggle('is-on', !entries[0].isIntersecting);
  }).observe(hero.el);

  var lastW = 0, resizeT = 0;
  function onResize() {
    var W = root.clientWidth;
    if (W !== lastW || mqSmall.matches !== st.small) { lastW = W; renderAll(); }
    measure();
    st.minute = -1;
    frame();
  }
  new ResizeObserver(function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(onResize, 120);
  }).observe(body);
  window.addEventListener('scroll', requestFrame, { passive: true });

  /* ---------------- live tick ---------------- */
  function tick() {
    var c = clock();
    updateClock(c);
    if (c.m !== st.now) {
      st.now = c.m;
      updateNow();
      st.minute = -1;
      requestFrame();
    }
    if (c.sec % 10 === 0) updateLive(c);
  }

  /* ---------------- init ---------------- */
  cursor.hidden = false;
  rline.hidden = false;
  minimap.hidden = false;

  renderFold();
  lastW = root.clientWidth;
  renderAll();
  renderTables();
  updateHero();
  heroAnimate = true;
  updateClock(c0);
  updateLive(c0);
  updateNow();
  measure();
  frame();
  $('#rendered').textContent = 'PAGE RENDERED ' + dateLabel + ' ' + T(c0.m) + ':' + pad(c0.sec) + ' UTC+11 · DATA SEED ' + L.SEED + ' · NO COOKIES';
  setInterval(tick, 1000);

  // load sequence: strips reveal to NOW, then the forecast hatch fades in
  var loader = $('.loader');
  if (mqReduce.matches) {
    loader.classList.add('is-done');
    mini.classList.remove('is-loading');
  } else {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { mini.classList.add('is-reveal'); });
    });
    setTimeout(function () { loader.classList.add('is-done'); }, 900);
    setTimeout(function () { mini.classList.remove('is-loading', 'is-reveal'); }, 1200);
  }

  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { placeAnnots(); measure(); st.minute = -1; frame(); });
  window.addEventListener('load', function () { measure(); st.minute = -1; frame(); });
})();
