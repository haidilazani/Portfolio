# Smoke tests

A Playwright suite (`smoke.spec.mjs`, 16 tests) that checks the built site. It runs against
`out/`, served at `http://127.0.0.1:4173/Portfolio/` by `tests/server.mjs`, which answers
unknown paths with `404.html` and a 404 status, like GitHub Pages.

```sh
npm run build
npm test            # locally uses your installed Chrome; CI installs Playwright's Chromium
```

Every request that leaves the local server is stubbed, so the tests run offline.

## What it covers

- All four pages at 1440 px and at 390 px (touch): HTTP 200, the right `<h1>`, every image
  loads after scrolling, no horizontal overflow, no console errors or failed local requests.
- The dock navigates and marks the current page with `aria-current`.
- `/work/#id` opens that case study; Escape closes it and clears the hash.
- The kinetic index filters by craft and opens a project.
- The contact form rejects an empty submit and focuses the first field; copy-email confirms.
- With reduced motion every page still shows its heading.
- Unknown URLs get the 404 page with a 404 status; old `.html` URLs redirect.
