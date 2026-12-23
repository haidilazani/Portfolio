import { Halftone, supportsWebGL, trackPointer } from "./halftone.js";
import { projects, FILTERS } from "./projects.js";

const ROOT = new URL("../", import.meta.url);
const url = (p) => new URL(p, ROOT).href;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const gl = supportsWebGL();
document.documentElement.classList.add("js");

/* ── navigation ─────────────────────────────────────────────────────────── */
function nav() {
  const bar = $(".nav");
  if (!bar) return;
  const links = $(".nav__links", bar);
  const pill = $(".nav__pill", bar);
  const current = $("[aria-current=page]", links);
  // the pill follows the pointer, so the link under it (not the current page) is the one set in paper
  const place = (a) => {
    $$("a", links).forEach((x) => x.classList.toggle("on", x === a));
    if (!a) { pill.style.width = "0"; return; }
    pill.style.left = a.offsetLeft + "px";
    pill.style.width = a.offsetWidth + "px";
  };
  if (pill) {
    place(current);
    $$("a", links).forEach((a) => a.addEventListener("mouseenter", () => place(a)));
    links.addEventListener("mouseleave", () => place(current));
    addEventListener("resize", () => place(current));
    addEventListener("pageshow", () => place(current)); // coming back with the browser's Back button
  }
  // hide on the way down, return on the way up
  let last = scrollY;
  addEventListener("scroll", () => {
    const y = scrollY;
    if (!document.body.classList.contains("menu-open")) bar.classList.toggle("hide", y > 240 && y > last + 4);
    if (y < last - 4) bar.classList.remove("hide");
    last = y;
  }, { passive: true });

  // full-screen menu on small screens
  const btn = $(".nav__menu"), menu = $(".menu");
  if (!btn || !menu) return;
  const close = () => {
    document.body.classList.remove("menu-open");
    btn.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-hidden", "true");
    menu.inert = true;
    btn.focus();
  };
  menu.inert = true;
  btn.addEventListener("click", () => {
    const open = !document.body.classList.contains("menu-open");
    if (!open) return close();
    document.body.classList.add("menu-open");
    btn.setAttribute("aria-expanded", "true");
    menu.setAttribute("aria-hidden", "false");
    menu.inert = false;
    setTimeout(() => $("a", menu)?.focus(), 350);
  });
  addEventListener("keydown", (e) => {
    if (!document.body.classList.contains("menu-open")) return;
    if (e.key === "Escape") close();
    if (e.key === "Tab") {
      const f = [btn, ...$$("a", menu)];
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
}

/* ── reveals, counters, squiggles ───────────────────────────────────────── */
function reveals() {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    io.unobserve(e.target);
    if (e.target.dataset.count) count(e.target);
  }), { rootMargin: "0px 0px -8% 0px" });
  $$(".reveal, .lines, [data-count]").forEach((el) => (reduced ? el.classList.add("in") : io.observe(el)));
  if (reduced) $$("[data-count]").forEach((el) => (el.textContent = el.dataset.count + (el.dataset.suffix || "")));
}
function count(el) {
  const to = +el.dataset.count, from = +(el.dataset.from || 0), suf = el.dataset.suffix || "", t0 = performance.now(), dur = 1400;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4);
    el.textContent = Math.round(from + (to - from) * e) + suf;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function squiggles() {
  $$(".squiggle").forEach((a) => {
    if ($("svg", a)) return;
    a.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M1 5 C 9 1, 15 9, 23 5 S 37 1, 45 5 S 59 9, 67 5 S 81 1, 89 5 S 97 8, 99 5"/></svg>`);
  });
}

