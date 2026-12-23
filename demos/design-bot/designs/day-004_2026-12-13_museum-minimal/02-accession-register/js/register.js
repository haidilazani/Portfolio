/* The typed accession jump.
   Type digits anywhere: the register narrows, the caret strikes down the column,
   the plate crossfades in place. Everything works without JS as a plain linked ledger. */
(function () {
  'use strict';

  var doc = document;
  function $(id) { return doc.getElementById(id); }

  var table = $('register-table');
  var input = $('goto');
  if (!table || !input || !window.HaldenPlates) return;

  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  function reduced() { return mqReduce.matches; }

  var field = $('field'), caret = $('caret'), mirror = $('mirror');
  var clearBtn = $('clear-btn'), statusEl = $('status'), headStatus = $('head-status');
  var plateNo = $('plate-no'), plateScale = $('plate-scale'), caption = $('plate-caption');
  var stage = $('plate-stage'), pane = $('plate-pane');
  var layers = [$('layer-a'), $('layer-b')];
  var prevBtn = $('prev-btn'), nextBtn = $('next-btn'), labelBtn = $('label-toggle');
  var citeNo = $('cite-no'), copyBtn = $('copy-cite'), copyStatus = $('copy-status');
  var searchEl = doc.querySelector('.search');

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- items ---------- */
  var rows = Array.prototype.slice.call(table.querySelectorAll('tbody tr[data-n]'));
  var items = rows.map(function (tr, i) {
    var n = tr.getAttribute('data-n');
    var entry = doc.getElementById(n);
    return {
      i: i, tr: tr, n: n, digits: n.replace(/\./g, ''),
      link: tr.querySelector('th a'), entry: entry,
      fam: entry.getAttribute('data-family'), seed: parseInt(entry.getAttribute('data-seed'), 10) || 1,
      name: entry.querySelector('h3').textContent,
      hit: false
    };
  });
  var total = items.length;
  var cur = -1, hits = [], hitPos = 0, filtering = false;

  items.forEach(function (it) { it.link.tabIndex = -1; });

  /* ---------- plate ---------- */
  var cache = {}, active = 0, filterTimer = 0;

  function svgFor(it) {
    if (!cache[it.n]) cache[it.n] = window.HaldenPlates.build(it.fam, it.seed, pad(it.i + 1));
    return cache[it.n];
  }
  function applyWobble(layer) {
    if (reduced() || window.innerWidth < 768) return;
    if (!(window.CSS && CSS.supports && CSS.supports('filter', 'url(#a)'))) return;
    var g = layer.querySelector('.spec');
    if (g) g.setAttribute('filter', 'url(#wob-' + layer.getAttribute('data-uid') + ')');
  }
  function showPlate(it) {
    var next = layers[1 - active], old = layers[active];
    next.innerHTML = svgFor(it).replace(/@@/g, next.getAttribute('data-uid'));
    next.setAttribute('data-on', '');
    old.removeAttribute('data-on');
    active = 1 - active;
    window.clearTimeout(filterTimer);
    filterTimer = window.setTimeout(function () { applyWobble(next); }, reduced() ? 0 : 460);
  }

  /* ---------- selection ---------- */
  function select(i, opt) {
    opt = opt || {};
    var it = items[i];
    if (!it) return;
    var changed = (i !== cur);
    if (cur > -1) {
      var p = items[cur];
      p.tr.removeAttribute('aria-current');
      p.link.tabIndex = -1;
      p.entry.removeAttribute('data-on');
    }
    cur = i;
    it.tr.setAttribute('aria-current', 'true');
    it.link.tabIndex = 0;
    it.entry.setAttribute('data-on', '');

    var no = pad(i + 1);
    headStatus.textContent = 'Entry ' + no + ' / ' + total;
    plateNo.textContent = 'Plate ' + no;
    plateScale.textContent = 'Scale ' + (window.HaldenPlates.scales[it.fam] || '1:1');
    caption.innerHTML = '<b></b>';
    caption.firstChild.textContent = no + ' / ' + total;
    caption.appendChild(doc.createTextNode(it.name));
    stage.setAttribute('aria-label', 'Plate ' + no + ', ' + it.name);
    citeNo.textContent = it.n;

    if (changed || opt.force) showPlate(it);
    updateStatus();

    if (opt.hash !== false) {
      try { history.replaceState(null, '', '#' + it.n); } catch (e) { /* file:// or sandbox */ }
    }
    if (opt.scroll) scrollToRow(it);
    if (opt.focus) it.link.focus({ preventScroll: true });
  }

  function scrollToRow(it) {
    var r = it.tr.getBoundingClientRect();
    var top = searchEl ? searchEl.getBoundingClientRect().bottom : 60;
    var bottom = window.innerHeight;
    if (r.top > top + 6 && r.bottom < bottom - 6) return;
    var target = (top + bottom) / 2 - r.height / 2;
    window.scrollBy({ top: r.top - target, behavior: reduced() ? 'auto' : 'smooth' });
  }

  /* ---------- caret ---------- */
  var caretOK = false;
  function placeCaret() {
    if (!caretOK) return;
    var pos = input.selectionStart;
    if (pos == null) pos = input.value.length;
    mirror.textContent = input.value.slice(0, pos);
    var w = mirror.getBoundingClientRect().width;
    caret.style.transform = 'translateX(' + (w - input.scrollLeft).toFixed(1) + 'px)';
  }
  function initCaret() {
    mirror.textContent = '0000000000';
    var w = mirror.getBoundingClientRect().width;
    mirror.textContent = '';
    caretOK = w > 20 && typeof input.selectionStart === 'number';
    field.classList.toggle('js-caret', caretOK);
    placeCaret();
  }

  /* ---------- filtering ---------- */
  function fmt(d) {
    var s = d.slice(0, 4);
    if (d.length > 4) s += '.' + d.slice(4, 6);
    if (d.length > 6) s += '.' + d.slice(6, 9);
    return s;
  }
  function clearMarks() {
    items.forEach(function (it) {
      it.tr.removeAttribute('data-hit');
      it.tr.removeAttribute('data-miss');
      it.tr.removeAttribute('data-strike');
      if (it.painted) { it.link.textContent = it.n; it.painted = false; }
      it.hit = false;
    });
  }
  function paint(it, start, len) {
    var out = '', di = 0, ch, k = 0;
    for (var x = 0; x < it.n.length; x++) {
      ch = it.n.charAt(x);
      if (ch === '.') { out += '.'; continue; }
      if (di >= start && di < start + len) { out += '<b class="d" style="--i:' + k + '">' + ch + '</b>'; k++; }
      else out += ch;
      di++;
    }
    it.link.innerHTML = out;
    it.painted = true;
  }
  function nearest(d) {
    var t = parseInt((d + '000000000').slice(0, 9), 10), best = items[0], bd = Infinity;
    items.forEach(function (it) {
      var dd = Math.abs(parseInt(it.digits, 10) - t);
      if (dd < bd) { bd = dd; best = it; }
    });
    return best.n;
  }
  function strike(it) {
    if (reduced()) return;
    it.tr.removeAttribute('data-strike');
    void it.tr.offsetWidth;
    it.tr.setAttribute('data-strike', '');
  }
  function applyFilter(digits) {
    clearMarks();
    hits = []; hitPos = 0;
    if (!digits) { filtering = false; updateStatus(); return; }
    filtering = true;
    items.forEach(function (it) {
      var at = it.digits.indexOf(digits);
      if (at > -1) { it.hit = true; hits.push(it); paint(it, at, digits.length); }
    });
    if (!hits.length) { updateStatus(digits); return; }
    items.forEach(function (it) {
      if (it.hit) it.tr.setAttribute('data-hit', ''); else it.tr.setAttribute('data-miss', '');
    });
    strike(hits[0]);
    if (hits.length === 1) select(hits[0].i, { scroll: true });
    else { scrollToRow(hits[0]); updateStatus(); }
  }
  function updateStatus(typed) {
    var msg;
    if (filtering && !hits.length) msg = 'No such number. Nearest: ' + nearest(typed || input.value.replace(/\D/g, ''));
    else if (filtering && hits.length > 1) msg = hits.length + ' of ' + total + ' match. ↑ ↓ to move. Enter to open.';
    else msg = 'Entry ' + pad(cur + 1) + ' of ' + total + ': ' + items[cur].name + ', ' + items[cur].n;
    statusEl.textContent = msg;
  }

  function onInput() {
    var digits = input.value.replace(/\D/g, '').slice(0, 9);
    var v = fmt(digits);
    input.value = v;
    try { input.setSelectionRange(v.length, v.length); } catch (e) { /* ignore */ }
    field.parentNode.classList.toggle('has-value', !!v);
    placeCaret();
    applyFilter(digits);
  }
  function clearAll() {
    input.value = '';
    field.parentNode.classList.remove('has-value');
    placeCaret();
    applyFilter('');
  }

  /* move through hits (when narrowing) or through the whole register */
  function step(dir, focus) {
    var pool = (filtering && hits.length) ? hits : items;
    var pos = pool.indexOf(items[cur]);
    if (pos < 0) pos = dir > 0 ? -1 : pool.length;
    pos = Math.max(0, Math.min(pool.length - 1, pos + dir));
    select(pool[pos].i, { scroll: true, focus: focus });
  }

  /* ---------- events ---------- */
  input.addEventListener('input', onInput);
  ['keyup', 'click', 'focus', 'select'].forEach(function (ev) { input.addEventListener(ev, placeCaret); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtering && hits.length) select(hits[0].i, { scroll: true });
    } else if (e.key === 'Escape') { e.preventDefault(); clearAll(); }
  });
  clearBtn.addEventListener('click', function () { clearAll(); input.focus(); });

  table.addEventListener('click', function (e) {
    var tr = e.target.closest ? e.target.closest('tr[data-n]') : null;
    if (!tr) return;
    e.preventDefault();
    var i = rows.indexOf(tr);
    select(i, { focus: true });
  });
  table.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); step(1, true); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); step(-1, true); }
    else if (e.key === 'Home') { e.preventDefault(); select(0, { scroll: true, focus: true }); }
    else if (e.key === 'End') { e.preventDefault(); select(total - 1, { scroll: true, focus: true }); }
  });

  function isTyping(t) {
    if (!t || !t.tagName) return false;
    var n = t.tagName;
    return n === 'INPUT' || n === 'TEXTAREA' || n === 'SELECT' || t.isContentEditable;
  }
  doc.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (isTyping(e.target)) return;
    if (e.key === '/') { e.preventDefault(); input.focus(); return; }
    if (e.key === 'Escape') { if (input.value) clearAll(); return; }
    if (e.key.length === 1 && e.key >= '0' && e.key <= '9') {
      e.preventDefault();
      input.focus();
      input.value = input.value + e.key;
      onInput();
    }
  });

  prevBtn.addEventListener('click', function () { step(-1); });
  nextBtn.addEventListener('click', function () { step(1); });
  labelBtn.addEventListener('click', function () {
    var open = pane.getAttribute('data-label') === 'open';
    pane.setAttribute('data-label', open ? 'closed' : 'open');
    labelBtn.setAttribute('aria-expanded', open ? 'false' : 'true');
    labelBtn.textContent = open ? 'Label' : 'Close';
  });

  /* copy citation */
  function citation() {
    var d = new Date();
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return 'Halden Natural History Collection, HNHC ' + items[cur].n + ', accessed ' + d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear() + '.';
  }
  function done() {
    copyBtn.textContent = 'Copied';
    copyStatus.textContent = 'Citation copied.';
    window.setTimeout(function () { copyBtn.textContent = 'Copy citation'; copyStatus.textContent = ''; }, 1800);
  }
  copyBtn.addEventListener('click', function () {
    var text = citation();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallbackCopy);
    } else fallbackCopy();
    function fallbackCopy() {
      var ta = doc.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      doc.body.appendChild(ta); ta.select();
      try { doc.execCommand('copy'); done(); } catch (e) { /* ignore */ }
      doc.body.removeChild(ta);
    }
  });

  /* hash deep links */
  function fromHash() {
    var h = location.hash.replace(/^#/, '');
    try { h = decodeURIComponent(h); } catch (e) { /* keep raw */ }
    for (var i = 0; i < items.length; i++) if (items[i].n === h) return i;
    return -1;
  }
  window.addEventListener('hashchange', function () {
    var i = fromHash();
    if (i > -1 && i !== cur) select(i, { scroll: true, hash: false });
  });

  /* ---------- init ---------- */
  var start = fromHash();
  var def = 0;
  for (var q = 0; q < items.length; q++) if (items[q].n === '1931.14.207') def = q;
  select(start > -1 ? start : def, { force: true, hash: start > -1 });
  if (start > -1) {
    window.scrollTo(0, 0);
    window.requestAnimationFrame(function () { scrollToRow(items[start]); });
  }
  initCaret();
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { initCaret(); });
  window.addEventListener('resize', placeCaret);
})();
