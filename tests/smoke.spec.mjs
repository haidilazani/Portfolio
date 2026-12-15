// Smoke tests for the studio site. Run with `npm test` (see tests/README.md).
// The site is served under /Portfolio/ by tests/server.mjs, like GitHub Pages.
import { test, expect } from "@playwright/test";

const PAGES = ["index.html", "portfolio.html", "contact.html"];
const WIDTHS = [
  { name: "phone 390", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: "desktop 1440", viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
];
const PHONE = WIDTHS[0];

// Keep the tests offline and deterministic: stub every request that leaves the
// local server (Google Fonts, live-preview iframes, form endpoints).
test.beforeEach(async ({ page, baseURL }) => {
  const origin = new URL(baseURL).origin;
  await page.route(
    (url) => url.origin !== origin && /^https?:$/.test(url.protocol),
    (route) => {
      const type = route.request().resourceType();
      if (type === "stylesheet") return route.fulfill({ contentType: "text/css", body: "" });
      if (type === "font") return route.fulfill({ status: 204, body: "" });
      return route.fulfill({ contentType: "text/html", body: '<!doctype html><title>stub</title><p>stub <a href="#x">link</a>' });
    },
  );
});

/** Collects console errors, page errors and failed same-origin requests. */
function watch(page, baseURL, { allow404Document = false } = {}) {
  const origin = new URL(baseURL).origin;
  const problems = [];
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    // Chrome logs the 404 status of the not-found document itself; that one is expected.
    if (allow404Document && /status of 404/.test(m.text()) && m.location().url === page.url()) return;
    problems.push(`console: ${m.text()} @ ${m.location().url}`);
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on("requestfailed", (r) => {
    if (r.url().startsWith(origin)) problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`);
  });
  page.on("response", (r) => {
    // The document of a 404 page is allowed to be a 404; its assets are not.
    if (r.url().startsWith(origin) && r.status() >= 400 && r.request().resourceType() !== "document") {
      problems.push(`http ${r.status()}: ${r.url()}`);
    }
  });
  return problems;
}

/** Scrolls to the bottom in steps so scroll-linked and reveal code runs. */
async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = Math.max(200, innerHeight * 0.8);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      scrollTo(0, y);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    scrollTo(0, document.documentElement.scrollHeight);
  });
  await page.waitForTimeout(150);
}

async function expectNoHorizontalOverflow(page, width) {
  const m = await page.evaluate(() => ({
    inner: innerWidth,
    scroll: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(m.inner, "layout viewport should match the device width (touch zoom-out)").toBe(width);
  expect(m.scroll, "document should not scroll sideways").toBeLessThanOrEqual(width);
}

// ---------------------------------------------------------------------------
// Every page: loads, no errors, no sideways overflow
// ---------------------------------------------------------------------------
for (const w of WIDTHS) {
  test.describe(`at ${w.name}`, () => {
    test.use({ viewport: w.viewport, isMobile: w.isMobile, hasTouch: w.hasTouch });

    for (const path of PAGES) {
      test(`${path} loads cleanly without horizontal overflow`, async ({ page, baseURL }) => {
        const problems = watch(page, baseURL);
        const res = await page.goto(path);
        expect(res.status()).toBe(200);
        await page.waitForLoadState("load");
        await expectNoHorizontalOverflow(page, w.viewport.width);
        await scrollThrough(page);
        await expectNoHorizontalOverflow(page, w.viewport.width);
        expect(problems).toEqual([]);
      });
    }

    test("404 page at a nested URL loads its assets and has no overflow", async ({ page, baseURL }) => {
      const problems = watch(page, baseURL, { allow404Document: true });
      const res = await page.goto("some/nested/missing-page");
      expect(res.status()).toBe(404);
      await expect(page.locator("h1")).toBeVisible();
      // site.css applied (the page background is the palette black, not the UA white)
      const bg = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
      expect(bg).toBe("rgb(5, 5, 5)");
      // site.js ran (footer year is filled in)
      await expect(page.locator("[data-year]").first()).toHaveText(/^\d{4}$/);
      await expectNoHorizontalOverflow(page, w.viewport.width);
      // 404.html must only use /Portfolio/ absolute paths, never relative ones
      const relative = await page.evaluate(() =>
        [...document.querySelectorAll("[href],[src]")]
          .map((el) => el.getAttribute("href") ?? el.getAttribute("src"))
          .filter((v) => !/^(\/Portfolio\/|https?:|mailto:|tel:|#)/.test(v)),
      );
      expect(relative).toEqual([]);
      expect(problems).toEqual([]);
    });
  });
}

// ---------------------------------------------------------------------------
// Links and assets resolve
// ---------------------------------------------------------------------------
for (const path of [...PAGES, "404.html"]) {
  test(`every local link and asset on ${path} resolves`, async ({ page, request, baseURL }) => {
    const origin = new URL(baseURL).origin;
    await page.goto(path);
    const refs = await page.evaluate(() => {
      const out = [];
      document.querySelectorAll("a[href], link[href], script[src], img[src], iframe[src]").forEach((el) => {
        out.push(el.href || el.src);
      });
      document.querySelectorAll("img[srcset], source[srcset]").forEach((el) => {
        el.srcset.split(",").forEach((part) => {
          const u = part.trim().split(/\s+/)[0];
          if (u) out.push(new URL(u, document.baseURI).href);
        });
      });
      return [...new Set(out)];
    });
    const local = refs.filter((u) => u.startsWith(origin));
    expect(local.length).toBeGreaterThan(5);

    const ids = new Map(); // page URL -> Set of ids
    async function idsFor(url) {
      if (!ids.has(url)) {
        const html = await (await request.get(url)).text();
        ids.set(url, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
      }
      return ids.get(url);
    }

    const broken = [];
    for (const u of local) {
      const url = new URL(u);
      const hash = decodeURIComponent(url.hash.slice(1));
      url.hash = "";
      const res = await request.get(url.href, { maxRedirects: 0 });
      if (res.status() !== 200) { broken.push(`${u} -> ${res.status()}`); continue; }
      // "#top" is a valid fragment by spec even without an element.
      if (hash && hash !== "top" && !(await idsFor(url.href)).has(hash)) broken.push(`${u} -> missing #${hash}`);
    }
    expect(broken).toEqual([]);
  });
}