/* ── cursor tag over viewers ────────────────────────────────────────────── */
const tag = (() => {
  if (!matchMedia("(hover: hover)").matches) return { show() {}, hide() {} };
  const el = document.createElement("div");
  el.className = "cursor-tag";
  el.setAttribute("aria-hidden", "true");
  document.body.append(el);
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
  const loop = () => { x += (tx - x) * 0.25; y += (ty - y) * 0.25; el.style.transform = `translate(${x + 14}px, ${y + 14}px)`; raf = el.classList.contains("on") ? requestAnimationFrame(loop) : 0; };
  addEventListener("pointermove", (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  return {
    show(text) { el.textContent = text; el.classList.add("on"); if (!raf) { x = tx; y = ty; raf = requestAnimationFrame(loop); } },
    hide() { el.classList.remove("on"); },
  };
})();

/* ── mini viewers ───────────────────────────────────────────────────────── */
const ICON = {
  lock: `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  play: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>`,
  pause: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>`,
  expand: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>`,
};

function viewer(p, { large = false } = {}) {
  const v = p.view, phone = v.kind === "phone", still = v.kind === "still";
  const fig = document.createElement("figure");
  fig.className = "viewer" + (phone ? " viewer--phone" : "");
  fig.style.margin = "0";
  const tabs = v.pages.length > 1
    ? `<div class="viewer__tabs" role="tablist" aria-label="${p.title} screens"><span class="tab-pill" aria-hidden="true"></span>${v.pages.map((pg, i) => `<button role="tab" type="button" aria-selected="${i === 0}">${pg.label}</button>`).join("")}</div>` : "";
  const screen = `<div class="viewer__screen${still ? " viewer__screen--still" : ""}" tabindex="0" role="region" aria-label="${still ? "" : "Scrollable "}preview of ${p.title}">
      <img alt="" decoding="async" ${large ? "" : 'loading="lazy"'}>
    </div>
    <div class="viewer__progress" aria-hidden="true"><span></span></div>
    ${still || large ? "" : `<span class="viewer__hint" aria-hidden="true">↕ Scroll inside</span>`}`;
  if (phone) {
    fig.innerHTML = `${tabs}<div class="phone">${screen}</div>`;
  } else {
    fig.innerHTML = `<div class="viewer__bar">
        <span class="viewer__dots" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="viewer__url">${ICON.lock}${v.url}</span>
        <span class="viewer__tools">
          ${still ? "" : `<button class="icon-btn" type="button" data-tour aria-pressed="false" aria-label="Play a tour of the page">${ICON.play}</button>`}
          ${large ? "" : `<button class="icon-btn" type="button" data-expand aria-label="Open ${p.title} in a larger viewer">${ICON.expand}</button>`}
        </span>
      </div>${tabs}${screen}`;
  }
  const sc = $(".viewer__screen", fig), img = $("img", sc), bar = $(".viewer__progress span", fig);
  const load = (i) => {
    const pg = v.pages[i];
    img.src = url(pg.src);
    img.alt = pg.alt;
    sc.scrollTop = 0;
    bar.style.transform = "scaleX(0)";
  };
  load(0);
  sc.addEventListener("scroll", () => {
    const max = sc.scrollHeight - sc.clientHeight;
    bar.style.transform = `scaleX(${max > 0 ? sc.scrollTop / max : 0})`;
    fig.classList.add("touched");
  }, { passive: true });

  // tabs with a sliding pill
  const tablist = $(".viewer__tabs", fig);
  if (tablist) {
    const pill = $(".tab-pill", tablist), btns = $$("button", tablist);
    const place = (b) => { pill.style.left = b.offsetLeft + "px"; pill.style.width = b.offsetWidth + "px"; };
    btns.forEach((b, i) => b.addEventListener("click", () => {
      btns.forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      place(b); stopTour(); load(i);
    }));
    tablist.addEventListener("keydown", (e) => {
      const i = btns.indexOf(document.activeElement);
      if (i < 0 || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      const n = btns[(i + (e.key === "ArrowRight" ? 1 : btns.length - 1)) % btns.length];
      n.focus(); n.click();
    });
    requestAnimationFrame(() => place(btns[0]));
    new ResizeObserver(() => place($("[aria-selected=true]", tablist))).observe(tablist);
  }

  // tour: glide from top to bottom, any wheel or touch hands control back
  const tourBtn = $("[data-tour]", fig);
  let touring = 0;
  function stopTour() {
    if (!touring) return;
    cancelAnimationFrame(touring); touring = 0;
    if (tourBtn) { tourBtn.setAttribute("aria-pressed", "false"); tourBtn.innerHTML = ICON.play; tourBtn.setAttribute("aria-label", "Play a tour of the page"); }
  }
  if (tourBtn) {
    tourBtn.addEventListener("click", () => {
      if (touring) return stopTour();
      tourBtn.setAttribute("aria-pressed", "true"); tourBtn.innerHTML = ICON.pause; tourBtn.setAttribute("aria-label", "Pause the tour");
      if (sc.scrollTop >= sc.scrollHeight - sc.clientHeight - 2) sc.scrollTop = 0;
      let last = performance.now(), pos = sc.scrollTop;
      const speed = sc.clientHeight * 0.32; // px per second
      const step = (t) => {
        pos += (speed * (t - last)) / 1000; last = t;
        sc.scrollTop = pos;
        if (pos >= sc.scrollHeight - sc.clientHeight) return stopTour();
        touring = requestAnimationFrame(step);
      };
      touring = requestAnimationFrame(step);
    });
    ["wheel", "touchstart", "pointerdown"].forEach((ev) => sc.addEventListener(ev, stopTour, { passive: true }));
  }
  if (p.demo) {
    fig.classList.add("viewer--live");
    (phone ? $(".phone", fig) : fig).append(tryLink(p, "btn viewer__try", "Try it live"));
  }
  if (!large) {
    sc.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && tag.show(still ? "View ⤢" : "Scroll ↕"));
    sc.addEventListener("pointerleave", () => tag.hide());
    $("[data-expand]", fig)?.addEventListener("click", () => openLightbox(p));
    if (still) sc.addEventListener("click", () => openLightbox(p));
  }
  return fig;
}

/* ── live demos ─────────────────────────────────────────────────────────── */
// a plain link to the demo page; on a wide screen it opens over the portfolio instead
function tryLink(p, cls, label) {
  const a = document.createElement("a");
  a.className = cls;
  a.href = url(p.demo.src);
  a.target = "_blank";
  a.rel = "noopener";
  a.innerHTML = `${label} <span class="arrow" aria-hidden="true">→</span>`;
  a.addEventListener("click", (e) => {
    if (!matchMedia("(min-width: 900px)").matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    openDemo(p);
  });
  return a;
}

function openDemo(p) {
  const phone = p.view.kind === "phone";
  const opener = document.activeElement, overflow = document.documentElement.style.overflow;
  const d = document.createElement("dialog");
  d.className = "demo" + (phone ? " demo--phone" : "");
  d.setAttribute("aria-label", `${p.title} live demo`);
  d.innerHTML = `<div class="demo__bar"><strong>${p.title}</strong><span class="demo__note">${p.demo.note}</span>
      <a class="demo__full squiggle" href="${url(p.demo.src)}" target="_blank" rel="noopener">Open full screen ↗</a>
      <button class="icon-btn" type="button" aria-label="Close the demo" autofocus>✕</button></div>
    <div class="demo__stage"><iframe title="${p.title} live demo" src="${url(p.demo.src)}"></iframe></div>`;
  document.body.append(d);
  const stage = $(".demo__stage", d), frame = $("iframe", d);
  // the demo is laid out at a full-size screen, then scaled to the room there is
  const fit = () => {
    const W = stage.clientWidth, H = stage.clientHeight;
    const k = phone ? Math.min(1, (H - 24) / 800, (W - 24) / 390) : Math.min(1, W / 1180);
    frame.style.width = `${phone ? 390 : W / k}px`;
    frame.style.height = `${phone ? 800 : H / k}px`;
    frame.style.transform = `translate(-50%, -50%) scale(${k})`;
  };
  const ro = new ResizeObserver(fit);
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  $("button", d).addEventListener("click", () => d.close());
  d.addEventListener("close", () => { ro.disconnect(); d.remove(); document.documentElement.style.overflow = overflow; opener?.focus?.(); });
  tag.hide();
  d.showModal();
  document.documentElement.style.overflow = "hidden";
  ro.observe(stage);
}

function card(p, { lazyIndex = 0 } = {}) {
  const el = document.createElement("article");
  el.className = "card reveal" + (p.view.kind === "phone" ? " card--phone" : "");
  el.dataset.type = p.type;
  el.style.setProperty("--d", `${(lazyIndex % 2) * 90}ms`);
  el.append(viewer(p));
  el.insertAdjacentHTML("beforeend", `
    <div class="card__meta">
      <h3 class="card__title"><span class="riso">${p.title}</span></h3>
      <span class="card__year">${p.context} · ${p.year}</span>
      <span class="card__sector">${p.sector} — ${p.role}</span>
    </div>
    <p class="card__summary">${p.summary}</p>
    <div class="card__tags">${p.tags.map((t) => `<span class="chip">${t}</span>`).join("")}</div>
    <button class="card__open squiggle" type="button">Open the viewer <span class="arrow" aria-hidden="true">→</span></button>`);
  $(".card__open", el).addEventListener("click", () => openLightbox(p));
  return el;
}

/* ── lightbox ───────────────────────────────────────────────────────────── */
let lb, lbList = projects, lbOpener = null;
function openLightbox(p, list) {
  if (list) lbList = list;
  if (!lb) {
    lb = document.createElement("dialog");
    lb.className = "lightbox";
    lb.setAttribute("aria-labelledby", "lb-title");
    lb.innerHTML = `<div class="lightbox__inner"><div class="lightbox__stage"></div><aside class="lightbox__side"></aside></div>`;
    document.body.append(lb);
    lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
    lb.addEventListener("close", () => { document.documentElement.style.overflow = ""; lbOpener?.focus?.(); });
  }
  if (!lb.open) lbOpener = document.activeElement;
  const visible = lbList.filter((x) => !document.querySelector(`.card.out[data-id="${x.id}"]`));
  const i = visible.indexOf(p);
  const prev = visible[(i - 1 + visible.length) % visible.length], next = visible[(i + 1) % visible.length];
  $(".lightbox__stage", lb).replaceChildren(viewer(p, { large: true }));
  $(".lightbox__side", lb).innerHTML = `
    <button class="icon-btn lightbox__close" type="button" aria-label="Close the viewer"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <span class="eyebrow">${p.context} · ${p.year}</span>
    <h2 class="h3" id="lb-title">${p.title}</h2>
    <p class="muted" style="margin:0">${p.summary}</p>
    <dl><dt>Client</dt><dd>${p.sector}</dd><dt>Role</dt><dd>${p.role}</dd><dt>Built with</dt><dd>${p.tags.join(", ")}</dd></dl>
    <p class="muted" style="margin:0;font-size:13px">${p.type === "web" ? "Client name, logo and address replaced with placeholders." : p.type === "lab" ? "Self-initiated work." : "Shown with permission; identifying details removed."}</p>
    <div class="lightbox__nav">
      <button class="btn btn--ghost" type="button" data-go="prev" aria-label="Previous: ${prev.title}"><span>← ${prev.title}</span></button>
      <button class="btn btn--ghost" type="button" data-go="next" aria-label="Next: ${next.title}"><span>${next.title} →</span></button>
    </div>`;
  $(".lightbox__close", lb).addEventListener("click", () => lb.close());
  $("[data-go=prev]", lb).addEventListener("click", () => openLightbox(prev));
  $("[data-go=next]", lb).addEventListener("click", () => openLightbox(next));
  if (!lb.open) { lb.showModal(); document.documentElement.style.overflow = "hidden"; }
  $(".viewer__screen", lb)?.focus({ preventScroll: true });
}

function work() {
  const feat = $("#featured");
  if (feat) {
    projects.filter((p) => p.featured).sort((a, b) => a.featured - b.featured).forEach((p, i) => feat.append(card(p, { lazyIndex: i })));
  }
  const grid = $("#work-grid");
  if (!grid) return;
  projects.forEach((p, i) => { const c = card(p, { lazyIndex: i }); c.dataset.id = p.id; grid.append(c); });
  const bar = $("#filters");
  const counts = Object.fromEntries(FILTERS.map((f) => [f.id, f.id === "all" ? projects.length : projects.filter((p) => p.type === f.id).length]));
  bar.innerHTML = `<span class="tab-pill" aria-hidden="true"></span>` + FILTERS.map((f, i) => `<button type="button" data-f="${f.id}" aria-pressed="${i === 0}">${f.label}<sup>${counts[f.id]}</sup></button>`).join("");
  const pill = $(".tab-pill", bar), btns = $$("button", bar);
  const place = (b) => { pill.style.left = b.offsetLeft + "px"; pill.style.width = b.offsetWidth + "px"; };
  const apply = (id, push = true) => {
    const b = btns.find((x) => x.dataset.f === id) || btns[0];
    btns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    place(b);
    $$(".card", grid).forEach((c) => {
      const show = b.dataset.f === "all" || c.dataset.type === b.dataset.f;
      c.classList.toggle("out", !show);
      if (show) { c.classList.remove("in"); requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add("in"))); }
    });
    if (push) history.replaceState(null, "", b.dataset.f === "all" ? location.pathname : `#${b.dataset.f}`);
  };
  btns.forEach((b) => b.addEventListener("click", () => apply(b.dataset.f)));
  requestAnimationFrame(() => apply(location.hash.slice(1) || "all", false));
  addEventListener("resize", () => place($("[aria-pressed=true]", bar)));
  // deep link to a project: /work/#p-relay
  const m = location.hash.match(/^#p-(.+)/);
  const hit = m && projects.find((p) => p.id === m[1]);
  if (hit) setTimeout(() => openLightbox(hit), 300);
}

/* ── shared animation loop: only runs what's on screen ──────────────────── */
const actors = new Set();
let rafId = 0, t0 = performance.now();
function loop(t) {
  for (const a of actors) if (a.visible) a.frame((t - t0) / 1000);
  rafId = requestAnimationFrame(loop);
}
function addActor(el, a) {
  a.visible = false;
  new IntersectionObserver(([e]) => { a.visible = e.isIntersecting; }, { rootMargin: "100px" }).observe(el);
  actors.add(a);
  if (!rafId && !reduced) rafId = requestAnimationFrame(loop);
}

/* ── the batik press: the home hero and the corner of each inner page ──── */
async function batikPress(canvas, cfg) {
  const { drawBatik } = await import("./batik.js");
  let ht;
  const build = () => {
    const r = canvas.getBoundingClientRect();
    const mobile = innerWidth < 760;
    const W = Math.round(r.width * 1.1), H = Math.round(r.height * 1.1);
    const plates = drawBatik(W, H, cfg.at(W, H, mobile));
    const k = cfg.cell * (mobile ? 0.85 : 1);
    const opts = {
      paper: "#f4eee2", inset: 0.045, grain: 0.035, breathe: 0.07,
      // reduced motion gets the composition exactly as drawn
      sway: reduced ? 0 : (cfg.sway || 0) * (mobile ? 0.7 : 1), ripple: reduced ? 0 : cfg.ripple || 0,
      fade: cfg.fade(mobile), fadeSoft: mobile ? 0.14 : 0.13,
      plates: [
        { source: plates.blue, ink: "#3d5a9e", angle: 15, cell: 6.5 * k },
        { source: plates.green, ink: "#3e5a2c", angle: 75, cell: 5.5 * k },
        { source: plates.red, ink: "#d23a2a", angle: 45, cell: 5.2 * k },
        { source: plates.gold, ink: "#e2a93b", angle: 0, cell: 4.8 * k },
      ],
    };
    if (!ht) { ht = new Halftone(canvas, opts); trackPointer(cfg.hover || canvas, ht.state); }
    else { ht.opts = opts; ht.upload(); ht.resize(); }
    if (reduced) ht.draw();
  };
  build();
  cfg.fallback?.remove();
  // print the plates in order: indigo, leaf, red, gold
  const start = performance.now();
  const order = [0, 350, 700, 1000];
  let sx = 0, sy = 0;
  addActor(canvas, {
    frame(time) {
      const el = performance.now() - start;
      ht.state.reveal = order.map((d) => 1 - Math.pow(1 - Math.min(1, Math.max(0, (el - d) / 1500)), 3));
      ht.state.time = time;
      // depth: plates shift with the pointer at different rates; the colour plates slip a little on scroll
      sx += ((ht.state.nx || 0) - sx) * 0.06; sy += ((ht.state.ny || 0) - sy) * 0.06;
      const slip = Math.min(scrollY, 900) * 0.012;
      // on a swaying press the colour plates also wander a few px out of register on their own
      const drift = cfg.sway ? [0, 1, 2, 3].map((i) => [Math.sin(time * (0.45 + i * 0.11) + i * 2) * i * 1.6, Math.cos(time * (0.37 + i * 0.09) + i) * i * 1.3]) : null;
      ht.state.offX = [sx * -10, sx * 16, sx * 22 + slip, sx * 22 - slip * 0.6].map((v, i) => v + (drift ? drift[i][0] : 0));
      ht.state.offY = [sy * -8, sy * 12, sy * 16 - slip * 0.5, sy * 16 + slip].map((v, i) => v + (drift ? drift[i][1] : 0));
      ht.draw();
    },
  });
  let rt, lastW = innerWidth;
  new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (Math.abs(innerWidth - lastW) > 40 || !ht) { lastW = innerWidth; build(); } else { ht.resize(); if (reduced) ht.draw(); } }, 150); }).observe(canvas);
}

