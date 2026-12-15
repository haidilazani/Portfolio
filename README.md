# Studio Name: freelance web design site

Business site for a one-person web design studio based in Shah Alam,
Malaysia: a homepage that sells, a portfolio, and a contact page. Plain HTML,
CSS and JavaScript. No framework, no build step, no runtime dependencies (the
only external request is Google Fonts). Deployed on GitHub Pages at
<https://haidilazani.github.io/Portfolio/>.

The previous student portfolio (ASCII theme, about, blog, photography) is
kept on the `archive/student-portfolio` branch.

## Design direction: "Nocturne"

The layout follows a minimal, motion-rich portfolio pattern: a large
editorial serif headline with a ribbon of project thumbnails curving through
it, a floating pill navigation, and plenty of empty space. The finish borrows
from two places:

- **Apple:** restraint, glass navigation, clear sans-serif UI type, and
  smooth scroll-linked motion.
- **The Neighbourhood:** a black-and-white, film-grain mood. Images are
  monochrome until you hover them.

The copy, path shape, colours and assets are our own. The site is dark only.

## Run it locally

```sh
python3 -m http.server 8899
```

Then open <http://localhost:8899/>. Everything except `404.html` uses
relative paths, so this works from the `site/` folder.

`404.html` uses `/Portfolio/` absolute paths, so it only looks right when the
site is served under `/Portfolio/`. The test server does that, like GitHub
Pages, and returns the 404 page for unknown URLs. It needs only Node:

```sh
npm run serve        # or: node tests/server.mjs [port]
```

