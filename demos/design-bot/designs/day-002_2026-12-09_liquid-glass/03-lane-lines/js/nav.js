/* Lane Lines: mobile menu and "Today's lanes" links. */
(function () {
  'use strict';
  var btn = document.querySelector('.menu-btn'), menu = document.getElementById('menu');
  var desktop = window.matchMedia('(min-width: 721px)');
  var timer = 0;

  function open() {
    clearTimeout(timer);
    menu.hidden = false;
    void menu.offsetWidth;
    menu.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    btn.textContent = 'Close';
  }
  function close(returnFocus) {
    menu.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
    btn.textContent = 'Menu';
    clearTimeout(timer);
    timer = setTimeout(function () { menu.hidden = true; }, 300);
    if (returnFocus) btn.focus();
  }
  if (btn && menu) {
    btn.addEventListener('click', function () {
      if (btn.getAttribute('aria-expanded') === 'true') close(false); else open();
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) close(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') close(true);
    });
    var onChange = function () { if (desktop.matches) { clearTimeout(timer); menu.hidden = true; menu.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Menu'; } };
    if (desktop.addEventListener) desktop.addEventListener('change', onChange);
  }

  /* any "today" link selects London's today before the anchor scroll lands */
  document.querySelectorAll('[data-today-link]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (window.LL && LL.selectDay && LL.todayKey) LL.selectDay(LL.todayKey());
    });
  });
})();