function presses() {
  if (!gl) return;
  const hero = $("#hero-print");
  if (hero) batikPress(hero, {
    hover: hero.closest(".hero"), fallback: $(".hero__fallback"), cell: 1, sway: 13, ripple: 0.24,
    at: (W, H, m) => (m ? { cx: W * 0.56, cy: H * 0.22, s: Math.min(W * 1.05, H * 0.5) } : { cx: W * 0.7, cy: H * 0.5, s: Math.min(H * 0.84, W * 0.52) }),
    fade: (m) => (m ? [-1, 2, -1, 0.5] : [0.52, 2, -1, 0.88]),
  });
  $$(".page-head__print").forEach((c, i) => batikPress(c, {
    hover: c.closest(".page-head"), fallback: $(".page-head__dots"), cell: 0.9,
    at: (W, H, m) => (m ? { cx: W * 0.75, cy: H * 0.18, s: H * 0.42 } : { cx: W * (0.66 + i * 0.05), cy: H * 0.42, s: Math.min(H * 0.8, W * 0.62) }),
    fade: (m) => (m ? [0.3, 2, -1, 0.42] : [0.32, 2, -1, 0.86]),
  }));
}

/* ── footer: drifting clouds ─────────────────────────────────────────────── */
async function footer() {
  const canvas = $("#footer-print");
  if (!canvas || !gl) return;
  const { createScene } = await import("./scene.js");
  const foot = canvas.closest(".footer"), text = $(".footer__top", foot);
  let ht, scene, size = "", layout;
  const build = () => {
    const r = canvas.getBoundingClientRect();
    const textEnd = Math.round(text.getBoundingClientRect().bottom - r.top);
    // the empty space between the blurb and the link columns, if the layout has one wide enough for a cloud
    const from = $(".footer__brand p", foot).getBoundingClientRect().right, to = text.children[1].getBoundingClientRect().left;
    const room = Math.round(to - from), mid = Math.round((from + to) / 2 - r.left);
    const next = `${Math.round(r.width)}x${Math.round(r.height)}x${textEnd}x${room}`;
    if (next === size) return; // painting the clouds takes a moment, so only on a real size change
    size = next;
    const narrow = r.width < 760;
    const k = narrow ? 0.75 : 0.6; // the scene is drawn small; the dots carry the detail
    scene = createScene(Math.max(320, Math.round(r.width * k)), Math.round(r.height * k), {
      band: Math.round((r.height - textEnd - 20) * k), // the clouds sit below the text...
      edge: Math.round((textEnd + 105) * k), soft: Math.round(70 * k),
      gap: room > 280 ? { x: mid * k, w: room * k } : null, // ...and climb between its columns when there is room
    });
    layout = { narrow, fade: [-1, 2, (textEnd - 220) / r.height, 2], fadeSoft: 100 / r.height };
    scene.draw(0);
    const opts = {
      paper: "#f4eee2", grain: 0.07, grit: 1, breathe: 0.03, fade: layout.fade, fadeSoft: layout.fadeSoft,
      plates: [
        { source: scene.ink, ink: "#2e4c9c", angle: 45, cell: layout.narrow ? 5 : 7 },
        { source: scene.sun, ink: "#d9452f", angle: 15, cell: layout.narrow ? 5 : 7 },
      ],
    };
    if (!ht) { ht = new Halftone(canvas, opts); trackPointer(foot, ht.state); }
    else { ht.opts = opts; ht.upload(); ht.resize(); }
    ht.draw();
  };
  build();
  $(".footer__fallback")?.remove();
  let lastDraw = -1;
  addActor(canvas, {
    frame(time) {
      ht.state.time = time;
      if (time - lastDraw > 1 / 30) { scene.draw(time); ht.upload([0, 1]); lastDraw = time; }
      ht.draw();
    },
  });
  let rt;
  new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(build, 150); }).observe(canvas);
}

