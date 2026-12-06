/* Studio site: shared behaviour for every page.
   Each feature looks up its own markup and quietly does nothing when a page
   doesn't have it, and runs inside its own try so one failure can't stop the
   rest. No dependencies. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function run(name, fn) {
    try { fn(); } catch (err) { console.error("[site] " + name + " failed:", err); }
  }

  /* Header: solid background once the page has scrolled ------------------- */
  run("header", function () {
    var header = document.querySelector(".site-header");
    if (!header || !("IntersectionObserver" in window)) return;

    var sentinel = document.createElement("div");
    sentinel.setAttribute("aria-hidden", "true");
    sentinel.style.cssText = "position:absolute;top:0;left:0;width:1px;height:12px;pointer-events:none;";
    document.body.prepend(sentinel);

    new IntersectionObserver(function (entries) {
      header.dataset.scrolled = entries[0].isIntersecting ? "false" : "true";
    }).observe(sentinel);
  });

  /* Mobile menu ----------------------------------------------------------- */
  run("menu", function () {
    var header = document.querySelector(".site-header");
    var toggle = document.querySelector(".menu-toggle");
    var nav = document.getElementById("site-nav");
    if (!header || !toggle || !nav) return;

    function setOpen(open) {
      header.dataset.open = open ? "true" : "false";
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Close" : "Menu";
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

    window.matchMedia("(min-width: 861px)").addEventListener("change", function (mq) {
      if (mq.matches) setOpen(false);
    });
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

  /* Footer year ----------------------------------------------------------- */
  run("year", function () {
    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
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
})();
