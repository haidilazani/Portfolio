/* Basement Hours: poster wall, peel, paste, ticket drawer.
   Plain JavaScript. One data attribute (data-show) ties posters, table rows, stubs and buttons together. */
(function () {
  'use strict';

  var RM = window.matchMedia('(prefers-reduced-motion: reduce)');
  var HOVER = window.matchMedia('(hover: hover) and (pointer: fine)');
  var STORE = 'bh-night';

  /* ---------- data ---------- */
  var SHOWS = [
    { id: 'marl-hound', name: 'Marl Hound', lines: ['MARL', 'HOUND'], day: 'Fri', d: 8, mon: 'Jan', doors: '7:30', price: 12, support: 'with Pale Tenant', motif: 'sun', h: 460, tilt: -2.4, mis: [1.5, -1], tape: ['tl'], inv: false, dots: true },
    { id: 'soft-reverts', name: 'The Soft Reverts', lines: ['THE SOFT', 'REVERTS'], day: 'Sat', d: 9, mon: 'Jan', doors: '7:30', price: 10, support: 'with Wet Cement', motif: 'cone', h: 420, tilt: 1.8, mis: [-1.5, 1], tape: ['tr'], inv: false },
    { id: 'dolores-ampersand', name: 'Dolores Ampersand', lines: ['DOLORES', 'AMPERSAND'], day: 'Thu', d: 14, mon: 'Jan', doors: '8:00', price: 14, support: 'solo, seated floor', fine: 'Seated floor / bar open till 1', motif: 'eye', h: 500, tilt: -1.2, mis: [2, -1.5], tape: ['tl', 'tr'], inv: false, dots: true },
    { id: 'kiln-choir', name: 'Kiln Choir', lines: ['KILN', 'CHOIR'], day: 'Fri', d: 15, mon: 'Jan', doors: '7:30', price: 12, support: 'with Aisle 9', motif: 'bars', h: 440, tilt: 2.6, mis: [1, 1.5], tape: [], inv: false },
    { id: 'tooth-and-nail', name: 'Tooth & Nail Orchestra', lines: ['TOOTH', '& NAIL', 'ORCHESTRA'], day: 'Sat', d: 16, mon: 'Jan', doors: '7:00', price: 16, support: 'sold out, stand-by list', fine: 'Stand-by list only', motif: 'tooth', h: 520, tilt: -1.6, mis: [-2, -1], tape: ['tl'], inv: false },
    { id: 'sister-static', name: 'Sister Static', lines: ['SISTER', 'STATIC'], day: 'Fri', d: 22, mon: 'Jan', doors: '7:30', price: 11, support: 'with Low Tide Mitch', motif: 'zig', h: 430, tilt: 2.2, mis: [1.5, 1], tape: ['tr'], inv: true },
    { id: 'cardamom-riot', name: 'Cardamom Riot', lines: ['CARDAMOM', 'RIOT'], day: 'Sat', d: 23, mon: 'Jan', doors: '7:30', price: 13, support: 'with DJ Parcel', motif: 'cone', h: 480, tilt: -2.8, mis: [-1, -1.5], tape: ['tl'], inv: true },
    { id: 'hollow-sundays', name: 'Hollow Sundays', lines: ['HOLLOW', 'SUNDAYS'], day: 'Fri', d: 29, mon: 'Jan', doors: '8:00', price: 9, support: 'free for under 18s', fine: 'Bar open till 1', motif: 'sun', h: 410, tilt: 1.4, mis: [2, 1], tape: ['bl'], inv: true, dots: true },
    { id: 'night-bus-revival', name: 'Night Bus Revival', lines: ['NIGHT BUS', 'REVIVAL'], day: 'Sat', d: 30, mon: 'Jan', doors: '7:30', price: 12, support: 'with The Mondays Off', motif: 'bars', h: 470, tilt: -1.8, mis: [-1.5, 1.5], tape: ['tr'], inv: true },
    { id: 'velcro-saints', name: 'Velcro Saints', lines: ['VELCRO', 'SAINTS'], day: 'Fri', d: 5, mon: 'Feb', doors: '7:30', price: 10, support: 'with Paper Moth', motif: 'zig', h: 440, tilt: 2.9, mis: [1, -2], tape: [], inv: false },
    { id: 'big-amp', name: 'Big Amp Little Room', lines: ['BIG AMP', 'LITTLE', 'ROOM'], day: 'Sat', d: 6, mon: 'Feb', doors: '7:00', price: 15, support: 'three bands, one bill', motif: 'cone', h: 520, tilt: -2.2, mis: [2, 1], tape: ['tl', 'tr'], inv: false },
    { id: 'ghost-of-a-chance', name: 'Ghost of a Chance', lines: ['GHOST OF', 'A CHANCE'], day: 'Fri', d: 12, mon: 'Feb', doors: '7:30', price: 12, support: 'album launch', motif: 'eye', h: 400, tilt: 1.6, mis: [-1.5, -1], tape: ['tl', 'bl'], inv: true }
  ];
  var BY_ID = {};
  SHOWS.forEach(function (s) { BY_ID[s.id] = s; });

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtDate(s) { return s.day + ' ' + s.d + ' ' + s.mon; }
  function fmtPoster(s) { return (s.day + ' ' + pad2(s.d) + ' ' + s.mon).toUpperCase(); }
  function hashRot(id) {
    var n = 0;
    for (var i = 0; i < id.length; i++) { n += id.charCodeAt(i); }
    return ((n % 9) - 4) / 2; /* -2 .. 2 degrees */
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- poster art (inline SVG, two plates) ---------- */
  function nameBlock(lines, y, maxS) {
    var out = '', cy = y;
    lines.forEach(function (t) {
      var n = t.length;
      var s = Math.min(maxS, 268 / (0.7 * n));
      var tl = Math.round(0.7 * s * n);
      out += '<text class="f-disp" x="16" y="' + (cy + s * 0.8).toFixed(1) + '" font-size="' + s.toFixed(1) +
        '" textLength="' + tl + '" lengthAdjust="spacingAndGlyphs" fill="currentColor">' + esc(t) + '</text>';
      cy += s * 0.9;
    });
    return { svg: out, h: cy - y + 4 };
  }

  function zig(y) {
    var d = 'M16 ' + y;
    for (var i = 1; i <= 8; i++) { d += ' L' + (16 + i * 33.5) + ' ' + (y + (i % 2 ? 22 : 0)); }
    return d;
  }

  var TOOTH = 'M30 40 C30 8 70 0 100 20 C130 0 170 8 170 40 C170 80 150 100 146 140 L140 210 C138 232 118 236 114 212 L104 150 C102 142 98 142 96 150 L86 212 C82 236 62 232 60 210 L54 140 C50 100 30 80 30 40 Z';

  function topSVG(s) {
    var H = s.h, id = s.id, o = '', b = '', defs = '', i, k;
    var M = function (m) { if (s.inv) { b += m; } else { o += m; } };
    var A = function (m) { if (s.inv) { o += m; } else { b += m; } };
    var limit = H - 22;
    var dateAt = function (x, y) {
      return '<text class="f-mono" x="' + x + '" y="' + y + '" font-size="18" fill="currentColor">' + fmtPoster(s) + '</text>';
    };

    if (s.dots) {
      defs += '<pattern id="d-' + id + '" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.7" fill="#14204A"/></pattern>';
      b += '<rect x="206" y="14" width="78" height="44" fill="url(#d-' + id + ')"/>';
    }

    if (s.motif === 'sun') {
      var nm0 = nameBlock(s.lines, 0, 62), yN = limit - nm0.h, nm = nameBlock(s.lines, yN, 62);
      o += dateAt(16, 36) + nm.svg;
      var top = 66, bot = yN - 10, r = Math.min(112, (bot - top) / 2 - 22), cy = (top + bot) / 2;
      defs += '<clipPath id="c-' + id + '"><circle cx="150" cy="' + cy.toFixed(1) + '" r="' + r.toFixed(1) + '"/></clipPath>';
      var sun = '<circle cx="150" cy="' + cy.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="currentColor"/>';
      for (i = 0; i < 18; i++) {
        sun += '<rect x="-3" y="' + (-(r + 22)).toFixed(1) + '" width="6" height="14" fill="currentColor" transform="translate(150 ' + cy.toFixed(1) + ') rotate(' + (i * 20) + ')"/>';
      }
      M(sun);
      var st = '<g clip-path="url(#c-' + id + ')">';
      for (k = 0; k < 6; k++) {
        st += '<rect x="30" y="' + (cy + r * 0.08 + k * r * 0.16).toFixed(1) + '" width="240" height="' + (3 + k * 1.6).toFixed(1) + '" fill="currentColor"/>';
      }
      A(st + '</g>');
    } else if (s.motif === 'cone') {
      var nmc = nameBlock(s.lines, 16, 58);
      o += nmc.svg + dateAt(16, H - 34);
      var topc = 16 + nmc.h + 14, botc = H - 64, R = Math.min(130, (botc - topc) / 2), cyc = (topc + botc) / 2;
      var ks = [1, 0.78, 0.56, 0.34];
      for (k = 0; k < ks.length; k++) {
        M('<circle cx="150" cy="' + cyc.toFixed(1) + '" r="' + (R * ks[k]).toFixed(1) + '" fill="none" stroke="currentColor" stroke-width="' + (R * 0.1).toFixed(1) + '"/>');
      }
      M('<circle cx="150" cy="' + cyc.toFixed(1) + '" r="' + (R * 0.12).toFixed(1) + '" fill="currentColor"/>');
      A('<circle cx="' + (150 + R * 0.14).toFixed(1) + '" cy="' + (cyc - R * 0.1).toFixed(1) + '" r="' + (R * 0.5).toFixed(1) + '" fill="currentColor"/>');
      A('<circle cx="150" cy="' + cyc.toFixed(1) + '" r="' + (R * 1.08).toFixed(1) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="2 7"/>');
    } else if (s.motif === 'eye') {
      var nme0 = nameBlock(s.lines, 0, 58), yNe = limit - nme0.h, nme = nameBlock(s.lines, yNe, 58);
      o += dateAt(16, 36) + nme.svg;
      var tope = 70, bote = yNe - 14, cye = (tope + bote) / 2, hh = Math.min(96, (bote - tope) / 2 - 22);
      M('<path d="M14 ' + cye.toFixed(1) + ' Q150 ' + (cye - 2 * hh).toFixed(1) + ' 286 ' + cye.toFixed(1) + ' Q150 ' + (cye + 2 * hh).toFixed(1) + ' 14 ' + cye.toFixed(1) + ' Z" fill="currentColor"/>');
      A('<circle cx="150" cy="' + cye.toFixed(1) + '" r="' + (hh * 0.6).toFixed(1) + '" fill="none" stroke="currentColor" stroke-width="' + (hh * 0.4).toFixed(1) + '"/>');
      var lash = '';
      for (i = 0; i < 9; i++) {
        var lx = 34 + i * 29, u = (lx - 150) / 136, ly = cye - hh * (1 - u * u) - 8;
        lash += '<line x1="' + lx + '" y1="' + ly.toFixed(1) + '" x2="' + (lx + (lx - 150) * 0.12).toFixed(1) + '" y2="' + (ly - 18).toFixed(1) + '" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>';
      }
      M(lash);
    } else if (s.motif === 'bars') {
      var nmb = nameBlock(s.lines, 16, 60);
      o += nmb.svg + dateAt(16, H - 34);
      var topb = 16 + nmb.h + 14, botb = H - 64, bw = [30, 44, 22, 38, 30, 24], gap = 8, tot = gap * (bw.length - 1);
      for (i = 0; i < bw.length; i++) { tot += bw[i]; }
      var f = 268 / tot, x = 16;
      for (i = 0; i < bw.length; i++) {
        var w = bw[i] * f, drop = ((i * 37) % 5) * 9;
        M('<rect x="' + x.toFixed(1) + '" y="' + (topb + drop) + '" width="' + w.toFixed(1) + '" height="' + (botb - topb - drop) + '" fill="currentColor"/>');
        x += w + gap * f;
      }
      var cyb = (topb + botb) / 2;
      A('<rect x="-30" y="' + (cyb - 20).toFixed(1) + '" width="360" height="40" fill="currentColor" transform="rotate(-16 150 ' + cyb.toFixed(1) + ')"/>');
      A('<rect x="-30" y="' + (cyb + 34).toFixed(1) + '" width="360" height="8" fill="currentColor" transform="rotate(-16 150 ' + cyb.toFixed(1) + ')"/>');
    } else if (s.motif === 'zig') {
      var nmz = nameBlock(s.lines, 16, 60);
      o += nmz.svg + dateAt(16, H - 34);
      var topz = 16 + nmz.h + 22, botz = H - 64, n = Math.max(2, Math.floor((botz - topz) / 40));
      for (k = 0; k < n; k++) {
        var zy = topz + k * 40;
        M('<path d="' + zig(zy) + '" fill="none" stroke="currentColor" stroke-width="15" stroke-linejoin="miter"/>');
        if (k % 2 === 0) {
          A('<path d="' + zig(zy) + '" transform="translate(17 9)" fill="none" stroke="currentColor" stroke-width="9"/>');
        }
      }
    } else { /* tooth */
      var nmt = nameBlock(s.lines, 16, 56);
      o += nmt.svg + dateAt(16, H - 34);
      var topt = 16 + nmt.h + 10, bott = H - 60, sc = Math.min(1.7, (bott - topt) / 240);
      var tg = 'transform="translate(' + (150 - 100 * sc).toFixed(1) + ' ' + topt.toFixed(1) + ') scale(' + sc.toFixed(3) + ')"';
      M('<g ' + tg + '><path d="' + TOOTH + '" fill="currentColor"/></g>');
      A('<g ' + tg + '><path d="M100 20 L86 62 L110 86 L92 124" fill="none" stroke="currentColor" stroke-width="8" stroke-linejoin="round"/>' +
        '<path d="' + TOOTH + '" transform="translate(9 8)" fill="none" stroke="currentColor" stroke-width="4"/></g>');
    }

    var micro = '<text class="f-body" x="16" y="' + (H - 8) + '" font-size="8.5" letter-spacing="1.1" fill="#121212">BASEMENT HOURS / 14 DELANCEY ALLEY / 280 STANDING</text>';

    return '<svg viewBox="0 0 300 ' + H + '" aria-hidden="true" focusable="false"><defs>' + defs + '</defs>' +
      '<rect width="300" height="' + H + '" fill="#EFE6D2"/>' +
      '<rect width="300" height="' + H + '" fill="#000" filter="url(#paper)" opacity=".35"/>' +
      '<g class="ink-o" style="color:#E8441C">' + o + '</g>' +
      '<g class="ink-b" style="color:#14204A">' + b + '</g>' + micro + '</svg>';
  }

  function underSVG(s) {
    var H = s.h, id = s.id;
    return '<svg viewBox="0 0 300 ' + H + '" aria-hidden="true" focusable="false">' +
      '<defs><pattern id="h-' + id + '" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.2" height="7" fill="#EFE6D2" opacity=".14"/></pattern></defs>' +
      '<rect width="300" height="' + H + '" fill="#14204A"/>' +
      '<rect width="300" height="' + H + '" fill="url(#h-' + id + ')"/>' +
      '<rect x="10" y="10" width="280" height="' + (H - 20) + '" fill="none" stroke="#EFE6D2" stroke-opacity=".5" stroke-width="1.5"/>' +
      '<rect x="15" y="15" width="270" height="' + (H - 30) + '" fill="none" stroke="#EFE6D2" stroke-opacity=".25" stroke-width="1"/>' +
      '<g stroke="#EFE6D2" stroke-opacity=".6" fill="none" stroke-width="1.2"><circle cx="38" cy="38" r="9"/><path d="M38 22v32M22 38h32"/></g>' +
      '<text class="f-body" x="56" y="34" font-size="9" fill="#EFE6D2" opacity=".8" letter-spacing="1.2">BASEMENT HOURS</text>' +
      '<text class="f-body" x="56" y="46" font-size="9" fill="#EFE6D2" opacity=".8" letter-spacing="1.2">THE SMALL PRINT</text>' +
      '</svg>';
  }

  function posterHTML(s, i) {
    var label = s.name + ', ' + fmtDate(s);
    var door = s.price + 2;
    var fine = s.fine || '14+ / Bar open till 1';
    var tapes = s.tape.map(function (t) { return '<span class="tape tape--' + t + '" aria-hidden="true"></span>'; }).join('');
    return '<article class="poster" data-show="' + s.id + '" style="--tilt:' + s.tilt + 'deg;--z:' + (i + 1) +
      ';--mis-x:' + s.mis[0] + 'px;--mis-y:' + s.mis[1] + 'px;--delay:' + ((i % 4) * 70) + 'ms">' +
      '<h3 class="sr-only">' + esc(label) + '</h3>' +
      '<div class="poster-body">' +
        '<div class="layer-under">' + underSVG(s) +
          '<div class="details" id="det-' + s.id + '">' +
            '<p class="d-big">Doors ' + s.doors + '</p>' +
            '<p class="d-mid">£' + s.price + ' adv<span class="d-door"> / £' + door + ' door</span></p>' +
            '<p class="d-sup">' + esc(s.support) + '</p>' +
            '<p class="d-fine">' + esc(fine) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="layer-top-wrap"><div class="layer-top">' + topSVG(s) + '</div></div>' +
        '<div class="flap" aria-hidden="true"><div class="flap-in"></div></div>' +
        tapes +
        '<span class="stamp" aria-hidden="true">Pasted</span>' +
        '<button type="button" class="poster-hit" aria-expanded="false" aria-describedby="det-' + s.id + '" aria-label="Peel poster: ' + esc(label) + '"></button>' +
        '<button type="button" class="paste js-paste" data-show="' + s.id + '" aria-pressed="false" aria-label="Paste to my night: ' + esc(s.name) + '">Paste to my night</button>' +
      '</div>' +
    '</article>';
  }

  /* ---------- DOM refs ---------- */
  var wall = $('#wall-cols');
  var stubs = $('#stubs');
  var stripEmpty = $('#strip-empty');
  var drawer = $('#drawer');
  var scrim = $('#scrim');
  var linesEl = $('#lines');
  var drawerEmpty = $('#drawer-empty');
  var totalEl = $('#total');
  var getBtn = $('#get-tickets');
  var clearBtn = $('#clear-all');
  var noteEl = $('#drawer-note');
  var live = $('#live');
  var closeBtn = $('#drawer-close');
  var menu = $('#menu');

  wall.insertAdjacentHTML('beforeend', SHOWS.map(posterHTML).join(''));

  /* ---------- state ---------- */
  var night = load();

  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(STORE));
      if (Array.isArray(v)) {
        return v.filter(function (x) { return x && BY_ID[x.id]; })
          .map(function (x) { return { id: x.id, qty: Math.max(1, Math.min(6, parseInt(x.qty, 10) || 1)) }; });
      }
    } catch (e) { /* storage unavailable */ }
    return [];
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(night)); } catch (e) { /* ignore */ }
  }
  function find(id) {
    for (var i = 0; i < night.length; i++) { if (night[i].id === id) { return i; } }
    return -1;
  }
  function announce(msg) {
    live.textContent = '';
    window.setTimeout(function () { live.textContent = msg; }, 30);
  }

  /* ---------- render ---------- */
  function render() {
    var n = night.length;
    $$('[data-count]').forEach(function (el) { el.textContent = n; });

    SHOWS.forEach(function (s) {
      var on = find(s.id) > -1;
      var poster = $('.poster[data-show="' + s.id + '"]', wall);
      var row = $('tr[data-show="' + s.id + '"]');
      if (poster) {
        poster.classList.toggle('is-pasted', on);
        var pb = $('.paste', poster);
        pb.setAttribute('aria-pressed', on ? 'true' : 'false');
        pb.textContent = on ? 'Remove from my night' : 'Paste to my night';
        pb.setAttribute('aria-label', (on ? 'Remove from my night: ' : 'Paste to my night: ') + s.name);
      }
      if (row) {
        row.classList.toggle('is-pasted', on);
        var rb = $('.js-paste', row);
        rb.setAttribute('aria-pressed', on ? 'true' : 'false');
        rb.textContent = on ? 'Pasted' : 'Paste';
        rb.setAttribute('aria-label', (on ? 'Remove from my night: ' : 'Paste to my night: ') + s.name);
      }
    });

    stubs.innerHTML = night.map(function (x) {
      var s = BY_ID[x.id];
      return '<li class="stub" data-show="' + s.id + '" style="--r:' + hashRot(s.id) + 'deg">' +
        '<span class="stub__main"><span class="stub__name">' + esc(s.name) + '</span><span class="stub__date">' + esc(fmtDate(s)) + '</span></span>' +
        '<span class="stub__qty" aria-label="' + x.qty + ' tickets">&times;' + x.qty + '</span></li>';
    }).join('');
    stripEmpty.hidden = n > 0;

    renderDrawer();
  }

  function renderDrawer() {
    var total = 0;
    linesEl.innerHTML = night.map(function (x) {
      var s = BY_ID[x.id];
      total += s.price * x.qty;
      return '<li class="line" data-show="' + s.id + '">' +
        '<div class="line__info"><p class="line__name">' + esc(s.name) + '</p>' +
        '<p class="line__meta">' + esc(fmtDate(s)) + ', doors ' + s.doors + '</p>' +
        '<p class="line__sup">' + esc(s.support) + '</p></div>' +
        '<p class="line__price">£' + (s.price * x.qty) + '</p>' +
        '<div class="line__qty" role="group" aria-label="Tickets for ' + esc(s.name) + '">' +
          '<button type="button" class="step" data-act="dec" data-show="' + s.id + '" aria-label="Fewer tickets for ' + esc(s.name) + '"' + (x.qty <= 1 ? ' disabled' : '') + '>&minus;</button>' +
          '<output aria-live="polite">' + x.qty + '</output>' +
          '<button type="button" class="step" data-act="inc" data-show="' + s.id + '" aria-label="More tickets for ' + esc(s.name) + '"' + (x.qty >= 6 ? ' disabled' : '') + '>+</button>' +
        '</div>' +
        '<button type="button" class="line__remove" data-act="remove" data-show="' + s.id + '" aria-label="Remove ' + esc(s.name) + ' from my night">Remove</button>' +
      '</li>';
    }).join('');
    drawerEmpty.hidden = night.length > 0;
    totalEl.textContent = '£' + total;
    getBtn.disabled = night.length === 0;
    clearBtn.disabled = night.length === 0;
    if (!night.length) { noteEl.textContent = ''; }
  }

  /* ---------- paste / unpaste ---------- */
  function toggleShow(id, srcBtn) {
    var s = BY_ID[id];
    if (!s) { return; }
    var i = find(id);
    if (i > -1) {
      night.splice(i, 1);
      save(); render();
      announce(s.name + ' removed from My night');
      return;
    }
    night.push({ id: id, qty: 1 });
    save(); render();
    announce(s.name + ' added to My night');
    fly(id, srcBtn);
  }

  function inView(r) { return r.bottom > 60 && r.top < window.innerHeight - 60 && r.right > 0 && r.left < window.innerWidth; }

  function fly(id, srcBtn) {
    if (RM.matches) { return; }
    var body = $('.poster[data-show="' + id + '"] .poster-body', wall);
    var stub = $('.stub[data-show="' + id + '"]', stubs);
    if (!stub || !stub.animate) { return; }
    stubs.scrollLeft = stubs.scrollWidth;
    var to = stub.getBoundingClientRect();
    var from = body ? body.getBoundingClientRect() : null;
    var fl = document.createElement('div');
    fl.className = 'flyer';
    fl.setAttribute('aria-hidden', 'true');
    if (from && inView(from)) {
      var svg = $('.layer-top svg', body);
      fl.appendChild(svg.cloneNode(true));
    } else if (srcBtn) {
      from = srcBtn.getBoundingClientRect();
      fl.className = 'flyer flyer--chip';
      fl.textContent = BY_ID[id].name;
    } else { return; }
    fl.style.left = from.left + 'px';
    fl.style.top = from.top + 'px';
    fl.style.width = from.width + 'px';
    fl.style.height = from.height + 'px';
    document.body.appendChild(fl);
    stub.style.visibility = 'hidden';
    var dx = to.left - from.left, dy = to.top - from.top;
    var sx = to.width / from.width, sy = to.height / from.height;
    var anim = fl.animate([
      { transform: 'translate(0px,0px) scale(1,1) rotate(0deg)', opacity: 1 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ') rotate(' + hashRot(id) + 'deg)', opacity: 0.92 }
    ], { duration: 500, easing: 'cubic-bezier(.5,0,.2,1)' });
    var done = function () { if (fl.parentNode) { fl.parentNode.removeChild(fl); } stub.style.visibility = ''; };
    anim.onfinish = done;
    anim.oncancel = done;
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('.js-paste');
    if (b) { toggleShow(b.getAttribute('data-show'), b); }
  });

  /* ---------- peel ---------- */
  function setPeel(p, on) {
    if (!p) { return; }
    if (on) {
      $$('.poster.is-peeled', wall).forEach(function (o) { if (o !== p) { setPeel(o, false); } });
    }
    p.classList.toggle('is-peeled', !!on);
    var hit = $('.poster-hit', p);
    if (hit) { hit.setAttribute('aria-expanded', on ? 'true' : 'false'); }
  }

  wall.addEventListener('click', function (e) {
    var hit = e.target.closest('.poster-hit');
    if (!hit) { return; }
    var p = hit.closest('.poster');
    if (HOVER.matches && e.detail > 0) {
      /* mouse: hover already peels, so the click goes to Paste */
      $('.paste', p).focus({ preventScroll: true });
      return;
    }
    var open = p.classList.contains('is-peeled') && !p.classList.contains('is-closed');
    if (open) {
      p.classList.add('is-closed');
      setPeel(p, false);
    } else {
      p.classList.remove('is-closed');
      setPeel(p, true);
    }
  });

  wall.addEventListener('focusin', function (e) {
    var p = e.target.closest('.poster');
    if (!p) { return; }
    var kb = false;
    try { kb = e.target.matches(':focus-visible'); } catch (err) { kb = false; }
    if (kb && !p.classList.contains('is-closed')) { setPeel(p, true); }
  });
  wall.addEventListener('focusout', function (e) {
    var p = e.target.closest('.poster');
    if (!p) { return; }
    if (!e.relatedTarget || !p.contains(e.relatedTarget)) {
      p.classList.remove('is-closed');
      setPeel(p, false);
    }
  });
  wall.addEventListener('mouseout', function (e) {
    if (!HOVER.matches) { return; }
    var p = e.target.closest('.poster');
    if (!p || (e.relatedTarget && p.contains(e.relatedTarget))) { return; }
    p.classList.remove('is-closed');
    if (!p.contains(document.activeElement)) { setPeel(p, false); }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.poster')) {
      $$('.poster.is-peeled', wall).forEach(function (p) { setPeel(p, false); });
    }
  });

  /* ---------- reveal on scroll ---------- */
  var posters = $$('.poster', wall);
  function revealAll() { posters.forEach(function (p) { p.classList.add('is-in'); }); }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    posters.forEach(function (p) { io.observe(p); });
    window.setTimeout(revealAll, 3500);
  } else {
    revealAll();
  }

  /* ---------- drawer ---------- */
  var lastTrigger = null;
  function drawerOpen() { return drawer.classList.contains('is-open'); }

  function openDrawer(trigger) {
    if (drawerOpen()) { return; }
    lastTrigger = trigger || document.activeElement;
    drawer.removeAttribute('inert');
    scrim.hidden = false;
    document.body.classList.add('drawer-open');
    $$('[data-open-drawer]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    window.requestAnimationFrame(function () {
      drawer.classList.add('is-open');
      scrim.classList.add('is-open');
      closeBtn.focus();
    });
  }
  function closeDrawer() {
    if (!drawerOpen()) { return; }
    drawer.classList.remove('is-open');
    scrim.classList.remove('is-open');
    drawer.setAttribute('inert', '');
    document.body.classList.remove('drawer-open');
    $$('[data-open-drawer]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    window.setTimeout(function () { if (!drawerOpen()) { scrim.hidden = true; } }, RM.matches ? 0 : 380);
    if (lastTrigger && lastTrigger.focus) { lastTrigger.focus(); }
  }

  $$('[data-open-drawer]').forEach(function (b) {
    b.addEventListener('click', function () { openDrawer(b); });
  });
  closeBtn.addEventListener('click', closeDrawer);
  scrim.addEventListener('click', closeDrawer);

  linesEl.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]');
    if (!b) { return; }
    var id = b.getAttribute('data-show'), act = b.getAttribute('data-act'), i = find(id);
    if (i < 0) { return; }
    if (act === 'inc') { night[i].qty = Math.min(6, night[i].qty + 1); }
    if (act === 'dec') { night[i].qty = Math.max(1, night[i].qty - 1); }
    if (act === 'remove') {
      var nm = BY_ID[id].name;
      night.splice(i, 1);
      save(); render();
      announce(nm + ' removed from My night');
      (night.length ? $('.step, .line__remove', linesEl) : closeBtn).focus();
      return;
    }
    save(); render();
    var again = $('.line[data-show="' + id + '"] [data-act="' + act + '"]', linesEl);
    if (again && !again.disabled) { again.focus(); }
    else { var alt = $('.line[data-show="' + id + '"] .step:not([disabled])', linesEl); if (alt) { alt.focus(); } }
  });

  clearBtn.addEventListener('click', function () {
    night = [];
    save(); render();
    announce('My night cleared');
    closeBtn.focus();
  });
  getBtn.addEventListener('click', function () {
    var count = night.reduce(function (a, x) { return a + x.qty; }, 0);
    noteEl.textContent = 'Thanks. ' + count + (count === 1 ? ' ticket' : ' tickets') + ' on your door list. This is a demo wall, so nothing was charged.';
  });

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (drawerOpen()) { closeDrawer(); return; }
      if (menu && menu.open) { menu.open = false; $('summary', menu).focus(); return; }
      var cand = $$('.poster.is-peeled', wall);
      var ap = document.activeElement && document.activeElement.closest ? document.activeElement.closest('.poster') : null;
      var hov = $('.poster:hover', wall);
      [ap, hov].forEach(function (p) { if (p && cand.indexOf(p) < 0) { cand.push(p); } });
      cand.forEach(function (p) { p.classList.add('is-closed'); setPeel(p, false); });
      return;
    }
    if (e.key === 'Tab' && drawerOpen()) {
      var f = $$('button:not([disabled]), a[href], input:not([disabled])', drawer);
      if (!f.length) { return; }
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!drawer.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- small menu ---------- */
  if (menu) {
    menu.addEventListener('click', function (e) {
      if (e.target.closest('nav a')) { menu.open = false; }
    });
    document.addEventListener('click', function (e) {
      if (menu.open && !menu.contains(e.target)) { menu.open = false; }
    });
  }

  /* ---------- mailing list ---------- */
  var join = $('#join');
  var joinMsg = $('#join-msg');
  var joinInput = $('#join-email');
  if (join) {
    join.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = joinInput.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        joinMsg.classList.add('is-error');
        joinMsg.textContent = 'That email does not look right. Check it and try again.';
        joinInput.setAttribute('aria-invalid', 'true');
        joinInput.focus();
        return;
      }
      joinMsg.classList.remove('is-error');
      joinInput.removeAttribute('aria-invalid');
      joinMsg.textContent = 'You are on the list. First look at the next wall.';
      joinInput.value = '';
    });
  }

  render();
})();
