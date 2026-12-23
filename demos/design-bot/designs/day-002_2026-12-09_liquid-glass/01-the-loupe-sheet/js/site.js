/* Halden & Orre: menu sheet, booking form, off-screen pause for the turning blank. */
(function () {
  'use strict';

  /* ---- Index sheet (mobile menu) ---- */
  var btn = document.getElementById('menu-btn');
  var menu = document.getElementById('menu');
  var closeBtn = document.getElementById('menu-close');

  if (btn && menu && closeBtn) {
    var lastFocus = null;

    var focusables = function () {
      return Array.prototype.slice.call(menu.querySelectorAll('a[href], button:not([disabled])'));
    };

    var openMenu = function () {
      lastFocus = document.activeElement;
      menu.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      document.body.classList.add('menu-open');
      closeBtn.focus();
    };

    var closeMenu = function (restore) {
      if (menu.hidden) return;
      menu.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('menu-open');
      if (restore !== false && lastFocus && lastFocus.focus) lastFocus.focus();
    };

    btn.addEventListener('click', openMenu);
    closeBtn.addEventListener('click', function () { closeMenu(true); });

    menu.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href]') : null;
      if (a) closeMenu(false);
    });

    document.addEventListener('keydown', function (e) {
      if (menu.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu(true);
        return;
      }
      if (e.key === 'Tab') {
        var f = focusables();
        if (!f.length) return;
        var first = f[0];
        var last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth >= 720) closeMenu(false);
    });
  }

  /* ---- Booking slip ---- */
  var form = document.getElementById('slip');
  var done = document.getElementById('slip-done');

  if (form && done) {
    var nameI = document.getElementById('f-name');
    var mailI = document.getElementById('f-email');
    var nameE = document.getElementById('f-name-err');
    var mailE = document.getElementById('f-email-err');

    var setErr = function (input, out, msg) {
      if (msg) {
        out.textContent = msg;
        out.hidden = false;
        input.setAttribute('aria-invalid', 'true');
      } else {
        out.textContent = '';
        out.hidden = true;
        input.removeAttribute('aria-invalid');
      }
    };

    var checkName = function () {
      var ok = nameI.value.trim().length > 1;
      setErr(nameI, nameE, ok ? '' : 'Please tell us your name.');
      return ok;
    };
    var checkMail = function () {
      var v = mailI.value.trim();
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      setErr(mailI, mailE, ok ? '' : 'Please enter an email address we can reply to, like name@example.com.');
      return ok;
    };

    nameI.addEventListener('blur', function () { if (nameI.value) checkName(); });
    mailI.addEventListener('blur', function () { if (mailI.value) checkMail(); });
    nameI.addEventListener('input', function () { if (nameI.hasAttribute('aria-invalid')) checkName(); });
    mailI.addEventListener('input', function () { if (mailI.hasAttribute('aria-invalid')) checkMail(); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = checkName();
      var b = checkMail();
      if (!a) { nameI.focus(); return; }
      if (!b) { mailI.focus(); return; }

      var lens = form.elements.lens ? form.elements.lens.value : 'your lenses';
      done.innerHTML = '';
      var h = document.createElement('h3');
      h.textContent = 'Thank you, ' + nameI.value.trim().split(/\s+/)[0] + '.';
      var p = document.createElement('p');
      p.textContent = 'We will write to ' + mailI.value.trim() + ' within two working days to offer a slot for ' + lens.toLowerCase() + '.';
      done.appendChild(h);
      done.appendChild(p);
      form.hidden = true;
      done.hidden = false;
    });
  }

  /* ---- Pause the turning blank while it is off screen ---- */
  var fig = document.querySelector('.bench-fig');
  if (fig && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        fig.classList.toggle('is-off', !en.isIntersecting);
      });
    }, { threshold: 0 });
    io.observe(fig);
  }
})();
