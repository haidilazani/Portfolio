# Lane Lines — Lido Nine Public Baths

## 1. Concept
A municipal pool's timetable, set as a tiled grid of swim lanes: each row is a lane, each cell a 30-minute block, all in a monospaced table on pale bathroom-tile white. The one glass device is a sliding pill under the day tabs. It springs between Mon–Sun and refracts a magnified duplicate of the labels it passes over, like looking through water at a lane number. A slow caustic ripple moves only through the decorative illustration blocks, never through timetable text.
**The one thing remembered:** pick a day and a glass bead of water slides over the tab, bending the letters, while the lane rows below re-flow to that day.

Differs from the day's other designs: Loupe Sheet is a free-drag round loupe on an editorial sheet, and Hot Bubble is horizontal-scroll blobs on dark. This one is a constrained, linear selector (a pill on a rail) on a light, tabular, functional page.

## 2. References
- Aave, "Building glass for the web" — https://aave.com/design/building-glass-for-the-web. Take: the toggle-group indicator is a lens over a *copy* of the options. The map is a small generated PNG (R = x shift, G = y shift, neutral grey outside). Only the filter region moves; the map regenerates only when the lens resizes. Safari caches filter output by ID, so a new map needs a new ID. A faint chroma fringe and a separate specular pass finish the edge. Do differently: a pill with a flat-ish 2:1 shape rather than a circle, in mint over tile white (not dark UI). Springs use a hand-rolled damped spring, with no library. The pill is generated once with fixed size per breakpoint, so the ID never changes after load.
- Master.dev / Frontend Masters, "Liquid glass on the web" — https://blog.master.dev/liquid-glass-on-the-web/ (redirected, not fully read). Take: `backdrop-filter: url(#f)` is Chromium-only, so feature-detect and fall back. Do differently: don't use backdrop-filter with url() at all. Apply the filter directly to the duplicate label layer inside the pill, which works in Safari and Firefox as ordinary `filter: url(#id)` on HTML.
- Smashing Magazine, SVG displacement filtering — https://www.smashingmagazine.com/2021/09/deep-dive-wonderful-world-svg-displacement-filtering/. Take: `feTurbulence` → `feDisplacementMap` gives a water wobble. Search findings (community sources, no benchmarks): animating `baseFrequency` forces a full recalculation each frame; large or long-running filters are sluggish on iOS. Do differently: ripple only on 3 small decorative blocks, stepped at ~10 fps, paused offscreen, hidden or reduced-motion.
- Caustic pattern idea (CodePen soju22 / woodwoerk water demos, seen via search only). Take: a bright net of light lines over blue. Do differently: bake the caustic net once to a small canvas tile (cellular noise, thresholded into thin light lines) and drift it with CSS `transform` on two layers moving in opposite directions, so the shimmer costs no filter work.
- Municipal-baths visual language (lane ropes, tile grids, pool-deck signage), as general inspiration only. Nothing copied.

## 3. Component plan

**Global layer.** Body is tile white `#EEF3F2` with a faint 48px tile grid (CSS `linear-gradient` 1px grout lines at 6% navy). Text-bearing surfaces stay solid. Caustics appear only in the hero illustration blocks and as a 6%-opacity strip behind the footer. Every panel is a tile with a square or 2px radius, with no frosted cards.

**Navigation.** A slim 56px bar: wordmark "Lido Nine" in Familjen Grotesk 700, then 3 links (Timetable, Prices, Visit) and a solid navy "Today's lanes" button. Below 720px: wordmark and one "Menu" button only. Today's-lanes lives in the menu, which avoids the tight three-item mobile nav seen in the past critique. The menu is a full-width solid navy sheet, closes on Escape and link click, and has a working skip link.

**Hero (split).** Left half (solid tile white): kicker "Public baths · Est. 1931", H1, one-sentence lede, a live status line ("Lane 3 is open for fast swim until 19:30", computed from the schedule in Europe/London time) and two actions (primary "See today's lanes", text link "Prices"). Right half: a 3×3 block of illustration tiles (each ~220px), built as inline SVG: a lane-rope line of red/white floats, an overhead pool plan with 6 lanes, a ladder, a big numeral "9" in tile outline, and a stripe of depth markers ("1.0m … 1.8m"). Navy fills with caustic drift layers. Three tiles carry the slow ripple filter. The hero fits 100svh at 1440×900 and the status line stays visible. At 390: stacked, illustrations become a 2×2 strip of 140px tiles below the lede.

**Day tabs + glass pill (the signature, section 4).** Seven tabs (Mon…Sun) in a navy rail, 64px tall, with today pre-selected and marked by a small red dot.

**Timetable.** A `<table>` (real semantics, `role` not overridden): rows = lanes (Lane 1 "Fast", 2 "Fast", 3 "Medium", 4 "Slow", 5 "Family / lessons", 6 "Lessons / clubs", plus "Sauna" and "Plunge" rows), columns = hour slots 06:00–21:30 in 30-minute cells. Cells are solid tiles whose fill indicates the session type: navy for lane swim, red for fast lane (rope colour), pale mint-outlined for lessons, hatched for closed. Session names sit in Commit Mono 13px on solid fills (all pairs ≥4.5:1). A sticky first column with lane labels. The table scrolls horizontally inside its own `overflow-x:auto` wrapper at mobile, with a visible scroll shadow, and never widens the page. Hover or focus on a cell highlights the whole lane row with a red 2px rule, and cell details show in a solid caption bar below the table, with no tooltip.

