/* Commonwatt · Daylight Ledger · data model
   One value per minute, valley time (UTC+11). MW to 2 dp.
   Curves: monotone-cubic through hourly checkpoints, then seeded value noise. */
(function (global) {
  'use strict';

  var N = 1440;
  var SEED = 20261208;
  var B = 2.5; // one horizon band, MW

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Hourly checkpoints, 00..24
  var CP = {
    sun:    [0, 0, 0, 0, 0, 0, 0.35, 1.40, 2.70, 3.90, 4.80, 5.20, 5.60, 5.70, 5.10, 4.20, 3.10, 1.90, 0.90, 0.30, 0.05, 0, 0, 0, 0],
    wind:   [2.60, 2.90, 3.20, 3.40, 3.10, 2.70, 2.20, 1.80, 1.50, 1.20, 1.00, 0.90, 1.10, 1.50, 2.00, 2.30, 2.40, 2.10, 1.70, 1.40, 1.30, 1.50, 1.90, 2.30, 2.50],
    river:  [1.48, 1.48, 1.47, 1.47, 1.46, 1.46, 1.45, 1.45, 1.44, 1.44, 1.43, 1.43, 1.42, 1.42, 1.41, 1.41, 1.40, 1.40, 1.40, 1.40, 1.41, 1.42, 1.44, 1.46, 1.48],
    demand: [3.40, 3.10, 2.90, 2.90, 3.00, 3.40, 4.10, 4.70, 4.90, 4.60, 4.40, 4.30, 4.50, 4.60, 4.70, 4.80, 5.00, 5.50, 6.00, 6.10, 5.80, 5.20, 4.50, 3.90, 3.50]
  };
  var AMP = { sun: 0.03, wind: 0.06, river: 0.005, prunings: 0.015, demand: 0.02 };
  var SUNRISE = 348, SUNSET = 1231;      // 05:48, 20:31
  var CLOUD_A = 664, CLOUD_B = 698;      // 11:04 to 11:38

  // Fritsch-Carlson monotone cubic, uniform 60-minute spacing
  function monotone(ys) {
    var n = ys.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / 60;
    m[0] = d[0];
    m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      var a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) {
        var t = 3 / Math.sqrt(s);
        m[i] = t * a * d[i];
        m[i + 1] = t * b * d[i];
      }
    }
    return function (x) {
      var k = Math.min(Math.floor(x / 60), n - 2);
      var t = (x - k * 60) / 60, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * 60 * m[k] +
             (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * 60 * m[k + 1];
    };
  }

  // Value noise with a 3-minute correlation length, range -1..1
  function valueNoise(rand, corr) {
    var k = Math.ceil((N + 1) / corr) + 2, lat = new Float32Array(k);
    for (var i = 0; i < k; i++) lat[i] = rand() * 2 - 1;
    return function (m) {
      var p = m / corr, j = Math.floor(p), f = p - j, s = (1 - Math.cos(f * Math.PI)) / 2;
      return lat[j] * (1 - s) + lat[j + 1] * s;
    };
  }

  var rand = mulberry32(SEED);
  var nz = {
    sun: valueNoise(rand, 3),
    wind: valueNoise(rand, 3),
    river: valueNoise(rand, 3),
    prunings: valueNoise(rand, 3),
    demand: valueNoise(rand, 3)
  };

  function fill(fn) {
    var a = new Float32Array(N + 1);
    for (var m = 0; m <= N; m++) { var v = fn(m); a[m] = v > 0 ? v : 0; }
    return a;
  }

  function cloud(m) {
    if (m < CLOUD_A || m > CLOUD_B) return 1;
    var w = (1 - Math.cos(2 * Math.PI * (m - CLOUD_A) / (CLOUD_B - CLOUD_A))) / 2;
    return 1 - 0.45 * w;
  }

  function prunBase(m) {
    if (m < 1000 || m >= 1350) return 0;                       // 16:40 .. 22:30
    if (m < 1020) return 1.10 * (1 - Math.cos(Math.PI * (m - 1000) / 20)) / 2;
    if (m < 1300) return 1.10;                                  // hold to 21:40
    return 1.10 * (1 + Math.cos(Math.PI * (m - 1300) / 50)) / 2;
  }

  function buildSun(adj) {
    var ys = CP.sun.slice();
    ys[13] += adj; ys[14] += adj;
    var f = monotone(ys);
    return fill(function (m) {
      if (m < SUNRISE || m > SUNSET) return 0;
      return f(m) * cloud(m) * (1 + AMP.sun * nz.sun(m));
    });
  }

  var fWind = monotone(CP.wind), fRiver = monotone(CP.river), fDemand = monotone(CP.demand);
  var wind = fill(function (m) { return fWind(m) * (1 + AMP.wind * nz.wind(m)); });
  var river = fill(function (m) { return fRiver(m) * (1 + AMP.river * nz.river(m)); });
  var prunings = fill(function (m) { var b = prunBase(m); return b ? b * (1 + AMP.prunings * nz.prunings(m)) : 0; });
  var demand = fill(function (m) { return fDemand(m) * (1 + AMP.demand * nz.demand(m)); });

  function sunShareAt(sunArr, m) {
    var local = sunArr[m] + wind[m] + river[m] + prunings[m];
    var g = demand[m] - local;
    return sunArr[m] / (local + Math.max(g, 0));
  }

  // Tune the 13:00 / 14:00 checkpoints until 13:40 reads 61% (the no-JS headline).
  var adj = 0, sun = buildSun(0);
  for (var it = 0; it < 120; it++) {
    var p = Math.round(sunShareAt(sun, 820) * 100);
    if (p === 61) break;
    adj += p > 61 ? -0.01 : 0.01;
    sun = buildSun(adj);
  }

  var local = new Float32Array(N + 1), grid = new Float32Array(N + 1),
      imp = new Float32Array(N + 1), exp = new Float32Array(N + 1);
  for (var m = 0; m <= N; m++) {
    local[m] = sun[m] + wind[m] + river[m] + prunings[m];
    grid[m] = demand[m] - local[m];
    imp[m] = grid[m] > 0 ? grid[m] : 0;
    exp[m] = grid[m] < 0 ? -grid[m] : 0;
  }

  var series = { sun: sun, wind: wind, river: river, prunings: prunings, demand: demand, local: local, grid: grid, imp: imp, exp: exp };

  function share(src, m) {
    var sup = local[m] + imp[m];
    if (!sup) return 0;
    return (src === 'grid' ? imp[m] : series[src][m]) / sup;
  }
  function leading(m) {
    var best = 'sun', bv = -1, list = ['sun', 'wind', 'river', 'prunings', 'grid'];
    for (var i = 0; i < list.length; i++) {
      var v = share(list[i], m);
      if (v > bv) { bv = v; best = list[i]; }
    }
    return best;
  }

  function sumMWh(a) { var s = 0; for (var i = 0; i < N; i++) s += a[i]; return s / 60; }
  function peak(a, from, to) {
    var best = -Infinity, at = from;
    for (var i = from; i < to; i++) if (a[i] > best) { best = a[i]; at = i; }
    return { v: best, m: at };
  }
  function trough(a, from, to) {
    var best = Infinity, at = from;
    for (var i = from; i < to; i++) if (a[i] < best) { best = a[i]; at = i; }
    return { v: best, m: at };
  }

  var lit = 1000;
  for (var j = 0; j < N; j++) { if (prunings[j] > 0) { lit = Math.max(0, j - 1); break; } }

  var stats = {
    made: { sun: sumMWh(sun), wind: sumMWh(wind), river: sumMWh(river), prunings: sumMWh(prunings) },
    local: sumMWh(local),
    demand: sumMWh(demand),
    imp: sumMWh(imp),
    exp: sumMWh(exp),
    peak: {
      sun: peak(sun, 0, N), wind: peak(wind, 0, N), river: peak(river, 0, N),
      prunings: peak(prunings, 0, N), imp: peak(imp, 0, N)
    },
    nightHigh: peak(wind, 0, 330),
    exportHigh: peak(exp, 0, N),
    importPeak: peak(imp, 960, N),
    notch: trough(sun, 660, 702),
    lit: lit
  };

  // Live term: re-evaluated every 10 s, seeded by minute*6 + floor(sec/10)
  var SALT = { sun: 11, wind: 23, river: 37, prunings: 41, demand: 53 };
  function live(src, m, sec) {
    var r = mulberry32((m * 6 + Math.floor(sec / 10)) * 97 + SALT[src])();
    return series[src][m] * (1 + AMP[src] * 0.35 * (r * 2 - 1));
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmtTime(m) { m = Math.round(m); return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function f2(v) { return Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2).replace('-', '−'); }

  global.Ledger = {
    N: N, B: B, SEED: SEED, SUNRISE: SUNRISE, SUNSET: SUNSET,
    series: series, stats: stats,
    share: share, leading: leading, live: live,
    fmtTime: fmtTime, f2: f2, pad: pad
  };
})(window);