// ---------------------------------------------------------------------------
// Mobile menu
// ---------------------------------------------------------------------------
test.describe("mobile menu", () => {
  test.use({ viewport: PHONE.viewport, isMobile: true, hasTouch: true });

  test("opens, then closes with Escape and returns focus", async ({ page }) => {
    await page.goto("index.html");
    const toggle = page.locator(".menu-toggle");
    const nav = page.locator("#site-nav");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(nav.getByRole("link", { name: "Work" })).not.toBeInViewport();

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(nav.getByRole("link", { name: "Work" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Work" })).toBeInViewport();
    expect(await page.evaluate(() => document.querySelector("main").inert)).toBe(true);

    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toBeFocused();
    expect(await page.evaluate(() => document.querySelector("main").inert)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Home ribbon pause control
// ---------------------------------------------------------------------------
test.describe("home ribbon", () => {
  test("pause button toggles motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("index.html");
    const toggle = page.locator("[data-ribbon-toggle]");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveText(/Pause motion/);

    await toggle.click();
    await expect(toggle).toHaveAttribute("data-paused", "true");
    await expect(toggle).toHaveText(/Play motion/);
    // Paused means the cards stop moving.
    const pos = () => page.locator(".ribbon-card").first().evaluate((el) => el.style.transform || getComputedStyle(el).transform);
    const a = await pos();
    await page.waitForTimeout(400);
    expect(await pos()).toBe(a);

    await toggle.click();
    await expect(toggle).toHaveAttribute("data-paused", "false");
    await expect(toggle).toHaveText(/Pause motion/);
  });

  test("toggle is hidden with prefers-reduced-motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("index.html");
    await expect(page.locator("[data-ribbon]")).toHaveClass(/is-ready/);
    await expect(page.locator("[data-ribbon-toggle]")).toBeHidden();
  });
});

// ---------------------------------------------------------------------------
// Portfolio filters and project viewer
// ---------------------------------------------------------------------------
test.describe("portfolio", () => {
  test("filters show and hide projects", async ({ page }) => {
    await page.goto("portfolio.html");
    const projects = page.locator("[data-projects] [data-category]");
    const total = await projects.count();
    expect(total).toBeGreaterThan(2);
    const visibleCats = () => projects.evaluateAll((els) => els.filter((e) => !e.hidden).map((e) => e.dataset.category));

    for (const [label, cat] of [["Web apps", "app"], ["Design studies", "study"], ["Client websites", "client"]]) {
      const btn = page.locator(`[data-filter="${cat}"]`);
      await btn.click();
      await expect(btn).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator('[data-filter="all"]')).toHaveAttribute("aria-pressed", "false");
      const shown = await visibleCats();
      expect(shown.length, `${label} should show something`).toBeGreaterThan(0);
      expect(shown.length).toBeLessThan(total);
      for (const c of shown) expect(c.split(/\s+/)).toContain(cat);
      await expect(page.locator("[data-filter-status]")).not.toHaveText("");
    }

    await page.locator('[data-filter="all"]').click();
    expect((await visibleCats()).length).toBe(total);
  });

  test("project viewer opens, traps focus and closes on Escape", async ({ page }) => {
    await page.goto("portfolio.html");
    const opener = page.locator("[data-preview]").first();
    const dialog = page.locator("dialog.viewer");
    await opener.scrollIntoViewIfNeeded();

    // Opens as a modal and closes on Escape, returning focus to the opener.
    await opener.click();
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate((d) => d.open && d.matches(":modal"))).toBe(true);
    await expect(dialog.locator(".viewer-title")).toHaveText(/\S/);
    await expect(dialog.locator("iframe").first()).toBeAttached();
    expect(await page.evaluate(() => !!document.activeElement.closest("dialog.viewer"))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    await expect(dialog.locator("iframe")).toHaveCount(0); // torn down on close

    // Tab through more stops than the dialog has: focus never lands on the page behind it.
    // ("body" is the moment focus passes through the browser UI between cycles.)
    await opener.click();
    await expect(dialog).toBeVisible();
    const outside = [];
    for (let i = 0; i < 16; i++) {
      await page.keyboard.press("Tab");
      const where = await page.evaluate(() => {
        const a = document.activeElement;
        if (!a || a === document.body) return "body";
        return a.closest("dialog.viewer") ? "dialog" : a.outerHTML.slice(0, 80);
      });
      if (where !== "dialog" && where !== "body") outside.push(where);
    }
    expect(outside).toEqual([]);

    // Escape from a viewer control (keys typed inside the previewed site's
    // iframe belong to that site, so focus a control first).
    await dialog.locator("[data-device]").first().focus();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });
});

// ---------------------------------------------------------------------------
// Contact form
// ---------------------------------------------------------------------------
test.describe("contact form", () => {
  test("empty submit shows errors and focuses the first invalid field", async ({ page }) => {
    let posted = false;
    page.on("request", (r) => { if (r.method() === "POST") posted = true; });
    await page.goto("contact.html");
    const form = page.locator("[data-contact-form]");
    await form.locator('[type="submit"]').click();

    for (const id of ["name", "email", "service", "message"]) {
      await expect(page.locator(`#${id}-error`)).not.toHaveText("");
    }
    await expect(page.locator("#name")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#email")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#name")).toBeFocused();
    await expect(form).toBeVisible();
    expect(posted).toBe(false);

    // Fixing a field clears its error.
    await page.locator("#name").fill("Ada");
    await expect(page.locator("#name-error")).toHaveText("");
  });

  for (const [pkg, service] of [["business", "design"], ["landing", "design"], ["redesign", "redesign"]]) {
    test(`?package=${pkg} prefills the package and service`, async ({ page }) => {
      await page.goto(`contact.html?package=${pkg}`);
      await expect(page.locator("#package")).toHaveValue(pkg);
      await expect(page.locator(`input[name="service"][value="${service}"]`)).toBeChecked();
    });
  }

  test("unknown ?package= is ignored", async ({ page }) => {
    await page.goto("contact.html?package=nope");
    await expect(page.locator("#package")).toHaveValue("");
  });
});

// ---------------------------------------------------------------------------
// Redirect stubs from the old site
// ---------------------------------------------------------------------------
for (const [from, to] of [
  ["work.html", "portfolio.html"],
  ["photography.html", "portfolio.html"],
  ["about.html", "index.html#about"],
  ["blog.html", "index.html"],
]) {
  test(`${from} redirects to ${to}`, async ({ page, baseURL }) => {
    await page.goto(from);
    await page.waitForURL(new URL(to, baseURL).href);
    expect(page.url()).toBe(new URL(to, baseURL).href);
    await expect(page.locator(".site-header")).toBeVisible();
    // The stub's fallback link and canonical point to the same page.
    const res = await page.request.get(from);
    const html = await res.text();
    expect(html).toContain(`url=${to}"`);
    expect(html).toContain(`href="${to}"`);
    expect(html).toContain(`rel="canonical" href="https://haidilazani.github.io/Portfolio/${to}"`);
  });
}