Then open <http://127.0.0.1:4173/Portfolio/>.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Home: hero with ribbon, selected work, services, process, pricing, about, FAQ, call to action |
| `portfolio.html` | All projects, with filters (client websites, design studies, web apps) and the project viewer |
| `contact.html` | Project enquiry form, contact details, what happens next |
| `404.html` | Not-found page. Uses `/Portfolio/` absolute paths so it works at any URL on GitHub Pages |
| `work.html`, `about.html`, `blog.html`, `photography.html` | Redirects from the old site's URLs |
| `css/site.css` | Every style. Tokens (palette, type, spacing, radii, motion) at the top, then numbered sections listed in the header comment |
| `js/site.js` | Header (glass, hide on scroll), mobile menu, scroll-spy, scroll reveal, hero ribbon, services glow, footer year and clock, portfolio filters, contact form, project viewer |
| `images/` | Portrait (`about-400/800`, JPG and WebP) |
| `images/work/` | Project screenshots, 800 and 1600 px wide |
| `favicon.svg`, `site.webmanifest`, `robots.txt`, `sitemap.xml` | Icon, install metadata and search engine files |
| `tests/` | Playwright smoke tests (`smoke.spec.mjs`) and a small static server (`server.mjs`). See [Tests](#tests) |
| `package.json`, `playwright.config.mjs` | Test setup only. The site itself needs neither |

## Design rules

### Palette

Tokens live at the top of `css/site.css`.

| Token | Value | Use |
| --- | --- | --- |
| `--black` | `#050505` Pitch Black | Page background. Text on Orange and Gold fills |
| `--crimson` | `#4A0A05` Deep Crimson | Surfaces only: hero glow, CTA band, featured price card, text selection |
| `--orange` | `#FF4500` Vibrant Orange | The one action colour: primary buttons, focus ring, active nav dot, link underline, form errors |
| `--gold` | `#FFB300` Warm Gold | Emphasis: the italic word in a heading, prices, numerals, badges |
| `--white` | `#F2F2F2` Soft White | Main text |
| `--muted` | `#A6A6A6` | Body copy and secondary text |
| `--faint` | `#8A8A8A` | Labels, meta, captions, footer wordmark |
| `--surface`, `--surface-2` | `#111111`, `#161616` | Cards, inputs, panels |
| `--on-crimson` | Soft White at 82% | Body text on Crimson |
| `--line`, `--line-strong` | Soft White at 10% / 22% | Hairlines and input borders |
| `--glass`, `--glass-solid` | Black at 55% / 92% | Nav pill (with blur) and its opaque fallback |

### Contrast rules

- Orange and Gold buttons always take black text. White on Orange (3.07:1)
  fails.
- Never use Crimson for text, or as the only border on black (1.30:1).
- Don't put Orange text on Gold or the reverse (1.92:1).
- On Crimson, use White or Gold. Orange text on Crimson only at 18px and up.
  Avoid `--faint` for small text on Crimson.
- Accent budget: about 90% monochrome. Orange once per screen where
  possible, Gold sparingly. The header and the hero both show an Orange
  "Start a project" pill; that is a known, accepted exception.
- Focus ring everywhere: 2px solid Orange, 3px offset.

### Type

- **Instrument Serif** for the hero, page titles and section headings. One
  word per heading may be italic, and it is Gold (`h1 em`, `h2 em`).
- **Geist** for everything else. Card titles are Geist 600 with tight
  tracking.
- Labels (eyebrows, meta, `01 / 03` counters): `0.75rem`, uppercase, wide
  tracking.
- Sizes are fluid tokens: `--fs-display` (hero only), `--fs-h1`, `--fs-h2`,
  `--fs-h3`, `--fs-lede`, `--fs-body`, `--fs-small`, `--fs-label`.
- Headings use `text-wrap: balance`, paragraphs `text-wrap: pretty`.

### Spacing and shape

- Spacing steps `--sp-1` to `--sp-9` on a 4px base, plus `--section`
  (space between sections), `--gutter` (page side padding) and `--max`
  (1320px content width).
- Corners: ribbon cards 10px, cards 14px, panels 20px, form fields 12px.
  Buttons, chips and nav are fully rounded.
- Images are black and white by default (`--img-mono`, or
  `class="mono-img"`) and return to colour on hover or focus.

### Wording

One label per action: "Start a project" always goes to the contact page,
"See the work" always goes to the portfolio.

### Motion

- Easing and durations are tokens: `--ease`, `--ease-in-out`, `--dur-1`
  (200 ms) to `--dur-4` (1200 ms).
- Only `transform`, `opacity`, `clip-path` and `filter` are animated, never
  layout properties.
- Scroll effects (reveals, image settle, hero exit, process line) use CSS
  scroll-driven animations inside
  `@supports ((animation-timeline: view()) and (animation-range: entry))`.
  Other browsers get a simple fade-in from the `data-reveal`
  IntersectionObserver in `js/site.js`.
- **Reduced motion** (`prefers-reduced-motion: reduce`): the ribbon stands
  still at fixed points on its curve, the grain stops flickering, reveals are
  instant and transitions are switched off. Hover colour changes stay.
- **Reduced transparency**, or no `backdrop-filter` support: the glass nav
  and pills become opaque.
- The ribbon always has a visible **"Pause motion"** button (bottom right,
  centred on phones). It stops the ribbon immediately and changes to "Play
  motion". It is hidden when reduced motion is on, because nothing moves.
- With JavaScript off, all content shows and the ribbon is hidden.

## The hero ribbon

The ribbon is the strip of cards that curves through the home headline. The
markup is in `index.html` (`.ribbon` inside `.hero`), the styles in
`css/site.css` section 8, and the behaviour in the `ribbon` block of
`js/site.js`.

How it works:

1. `build()` measures the headline and draws an invisible SVG path. It
   enters at the lower left, crosses the seam between the two headline lines
   just above the start of the italic word, and leaves at the top right. The
   path is sampled into a lookup table so each frame is cheap.
2. Every frame, `place()` moves each card to its point on the path with
   `transform` and rotates it to follow the curve. Cards past the end of the
   path are hidden.
3. Speed is a slow drift (one loop about every 60 seconds) plus the scroll
   speed, eased so it never jumps. Scrolling down pushes the ribbon along
   faster.
4. Cards fade (`--dim`) while they cross the headline, eyebrow or intro text
   so the words stay readable. Line 1 sits above the ribbon and line 2 below
   it, so the work threads through the type.
5. The loop stops when the hero is off screen, the tab is hidden, a card is
   hovered, or the Pause button is pressed. The path is rebuilt on resize and
   once the fonts have loaded.

The ribbon is decorative: it is `aria-hidden="true"`, its links have
`tabindex="-1"`, and its images have `alt=""`. Every project it shows must
also be linked in "Selected work" below it.

### Adding or replacing ribbon cards

Add or edit `<li class="ribbon-card">` items inside `.ribbon-track` in
`index.html`. List order is the order along the path. Keep about 12 to 16
cards so the path stays full on wide screens; repeat cards if needed. No
JavaScript or CSS changes are needed.

A project screenshot that links to the portfolio:

```html
<li class="ribbon-card"><a class="ribbon-inner" href="portfolio.html#project-id" tabindex="-1"><img src="images/work/name-800.jpg" alt="" width="800" height="500" decoding="async"></a></li>
```

To show a crop of a screenshot, add `style="--pos: X% Y%; --zoom: 2"` to the
`<img>`. `--pos` is the focus point and `--zoom` how far to zoom in.

A text card has no link, so it uses a `<div>` with one of these variants:

| Class | Look |
| --- | --- |
| `ribbon-inner--quote` | Black, Gold serif italic |
| `ribbon-inner--light` | Soft White, black sans |
| `ribbon-inner--crimson` | Crimson, white serif, optional `<small>` line above |
| `ribbon-inner--surface` | Dark grey, white serif italic |
| `ribbon-inner--label` | Black, small uppercase tracked label |

```html
<li class="ribbon-card"><div class="ribbon-inner ribbon-inner--crimson"><small>from</small>RM 1,200</div></li>
```

Don't add an Orange card: Orange is kept for the main action.

## Adding a project

Copy an `<article class="project">` in `portfolio.html`. Set its `id` (used
in links such as `portfolio.html#buttermax`), set `data-category` to
`client`, `study` or `app` (space-separated for more than one), and update
its `project-num`. Projects alternate image-left and image-right on their
own. Give screenshots `class="mono-img"` so they show in black and white
until hovered.

Screenshots: capture at 1440 x 900, save a 1600 px wide copy and an 800 px
copy to `images/work/`, and reference both in `srcset`. On macOS:

```sh
sips --resampleWidth 1600 shot.png -s format jpeg --out images/work/name-1600.jpg
sips --resampleWidth 800  shot.png -s format jpeg --out images/work/name-800.jpg
```

To feature it on the homepage, copy one of the `.feature` cards in
`index.html` and update the `01 / 03` counters on all of them. To show it in
the hero ribbon, see
[Adding or replacing ribbon cards](#adding-or-replacing-ribbon-cards).

### Project viewer

A project with a live site gets a "Preview live" button that opens the site in
a device frame (desktop, laptop, tablet, mobile or side by side), scaled to fit
the window, with reload and open-in-new-tab. Add one to a project with:

```html
<button class="text-link" type="button" data-preview="https://example.com/" data-title="Project name">Preview live</button>
```

The site must allow being shown in a frame. Most do; if one refuses, the frame
stays blank and the visitor can use "Open in new tab". Based on the preview tab
in `studio-hq`.

## Before going live

1. **Studio name.** Find and replace `Studio Name` in every `.html` file and
   `site.webmanifest`. Update the `S` in `.brand-mark` and `favicon.svg` to
   match.
2. **Footer wordmark size.** The big name at the top of the footer
   (`.footer-mark` in `css/site.css`) is sized for a short name
   (`font-size: min(22vw, 20.5rem)`) and doesn't wrap, so a long name is cut
   off at the right edge. After renaming, check the footer on a phone and on
   a wide screen, and lower both numbers (for example `min(12vw, 11rem)`)
   until the whole name fits.
3. **Prices.** The packages in `index.html` (`#pricing`) and the package
   options in `contact.html` are placeholders. Change both together. The
   "from RM 1,200" ribbon card in `index.html` shows a price too.
4. **FAQ and process.** Check the timings, the "30 days of free fixes" and the
   payment terms match how you actually work. The "4 weeks to launch" ribbon
   card should match as well.
5. **Contact form.** Create a free form at formspree.io and replace
   `YOUR_FORM_ID` in `contact.html`. Until then, submitting opens the visitor's
   email app with the enquiry filled in.
6. **Client projects.** `portfolio.html` has two placeholder entries marked in
   a comment. Fill them in or delete them.

## Tests

Tests live in `tests/`. To run them:

```sh
npm install && npx playwright install chromium && npm test
```

`npm test` starts `tests/server.mjs` on port 4173 (set `PORT` to change it),
serves the site under `/Portfolio/` and runs `tests/smoke.spec.mjs` in
headless Chromium. The smoke tests check:

- every page loads without console errors or horizontal overflow, at several
  widths (phone 390 and desktop 1440), and the 404 page loads its assets at
  a nested URL;
- every local link and asset resolves;
- the mobile menu opens, closes with Escape and returns focus;
- the ribbon's Pause button toggles motion, and is hidden with reduced
  motion;
- portfolio filters, and the project viewer (focus trap, Escape to close);
- contact form validation and the `?package=` prefill;
- the old URLs (`work.html`, `about.html`, `blog.html`, `photography.html`)
  redirect.

`node_modules/`, `test-results/` and `playwright-report/` are git-ignored.