/* ── contact form: sent through Web3Forms; with no access key it opens the visitor's mail app ── */
function contact() {
  const form = $("#inquiry");
  if (!form) return;
  const status = $("#form-status"), button = $("[type=submit]", form);
  const key = () => form.elements.access_key.value.trim();
  if (!key()) $(".form__note", form).textContent = "Sending opens your mail app with the message filled in. Nothing is stored on this site.";
  const say = (text, failed = false) => { status.textContent = text; status.classList.toggle("form__status--error", failed); };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (button.disabled || !form.reportValidity()) return;
    const d = new FormData(form);
    const kind = d.get("kind") || "General";
    const subject = `${kind} inquiry from ${d.get("name")}`;
    const body = [`Name: ${d.get("name")}`, `Email: ${d.get("email")}`, d.get("company") ? `Company: ${d.get("company")}` : "", `Type: ${kind}`, d.get("budget") ? `Budget: ${d.get("budget")}` : "", "", d.get("message")].filter((l) => l !== "").join("\n");
    const mail = `mailto:${form.dataset.to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    if (!key()) {
      location.href = mail;
      say("Your mail app should open with the message ready. If it doesn't, write to the address on the left.");
      return;
    }

    button.disabled = true;
    say("Sending…");
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...Object.fromEntries([...d].filter(([, v]) => v !== "")), subject, from_name: d.get("name") }),
      });
      const out = await res.json();
      if (!res.ok || !out.success) throw new Error(out.message || `HTTP ${res.status}`);
      form.reset();
      say(`Sent. I'll reply to ${d.get("email")} soon.`);
    } catch (err) {
      console.warn("Web3Forms:", err);
      say("That didn't send. ", true); // what they typed stays in the form
      const link = document.createElement("a");
      link.href = mail;
      link.textContent = "Send it from your mail app instead.";
      status.append(link);
    } finally {
      button.disabled = false;
    }
  });
}

nav();
squiggles();
work();
reveals();
contact();
presses();
footer();
$$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
