# Portfolio: design record

The current version is **Kain** (below), built on 2026-12-16 after the repo was cleared. This file records
every design tried so far, so the next change knows what to keep or avoid. The code of each earlier
version is in git, so nothing has to be rebuilt from memory.

## Where each version's code lives

| Version | Where | What it is |
| --- | --- | --- |
| Student portfolio (ASCII theme) | branch `archive/student-portfolio` | The first site: about, blog, photography |
| Nocturne (studio site) | commit `6cf7703` on `main` | Plain HTML/CSS/JS freelance studio site. Notes: [docs/nocturne-static-site-readme.md](docs/nocturne-static-site-readme.md) |
| Kain (halftone batik) | working tree on `redesign/nocturnal-architecture` | Plain HTML/CSS/JS, the current site. See README.md |
| Dragonfire Arcade + editorial hero | branch `backup/arcade-editorial` (commit `2e01645`, **local only, not pushed**) | Next.js static export: pixel-art arcade site with a luxury editorial home hero. Notes: [docs/arcade-site-readme.md](docs/arcade-site-readme.md), tests: [docs/arcade-site-tests.md](docs/arcade-site-tests.md) |

To look at the arcade version again: `git switch backup/arcade-editorial && npm install && npm run dev`.
To keep it safe beyond this machine, push that branch.

## Site map

Four pages, at <https://haidilazani.github.io/Portfolio/> (GitHub Pages, base path `/Portfolio`):

| Route | Purpose |
| --- | --- |
| `/` | Introduction: who, what, featured work, call to contact |
| `/work/` | All projects; each opens a case study (`/work/#id` deep-links one) |
| `/about/` | Background, skills, tools, timeline |
| `/contact/` | Inquiry form and email |

`sitemap.xml`, `robots.txt`, `site.webmanifest` and `favicon.svg` are kept at the root. Older URLs
(`about.html`, `work.html`, `portfolio.html`, `blog.html`, `photography.html`, `contact.html`) used
to redirect to the new routes; keep redirect stubs for them in the next version so old links still work.

## Assets

| Path | What |
| --- | --- |
| `assets/images/about-*.{jpg,webp}` | Portrait, 400 and 800 px |
| `assets/images/work/*` | Screenshots used on the Nocturne site (`ascii-portfolio`, `buttermax`) |
| `assets/projects/<project>/<name>.webp` | Processed project screenshots: `name.webp` 1600 px, `name.sm.webp` 720 px. Client work is already cropped or blurred so no logo or company name shows |
| `assets/reference/` | The keris ink study and the batik cloth photo used for the hero. Ignored by git (the batik photo is a stock image) |

The screenshot pipeline (`scripts/build-assets.mjs`) and the project write-ups (`data/projects.ts`,
`data/capabilities.ts`) are on the backup branch.

## Rules that held in every version

