# Aidil Azani: portfolio

The personal portfolio of Aidil Azani, styled as a dark-fantasy pixel-art arcade: a night
castle lit by torches and dragon fire, drawn in fine pixels (about 3 screen pixels per art pixel)
with dithered shading. All artwork is original. The site has four pages: `/`, `/work`, `/about` and `/contact`.

Next.js (App Router, static export) · TypeScript · Tailwind CSS 4 · Motion · Lenis · Canvas 2D.
It is deployed to GitHub Pages at <https://haidilazani.github.io/Portfolio/>.

The previous plain-HTML studio site is in git history on `main` (commit `6cf7703`).

## Run it

```sh
npm install
npm run dev          # http://localhost:3000/Portfolio/
npm run build        # static export to out/
npm start            # serves out/ at http://127.0.0.1:4173/Portfolio/ (like GitHub Pages)
npm test             # Playwright smoke tests against out/ (build first)
```

The base path is `/Portfolio`. Set `BASE_PATH=""` when building for a root domain.

## Deploy

`.github/workflows/deploy.yml` builds, runs the tests and publishes `out/` on every push
to `main`. **One-time setup:** in the repo, go to Settings → Pages → Source and choose
"GitHub Actions".

## Where things are

| Path | What |
| --- | --- |
| `app/layout.tsx` | Fonts (Jersey 25 headings, Silkscreen HUD labels, Plus Jakarta Sans body), metadata, the scene, cursor and dock |
| `app/template.tsx` | Page transition: the screen dissolves in a scatter of blocks |
| `app/{page,work,about,contact}` | The four pages; `app/not-found.tsx` is the 404 |
| `app/globals.css` | Tokens (`@theme`), pixel utilities (`panel`, `panel-quiet`, `pixel-btn`, `dither`, `pixelated`), `label`, `display`, CRT scanlines |
| `components/PixelScene.tsx` | Full-bleed canvas scene: dithered sky, moon, clouds, a castle with flickering windows and torches, a lake, embers and a patrolling dragon |
| `components/Sprite.tsx` | Tiny pixel sprites (flame, scroll, sword, shield, gem, potion, key, heart) drawn from string grids |
| `components/Cursor.tsx` | Pixel arrow cursor; shows a label tag over any element with `data-cursor="Label"` |
| `components/Dock.tsx` | HUD dock: menu-selector arrow, scroll-depth XP bar, local time |
| `components/home/editorial/*` | The home hero: an editorial "gallery room" with keris and batik line art that draws itself (see below) |
| `components/home/*` | Draggable skill tree, scroll-pinned quest board |
| `components/work/*` | Quest map (mode A), quest log (mode B), case-study drawer, design playground |
| `components/about/*` | Character sheet (stats counted from `data/projects.ts`), rune prism, campaign timeline |
| `components/contact/*` | Pixel fire wave and the inquiry console |
| `data/projects.ts` | Every project: copy, stack, screenshots, which capabilities it proves |
| `data/capabilities.ts` | The five skill-tree runes and their paths |
| `lib/field.ts` | Shared state the scene eases toward (heat, intensity, focus, mode, energy) |
| `lib/arcade.ts` | Quest names per kind of work (Guild quest, Bounty, Side quest, Trial) |
| `scripts/build-assets.mjs` | Copies, crops and re-encodes screenshots from the local project folders |
| `public/projects/` | The processed screenshots (`name.webp` 1600 px, `name.sm.webp` 720 px) |

## How the pieces talk

Nothing re-renders to drive the background. Components call `setField({ heat, focus, ... })`
from `lib/field.ts`, and `PixelScene` eases toward those targets every frame:

- **Route:** `components/Providers.tsx` sets `mode`, `heat` and `intensity` per page. `mode` moves the
  castle and moon; `heat` warms the horizon.
- **Skill-tree rune / quest card hover:** sets `heat`, and `focus` sends the dragon to the element.
- **Typing on /contact:** adds `energy`, which throws more embers. It decays on its own.

The scene renders at a third of the screen resolution (half on phones), caches its static layers
and redraws only the moving parts at 30 fps.

## The home hero

`EditorialHero` is deliberately different from the arcade site below it: Cormorant Garamond over
obsidian, with crimson line art of a Malay keris (hulu, pendongkok, sampir, carved body) wrapped in
Malaysian batik flora (dotted leaves, thorned stems, curling blooms, titik dot-work) over a faint lattice of
four-petal flowers.

- `KerisBatikArt.tsx` holds the drawing and its timing: lattice 0–1.5 s, outlines 1–7.5 s, hatching and
  titik 5–9 s, then a slow light pulse along a few paths. Leaves start when the stroke reaches them
  (`geometry.ts` samples each vine by arc length and inverts the easing).
- It is shaded like a scratchboard engraving, lit from the upper left: each hatch line gets a brightness
  from its position and lines are grouped into five tones (`Shaded`). Forms are filled so they hide what is
  behind them, with soft contact shadows, a rim light and a few highlights. Don't move this lighting into
  SVG masks: a masked group re-renders on every frame while anything inside it fades.
- Depth: six stacked SVGs, one per plane (far flora and glow, lattice, keris, keris pulses, flora, near
  foreground), each moved by the pointer parallax at its own depth. The far and near planes look out of
  focus through stacked translucent strokes (`Soft`), not a CSS blur: a blurred full-screen layer
  dropped the reveal to about 70 fps.
- The animation is plain CSS on `stroke-dashoffset` (`.art-*` in `globals.css`), with `pathLength="1"`.
  Drawn strokes don't use `vector-effect="non-scaling-stroke"`, because Chrome mis-measures dashes when
  the two are combined; the static detail lines (hatching, veins, lattice) do.
- While the hero fills the screen, `html[data-editorial="on"]` hides the HUD dock and scanlines and swaps
  the pixel cursor for a fine ring. Its own top bar is the navigation there.
- Reduced motion shows the finished drawing, still.

## Original artwork only

The look is in the dark-fantasy arcade genre, but nothing comes from an existing game, show or book:
no house names or sigils, crests, logos, title lettering, maps, characters or music. The castle,
dragon and sprites are drawn in code here. Keep it that way.

## Content rules

- **Client work is anonymised.** Projects from the internship and freelance work are described
  by sector ("a home-services company", "a padel centre"). Their screenshots are cropped or blurred
  in `scripts/build-assets.mjs` so no logo, sign or company name shows. Keep it that way when adding work.
- Only claims that the source READMEs back up. Each project's copy came from its own folder.
- The playground is Design Bot output. It is labelled as generated and curated, with fictional brands.

### Adding a project

1. Add its screenshots to `ASSETS` in `scripts/build-assets.mjs` (crop or blur anything identifying), then `npm run assets`.
2. Add an entry to `projects` in `data/projects.ts`. Set `featured: true` to put it in the home ribbon.

## Motion and accessibility

- `prefers-reduced-motion`: no Lenis, the scene renders a still frame (no dragon flight, embers or
  flicker), the intro dialogue appears at once, transform animations are off through
  `MotionConfig reducedMotion="user"`, and CSS animations and transitions are cut.
- Touch and narrow screens: native scrolling, no custom cursor, the quest map becomes a stacked grid.
- Headings use a pixel font; everything you read at length (intro, case studies, form) is in a
  plain sans-serif.
- The drawer traps focus, closes with Escape and returns focus to the opener. Every interactive
  node and card is a real button or link.

## The contact form

`FORM_ENDPOINT` in `components/contact/Terminal.tsx` is empty, so the form opens the visitor's
mail app with the message filled in. Paste a Formspree (or similar) endpoint there to send in the background.
