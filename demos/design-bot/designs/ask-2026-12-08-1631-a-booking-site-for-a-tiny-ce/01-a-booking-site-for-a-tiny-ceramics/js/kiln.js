/* Barro & Fogo: deterministic kiln model.
   Pure functions, no network. Times are Lisbon wall-clock minutes ("pseudo-UTC"),
   so every absolute minute below is minutes since 1970-01-01 00:00 Lisbon time. */
(function (root) {
  'use strict';

  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var DAYS_S = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS_S = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MAX_T = 1300;

  /* dow: 0 = Monday. every/phase: fires when weekIndex % every === phase. */
  var KILNS = {
    mae: {
      key: 'mae', name: 'Mãe', fuel: 'Electric', litres: 120, cone: '6',
      points: [[0, 20], [30, 20], [60, 250], [360, 1000], [540, 1222], [570, 1222], [1440, 80]],
      stages: [
        { id: 'candle', label: 'Candle', from: 0, to: 60 },
        { id: 'climb', label: 'Climb', from: 60, to: 540 },
        { id: 'soak', label: 'Soak', from: 540, to: 570 },
        { id: 'cool', label: 'Cool', from: 570, to: 1440 }
      ],
      peakAt: 540, soakEnd: 570, total: 1440, openDelay: 0, loadLead: 1080,
      starts: [
        { dow: 0, h: 8, m: 0, every: 1, phase: 0 },
        { dow: 1, h: 22, m: 0, every: 1, phase: 0 }
      ]
    },
    tio: {
      key: 'tio', name: 'Tio Zé', fuel: 'Gas', litres: 60, cone: '10',
      points: [[0, 20], [60, 120], [120, 600], [420, 1280], [450, 1280], [1200, 100]],
      stages: [
        { id: 'candle', label: 'Candle', from: 0, to: 60 },
        { id: 'climb', label: 'Climb', from: 60, to: 420 },
        { id: 'soak', label: 'Soak', from: 420, to: 450 },
        { id: 'cool', label: 'Cool', from: 450, to: 1200 }
      ],
      peakAt: 420, soakEnd: 450, total: 1200, openDelay: 840, loadLead: 1080,
      starts: [{ dow: 5, h: 7, m: 0, every: 2, phase: 1 }]
    }
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function interp(k, t) {
    var p = k.points, i, a, b;
    if (t <= p[0][0]) return p[0][1];
    for (i = 1; i < p.length; i++) {
      if (t <= p[i][0]) {
        a = p[i - 1]; b = p[i];
        return a[1] + (b[1] - a[1]) * ((t - a[0]) / (b[0] - a[0]));
      }
    }
    return p[p.length - 1][1];
  }

  var dtf = null;
  try {
    dtf = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Lisbon', hourCycle: 'h23',
      year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric'
    });
  } catch (e) { dtf = null; }

  function nowLisbon(d) {
    d = d || new Date();
    var o = {};
    if (dtf) {
      dtf.formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
      return Date.UTC(+o.year, +o.month - 1, +o.day, (+o.hour) % 24, +o.minute, +o.second) / 60000;
    }
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()) / 60000;
  }

  /* Monday-based week index. 1970-01-01 was a Thursday, so Monday has (day+3)%7 === 0. */
  function weekIndexOf(abs) { return Math.floor((Math.floor(abs / 1440) + 3) / 7); }

  function startsAround(k, nowAbs) {
    var w0 = weekIndexOf(nowAbs), out = [], w;
    for (w = w0 - 3; w <= w0 + 3; w++) {
      k.starts.forEach(function (s) {
        if ((((w % s.every) + s.every) % s.every) !== (s.phase % s.every)) return;
        out.push((w * 7 - 3) * 1440 + s.dow * 1440 + s.h * 60 + s.m);
      });
    }
    return out.sort(function (a, b) { return a - b; });
  }

  function stageAt(k, t) {
    var i;
    for (i = 0; i < k.stages.length; i++) {
      if (t >= k.stages[i].from && t < k.stages[i].to) return k.stages[i];
    }
    return k.stages[k.stages.length - 1];
  }

  /* override: elapsed minutes into a firing (preview mode). */
  function state(k, nowAbs, override) {
    var starts = startsAround(k, nowAbs), last = null, next = null, i, cur, span, el, t, status, phase;
    for (i = 0; i < starts.length; i++) {
      if (starts[i] <= nowAbs) last = starts[i]; else { next = starts[i]; break; }
    }
    cur = (override != null) ? nowAbs - override : last;
    span = k.total + k.openDelay;
    if (cur != null && nowAbs - cur >= 0 && nowAbs - cur < span) {
      el = nowAbs - cur;
      t = Math.min(el, k.total);
      if (el < k.peakAt) { status = 'firing'; phase = 'climbing'; }
      else if (el < k.soakEnd) { status = 'firing'; phase = 'soaking'; }
      else { status = 'cooling'; phase = el < k.total ? 'cooling' : 'resting'; }
      return {
        key: k.key, status: status, phase: phase, active: true,
        tempC: Math.round(interp(k, t)), stage: stageAt(k, t),
        elapsed: el, progress: clamp(t / k.total, 0, 1),
        toPeak: Math.max(0, k.peakAt - el), soakLeft: Math.max(0, k.soakEnd - el),
        openAt: cur + span, toOpen: cur + span - nowAbs, next: next
      };
    }
    var lead = next - nowAbs;
    status = lead <= k.loadLead ? 'loading' : 'open';
    return {
      key: k.key, status: status, phase: status, active: false,
      tempC: 20, stage: null, elapsed: 0, progress: 0,
      toPeak: 0, soakLeft: 0, next: next, toNext: lead,
      openAt: next + span, toOpen: next + span - nowAbs
    };
  }

  function dur(min) {
    min = Math.max(0, Math.round(min));
    if (min < 60) return min + ' min';
    var h = Math.floor(min / 60), m = min % 60;
    if (h >= 48) return Math.round(h / 24) + ' days';
    return h + ' h' + (m ? ' ' + m + ' min' : '');
  }

  function hhmm(abs) {
    var d = new Date(abs * 60000);
    return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
  }

  function when(abs, nowAbs) {
    var d = new Date(abs * 60000), diff = Math.floor(abs / 1440) - Math.floor(nowAbs / 1440), t = hhmm(abs);
    if (diff <= 0) return 'today at ' + t;
    if (diff === 1) return 'tomorrow at ' + t;
    if (diff < 7) return DAYS[d.getUTCDay()] + ' at ' + t;
    return DAYS_S[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS_S[d.getUTCMonth()] + ' at ' + t;
  }

  function whenShort(abs, nowAbs) {
    var d = new Date(abs * 60000), diff = Math.floor(abs / 1440) - Math.floor(nowAbs / 1440), t = hhmm(abs);
    if (diff <= 0) return 'today ' + t;
    if (diff === 1) return 'tomorrow ' + t;
    return DAYS_S[d.getUTCDay()] + ' ' + t;
  }

  function num(n) { return Number(n).toLocaleString('en-GB'); }

  function sentence(st, nowAbs) {
    var k = KILNS[st.key], n = k.name;
    switch (st.phase) {
      case 'climbing':
        return n + ' is firing: ' + num(st.tempC) + ' °C, climbing, ' + dur(st.toPeak) + ' to peak. Opens ' + when(st.openAt, nowAbs) + '.';
      case 'soaking':
        return n + ' is at peak: ' + num(st.tempC) + ' °C, soaking, ' + dur(st.soakLeft) + ' left. Opens ' + when(st.openAt, nowAbs) + '.';
      case 'cooling':
        return n + ' has peaked and is cooling: ' + num(st.tempC) + ' °C. Opens ' + when(st.openAt, nowAbs) + '.';
      case 'resting':
        return n + ' is cold and resting. The door opens ' + when(st.openAt, nowAbs) + '.';
      case 'loading':
        return n + ' is being loaded. She lights ' + when(st.next, nowAbs) + ', in ' + dur(st.toNext) + '.';
      default:
        return n + ' is empty and taking shelves. Next firing ' + when(st.next, nowAbs) + '.';
    }
  }

  function note(st, nowAbs) {
    switch (st.phase) {
      case 'climbing': return 'peak in ' + dur(st.toPeak);
      case 'soaking': return 'soak, ' + dur(st.soakLeft) + ' left';
      case 'cooling': return 'opens ' + whenShort(st.openAt, nowAbs);
      case 'resting': return 'opens ' + whenShort(st.openAt, nowAbs);
      case 'loading': return 'lights in ' + dur(st.toNext);
      default: return 'next ' + whenShort(st.next, nowAbs);
    }
  }

  function heat(t) { return clamp(t / MAX_T, 0, 1); }
  function litColor(t) {
    if (t < 300) return '#8C7B6B';
    if (t < 800) return '#B5532F';
    if (t < 1100) return '#E0782B';
    return '#F2A33A';
  }

  root.Kiln = {
    KILNS: KILNS, MAX_T: MAX_T, DAYS: DAYS, DAYS_S: DAYS_S, MONTHS_S: MONTHS_S,
    interp: interp, nowLisbon: nowLisbon, startsAround: startsAround, state: state,
    dur: dur, hhmm: hhmm, when: when, whenShort: whenShort, num: num,
    sentence: sentence, note: note, heat: heat, litColor: litColor, pad: pad
  };
})(window);