- **Client work is anonymised.** Describe clients by sector ("a home-services company", "a padel
  centre"); crop or blur screenshots so no logo, sign or company name shows.
- **Only claims the source project READMEs support.**
- **The design playground is generated work** (Design Bot output with fictional brands) and is labelled so.
- **Original artwork only.** A genre or mood is fine; no names, crests, sigils, logos, lettering, maps,
  characters or music from an existing game, show or book.
- **Accessibility:** `prefers-reduced-motion` gets a still, complete page; real buttons and links;
  focus trapped in drawers and returned to the opener; no horizontal overflow at 390 px.
- **Deploy:** static files to GitHub Pages under `/Portfolio`. Still to do: set Settings → Pages →
  Source to "GitHub Actions" if a build step is used, and add a form endpoint (Formspree or similar);
  without one the contact form opens the visitor's mail app.

## What the owner asked for, in order

1. A full redesign from a written brief ("Nocturnal Architecture / Liquid Glass"): dark, glassy,
   technical. Built as Next.js + Tailwind + Motion + Lenis. The brief's "literary fragment" drawer was dropped.
2. "Use sans-serif fonts only."
3. "I don't like the concept… I want it to be more niche": an arcade style in the spirit of
   dark-fantasy dragon dramas, **pixelated but detailed, not big pixels**. Chosen options: pixel
   headings with clean body text, the whole site arcade-styled, the "Dragonfire" palette.
4. A luxury, editorial home hero from a detailed brief: crimson line art fusing a Malay **keris** with
   **Malaysian batik**, drawing itself on load.
5. Reference photos for the keris and batik, then "make it more realistic and have more depth".
6. Clear everything and start fresh, keeping the site map, assets and these notes.
7. A halftone portfolio: the batik photo treated like a halftone print (reference: an orange halftone
   Parthenon), a footer with a moving halftone scene (reference: a blue ink-on-cream landscape footer),
   Apple-like minimalism with animation, components chosen from uistacks.dev, details.so/vault and
   freefrontend.com/css-menu, and a work page where each website can be scrolled in a mini viewer,
   with generic names instead of client names.

Takeaways: the owner wants something **niche and crafted**, not a generic dark portfolio, and liked
the **cultural, hand-drawn direction** (keris and batik) enough to supply references. Realism and depth
matter more than flat decoration.

## Version notes

### Kain (current)

Cream paper, one indigo ink for type, and the batik's red, leaf and gold as spot colours. System
sans-serif (SF on Apple devices) for everything; mono for labels. No serif.

- **Palette:** paper `#f4eee2`, paper-2 `#ece4d4`, ink `#18203a`, ink-2 `#555b70`, indigo `#2e4c9c`
  (print ink `#3d5a9e`), merah `#c9362a` (print `#d23a2a`), daun `#3e5a2c`, emas `#d6a033` (print `#e2a93b`).
- **Halftone press (`js/halftone.js`):** one WebGL quad. Each plate is a grayscale canvas sampled at the
  centre of its own rotated dot cell (angles 15/75/45/0 like CMYK), dots multiplied onto paper like
  riso layers. Uniforms give a print-in sweep per plate, a slow breathing wave, a pointer loupe that
  swells the dots, per-plate parallax and scroll misregistration, and a fade window so dots dissolve
  into paper behind text. On the home hero only, `sway` and `ripple` move the picture like cloth in a
  breeze under a still dot screen, and the colour plates drift a few px; both are off for reduced motion.
- **Batik (`js/batik.js`):** original, not traced from the stock photo. Indigo ground with a lattice of
  four-petal flowers in dotted rings; hooked leaves shaded across the blade with clipped gold veins;
  side-view blooms with curling petals, paper-white rims and a dotted inner line; double-lined stems.
  Each object paints all four plates, so later ones cover earlier ones like wax resist. Used full-bleed
  on the home hero and in the corner of each inner page's header.
- **Footer (`js/scene.js`):** three banks of cumulus drifting at different speeds against an indigo
  sky with a low red glow, printed through a coarse, gritty screen (`grit` in the press: patchy ink,
  torn dot edges, pinholes, flecks). The sky is printed behind the footer text and thins into the paper
  with a ragged edge, so there is no line between words and art. One tall cloud and the sun stand in
  the gap between the text columns (measured from the layout, left out when there is no room). Replaced the kampung landscape in Dec
  2026 (in git at `cb14008`).
- **Portrait:** the original photo, not halftoned (owner's call, Dec 2026). The 4:5 crop also hides a
  generator watermark in the corner.
- **Components:** floating glass pill nav with a sliding active pill and `:has()` dimming; split-screen
  wipe menu on phones; masked line reveals; misregistered-print text shadow on hover; hand-drawn
  squiggle underline; halftone flood on buttons; sliding-pill filters and tabs; count-up stats;
  cursor label over viewers; print registration marks; view transitions between pages.
- **Mini viewers:** browser chrome with a placeholder domain, native scrolling inside, a progress bar,
  a play button that glides top to bottom (any wheel or touch takes over), tabs for multi-screen
  projects, a phone frame for mobile work, and a `<dialog>` lightbox with details and previous/next.
- **Screenshots (`assets/shots/`):** full-page captures of the local client sites with Playwright, brand
  names swapped for invented ones in the DOM (Atelier Cycles, Bar Altiplano, Maison Levée, Hearth Café,
  Casa Tapas, The Heritage Grill), logos replaced by a plain wordmark, phone numbers, emails, handles,
  domains and street names replaced, and photos with signage blurred. Each capture was checked by eye.
  The detailing studio was left out: its logo is baked into the hero photo and a number plate.


### Nocturne (static studio site)

Large editorial serif headline with a ribbon of project thumbnails curving through it, floating pill
navigation, lots of empty space. Apple-like restraint and glass nav; a black-and-white film-grain
mood with images monochrome until hover. Dark only.

### Nocturnal Architecture / Liquid Glass (first Next.js version, replaced)

Glass panels over a full-screen shader field, a draggable skill "constellation", a curved works
ribbon, a work page with a spatial map and a kinetic text index, a case-study drawer. Replaced because
it didn't feel niche enough.

### Dragonfire Arcade (second Next.js version)

A night castle lit by torches and dragon fire, in fine pixels (one art pixel = 3 screen px, 2 on phones).

- **Palette:** obsidian `#050505`, night `#0b0607`, smoke `#4a0a05`, blood `#8b1a10`, ember `#ff6a1a`,
  amber `#ffb300`, bronze `#8a5a12`, moon `#cfd6e6`, alabaster `#f5f5f7`, silver `#a1a1a6`, ash `#77706c`.
- **Type:** Jersey 25 (pixel headings), Silkscreen (HUD labels), Plus Jakarta Sans (body).
- **Rules:** square corners everywhere, dithered shading, stepped easing (motion moves like a sprite),
  CRT scanlines, notched stone-and-bronze panels with hard drop shadows.
- **Scene:** a canvas at 1/3 resolution: dithered sky, moon, castle with flickering windows, lake, embers,
  a patrolling dragon that flies to whatever you hover. 30 fps, static layers cached.
- **Game language:** HUD dock with an XP bar for scroll depth; skill tree of rune stones; projects as a
  quest board (Guild quest = internship, Bounty = freelance, Side quest = personal, Trial = academic);
  about page as a character sheet with stats counted from the projects; pixel sprites (flame, scroll,
  sword, shield, gem, potion, key, heart); page transitions dissolve in blocks; 404 "Continue? 9".
- **Weak spot:** the editorial hero (below) clashed with the arcade pages after it.

### Editorial keris and batik hero

"It's more than just a design, it's art." in Cormorant Garamond, lower left over a scrim, "art" in
italic turning crimson-to-alabaster once the drawing settles. Minimal top bar, scroll indicator.

- **Palette:** background `#050505` with an off-centre `#2B0404` vignette at 35%; crimson `#DC143C` and
  `#9B111E` for lines; scarlet `#FF3B5C` for the glow; gold `#FFB300` at 15–25% for titik dots only;
  alabaster `#F5F5F7` text and highlights; silver `#A1A1AA` secondary text.
- **Keris, from the ink study:** an upright hulu, a tall flame-like crest sweeping up and right with
  folded drapery hanging off its right side; a twisted ring at the neck; a rounded bulb; a pendongkok cup
  with a scalloped, lobed rim, jewels and hanging beads; a twisted collar; a flat sampir with a ragged,
  eroded carved wing on the left and a slim rod running off to the right; a carved wooden body below
  with wood grain, knots, scrolls and a turned column.
- **Batik, from the cloth:** broad leaves with a hooked tip, a midrib, curved veins and rows of titik
  following the veins; double-lined stems with small thorn spurs; side-view blooms with curling petals,
  a dotted inner outline and drooping heads; a background lattice of four-petal flowers in overlapping
  dotted rings. The motifs were kept and the cloth's blue, red and green were not: everything in crimson and gold.
- **Choreography:** lattice fades in over 0–1.5 s; outlines draw 1–7.5 s starting at the sampir and
  hulu and branching into the vines, with a glowing bead at each stroke's tip; fills, hatching and titik
  5–9 s; highlights last; then a slow light pulse along a few paths. Reduced motion shows the finished art.
- **Realism:** drawn like a scratchboard engraving lit from the upper left. Hatching is bright where
  light falls and thins into shadow; rounded parts are hatched along their curve; forms are filled so
  they hide what's behind; soft contact shadows; a rim light on the shadow side; small specular glints.
- **Depth:** six planes moving with the pointer at different rates: soft-focus far flora and glow,
  lattice, the sharp keris, its light pulses, the vines (one passes in front of the keris), and
  out-of-focus foreground leaves with bokeh.
- **Open questions it left:** it reversed the sans-only request (serif headline), and it didn't match
  the arcade pages. A next version should pick one world for the whole site.

## Technical lessons worth keeping

- **Self-drawing SVG lines:** animate `stroke-dashoffset` with `pathLength="1"`. Don't combine dashes
  with `vector-effect="non-scaling-stroke"`: Chrome mis-measures them. Use non-scaling stroke only on
  static detail lines.
- **A CSS opacity animation overrides an SVG `opacity` attribute.** Put a fixed opacity on a wrapper group.
- **Hydration:** round every computed coordinate (trig output differs in the last digit between server
  and browser).
- **Performance:** SVG masks over groups whose contents fade, and CSS `filter: blur()` on full-screen
  layers, both made the reveal stutter (about 70 fps against 120). Bake lighting into per-line
  opacity and fake defocus with stacked translucent strokes instead. Give each parallax plane its own
  element so moving it doesn't repaint the art.
- **Tailwind 4:** unlayered global CSS beats layered utilities; a global `em, i { font-style: normal }`
  silently cancels `italic`.
- **Tests:** stepped (sprite-like) animations can make Playwright's click stability check flaky; use
  keyboard activation in tests for those elements.
