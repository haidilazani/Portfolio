/* Lane Lines: timetable data, rendering, live status and clock.
   Everything here is plain DOM text. No filter ever touches the table. */
(function () {
  'use strict';
  var LL = (window.LL = window.LL || {});

  var DAYS = [
    { k: 'mon', s: 'Mon', l: 'Monday' }, { k: 'tue', s: 'Tue', l: 'Tuesday' },
    { k: 'wed', s: 'Wed', l: 'Wednesday' }, { k: 'thu', s: 'Thu', l: 'Thursday' },
    { k: 'fri', s: 'Fri', l: 'Friday' }, { k: 'sat', s: 'Sat', l: 'Saturday' },
    { k: 'sun', s: 'Sun', l: 'Sunday' }
  ];
  var LANES = [
    { n: 'Lane 1', s: 'Fast' }, { n: 'Lane 2', s: 'Fast' }, { n: 'Lane 3', s: 'Medium' },
    { n: 'Lane 4', s: 'Slow' }, { n: 'Lane 5', s: 'Family / lessons' }, { n: 'Lane 6', s: 'Lessons / clubs' },
    { n: 'Sauna', s: '12 places' }, { n: 'Plunge', s: 'Cold pool' }
  ];
  var START = 390; /* 06:30 in minutes */
  var N = 29;      /* half-hour slots to 21:00 */

  var TYPES = {
    fast: { name: 'Fast swim', short: 'Fast', desc: 'Under 1:45 per 100m. Overtaking is expected.' },
    medium: { name: 'Medium swim', short: 'Medium', desc: '1:45 to 2:30 per 100m. Pass at the wall.' },
    slow: { name: 'Slow swim', short: 'Slow', desc: 'Over 2:30 per 100m. Take your time, keep right.' },
    family: { name: 'Family', short: 'Family', desc: 'Relaxed swim for adults with children. Floats allowed.' },
    lessons: { name: 'Lessons', short: 'Lessons', desc: 'Taught classes. The lane is closed to public swimming.' },
    club: { name: 'Club', short: 'Club', desc: 'Swim club training. Members only.' },
    aqua: { name: 'Aqua fit', short: 'Aqua', desc: 'Led class in the shallow end. Drop in at the desk.' },
    women: { name: "Women's hour", short: 'Women', desc: 'Women-only swimming with women lifeguards.' },
    quiet: { name: 'Quiet hour', short: 'Quiet', desc: 'Lights lowered, no whistles. Applies to the whole pool.' },
    closed: { name: 'Closed for cleaning', short: '', desc: 'The whole building is closed for half an hour.' },
    sauna: { name: 'Sauna', short: 'Sauna', desc: '12-person sauna. Add-on ticket needed.' },
    plunge: { name: 'Plunge', short: 'Plunge', desc: 'Cold plunge pool, open with the building.' },
    off: { name: 'Not in use', short: '', desc: '' }
  };

  function t(hhmm) { var p = hhmm.split(':'); return (+p[0] * 60 + +p[1] - START) / 30; }
  function fmt(slot) {
    var m = START + slot * 30, h = Math.floor(m / 60), mm = m % 60;
    return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm;
  }

  function build(dayIdx) {
    var wk = dayIdx < 5, sat = dayIdx === 5, sun = dayIdx === 6;
    var rows = LANES.map(function () { return Array.apply(null, Array(N)).map(function () { return 'off'; }); });
    function f(r, a, b, ty) {
      for (var s = Math.max(0, t(a)); s < Math.min(N, t(b)); s++) rows[r][s] = ty;
    }
    f(0, '06:30', '21:00', 'fast');
    f(1, '06:30', '21:00', 'fast');
    f(2, '06:30', '19:30', 'medium'); f(2, '19:30', '21:00', 'slow');
    f(3, '06:30', '21:00', 'slow');
    f(7, '06:30', '21:00', 'plunge');

    if (wk) {
      if (dayIdx === 0 || dayIdx === 2 || dayIdx === 4) f(1, '10:00', '11:30', 'aqua');
      if (dayIdx === 2) f(3, '19:30', '21:00', 'women');
      f(4, '06:30', '09:00', 'slow'); f(4, '09:00', '12:00', 'lessons'); f(4, '12:00', '15:30', 'family');
      f(4, '15:30', '18:00', 'lessons'); f(4, '18:00', '21:00', 'family');
      f(5, '06:30', '09:00', 'medium'); f(5, '09:00', '12:00', 'lessons'); f(5, '12:00', '16:30', 'medium');
      f(5, '16:30', '18:00', 'lessons');
      f(5, '18:00', '20:00', (dayIdx === 0 || dayIdx === 2 || dayIdx === 3) ? 'club' : 'medium');
      f(5, '20:00', '21:00', 'slow');
      f(6, '17:00', '21:00', 'sauna');
      if (dayIdx === 1 || dayIdx === 3) for (var q = 0; q < 6; q++) f(q, '07:00', '08:00', 'quiet');
      for (var c = 0; c < 8; c++) f(c, '14:00', '14:30', 'closed');
    }
    if (sat) {
      f(4, '06:30', '08:00', 'slow'); f(4, '08:00', '12:00', 'lessons'); f(4, '12:00', '21:00', 'family');
      f(5, '06:30', '08:00', 'medium'); f(5, '08:00', '12:00', 'lessons'); f(5, '12:00', '16:00', 'family');
      f(5, '16:00', '18:00', 'club'); f(5, '18:00', '21:00', 'medium');
      f(6, '09:00', '21:00', 'sauna');
      for (var c2 = 0; c2 < 8; c2++) f(c2, '13:00', '13:30', 'closed');
    }
    if (sun) {
      f(1, '09:30', '10:30', 'aqua');
      f(4, '06:30', '08:00', 'slow'); f(4, '08:00', '21:00', 'family');
      f(5, '06:30', '09:00', 'medium'); f(5, '09:00', '16:00', 'family'); f(5, '16:00', '21:00', 'medium');
      f(6, '09:00', '21:00', 'sauna');
      for (var c3 = 0; c3 < 8; c3++) f(c3, '13:00', '13:30', 'closed');
    }
    /* compress to runs */
    return rows.map(function (r) {
      var runs = [], s = 0;
      for (var i = 1; i <= N; i++) {
        if (i === N || r[i] !== r[s]) { runs.push({ s: s, e: i, type: r[s] }); s = i; }
      }
      return runs;
    });
  }

  /* London wall clock */
  var dtf = null;
  try {
    dtf = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  } catch (e) { dtf = null; }
  function now() {
    var d = new Date(), wd = d.getDay() === 0 ? 6 : d.getDay() - 1, h = d.getHours(), m = d.getMinutes();
    if (dtf) {
      var parts = dtf.formatToParts(d), o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      var idx = DAYS.findIndex(function (x) { return x.s === o.weekday; });
      if (idx > -1) wd = idx;
      h = +o.hour; m = +o.minute;
    }
    return { day: wd, mins: h * 60 + m, h: h, m: m };
  }
  LL.DAYS = DAYS;
  LL.now = now;
  LL.todayKey = function () { return DAYS[now().day].k; };

  var body = document.getElementById('tt-body'), head = document.getElementById('tt-head');
  var table = document.getElementById('tt');
  var detail = document.getElementById('detail-text'), detailSw = document.querySelector('#detail .sw');
  var panel = document.getElementById('panel');
  var currentKey = null, pinned = null;

  function setDetail(btn) {
    if (!detail) return;
    if (!btn) {
      detailSw.className = 'sw s-off';
      detail.textContent = 'Tap a block for its details.';
      return;
    }
    var ty = TYPES[btn.dataset.type];
    detailSw.className = 'sw s-' + btn.dataset.type;
    detail.innerHTML = '';
    var b = document.createElement('b');
    b.textContent = LANES[+btn.dataset.lane].n + ': ' + ty.name;
    var meta = document.createElement('span');
    meta.className = 'd-meta';
    meta.textContent = ' ' + btn.dataset.from + '-' + btn.dataset.to + '. ' + ty.desc;
    detail.appendChild(b); detail.appendChild(meta);
  }

  function renderHead(isToday, nowSlot) {
    var h = '<tr><th class="corner" scope="col">Lane</th>';
    h += '<th scope="col"' + (isToday && nowSlot === 0 ? ' class="is-now"' : '') + '><span class="sr-only">06:30</span></th>';
    for (var i = 1; i < N; i += 2) {
      var on = isToday && (nowSlot === i || nowSlot === i + 1);
      h += '<th scope="col" colspan="2"' + (on ? ' class="is-now"' : '') + '>' + fmt(i).replace(/^0/, '0') + '</th>';
    }
    head.innerHTML = h + '</tr>';
  }

  function render(key, animate) {
    var idx = DAYS.findIndex(function (d) { return d.k === key; });
    if (idx < 0) return;
    currentKey = key; pinned = null;
    var n = now(), isToday = n.day === idx;
    var nowSlot = Math.floor((n.mins - START) / 30);
    var data = build(idx);
    renderHead(isToday, nowSlot);
    var html = '';
    data.forEach(function (runs, r) {
      html += '<tr style="--i:' + r + '"><th scope="row" class="lane-h"><span class="ln">' + LANES[r].n + '</span><span class="ls">' + LANES[r].s + '</span></th>';
      runs.forEach(function (run) {
        var span = run.e - run.s, ty = TYPES[run.type];
        if (run.type === 'off') { html += '<td colspan="' + span + '" class="s-off"></td>'; return; }
        var label = span >= 3 ? ty.name : ty.short;
        if (run.type === 'closed') label = '';
        var from = fmt(run.s), to = fmt(run.e);
        html += '<td colspan="' + span + '" class="s-' + run.type + '"><button type="button" class="s-btn" data-lane="' + r +
          '" data-type="' + run.type + '" data-from="' + from + '" data-to="' + to + '" aria-label="' + LANES[r].n + ', ' + ty.name + ', ' + from + ' to ' + to + '">' +
          (label ? label : '<span class="sr-only">' + ty.name + '</span>') + '</button></td>';
      });
      html += '</tr>';
    });
    table.classList.toggle('no-anim', !animate);
    body.innerHTML = html;
    setDetail(null);
    var d = DAYS[idx];
    var title = document.getElementById('board-day'), sub = document.getElementById('board-sub');
    if (title) title.textContent = d.l;
    if (sub) sub.textContent = isToday ? 'Today. Lanes 1 to 6, sauna, plunge' : 'Lanes 1 to 6, sauna, plunge';
    if (panel) panel.setAttribute('aria-labelledby', 'tab-' + key);
    updateStatus();
  }

  if (body) {
    body.addEventListener('mouseover', function (e) {
      var b = e.target.closest && e.target.closest('.s-btn');
      if (b && !pinned) setDetail(b);
    });
    body.addEventListener('mouseleave', function () { if (!pinned) setDetail(null); });
    body.addEventListener('focusin', function (e) {
      var b = e.target.closest && e.target.closest('.s-btn');
      if (b) setDetail(b);
    });
    body.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.s-btn');
      if (!b) return;
      var prev = body.querySelector('.s-btn[aria-pressed="true"]');
      if (prev) prev.removeAttribute('aria-pressed');
      b.setAttribute('aria-pressed', 'true');
      pinned = b; setDetail(b);
    });
  }

  /* live status line, always from today's schedule */
  var statusEl = document.getElementById('status');
  function runAt(runs, slot) {
    for (var i = 0; i < runs.length; i++) if (slot >= runs[i].s && slot < runs[i].e) return runs[i];
    return null;
  }
  function updateStatus() {
    if (!statusEl) return;
    var n = now(), slot = Math.floor((n.mins - START) / 30), data = build(n.day), msg;
    if (n.mins < START) msg = 'Closed. Lanes open at 06:30 today.';
    else if (slot >= N) msg = 'Closed for the night. Lanes open at 06:30 tomorrow.';
    else {
      var l3 = runAt(data[2], slot), sa = runAt(data[6], slot);
      if (l3.type === 'closed') msg = 'Now: closed for cleaning until ' + fmt(l3.e) + '.';
      else msg = 'Now: Lane 3 ' + TYPES[l3.type].name.toLowerCase() + ' until ' + fmt(l3.e) + '.';
      if (sa && sa.type === 'sauna') msg += ' Sauna open until ' + fmt(sa.e) + '.';
      else {
        var nxt = data[6].filter(function (r) { return r.type === 'sauna' && r.s > slot; })[0];
        msg += nxt ? ' Sauna opens ' + fmt(nxt.s) + '.' : ' Sauna is closed for today.';
      }
    }
    statusEl.textContent = msg;
  }

  /* clock tile */
  function updateClock() {
    var hh = document.getElementById('hand-h'), mh = document.getElementById('hand-m');
    if (!hh || !mh) return;
    var n = now();
    hh.style.transform = 'rotate(' + (((n.h % 12) + n.m / 60) * 30) + 'deg)';
    mh.style.transform = 'rotate(' + (n.m * 6) + 'deg)';
  }

  LL.showDay = render;
  LL.dayInfo = function (key) { return DAYS.findIndex(function (d) { return d.k === key; }); };
  function tick() {
    updateStatus(); updateClock();
    if (currentKey === LL.todayKey() && head) {
      var n = now(), slot = Math.floor((n.mins - START) / 30);
      Array.prototype.forEach.call(head.querySelectorAll('th'), function (th, i) {
        if (i === 0) return;
        var from = i === 1 ? 0 : 1 + (i - 2) * 2, to = i === 1 ? 0 : from + 1;
        th.classList.toggle('is-now', slot >= from && slot <= to);
      });
    }
  }
  updateStatus(); updateClock();
  setInterval(function () { if (!document.hidden) tick(); }, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
})();