**Lane key and "How to read it".** A 3-column strip of solid tiles explaining Fast / Medium / Slow lanes (speed in seconds per 100m) with a tiny lane-rope SVG each.

**Prices.** A tiled price board: 4 rows in a mono table (Adult swim £5.20, Concession £2.90, Under-16 £2.20, Sauna add-on £3.50, 10-swim card £44). No cards.

**Visit.** Two columns: address, changing-room notes, accessibility facts (hoist, step-free, quiet hour), and a drawn SVG street plan with the entrance marked in red. The plan carries a gentle caustic overlay at 6%.

**Footer.** Navy, full-bleed. A huge "9" in outline. Opening hours in mono, the lane-rope line (CSS repeating red/white dashed rule) as a divider, and small print. Solid text on navy at ≥7:1.

## 4. Signature interaction
**Part A: glass pill.**
1. Markup: `<div class="tabs" role="tablist">` holds 7 `<button role="tab">` labels (solid, real, focusable). Over them sits `.pill` (`aria-hidden="true"`, `pointer-events:none`), absolutely positioned, `overflow:hidden`, border-radius 999px, width equal to the tab width plus 12px, height 52px.
2. Inside `.pill` is `.pill-copy`: an aria-hidden duplicate of the whole label row, in mint-white type, at scale 1.14, offset by `-pillX` so it lines up with the real labels beneath. Only this duplicate is filtered with `filter:url(#lens-A)`.
3. The filter: `feImage` (data-URI PNG displacement map made once by canvas at pill size, with edges pushing outward and the centre neutral, so letters bulge at the rim) → `feDisplacementMap scale≈14` (R = x, G = y). A second pass takes `feColorMatrix` and `feOffset ±1px` on R and B, then blends them, for a faint chroma fringe. The map is generated once per breakpoint (desktop and mobile), and then the filter id is `lens-A-<bp>`. Resizing across a breakpoint creates a new ID and swaps it, so Safari never reuses a cached ID with a new map.
4. Pill chrome: a 1px inner border in `rgba(255,255,255,.55)`, an inset top highlight, a mint tint `rgba(184,236,220,.22)` and an outer soft shadow, with no backdrop blur.
5. Motion: on tab click or arrow-key, JS runs a damped spring (stiffness 220, damping 22, mass 1) on `x` and sets `transform:translate3d(x,0,0)` on the pill and the opposite `translate3d(-x,0,0)` on `.pill-copy`. Velocity stretches the pill with `scaleX(1+min(|v|/4000,.18))`, which settles at 1. Only transforms change, so the filter output is not rebuilt each frame.
6. State: `aria-selected` flips at the start. The timetable's rows swap using a 220ms row-by-row fade, and the URL hash updates (`#thu`).
7. Pointer: drag the pill left or right (pointer events, snap on release to the nearest tab). Touch works with `touch-action:pan-y`.
8. Fallbacks: `@supports not (filter:url(#x))`, or a failed map, or `prefers-reduced-transparency: reduce`: hide the displacement but keep the magnified duplicate (scale 1.14) in a flat mint pill. `prefers-reduced-motion`: the pill jumps without a spring, with a 120ms fade. No JS: the selected tab gets a solid navy fill via `[aria-selected]` and the pill is hidden.

**Part B: caustic ripple (decorative only).**
1. Canvas bakes a 256px seamless caustic tile once, and two `<div>` layers use it as a repeating `background`, drifting with opposite `translate` loops (60s and 90s linear), `mix-blend-mode:screen`, at 18–25% opacity over the navy tiles.
2. Three illustration tiles also get `filter:url(#ripple)` (`feTurbulence baseFrequency .012 .03 numOctaves 2` into `feDisplacementMap scale 10`). A rAF loop steps `seed` roughly 10×/s when the hero is in view (IntersectionObserver), and stops when `document.hidden` or on reduced motion. The seed step creates small shape changes without animating `baseFrequency`.
3. Hard rule: no filter is applied to any element containing the timetable, tab labels (the real ones), prices or body copy.
4. Fallback: static caustic tiles without the displacement filter, then with plain navy.

## 5. Design tokens
**Colour**
- Tile white `#EEF3F2` (page), grout `#D5E0DE` (lines), card tile `#F7FAF9`
- Pool navy `#0B2A4A` (primary text, rail, footer), deep navy `#071B31`, mid blue `#1D5A8C` (lane swim cells, 5.9:1 against white text), water light `#9CC9DE` (illustration only)
- Rope red `#D0312D` (fast lane, dots, rule; white-on-red 4.9:1), red dark `#A5231F` (text-on-white links)
- Glass mint `#B8ECDC` (pill tint and the duplicate labels only), mint ink `#E9FBF4`
- Text on tile white: navy `#0B2A4A` (13:1). Muted text `#4A647C` (5.4:1).

