/* Plate Book: the flat spread turn.
   State is one index into a list of snap pages. Desktop snaps to even pages
   (a spread), narrow screens snap to every page except the blank p.0.
   Keys, folios, links and drag all go through go(). */
(function () {
  'use strict';

  var stage = document.getElementById('stage');
  var track = document.getElementById('track');
  if (!stage || !track || !window.matchMedia) return;
  document.documentElement.classList.add('is-js');

  var pages = Array.prototype.slice.call(track.querySelectorAll('.page'));
  var LAST_PAGE = 15;
  var folioL = document.getElementById('folio-l');
  var folioR = document.getElementById('folio-r');
  var folioNow = document.getElementById('folio-now');
  var live = document.getElementById('live');
  var mqMobile = window.matchMedia('(max-width: 759.98px)');
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var EASE = 'cubic-bezier(.22,.8,.18,1)';

  var snaps = [];
  var idx = 0;
  var lastDir = 1;
  var isMobile = false;
  var suppressClick = false;

  function reduced() { return mqReduce.matches; }

  function build() {
    isMobile = mqMobile.matches;
    snaps = pages.filter(function (p) {
      var n = parseInt(p.getAttribute('data-page'), 10);
      return isMobile ? n >= 1 : n % 2 === 0;
    });
  }

  function pageNum(i) { return parseInt(snaps[i].getAttribute('data-page'), 10); }

  function snapOfPage(n) {
    n = Math.max(0, Math.min(LAST_PAGE, n));
    var i = isMobile ? n - 1 : Math.floor(n / 2);
    return Math.max(0, Math.min(snaps.length - 1, i));
  }

  function visiblePages() {
    return isMobile ? [snaps[idx]] : [pages[idx * 2], pages[idx * 2 + 1]];
  }

  function setX(px, ms) {
    track.style.transition = ms > 0 ? 'transform ' + ms + 'ms ' + EASE : 'none';
    track.style.willChange = ms > 0 ? 'transform' : '';
    track.style.transform = 'translate3d(' + px + 'px,0,0)';
  }

  track.addEventListener('transitionend', function (e) {
    if (e.target === track) track.style.willChange = '';
  });

  function setFolio(btn, n, label) {
    btn.querySelector('.folio__n').textContent = String(n);
    btn.setAttribute('aria-label', label);
  }

  function updateFolios() {
    var atStart = idx === 0;
    var atEnd = idx === snaps.length - 1;
    folioL.removeAttribute('data-current');
    folioR.removeAttribute('data-current');

    if (isMobile) {
      var cur = pageNum(idx);
      setFolio(folioL, Math.max(cur - 1, 1), 'Previous page, ' + Math.max(cur - 1, 1));
      setFolio(folioR, Math.min(cur + 1, LAST_PAGE), 'Next page, ' + Math.min(cur + 1, LAST_PAGE));
      folioNow.querySelector('.folio__n').textContent = String(cur);
    } else {
      var l = idx * 2;
      setFolio(folioL, l, atStart ? 'Cover' : 'Turn back to pages ' + (l - 2) + ' and ' + (l - 1));
      setFolio(folioR, l + 1, atEnd ? 'Page ' + (l + 1) + ', last page' : 'Turn forward to pages ' + (l + 2) + ' and ' + (l + 3));
      var rightIsCurrent = lastDir >= 0 || atStart;
      (rightIsCurrent ? folioR : folioL).setAttribute('data-current', 'true');
    }
    folioL.setAttribute('aria-disabled', atStart ? 'true' : 'false');
    folioR.setAttribute('aria-disabled', atEnd ? 'true' : 'false');
  }

  function announce() {
    if (isMobile) {
      live.textContent = 'Page ' + pageNum(idx) + ' of ' + LAST_PAGE;
    } else if (idx === 0) {
      live.textContent = 'Cover, page 1 of ' + LAST_PAGE;
    } else {
      live.textContent = 'Pages ' + idx * 2 + ' and ' + (idx * 2 + 1) + ' of ' + LAST_PAGE;
    }
  }

  function render(ms) {
    var vis = visiblePages();
    var ae = document.activeElement;
    var lost = ae && ae !== document.body && pages.some(function (p) {
      return p.contains(ae) && vis.indexOf(p) < 0;
    });

    pages.forEach(function (p) {
      var on = vis.indexOf(p) > -1;
      p.inert = !on;
      if (on) p.removeAttribute('aria-hidden'); else p.setAttribute('aria-hidden', 'true');
    });
    if (lost) stage.focus({ preventScroll: true });

    setX(-snaps[idx].offsetLeft, ms);
    updateFolios();
  }

  function fade(vis) {
    vis.forEach(function (p) {
      p.classList.remove('is-fading');
      void p.offsetWidth;
      p.classList.add('is-fading');
    });
  }
  pages.forEach(function (p) {
    p.addEventListener('animationend', function () { p.classList.remove('is-fading'); });
  });

  function writeHash() {
    var n = isMobile ? pageNum(idx) : idx * 2;
    try { history.replaceState(null, '', '#p' + n); } catch (e) { /* file:// or sandbox */ }
  }

  function go(i) {
    var target = Math.max(0, Math.min(snaps.length - 1, i));
    if (target === idx) {
      setX(-snaps[idx].offsetLeft, reduced() ? 0 : 380);
      return;
    }
    lastDir = target > idx ? 1 : -1;
    idx = target;
    render(reduced() ? 0 : 560);
    if (reduced()) fade(visiblePages());
    announce();
    writeHash();
  }

  function goPage(n) { go(snapOfPage(n)); }

  /* Keys */
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': go(idx + 1); break;
      case 'ArrowLeft': case 'PageUp': go(idx - 1); break;
      case 'Home': go(0); break;
      case 'End': go(snaps.length - 1); break;
      default: return;
    }
    e.preventDefault();
  });

  /* Folios */
  folioL.addEventListener('click', function () {
    if (folioL.getAttribute('aria-disabled') !== 'true') go(idx - 1);
  });
  folioR.addEventListener('click', function () {
    if (folioR.getAttribute('aria-disabled') !== 'true') go(idx + 1);
  });

  /* Links and buttons that jump to a page */
  document.addEventListener('click', function (e) {
    if (suppressClick) { suppressClick = false; e.preventDefault(); e.stopPropagation(); return; }
    var t = e.target.closest ? e.target.closest('[data-goto]') : null;
    if (!t) return;
    e.preventDefault();
    goPage(parseInt(t.getAttribute('data-goto'), 10));
  }, true);

  /* Contents rows: one description open at a time */
  var rows = Array.prototype.slice.call(document.querySelectorAll('button.toc__row'));
  rows.forEach(function (row) {
    row.addEventListener('click', function () {
      var open = row.getAttribute('aria-expanded') === 'true';
      rows.forEach(function (r) {
        r.setAttribute('aria-expanded', 'false');
        document.getElementById(r.getAttribute('aria-controls')).hidden = true;
      });
      if (!open) {
        row.setAttribute('aria-expanded', 'true');
        document.getElementById(row.getAttribute('aria-controls')).hidden = false;
      }
    });
  });

  /* Drag */
  var drag = null;

  stage.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('a, button, input, select, textarea, summary')) return;
    drag = {
      id: e.pointerId, x: e.clientX, y: e.clientY,
      lastX: e.clientX, lastT: e.timeStamp, v: 0,
      base: -snaps[idx].offsetLeft, active: false
    };
  });

  stage.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x;
    var dy = e.clientY - drag.y;
    if (!drag.active) {
      if (Math.abs(dy) > 6 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      if (Math.abs(dx) < 6) return;
      drag.active = true;
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      stage.classList.add('is-dragging');
    }
    var dt = e.timeStamp - drag.lastT;
    if (dt > 0) {
      drag.v = 0.6 * ((e.clientX - drag.lastX) / dt) + 0.4 * drag.v;
      drag.lastX = e.clientX;
      drag.lastT = e.timeStamp;
    }
    var min = -snaps[snaps.length - 1].offsetLeft;
    var x = drag.base + dx;
    if (x > 0) x = reduced() ? 0 : x * 0.35;
    else if (x < min) x = reduced() ? min : min + (x - min) * 0.35;
    setX(x, 0);
  });

  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (!d.active) return;
    stage.classList.remove('is-dragging');
    try { stage.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    suppressClick = true;
    window.setTimeout(function () { suppressClick = false; }, 0);

    var dx = e.clientX - d.x;
    var W = pages[1].offsetWidth * (isMobile ? 1 : 2);
    var dir = 0;
    if (e.type !== 'pointercancel') {
      if (Math.abs(dx) > W * 0.18) dir = dx < 0 ? 1 : -1;
      else if (Math.abs(d.v) > 0.5 && Math.abs(dx) > 12) dir = d.v < 0 ? 1 : -1;
    }
    go(idx + dir);
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  /* A hash link or focus must never scroll the stage itself */
  stage.addEventListener('scroll', function () {
    if (stage.scrollLeft !== 0) stage.scrollLeft = 0;
    if (stage.scrollTop !== 0) stage.scrollTop = 0;
  });

  /* Layout changes: keep the same page in view */
  function relayout() {
    var n = isMobile ? pageNum(idx) : idx * 2;
    build();
    idx = snapOfPage(n);
    render(0);
    announce();
  }
  var raf = 0;
  window.addEventListener('resize', function () {
    if (raf) return;
    raf = window.requestAnimationFrame(function () { raf = 0; relayout(); });
  });
  [mqMobile, mqReduce].forEach(function (mq) {
    if (mq.addEventListener) mq.addEventListener('change', relayout);
    else if (mq.addListener) mq.addListener(relayout);
  });

  window.addEventListener('hashchange', function () {
    var m = /^#p(\d{1,2})$/.exec(window.location.hash);
    if (m) goPage(parseInt(m[1], 10));
  });

  /* Start */
  build();
  var start = /^#p(\d{1,2})$/.exec(window.location.hash);
  if (start) idx = snapOfPage(parseInt(start[1], 10));
  stage.scrollLeft = 0;
  render(0);
  announce();
})();
