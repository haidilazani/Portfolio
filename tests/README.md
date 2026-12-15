# Smoke tests

A small Playwright suite (`smoke.spec.mjs`, 26 tests, Chromium only) that checks
the site still works after a change. It needs Node 18+ and nothing else.

```sh
npm install                       # installs @playwright/test only
npx playwright install chromium   # first time only
npm test
```

`npm test` starts `tests/server.mjs`, a tiny static server that serves this
folder at `http://127.0.0.1:4173/Portfolio/` and answers unknown paths with
`404.html` and a 404 status, the same as GitHub Pages. Set `PORT` to use another
port. `npm run serve` starts the same server on its own for manual checks.

Every request that leaves the local server (Google Fonts, the live-preview
iframes, Formspree) is stubbed, so the tests run offline.

## What it covers

- Home, portfolio and contact at 390 px (touch) and 1440 px: HTTP 200, no
  console errors, page errors or failed local requests, no horizontal overflow
  (before and after scrolling the whole page).
- 404 page at a nested URL: 404 status, CSS and JS load from `/Portfolio/`, and
  it uses no relative paths.
- Every local link, stylesheet, script and image (including `srcset`) on each
  page returns 200, and `#fragment` links point at an existing id.
- Mobile menu opens and closes with Escape (focus returns to the toggle, `main`
  is inert while open).
- Home ribbon: "Pause motion" toggles and freezes the cards; the button is
  hidden with `prefers-reduced-motion: reduce`.
- Portfolio filters show only matching projects and update `aria-pressed`.
- Project viewer opens as a modal, keeps Tab focus inside, closes on Escape,
  returns focus to its button and removes the iframes.
- Contact form: empty submit shows every error and focuses Name;
  `?package=` prefills the package and service; unknown values are ignored.
- Redirect stubs (`work`, `about`, `blog`, `photography`) land on the right page,
  with matching canonical and fallback links.
