/* Barro & Fogo: UI. The kiln model lives in kiln.js. One attribute name everywhere: data-kiln. */
(function () {
  'use strict';
  var K = window.Kiln;
  if (!K) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function assertKilns() {
    $$('[data-kiln]').forEach(function (el) {
      console.assert(K.KILNS[el.dataset.kiln], 'Unknown data-kiln value: ' + el.dataset.kiln);
    });
  }
  assertKilns();

  /* ---------------- geometry shared by strip and curves ---------------- */
  function sparkY(t) { return 52 - (t / K.MAX_T) * 46; }
  function curveD(k, w, yfn) {
    var d = '';
    k.points.forEach(function (p, i) {
      d += (i ? 'L' : 'M') + (p[0] / k.total * w).toFixed(1) + ' ' + yfn(p[1]).toFixed(1);
    });
    return d;
  }

  /* ---------------- state ---------------- */
  var S = { mode: 'live', auto: false, p: 0.3, picked: false, selected: 'mae', lastSentence: '', lastText: {} };
  var hero = $('.hero');
  var word = $('.heat-word');
  var sentenceEl = $('#live-sentence');
  var modeEl = $('#mode');
  var scrub = $('#scrub');
  var scrubOut = $('#scrub-out');
  var toggle = $('#preview-toggle');
  var rows = {};
  $$('.krow').forEach(function (el) {
    var key = el.dataset.kiln, k = K.KILNS[key];
    var r = {
      el: el,
      chip: $('[data-f="chip"]', el), temp: $('[data-f="temp"]', el), note: $('[data-f="note"]', el),
      clip: $('[data-f="clip"]', el), dot: $('[data-f="dot"]', el),
      area: $('[data-f="area"]', el), line: $('[data-f="line"]', el), base: $('[data-f="base"]', el)
    };
    var d = curveD(k, 600, sparkY);
    r.base.setAttribute('d', d);
    r.line.setAttribute('d', d);
    r.area.setAttribute('d', d + 'L600 56L0 56Z');
    rows[key] = r;
    el.addEventListener('click', function () {
      S.picked = true; S.selected = key; render();
    });
  });

  function compute() {
    var now = K.nowLisbon(), st = {};
    Object.keys(K.KILNS).forEach(function (key) {
      var k = K.KILNS[key];
      var ov = S.mode === 'preview' ? Math.min(S.p * k.total, k.total - 1) : null;
      st[key] = K.state(k, now, ov);
    });
    return { now: now, st: st };
  }

  function score(s) {
    if (s.status === 'firing') return 3000 + s.tempC;
    if (s.status === 'cooling') return 2000 + s.tempC;
    if (s.status === 'loading') return 1000 - s.toNext / 100;
    return -s.toNext / 100;
  }
  function pickDriver(st) {
    if (S.picked) return S.selected;
    var best = null;
    Object.keys(st).forEach(function (k) { if (best === null || score(st[k]) > score(st[best])) best = k; });
    return best;
  }

  var first = true;
  function render() {
    var c = compute(), st = c.st, now = c.now;
    var driver = pickDriver(st);
    S.selected = driver;
    hero.dataset.kiln = driver;

    Object.keys(rows).forEach(function (key) {
      var r = rows[key], s = st[key], k = K.KILNS[key];
      var label = s.status.charAt(0).toUpperCase() + s.status.slice(1);
      if (r.chip.textContent !== label) r.chip.textContent = label;
      r.chip.dataset.status = s.status;
      r.temp.textContent = s.active ? K.num(s.tempC) + ' °C' : (s.status === 'loading' ? 'Cold, loading' : 'Cold');
      r.note.textContent = K.note(s, now);
      r.clip.setAttribute('width', (s.progress * 600).toFixed(1));
      if (s.active) {
        r.dot.hidden = false;
        r.dot.style.left = (s.progress * 100).toFixed(2) + '%';
        r.dot.style.top = (sparkY(s.tempC) / 56 * 100).toFixed(2) + '%';
        r.dot.classList.toggle('live', s.status === 'firing');
      } else {
        r.dot.hidden = true;
      }
      r.el.setAttribute('aria-pressed', key === driver ? 'true' : 'false');
    });

    var ds = st[driver], t = ds.active ? ds.tempC : 20;
    var h = K.heat(t), lit = K.litColor(t);
    if (first) {
      word.style.setProperty('--lit', lit);
      requestAnimationFrame(function () { requestAnimationFrame(function () { word.style.setProperty('--heat', h.toFixed(4)); }); });
      first = false;
    } else {
      word.style.setProperty('--heat', h.toFixed(4));
      word.style.setProperty('--lit', lit);
    }
    word.dataset.temp = t;

    var txt = K.sentence(ds, now);
    if (txt !== S.lastSentence) { sentenceEl.textContent = txt; S.lastSentence = txt; }

    var clock = K.hhmm(now);
    var m;
    if (S.mode === 'live') m = 'Live from the studio clock, Lisbon time ' + clock;
    else if (S.auto) m = 'Sample firing: nothing is lit right now. Drag the slider to explore.';
    else m = 'Preview, not the live clock. Both kilns shown ' + Math.round(S.p * 100) + '% through a firing.';
    if (m !== S.lastText.mode) { modeEl.textContent = m; S.lastText.mode = m; }

    scrub.value = Math.round(S.p * 100);
    scrubOut.textContent = Math.round(S.p * 100) + '%';
    toggle.textContent = S.mode === 'preview' ? 'Back to the live clock' : 'Preview a firing';
    toggle.setAttribute('aria-pressed', S.mode === 'preview' ? 'true' : 'false');

    updateCurves(st);
  }

  /* if nothing is lit on load, fall back to a labelled sample so the page is never dead */
  (function init() {
    var c = compute();
    var any = Object.keys(c.st).some(function (k) { return c.st[k].active; });
    if (!any) { S.mode = 'preview'; S.auto = true; S.p = 0.3; }
  })();

  scrub.addEventListener('input', function () {
    S.mode = 'preview'; S.auto = false; S.p = scrub.value / 100;
    sentenceEl.setAttribute('aria-live', 'off');
    render();
  });
  scrub.addEventListener('change', function () { sentenceEl.setAttribute('aria-live', 'polite'); });
  toggle.addEventListener('click', function () {
    if (S.mode === 'preview') { S.mode = 'live'; S.auto = false; }
    else { S.mode = 'preview'; S.auto = false; if (S.p < 0.02) S.p = 0.3; }
    render();
  });

  /* ---------------- kiln curves (kilns section) ---------------- */
  var CH = 260;
  function cy(t) { return 230 - (t / K.MAX_T) * 180; }
  var curves = {};
  $$('[data-curve]').forEach(function (host) {
    var key = host.dataset.curve, k = K.KILNS[key];
    var W = 600, share = k.total / 1440;
    var pts = k.points.map(function (p) { return (p[0] / 1440 * W).toFixed(1) + ' ' + cy(p[1]).toFixed(1); });
    var d = 'M' + pts.join('L');
    var html = '<svg viewBox="0 0 ' + W + ' ' + CH + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">';
    [0, 500, 1000].forEach(function (t) { html += '<line class="curve__grid" x1="0" x2="' + W + '" y1="' + cy(t) + '" y2="' + cy(t) + '"/>'; });
    html += '<path class="curve__ghost" d="' + d + 'L' + (k.total / 1440 * W) + ' ' + cy(0) + 'L0 ' + cy(0) + 'Z"/>';
    html += '<path class="curve__line" d="' + d + '"/></svg>';
    [500, 1000].forEach(function (t) { html += '<span class="curve__y" style="top:' + cy(t) + 'px">' + K.num(t) + ' °C</span>'; });
    [0, 6, 12, 18, 24].forEach(function (hh) {
      html += '<span class="curve__x' + (hh === 24 ? ' last' : '') + (hh === 0 ? ' first' : '') + '" style="left:' + (hh / 24 * 100) + '%">' + (hh === 0 ? '0 h' : hh + ' h') + '</span>';
    });
    k.stages.forEach(function (sg) {
      var mid = (sg.from + sg.to) / 2 / 1440 * 100, left = sg.from / 1440 * 100;
      var span = K.dur(sg.to - sg.from);
      if (sg.id === 'candle') {
        var xl = (sg.from + sg.to) / 2 / 1440 * 100;
        html += '<span class="curve__stage curve__stage--l" style="left:0;top:0"><b>' + sg.label + '</b><i>' + span + '</i></span>';
        var yc = cy(K.interp(k, (sg.from + sg.to) / 2));
        html += '<span class="curve__lead" style="left:' + xl + '%;top:40px;height:' + Math.max(0, yc - 40) + 'px"></span>';
      } else if (sg.id === 'soak') {
        var ys = cy(K.interp(k, sg.from));
        html += '<span class="curve__stage" style="left:' + mid + '%;top:0"><b>' + sg.label + '</b><i>' + span + '</i></span>';
        html += '<span class="curve__lead" style="left:' + mid + '%;top:40px;height:' + Math.max(0, ys - 40) + 'px"></span>';
      } else {
        html += '<span class="curve__stage" style="left:' + mid + '%;top:' + (sg.id === 'climb' ? 168 : 176) + 'px"><b>' + sg.label + '</b><i>' + span + '</i></span>';
      }
    });
    html += '<span class="curve__now" hidden></span>';
    host.innerHTML = html;
    curves[key] = $('.curve__now', host);
  });

  function updateCurves(st) {
    Object.keys(curves).forEach(function (key) {
      var s = st[key], k = K.KILNS[key], n = curves[key];
      if (!s.active) { n.hidden = true; return; }
      var t = Math.min(s.elapsed, k.total);
      n.hidden = false;
      n.style.left = (t / 1440 * 100).toFixed(2) + '%';
      n.style.top = cy(s.tempC).toFixed(1) + 'px';
      n.classList.toggle('live', s.status === 'firing');
    });
  }

  /* ---------------- sessions ---------------- */
  var DAY = {
    1: { title: 'Six weeks', sub: 'Term course, beginners and improvers', time: '19:00 to 21:30', price: '€290', unit: 'for six weeks', seats: 0 },
    2: { title: 'Open bench', sub: 'All levels, wheel or hand-building', time: '16:00 to 22:00', price: '€16', unit: 'per hour', seats: 5 },
    3: { title: 'Wheel night', sub: 'Beginners', time: '19:00 to 22:00', price: '€48', unit: 'per person', seats: 3 },
    4: { title: 'Share a firing', sub: 'Drop off finished greenware', time: '16:00 to 20:00', price: '€22', unit: 'per shelf', seats: 4, noun: 'shelf', nouns: 'shelves' },
    5: { title: 'Open bench', sub: 'All levels, wheel or hand-building', time: '10:00 to 14:00', price: '€16', unit: 'per hour', seats: 5 }
  };
  var CAP = 8;
  var list = $('#sessions-list');
  var sessions = [];

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function eventsFor(day, nowAbs) {
    var out = [];
    Object.keys(K.KILNS).forEach(function (key) {
      var k = K.KILNS[key];
      K.startsAround(k, nowAbs).forEach(function (s) {
        if (Math.floor(s / 1440) === day) out.push({ key: key, kind: 'lights', at: s });
        var o = s + k.total + k.openDelay;
        if (Math.floor(o / 1440) === day) out.push({ key: key, kind: 'unloads', at: o });
      });
    });
    return out.sort(function (a, b) { return a.at - b.at; });
  }

  function buildSessions() {
    var nowAbs = K.nowLisbon(), today = Math.floor(nowAbs / 1440), i, html = '';
    sessions = [];
    for (i = 0; i < 7; i++) {
      var day = today + i, d = new Date(day * 86400000), dow = (day + 3) % 7;
      var ev = eventsFor(day, nowAbs), def = DAY[dow], s;
      s = { id: 's' + day, day: day, i: i, dow: dow, date: d, events: ev, closed: false };
      if (dow === 0) {
        s.closed = true; s.title = 'Closed to visitors'; s.sub = 'Mãe is loaded and lit for the bisque.';
      } else if (dow === 6) {
        var open = ev.filter(function (e) { return e.kind === 'unloads'; })[0];
        if (!open) { s.closed = true; s.title = 'No kiln opens today'; s.sub = 'The studio is closed on Sundays without a door to open.'; }
        else {
          s.title = 'Open the kiln: ' + K.KILNS[open.key].name; s.sub = 'Come and see the pots';
          s.time = K.hhmm(open.at); s.price = 'Free'; s.unit = 'no booking fee'; s.seats = 6;
        }
      } else {
        s.title = def.title; s.sub = def.sub; s.time = def.time; s.price = def.price; s.unit = def.unit; s.seats = def.seats;
        s.noun = def.noun; s.nouns = def.nouns;
      }
      sessions.push(s);
      html += sessionHTML(s);
    }
    list.innerHTML = html;
    list.removeAttribute('class');
    list.className = 'sessions';
    sessions.forEach(bindSession);
    assertKilns();
  }

  function dotsHTML(n) {
    var h = '<span class="dots" aria-hidden="true">', i;
    for (i = 0; i < CAP; i++) h += '<span class="dot' + (i < n ? ' on' : '') + '"></span>';
    return h + '</span>';
  }
  function seatText(s) {
    if (s.seats <= 0) return 'Full';
    var one = s.noun || 'seat', many = s.nouns || 'seats';
    return s.seats + ' ' + (s.seats === 1 ? one : many) + ' left';
  }
  function sessionHTML(s) {
    var mon = K.MONTHS_S[s.date.getUTCMonth()], dow = K.DAYS_S[s.date.getUTCDay()], n = s.date.getUTCDate();
    var tags = s.events.map(function (e) {
      return '<span class="tag" data-kiln="' + e.key + '">' + K.KILNS[e.key].name + ' ' + e.kind + ' ' + K.hhmm(e.at) + '</span>';
    }).join('');
    var h = '<li class="sess' + (s.closed ? ' is-closed' : '') + '" id="' + s.id + '"><div class="sess__row">';
    h += '<div class="date"><span class="date__dow">' + dow + '</span><span class="date__n">' + n + '</span><span class="date__mon">' + mon + '</span></div>';
    h += '<div class="sess__main"><h3>' + esc(s.title) + (s.i === 0 ? '<span class="sess__today">Today</span>' : '') + '</h3><p>' + esc(s.sub) + (s.time ? ', ' + esc(s.time) : '') + '</p></div>';
    h += '<div class="sess__meta"><div class="tags">' + tags + '</div>';
    if (!s.closed) {
      h += '<p class="seats" data-f="seats">' + dotsHTML(s.seats) + '<span data-f="seat-text">' + seatText(s) + '</span></p>';
      h += '<p class="price"><b>' + esc(s.price) + '</b><small>' + esc(s.unit) + '</small></p>';
    }
    h += '</div>';
    h += '<div class="sess__act">' + (s.closed ? '<span class="sess__closed">Closed</span>' :
      '<button class="btn btn--line" type="button" data-f="book" aria-expanded="false" aria-controls="p-' + s.id + '">' + (s.seats > 0 ? 'Book' : 'Join waitlist') + '</button>') + '</div>';
    h += '</div>';
    if (!s.closed) h += '<div class="sess__panel" id="p-' + s.id + '" inert><div class="sess__inner" data-f="inner"></div></div>';
    return h + '</li>';
  }

  function formHTML(s) {
    var wait = s.seats <= 0, id = s.id;
    var max = wait ? 4 : Math.min(s.seats, 6);
    var h = '<form class="hold" novalidate data-f="form" aria-label="' + (wait ? 'Join the waitlist for ' : 'Hold seats for ') + esc(s.title) + '">';
    h += '<div class="field"><label for="n-' + id + '">Name</label><input id="n-' + id + '" name="name" type="text" autocomplete="name" required aria-describedby="en-' + id + '"><p class="err" id="en-' + id + '"></p></div>';
    h += '<div class="field"><label for="e-' + id + '">Email</label><input id="e-' + id + '" name="email" type="email" autocomplete="email" inputmode="email" required aria-describedby="ee-' + id + '"><p class="err" id="ee-' + id + '"></p></div>';
    h += '<div class="field field--steps"><span class="lab" id="l-' + id + '">' + (s.noun ? 'Shelves' : 'Seats') + '</span><div class="step" role="group" aria-labelledby="l-' + id + '">';
    h += '<button type="button" data-f="minus" aria-label="One fewer" disabled>&minus;</button><output data-f="count" aria-live="polite">1</output><button type="button" data-f="plus" aria-label="One more"' + (max <= 1 ? ' disabled' : '') + '>+</button></div></div>';
    h += '<div class="hold__go"><button class="btn" type="submit">' + (wait ? 'Join the waitlist' : 'Hold seats for 30 min') + '</button></div>';
    h += '<p class="hold__fine">This page does not take payment or send anything by itself. You get a reference, then email us the details to confirm.</p>';
    return h + '</form>';
  }

  function hash4(str) {
    var h = 7, i;
    for (i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 10000;
    return K.pad(Math.floor(h / 100)) + K.pad(h % 100);
  }

  function bindSession(s) {
    if (s.closed) return;
    var li = document.getElementById(s.id);
    var btn = $('[data-f="book"]', li), panel = $('.sess__panel', li), inner = $('[data-f="inner"]', li);
    s.li = li; s.btn = btn; s.panel = panel; s.inner = inner;
    btn.addEventListener('click', function () {
      var open = li.classList.contains('is-open');
      sessions.forEach(function (o) { if (o !== s && o.li && o.li.classList.contains('is-open')) closeSession(o); });
      if (open) { closeSession(s); return; }
      if (!inner.firstChild) { inner.innerHTML = formHTML(s); wireForm(s); }
      li.classList.add('is-open'); panel.removeAttribute('inert'); btn.setAttribute('aria-expanded', 'true');
      var first = $('input', inner);
      if (first) setTimeout(function () { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }, reduce ? 0 : 200);
    });
  }
  function closeSession(s) {
    s.li.classList.remove('is-open'); s.panel.setAttribute('inert', ''); s.btn.setAttribute('aria-expanded', 'false');
  }

  function wireForm(s) {
    var form = $('[data-f="form"]', s.inner), count = $('[data-f="count"]', form);
    var minus = $('[data-f="minus"]', form), plus = $('[data-f="plus"]', form);
    var wait = s.seats <= 0, max = wait ? 4 : Math.min(s.seats, 6), qty = 1;
    function sync() { count.textContent = qty; minus.disabled = qty <= 1; plus.disabled = qty >= max; }
    minus.addEventListener('click', function () { if (qty > 1) { qty--; sync(); } });
    plus.addEventListener('click', function () { if (qty < max) { qty++; sync(); } });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.namedItem('name'), email = form.elements.namedItem('email'), ok = true;
      var en = $('#en-' + s.id), ee = $('#ee-' + s.id);
      en.textContent = ''; ee.textContent = ''; name.removeAttribute('aria-invalid'); email.removeAttribute('aria-invalid');
      if (!name.value.trim()) { en.textContent = 'Add your name so we know who to look for.'; name.setAttribute('aria-invalid', 'true'); ok = false; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { ee.textContent = 'Add an email we can reply to, like name@example.com.'; email.setAttribute('aria-invalid', 'true'); ok = false; }
      if (!ok) { (name.getAttribute('aria-invalid') ? name : email).focus(); return; }
      confirmHold(s, name.value.trim(), email.value.trim(), qty, wait);
    });
  }

  function confirmHold(s, name, email, qty, wait) {
    var mm = K.pad(s.date.getUTCMonth() + 1), dd = K.pad(s.date.getUTCDate());
    var ref = 'BF-' + mm + dd + '-' + hash4(name + email + qty + s.id);
    var until = K.hhmm(K.nowLisbon() + 30);
    var label = K.DAYS_S[s.date.getUTCDay()] + ' ' + s.date.getUTCDate() + ' ' + K.MONTHS_S[s.date.getUTCMonth()];
    var subject = (wait ? 'Waitlist ' : 'Hold ') + ref + ': ' + s.title + ', ' + label;
    var body = 'Hello Barro & Fogo,\n\n' + (wait ? 'Please put me on the waitlist for ' : 'Please confirm ' + qty + ' ' + (qty === 1 ? (s.noun || 'seat') : (s.nouns || 'seats')) + ' for ') +
      (wait ? '' : '') + s.title + ' on ' + label + (s.time ? ' (' + s.time + ')' : '') + '.\n' + (wait ? 'Places: ' + qty + '\n' : '') + 'Reference: ' + ref + '\nName: ' + name + '\nEmail: ' + email + '\n';
    var href = 'mailto:hello@barroefogo.example?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    s.inner.innerHTML =
      '<div class="conf" role="status"><p class="conf__ref">' + (wait ? 'On the list. ' : 'Held. ') + 'Reference <b>' + esc(ref) + '</b>. We\'ll message you to confirm within a day.</p>' +
      '<p class="hold__fine">' + (wait ? 'We only write if a place opens.' : 'The hold runs until ' + until + ' Lisbon time on this page.') + ' Nothing has been charged.</p>' +
      '<div class="conf__row"><a class="btn" href="' + href + '">Email the details to the studio</a><button class="tlink" type="button" data-f="done">Close</button></div></div>';
    if (!wait) {
      s.seats = Math.max(0, s.seats - qty);
      var seatsEl = $('[data-f="seats"]', s.li);
      seatsEl.innerHTML = dotsHTML(s.seats) + '<span data-f="seat-text">' + seatText(s) + '</span>';
      if (s.seats === 0) s.btn.textContent = 'Join waitlist';
    }
    $('[data-f="done"]', s.inner).addEventListener('click', function () { closeSession(s); s.inner.innerHTML = ''; s.btn.focus(); });
  }

  buildSessions();

  /* ---------------- ways in: one stage, rows stay put ---------------- */
  var ways = $$('.way');
  function activate(w) { ways.forEach(function (x) { x.classList.toggle('is-active', x === w); }); }
  ways.forEach(function (w) {
    var row = $('.way__row', w);
    row.addEventListener('pointerenter', function () { activate(w); });
    row.addEventListener('focus', function () { activate(w); });
  });

  /* ---------------- menu ---------------- */
  var menuBtn = $('#menu-btn'), sheet = $('#sheet');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.textContent = open ? 'Close' : 'Menu';
    sheet.hidden = !open;
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }
  menuBtn.addEventListener('click', function () { setMenu(sheet.hidden); });
  $$('a', sheet).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) { setMenu(false); menuBtn.focus(); } });
  window.matchMedia('(min-width: 861px)').addEventListener('change', function (m) { if (m.matches && !sheet.hidden) setMenu(false); });

  /* ---------------- reveal ---------------- */
  var rv = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------------- clock ---------------- */
  render();
  var timer = setInterval(function () { if (!document.hidden) render(); }, 15000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) render(); });
  window.addEventListener('pagehide', function () { clearInterval(timer); });
})();
