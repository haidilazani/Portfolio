/* Menu, reveal-on-scroll. Small and boring on purpose. */
(function () {
  'use strict';

  var menu = document.querySelector('details.menu');
  if (menu) {
    var close = function () { menu.removeAttribute('open'); };
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.open) { close(); menu.querySelector('summary').focus(); }
    });
    menu.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) close(); });
    document.addEventListener('click', function (e) { if (menu.open && !menu.contains(e.target)) close(); });
    window.addEventListener('resize', function () { if (window.innerWidth > 720) close(); });
  }

  var items = [].slice.call(document.querySelectorAll('.reveal'));
  if (!items.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (n) { n.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
  items.forEach(function (n) { io.observe(n); });
})();