**Type**
- Headings: Familjen Grotesk (Google Fonts, variable 400–700). H1 `clamp(2.75rem, 1.6rem + 5.2vw, 6rem)`, weight 700, tracking -0.03em, line-height 0.95. H2 `clamp(1.75rem, 1.2rem + 2.2vw, 3rem)`, 600, -0.02em. Kicker 0.8125rem, 600, uppercase, +0.12em.
- Body: Familjen Grotesk 400, `clamp(1rem, .96rem + .2vw, 1.125rem)`, line-height 1.55.
- Timetable and prices: Commit Mono (https://commitmono.com, self-host the woff2 or use a Fontsource copy). 13px cells, 12px column heads, tabular figures, tracking 0. If it is unavailable, fall back to `ui-monospace, "SF Mono", Menlo`.

**Spacing** 4, 8, 12, 16, 24, 32, 48, 72, 112px. The tile module is 48px.
**Radii** 0 for tiles, 2px cells, 999px for the pill only.
**Borders** 1px grout lines, 2px navy rules, the red 2px lane highlight.
**Easing and durations** UI: `cubic-bezier(.2,.8,.2,1)` 220ms. Row swap: 220ms staggered by 25ms. Spring: as in section 4. Caustic drift: 60s and 90s linear. Menu: 280ms.

## 6. Copy deck
- Nav: Timetable · Prices · Visit · button "Today's lanes". Mobile: "Menu".
- Hero kicker: "Public baths · Est. 1931 · Harbour Road".
- H1: "Six lanes. One clock."
- Lede: "Lido Nine is a 25-metre public pool and a 12-person sauna on Harbour Road. Every lane has a speed and every half hour has a name. Here is what is on, today and all week."
- Status: "Now: Lane 3 medium swim until 19:30. Sauna opens 17:00." (computed)
- Buttons: "See today's lanes" · "Prices".
- Timetable H2: "Pick a day." Caption: "Lanes run 06:30–21:00. Lessons use Lanes 5 and 6 on weekday mornings. Tap a block for its details."
- Session labels: Fast swim, Medium swim, Slow swim, Family, Lessons, Club, Aqua fit, Women's hour, Quiet hour, Closed for cleaning.
- Lane key: "Fast: under 1:45 per 100m. Overtaking is expected." / "Medium: 1:45 to 2:30. Pass at the wall." / "Slow: over 2:30. Take your time, keep right."
- Prices H2: "What it costs." Rows: Adult swim £5.20 · Concession £2.90 · Under-16 £2.20 · Sauna add-on £3.50 · 10-swim card £44.00. Note: "Pay at the desk or tap in with a card. No booking for lane swim."
- Visit H2: "Find the door." Body: "Entrance on Harbour Road, opposite the tram stop. Step-free from the street to the poolside. A hoist is at the shallow end. Quiet hour is Tuesday and Thursday 07:00–08:00: lights lowered, no whistles."
- Footer: "Lido Nine Public Baths · 9 Harbour Road · Open 06:30–21:00, Mon–Sun · Run by the city, for the city." Small: "Timetable shown is a fictional demonstration."

## 7. Page structure (1440 / 390)
1. Nav, 56px (390: wordmark + Menu).
2. Hero split, 100svh (about 860px) (390: about 900px stacked, tiles 2×2).
3. Day tabs and timetable, about 760px (390: tabs scroll horizontally in the rail with snap, pill kept in sync; the table sits in its own scroll box, about 640px).
4. Lane key, 280px (390: stacked, 3×200px).
5. Prices, 420px (390: 380px, full-width rows).
6. Visit, 560px (390: map above text, 700px).
7. Footer, 420px (390: 480px).
Page-level `overflow-x:clip`. No absolutely positioned JS-sized labels outside their wrapper. The pill is clipped by `.tabs`.

## 8. Watch list
- **A blurry mint card.** Pill must refract (displace) a duplicate, not blur the background. Check that the letters visibly bend at the rim.
- **Filtered body text.** No filter touches real labels, cells or copy. Only aria-hidden duplicates and illustrations.
- **Safari caching.** Per-breakpoint filter IDs; never mutate the map after creation.
- **Battery.** The ripple runs on 3 small tiles at about 10 fps, pauses offscreen, hidden and in reduced-motion mode. Caustic drift is transforms only.
- **Generic "dashboard" look.** Keep the pool-signage character: tile grid, lane rope, big numeral 9, rope red used sparingly (at most 10% of the area).
- **Too-tight mobile nav.** Wordmark + Menu only. The menu closes on Escape.
- **Table overflow.** The table lives in its own scroll wrapper, and the pill and tabs are clipped, so nothing widens the page at 390.
- **Contrast.** Mint appears only on navy or inside the pill's duplicate (the real labels remain the readable layer). Check that cell text is ≥4.5:1.
- **Duplicate-label drift.** The copy must stay pixel-aligned (same font, same widths, same gaps). Share the tab widths via CSS variables and re-measure on font load and resize.
- **Cool-blue gradient trap.** No gradients on the page except the caustic layers. Navy and tile white are flat.
