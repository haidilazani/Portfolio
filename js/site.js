/* Studio site: shared behaviour for every page.
   Each feature looks up its own markup and quietly does nothing when a page
   doesn't have it, and runs inside its own try so one failure can't stop the
   rest. No dependencies.

   Features, in order: header, menu, scrollspy, reveal, ribbon, glow, year,
   clock, filters, contact, viewer. Behaviour that moves things checks
   prefers-reduced-motion (motionQuery below). */
(function () {
  "use strict";

  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduceMotion = motionQuery.matches;

  function run(name, fn) {
    try { fn(); } catch (err) { console.error("[site] " + name + " failed:", err); }
  }

  /* Header: glass once scrolled, hides on scroll down, shows on scroll up -- */
  run("header", function () {
    var header = document.querySelector(".site-header");
    if (!header) return;

    var lastY = window.scrollY;
    var ticking = false;

    function update() {
      ticking = false;
      var y = window.scrollY;
      header.dataset.scrolled = y > 12 ? "true" : "false";
      if (header.dataset.open === "true") { lastY = y; return; }
      if (Math.abs(y - lastY) < 6) return;
      header.dataset.hidden = y > lastY && y > 160 ? "true" : "false";
      lastY = y;
    }

    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  });

  /* Mobile menu ----------------------------------------------------------- */
  run("menu", function () {
    var header = document.querySelector(".site-header");
    var toggle = document.querySelector(".menu-toggle");
    var nav = document.getElementById("site-nav");
    if (!header || !toggle || !nav) return;

    var behind = document.querySelectorAll("main, .site-footer");

    function setOpen(open) {
      header.dataset.open = open ? "true" : "false";
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Close" : "Menu";
      document.documentElement.classList.toggle("menu-open", open);
      behind.forEach(function (el) { el.inert = open; });
    }

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });

    window.matchMedia("(min-width: 760px)").addEventListener("change", function (mq) {
      if (mq.matches) setOpen(false);
    });
  });

  /* Scroll-spy: orange dot on the nav item for the section in view -------- */
  run("scrollspy", function () {
    if (!("IntersectionObserver" in window)) return;
    var links = Array.prototype.filter.call(document.querySelectorAll(".nav-links a"), function (a) {
      var href = a.getAttribute("href") || "";
      return href.charAt(0) === "#";
    });
    if (!links.length) return;

    var map = {};
    links.forEach(function (a) {
      var target = document.getElementById(a.getAttribute("href").slice(1));
      if (target) map[target.id] = a;
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = map[entry.target.id];
        if (!link) return;
        if (entry.isIntersecting) {
          links.forEach(function (l) { l.classList.remove("is-active"); });
          link.classList.add("is-active");
        } else {
          link.classList.remove("is-active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });

    Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
  });

  /* Scroll reveal --------------------------------------------------------- */
  run("reveal", function () {
    var items = document.querySelectorAll("[data-reveal]");
    if (!items.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

    items.forEach(function (el) { io.observe(el); });
  });

  /* Hero ribbon: work cards flowing along an S-curve through the headline --
     Each frame places every card at a distance along an invisible path and
     rotates it to the curve. Only transform/opacity change. Speed is a slow
     drift plus the scroll velocity, eased so it always feels smooth. */
  run("ribbon", function () {
    var root = document.querySelector("[data-ribbon]");
    if (!root) return;

    var hero = root.parentElement;
    var path = root.querySelector("path");
    var svg = root.querySelector("svg");
    var cards = Array.prototype.slice.call(root.querySelectorAll(".ribbon-card"));
    var toggle = document.querySelector("[data-ribbon-toggle]");
    var toggleLabel = toggle ? toggle.querySelector("[data-label]") : null;
    var line1 = hero.querySelector(".line-1");
    var line2 = hero.querySelector(".line-2");
    var sub = hero.querySelector(".hero-sub");
    if (!path || !cards.length || !line1 || !line2) return;

    var SAMPLES = 480;
    var LOOP_SECONDS = 60;
    var SCROLL_K = 0.6;
    var EASE = 0.08;

    var W = 0, H = 0, L = 1, cardW = 0, cardH = 0, spacing = 1, loop = 1;
    var xs = new Float32Array(SAMPLES + 1);
    var ys = new Float32Array(SAMPLES + 1);
    var as = new Float32Array(SAMPLES + 1);
    var shown = cards.map(function () { return true; });
    var dims = cards.map(function () { return 1; });
    var zones = [];

    /* Box of el relative to the hero, from layout offsets. parent is el's
       offsetParent (a positioned child of the hero). */
    function box(el, parent) {
      return {
        x: parent.offsetLeft + el.offsetLeft,
        y: parent.offsetTop + el.offsetTop,
        w: el.offsetWidth,
        h: el.offsetHeight
      };
    }

    /* One box per rendered row of el (line 1 wraps to two rows on narrow
       screens and the rows differ in width), in hero coordinates. Client
       rects are measured relative to el and scaled by its layout size, so a
       transform on the line (scroll-out scale, intro rise) cancels out. */
    function textRows(el, b) {
      var er = el.getBoundingClientRect();
      if (!er.width || !document.createRange) return [b];
      var sx = b.w / er.width, sy = b.h / er.height;
      var range = document.createRange();
      range.selectNodeContents(el);
      var rows = [];
      Array.prototype.forEach.call(range.getClientRects(), function (c) {
        if (!c.width) return;
        var r = { x: b.x + (c.left - er.left) * sx, y: b.y + (c.top - er.top) * sy, w: c.width * sx, h: c.height * sy };
        var last = rows[rows.length - 1];
        if (last && Math.abs(last.y - r.y) < r.h * 0.5) {
          var right = Math.max(last.x + last.w, r.x + r.w);
          last.x = Math.min(last.x, r.x);
          last.w = right - last.x;
        } else {
          rows.push(r);
        }
      });
      return rows.length ? rows : [b];
    }

    /* 1 = full strength; lower while the card covers part of the headline,
       eyebrow or intro text. Continuous in position, so it fades smoothly. */
    function dimAt(x, y) {
      var v = 1, area = cardW * cardH;
      for (var z = 0; z < zones.length; z++) {
        var r = zones[z].r;
        var ox = Math.min(x + cardW / 2, r.x + r.w) - Math.max(x - cardW / 2, r.x);
        var oy = Math.min(y + cardH / 2, r.y + r.h) - Math.max(y - cardH / 2, r.y);
        if (ox <= 0 || oy <= 0) continue;
        var f = Math.min(1, (ox * oy) / (area * 0.3));
        f = f * f * (3 - 2 * f);
        v = Math.min(v, 1 - (1 - zones[z].level) * f);
      }
      return v;
    }

    /* Loop state. offset: distance (px) the ribbon has travelled; vel: its
       current speed (px/s); raf: pending frame id, 0 when stopped. */
    var offset = 0, vel = 0, raf = 0, last = 0;
    var lastScroll = window.scrollY, scrollVel = 0;
    var userPaused = false, hoverPaused = false, inView = true;
    var introStart = 0;
    var animated = !reduceMotion;

    /* Measure the hero and headline, draw the S-curve, sample it into
       xs/ys/as (position and angle lookup tables) and work out card spacing.
       Runs on load, on resize and once fonts are ready. */
    function build() {
      var r = hero.getBoundingClientRect();
      W = r.width;
      H = r.height;
      if (!W || !H) return;

      cardW = cards[0].offsetWidth;
      cardH = cards[0].offsetHeight;

      /* Layout offsets (relative to the hero), not getBoundingClientRect:
         the lines carry a scroll-linked scale, which would skew the path
         when this rebuilds on resize part-way down the page. */
      var line1Inner = line1.querySelector(".line-inner") || line1;
      var em = line2.querySelector("em") || line2;
      var l1 = box(line1Inner, line1);
      var word = box(em, line2);

      /* Cross at the seam between line 1's last row and the italic word.
         line1.offsetHeight * 0.62 used to put the crossing inside line 1's
         only row on desktop, but inside its first row once it wraps (tablet
         portrait, phones), and the crossing sat at the hero's centre while
         the word "business." starts left of it, where the rising path is
         lower: the cards ran straight over the "b". Now the path is at its
         crossing height above the start of the word and keeps rising from there. */
      var row = line2.offsetHeight || l1.h;
      var gapY = line1.offsetTop + line1.offsetHeight - row * 0.18;
      var crossX = Math.max(W * 0.28, Math.min(W * 0.5, word.x + word.w * 0.12));
      var k = Math.min(H * 0.3, W * 0.3);
      var low = gapY + k;
      if (sub && W < 760) {
        low = Math.min(low, sub.offsetTop - cardH * 0.65);
      }
      var high = Math.max(cardH * 0.2, gapY - k);
      var s = 0.2; /* slope where the ribbon crosses the headline */
      var reach = W * 0.2;

      var d = [
        "M", -0.14 * W, low,
        "C", 0.1 * W, low, crossX - reach, gapY + reach * s, crossX, gapY,
        "S", crossX + (1.14 * W - crossX) * 0.6, high, 1.14 * W, high
      ].map(function (v) { return typeof v === "number" ? v.toFixed(1) : v; }).join(" ");

      /* Zones where a card passing by would hurt legibility. A card that
         overlaps one fades towards its level, so the type stays readable
         while the work still visibly threads through it. */
      zones = textRows(line1Inner, l1).map(function (r) { return { r: r, level: 0.45 }; });
      zones.push({ r: word, level: 0.18 });
      var eyebrow = hero.querySelector(".hero-eyebrow");
      if (eyebrow) zones.push({ r: { x: eyebrow.offsetLeft, y: eyebrow.offsetTop, w: eyebrow.offsetWidth, h: eyebrow.offsetHeight }, level: 0.35 });
      var subInner = sub && sub.firstElementChild;
      if (subInner) zones.push({ r: box(subInner, sub), level: 0.22 });

      svg.setAttribute("viewBox", "0 0 " + W.toFixed(1) + " " + H.toFixed(1));
      path.setAttribute("d", d);
      L = path.getTotalLength() || 1;

      for (var i = 0; i <= SAMPLES; i++) {
        var p = path.getPointAtLength((i / SAMPLES) * L);
        xs[i] = p.x;
        ys[i] = p.y;
      }
      for (var j = 0; j <= SAMPLES; j++) {
        var a = Math.max(0, j - 1), b = Math.min(SAMPLES, j + 1);
        as[j] = Math.atan2(ys[b] - ys[a], xs[b] - xs[a]);
      }

      spacing = cardW + Math.max(10, cardW * 0.08);
      loop = Math.max(L + cardW, cards.length * spacing);
    }

    /* Put every card at its distance along the path (offset + extra, then
       spaced out by index and wrapped around the loop), rotated to the curve
       and dimmed where it crosses text. */
    function place(extra) {
      var base = offset + extra;
      for (var i = 0; i < cards.length; i++) {
        var dist = (((base + i * spacing) % loop) + loop) % loop;
        var visible = dist <= L;
        if (visible !== shown[i]) {
          /* visibility, not opacity: a parked card must not stay clickable. */
          cards[i].style.visibility = visible ? "" : "hidden";
          shown[i] = visible;
        }
        if (!visible) continue;
        var f = (dist / L) * SAMPLES;
        var n = Math.floor(f), t = f - n;
        var m = Math.min(SAMPLES, n + 1);
        var x = xs[n] + (xs[m] - xs[n]) * t;
        var y = ys[n] + (ys[m] - ys[n]) * t;
        var ang = as[n] + (as[m] - as[n]) * t;
        cards[i].style.transform =
          "translate3d(" + (x - cardW / 2).toFixed(2) + "px," + (y - cardH / 2).toFixed(2) + "px,0) rotate(" + ang.toFixed(4) + "rad)";
        var dim = dimAt(x, y);
        if (Math.abs(dim - dims[i]) > 0.01 || (dim === 1 && dims[i] !== 1)) {
          cards[i].style.setProperty("--dim", dim.toFixed(3));
          dims[i] = dim;
        }
      }
    }

    /* Page-load entrance: start 10% of the path back and ease forward
       over 1.4 s. Returns 0 once the intro is over. */
    function introExtra(now) {
      if (!introStart) return 0;
      var p = Math.min(1, (now - introStart) / 1400);
      var eased = 1 - Math.pow(1 - p, 4);
      return -0.1 * L * (1 - eased);
    }

    /* One animation frame: target speed = slow drift + smoothed scroll
       speed (0 when paused or hovered), eased towards with EASE. Keeps
       requesting frames only while in view, visible and moving. */
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(64, now - last) / 1000 : 1 / 60;
      last = now;

      var y = window.scrollY;
      var instant = (y - lastScroll) / Math.max(dt, 0.001);
      lastScroll = y;
      scrollVel += (instant - scrollVel) * 0.25;

      var stopped = userPaused || hoverPaused;
      var target = stopped ? 0 : L / LOOP_SECONDS + scrollVel * SCROLL_K;
      vel += (target - vel) * EASE;
      offset += vel * dt;

      place(introExtra(now));

      var settling = Math.abs(vel) > 0.5 || (introStart && now - introStart < 1400);
      if (inView && !document.hidden && (!stopped || settling)) {
        raf = window.requestAnimationFrame(frame);
      } else {
        last = 0;
      }
    }

    function start() {
      if (!animated || raf) return;
      lastScroll = window.scrollY;
      raf = window.requestAnimationFrame(frame);
    }

    function stop() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    }

    function setStatic() {
      /* Reduced motion: cards rest at fixed points on the curve. */
      offset = spacing * 0.35;
      place(0);
    }

    /* Follow live changes to the reduced-motion setting. */
    function setMode() {
      animated = !motionQuery.matches;
      if (toggle) toggle.hidden = !animated;
      if (animated) { start(); } else { stop(); vel = 0; setStatic(); }
    }

    function refresh() {
      build();
      if (animated) { place(introExtra(performance.now())); start(); }
      else setStatic();
    }

    build();
    if (animated) {
      introStart = performance.now();
      place(introExtra(introStart));
    } else {
      setStatic();
    }
    root.classList.add("is-ready");
    if (toggle) toggle.hidden = !animated;
    start();

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    if ("ResizeObserver" in window) {
      var pending = 0;
      new ResizeObserver(function () {
        if (pending) cancelAnimationFrame(pending);
        pending = requestAnimationFrame(function () { pending = 0; refresh(); });
      }).observe(hero);
    } else {
      window.addEventListener("resize", refresh);
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) start(); else stop();
      }).observe(hero);
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else start();
    });

    cards.forEach(function (card) {
      card.addEventListener("pointerenter", function () { hoverPaused = true; });
      card.addEventListener("pointerleave", function () { hoverPaused = false; start(); });
    });

    if (toggle) {
      toggle.addEventListener("click", function () {
        userPaused = !userPaused;
        toggle.dataset.paused = userPaused ? "true" : "false";
        if (toggleLabel) toggleLabel.textContent = userPaused ? "Play motion" : "Pause motion";
        if (userPaused) {
          /* Pausing is immediate: no easing out (WCAG 2.2.2). */
          vel = 0;
          stop();
        } else {
          start();
        }
      });
    }

    motionQuery.addEventListener("change", setMode);
  });

  /* Services: a crimson glow that follows the pointer --------------------- */
  run("glow", function () {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    document.querySelectorAll("[data-glow]").forEach(function (panel) {
      panel.addEventListener("pointermove", function (e) {
        var r = panel.getBoundingClientRect();
        panel.style.setProperty("--mx", (e.clientX - r.left).toFixed(0) + "px");
        panel.style.setProperty("--my", (e.clientY - r.top).toFixed(0) + "px");
      });
    });
  });

  /* Footer year and local time -------------------------------------------- */
  run("year", function () {
    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  });

  /* Local time in Shah Alam (MYT) in the footer, updated every 30 s. */
  run("clock", function () {
    var els = document.querySelectorAll("[data-local-time]");
    if (!els.length || !window.Intl) return;
    var fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kuala_Lumpur" });
    function tick() {
      var now = new Date();
      els.forEach(function (el) { el.textContent = fmt.format(now) + " MYT"; });
    }
    tick();
    window.setInterval(tick, 30000);
  });

  /* Portfolio filters ----------------------------------------------------- */
  run("filters", function () {
    var bar = document.querySelector("[data-filters]");
    var list = document.querySelector("[data-projects]");
    if (!bar || !list) return;

    var buttons = bar.querySelectorAll("[data-filter]");
    var projects = list.querySelectorAll("[data-category]");
    var empty = list.querySelector("[data-empty]");
    var status = document.querySelector("[data-filter-status]");

    function apply(filter) {
      var shown = 0;
      projects.forEach(function (p) {
        var match = filter === "all" || p.dataset.category.split(" ").indexOf(filter) !== -1;
        p.hidden = !match;
        if (match) {
          shown++;
          p.classList.add("is-in");
        }
      });
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", b.dataset.filter === filter ? "true" : "false");
      });
      if (empty) empty.hidden = shown !== 0;
      if (status) status.textContent = shown + (shown === 1 ? " project shown" : " projects shown");
    }

    buttons.forEach(function (b) {
      b.addEventListener("click", function () { apply(b.dataset.filter); });
    });
  });

  /* Contact form ---------------------------------------------------------- */
  run("contact", function () {
    var form = document.querySelector("[data-contact-form]");
    if (!form) return;

    var success = document.querySelector("[data-form-success]");
    var alertBox = form.querySelector("[data-form-alert]");
    var submit = form.querySelector('[type="submit"]');
    var submitLabel = submit ? submit.innerHTML : "";
    var email = form.dataset.fallbackEmail;

    /* Pre-fill from links like contact.html?package=business */
    var params = new URLSearchParams(window.location.search);
    var pkg = params.get("package");
    var packageSelect = form.elements.package;
    if (pkg && packageSelect && packageSelect.querySelector('option[value="' + CSS.escape(pkg) + '"]')) {
      packageSelect.value = pkg;
      var service = pkg === "redesign" ? "redesign" : "design";
      var radio = form.querySelector('input[name="service"][value="' + service + '"]');
      if (radio) radio.checked = true;
    }

    var rules = {
      name: function (v) { return v.trim() ? "" : "Please tell me your name."; },
      email: function (v) {
        if (!v.trim()) return "I need an email address to reply to.";
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "That email address doesn't look right. Check for typos.";
      },
      service: function () {
        return form.querySelector('input[name="service"]:checked') ? "" : "Pick the option closest to what you need.";
      },
      message: function (v) {
        if (!v.trim()) return "Tell me a little about the project.";
        return v.trim().length < 20 ? "A couple more sentences would help me give you a useful reply." : "";
      }
    };

    function fieldFor(name) {
      var el = form.elements[name];
      if (el && typeof el.length === "number" && !el.tagName) el = el[0];
      return el ? el.closest(".field") : null;
    }

    function check(name) {
      var el = form.elements[name];
      var value = el && el.value !== undefined ? el.value : "";
      var message = rules[name](value);
      var field = fieldFor(name);
      if (!field) return !message;
      var error = field.querySelector(".error");
      field.dataset.invalid = message ? "true" : "false";
      if (error) error.textContent = message;
      field.querySelectorAll("input, select, textarea").forEach(function (input) {
        if (message) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
      });
      return !message;
    }

    Object.keys(rules).forEach(function (name) {
      var field = fieldFor(name);
      if (!field) return;
      field.addEventListener("change", function () { if (field.dataset.invalid === "true") check(name); });
      field.addEventListener("input", function () { if (field.dataset.invalid === "true") check(name); });
    });

    function showAlert(html) {
      if (!alertBox) return;
      alertBox.innerHTML = html;
      alertBox.hidden = false;
    }

    function setBusy(busy) {
      if (!submit) return;
      submit.setAttribute("aria-busy", busy ? "true" : "false");
      submit.disabled = busy;
      submit.innerHTML = busy ? "Sending..." : submitLabel;
    }

    function done(viaEmailApp) {
      if (!success) return;
      if (viaEmailApp) {
        var note = success.querySelector("[data-success-note]");
        if (note) note.textContent = "Your email app should have opened with everything filled in. Press send there and I'll reply within two working days.";
      }
      form.hidden = true;
      success.hidden = false;
      var heading = success.querySelector("h2");
      if (heading) { heading.setAttribute("tabindex", "-1"); heading.focus(); }
    }

    function summary() {
      var data = new FormData(form);
      var lines = [];
      [["name", "Name"], ["email", "Email"], ["business", "Business"], ["website", "Current website"],
       ["service", "Looking for"], ["package", "Package"], ["timeline", "Timeline"]].forEach(function (pair) {
        var v = data.get(pair[0]);
        if (v) lines.push(pair[1] + ": " + v);
      });
      lines.push("", String(data.get("message") || ""));
      return lines.join("\n");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (alertBox) alertBox.hidden = true;

      var firstBad = null;
      Object.keys(rules).forEach(function (name) {
        if (!check(name) && !firstBad) firstBad = name;
      });
      if (firstBad) {
        var target = form.elements[firstBad];
        if (target && typeof target.length === "number" && !target.tagName) target = target[0];
        if (target) target.focus();
        return;
      }

      if (form.elements._gotcha && form.elements._gotcha.value) return;

      var mailto = "mailto:" + email +
        "?subject=" + encodeURIComponent("New project enquiry from " + form.elements.name.value.trim()) +
        "&body=" + encodeURIComponent(summary());

      /* No form service connected yet: hand off to the visitor's email app. */
      if (!form.action || form.action.indexOf("YOUR_FORM_ID") !== -1) {
        window.location.href = mailto;
        done(true);
        return;
      }

      setBusy(true);
      fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" }
      })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          form.reset();
          done(false);
        })
        .catch(function () {
          showAlert('Something went wrong sending your message. Your details are still here, so try again, or <a href="' +
            mailto.replace(/"/g, "&quot;") + '">send it by email instead</a>.');
        })
        .then(function () { setBusy(false); });
    });
  });

  /* Project viewer: live site in a device frame -----------------------------
     Any <button data-preview="URL" data-title="Name"> opens it. Devices are
     rendered at their real width and scaled down to fit the window. */
  run("viewer", function () {
    var triggers = document.querySelectorAll("[data-preview]");
    if (!triggers.length || typeof HTMLDialogElement === "undefined") return;

    var DEVICES = {
      desktop: { label: "Desktop", w: 1440, h: 900 },
      laptop: { label: "Laptop", w: 1280, h: 800 },
      tablet: { label: "Tablet", w: 820, h: 1180 },
      mobile: { label: "Mobile", w: 390, h: 844 },
      split: { label: "Side by side" }
    };
    var PHONE_PAD = 12;
    var KEY = "viewer-device";

    var dialog = document.createElement("dialog");
    dialog.className = "viewer";
    dialog.setAttribute("aria-label", "Project preview");
    dialog.innerHTML =
      '<div class="viewer-bar">' +
        '<p class="viewer-title"></p>' +
        '<div class="viewer-devices" role="group" aria-label="Device size"></div>' +
        '<div class="viewer-actions">' +
          '<button class="chip" type="button" data-reload>Reload</button>' +
          '<a class="chip" data-newtab target="_blank" rel="noopener">Open in new tab <span aria-hidden="true">&nearr;</span></a>' +
          '<button class="chip" type="button" data-close>Close</button>' +
        '</div>' +
      '</div>' +
      '<div class="viewer-stage" data-stage></div>' +
      '<p class="viewer-note">Some sites take a moment to load. If the frame stays blank, use &ldquo;Open in new tab&rdquo;.</p>';
    document.body.appendChild(dialog);

    var titleEl = dialog.querySelector(".viewer-title");
    var devicesEl = dialog.querySelector(".viewer-devices");
    var stage = dialog.querySelector("[data-stage]");
    var newTab = dialog.querySelector("[data-newtab]");
    var url = "";
    var title = "";
    var opener = null;
    var device = "desktop";

    try { device = localStorage.getItem(KEY) || ""; } catch (e) {}
    if (!DEVICES[device]) device = window.innerWidth < 700 ? "mobile" : "desktop";

    Object.keys(DEVICES).forEach(function (key) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.dataset.device = key;
      b.textContent = DEVICES[key].label;
      devicesEl.appendChild(b);
    });

    var narrow = window.matchMedia("(max-width: 899px)");
    function keys() { return device === "split" && !narrow.matches ? ["desktop", "mobile"] : [device === "split" ? "mobile" : device]; }

    function host(u) { return u.replace(/^https?:\/\//, "").replace(/\/$/, ""); }

    function build() {
      stage.textContent = "";
      keys().forEach(function (k) {
        var d = DEVICES[k];
        var phone = k === "mobile";
        var wrap = document.createElement("div");
        wrap.className = "viewer-item";
        wrap.innerHTML =
          '<div class="device' + (phone ? " device--phone" : "") + '" data-dev="' + k + '">' +
            '<div class="device-bar"><span class="device-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
            '<span class="device-url"></span></div>' +
            '<div class="device-screen"><iframe></iframe></div>' +
          '</div>' +
          '<p class="device-label">' + d.label + ' &middot; ' + d.w + ' px</p>';
        wrap.querySelector(".device-url").textContent = host(url);
        var f = wrap.querySelector("iframe");
        f.title = title + " (" + d.label.toLowerCase() + " preview)";
        f.width = d.w;
        f.height = d.h;
        f.src = url;
        stage.appendChild(wrap);
      });
      Array.prototype.forEach.call(devicesEl.children, function (b) {
        var active = device === "split" && narrow.matches ? "mobile" : device;
        b.setAttribute("aria-pressed", b.dataset.device === active ? "true" : "false");
      });
      layout();
    }

    /* Fit the width, and keep tall devices inside the window height. */
    function layout() {
      var cs = getComputedStyle(stage);
      var avail = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var availH = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 34;
      var ks = keys();
      var gap = 28;
      /* The phone bezel and the gaps stay fixed; only the screens scale. */
      var fixed = (ks.length - 1) * gap + (ks.indexOf("mobile") > -1 ? PHONE_PAD * 2 : 0);
      var screens = ks.reduce(function (s, k) { return s + DEVICES[k].w; }, 0);
      var widthScale = Math.min(1, (avail - fixed) / screens);

      ks.forEach(function (k) {
        var d = DEVICES[k];
        var dev = stage.querySelector('[data-dev="' + k + '"]');
        if (!dev) return;
        var chrome = k === "mobile" ? PHONE_PAD * 2 : 30;
        var tall = k === "mobile" || k === "tablet";
        var s = tall ? Math.min(widthScale, (availH - chrome) / d.h) : widthScale;
        s = Math.max(0.1, s);
        var screenH = tall ? d.h : Math.min(d.h, Math.max(260, (availH - chrome) / s));
        var scr = dev.querySelector(".device-screen");
        var fr = dev.querySelector("iframe");
        scr.style.width = d.w * s + "px";
        scr.style.height = screenH * s + "px";
        fr.height = screenH;
        fr.style.transform = "scale(" + s + ")";
      });
    }

    function open(btn) {
      url = btn.dataset.preview;
      title = btn.dataset.title || "Project";
      opener = btn;
      titleEl.textContent = title;
      newTab.href = url;
      dialog.showModal();
      document.documentElement.classList.add("viewer-open");
      build();
    }

    function close() { if (dialog.open) dialog.close(); }

    dialog.addEventListener("close", function () {
      stage.textContent = ""; /* stops the page (and any WebGL) running behind the scenes */
      document.documentElement.classList.remove("viewer-open");
      if (opener) opener.focus();
    });

    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) return close();
      if (e.target.closest("[data-close]")) return close();
      if (e.target.closest("[data-reload]")) {
        Array.prototype.forEach.call(stage.querySelectorAll("iframe"), function (f) { f.src = url; });
        return;
      }
      var b = e.target.closest("[data-device]");
      if (b && b.dataset.device !== device) {
        device = b.dataset.device;
        try { localStorage.setItem(KEY, device); } catch (err) {}
        build();
      }
    });

    narrow.addEventListener("change", function () { if (dialog.open) build(); });

    if ("ResizeObserver" in window) new ResizeObserver(function () { if (dialog.open) layout(); }).observe(stage);

    Array.prototype.forEach.call(triggers, function (t) {
      t.addEventListener("click", function () { open(t); });
    });
  });
})();
