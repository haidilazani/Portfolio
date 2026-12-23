# Rope Line — Marrow Street Sculpture Park

## 1. Concept
A pale site plan is pinned to the left of the screen and the works open, one per screen, as large plates in a right-hand margin column. Scrolling walks a small lichen-green dot along the rope line (the visitor path) from plinth to plinth. Each plinth number lights as its work enters the plate column, and the stretch of path already walked turns green. The interface is the printed map and the wall label at the park's gate, and nothing else.
**Remembered:** the dot walking the path while you read, and the plinth number lighting as you arrive.

## 2. References
- Storm King Art Center map, https://stormking.org/map. I took the numbered lookup code that appears both on the map and on the label beside each work. This design makes that match literal: the plinth number on the plan is the same big numeral on the plate. Storm King is a conventional list plus a PDF map. Here the map is the navigation and the scroll position.
- Yorkshire Sculpture Park map, https://ysp.org.uk/map. I took the idea of a route-planning map for a large site. Here the route is fixed and linear, a single rope line, so it reads as a reading order instead of a filter UI.
- MDN `SVGGeometryElement.getPointAtLength()`, https://developer.mozilla.org/en-US/docs/Web/API/SVGGeometryElement/getPointAtLength. I checked this one: it has been Baseline widely available since 2020. It is the whole technique. Scroll progress maps to a length, the length maps to a point, and the point moves the dot.
- Printed ordnance-survey and architect's site plans (my synthesis, no single URL). I took thin contour lines, a north arrow, a scale bar and a 4-point grid reference. I am not using any map tile library. The plan is hand-authored SVG.
- Day-4 sibling designs (Hang Height, Accession Register, Lights Down). I differ by being a light, map-led layout with a sticky plan on the left and a long plate column on the right. There is no table, no sideways scroll and no dark room.

## 3. Component plan

### Global
- Wall colour is stone `#E9E7E1`. The plate frame is `#DEDBD3`. Hairlines are 1px `#1B1C1A` at 100% for rules and `#B9B6AC` for the plan contours.
- Plates are drawn in inline SVG. Each of the eight sculptures is its own `<svg viewBox="0 0 1000 780">`: a sky rectangle in a flat tint, a ground band, a long cast shadow as a skewed polygon, and the sculpture made of 3–8 primitives (rect, polygon, path, ellipse). Grain comes from one shared `<filter>` using `feTurbulence` (baseFrequency 0.8, numOctaves 2) in `feColorMatrix` at 6% alpha. Fallback: no filter, flat tint.
- Images contain no text. The label is real HTML text beside or beneath the plate.

### Header (56px, sticky, hairline underneath)
- Left: wordmark "Marrow Street" in Archivo Narrow 600, uppercase, 0.12em tracking, with "Sculpture Park" in Fraunces 14px next to it.
- Right at desktop: `Plan` · `Loans 2026–27` · `Visit`, in Archivo Narrow 14px. A small live-looking token: `Rope line open until 16:30` (static text).
- At 390: only the wordmark and one `Plan` button. The other links live in the Plan dialog and the footer. This avoids the three-item crowding that the Critic flagged in the past.

### Hero and plan (desktop 1440 × 900)
- Layout is a 12-column grid with a 24px gutter. The left column (cols 1–4, ~440px) is `position: sticky; top: 56px; height: calc(100svh - 56px)` and holds the site plan SVG. Cols 5–12 (~1000px) are the plate column.
- The first screen of the plate column is not a hero image. It is a title sheet: a giant condensed "08" (Archivo Narrow 700, `clamp(10rem, 24vw, 22rem)`) in concrete black, the headline, and a 3-line standfirst. Under it is a small "Start at plinth 01 ↓" text link.
- Plan SVG (`viewBox="0 0 440 780"`, one `<svg>`, `overflow: hidden`, width 100%):
  - Contour lines: 6–7 hand-drawn closed `<path>` curves, 1px, `#B9B6AC`, no fill.
  - Pond: a blob `<path>` filled `#D3D6CF`. Tree belt: stippled by a `<pattern>` of 2px dots in `#9AA08E`. Wall and car park: simple rectangles.
  - Rope line: one `<path id="rope">` of 5–6 cubic Béziers, 1.5px concrete black, `stroke-dasharray: 2 5` so it reads as stakes and rope. A second `<path class="walked">` is a copy in lichen `#4F6B22`, 2.5px, driven by `stroke-dashoffset`.
  - 8 plinths: each is `<g class="plinth">` with a 7px square at the path point and a text numeral "01"–"08" in Archivo Narrow 13px, tabular figures, offset to whichever side has space. The numeral positions are set in the SVG source, so there is no JS layout and no absolutely positioned HTML labels. Active plinth: the square fills lichen `#4F6B22`, the numeral turns lichen and bold, and a 14px ring appears (`stroke-width` transition).
  - The dot is a `<circle r="5">` filled lichen `#7E9B3F` with a 1px concrete black stroke.
  - North arrow, scale bar ("0 — 50 m") and grid ticks A–D / 1–4 in the corners, in Archivo Narrow 11px.
  - Under the plan is a one-line readout: `You are at: 03 Slow Gate · 142 m of 610 m`. It is `aria-live="off"`; see accessibility below.

### Plate column (8 plates)
- Each `<article class="plate" id="p03" data-length="0.38">` is `min-height: calc(100svh - 56px)`. It holds a plate SVG (aspect 1000×780, full column width, about 60% of the viewport area) and a label strip beneath.
- Label strip: a 2-column grid. At left, the numeral (Archivo Narrow 700, 56px). At right, a `<dl>` with small Fraunces text: Title (italic), Artist, Year, Material, Dimensions, `Plinth 40 cm · gravel`, `Lent by`, `On loan until`. Body text is 15px at AA contrast.
- Every third plate gets a longer "wall text" paragraph, 55ch measure, to prove the voice.
- Interaction: an `IntersectionObserver` (rootMargin `-45% 0 -45% 0`) marks the plate whose band crosses the mid-viewport as `.is-current`. The plate itself does not animate, since the work should stay still. The only motion is on the plan. The plate SVG fades its shadow polygon from `opacity .0` to `1` over 600ms on entering, for the sense of sun arriving. This is optional and disabled under reduced motion.

### Loan programme (after plate 08)
- Layout: a ruled 3-row list instead of cards. Each row: `Opening`, `Works in`, `Works out`, and dates, set in Archivo Narrow numerals with Fraunces text. It is a rota, a table in plain text. Row height 72px.

### Visit and footer
- Footer on a concrete black `#1B1C1A` band, 360px high, text on stone. Four columns: Hours, Getting here, Rope line rules, Colophon. Last line: "Plan drawn by hand in SVG. Works shown are drawn, not photographed."
- At 390 the columns stack and links are 44px tall touch targets.

## 4. Signature interaction — the walking dot
1. On load, JS reads `rope.getTotalLength()` (L). For each plinth `<g data-t="0.xx">` it takes a length `L × t` and calls `rope.getPointAtLength()`. This is only to validate that the numeral sits near the path, and the plinth coordinates are hand-set in markup as a fallback.
2. A scroll listener (passive, throttled by `requestAnimationFrame`) computes progress `p` over the plate column. `p` runs from 0 at plate 01's top to 1 at plate 08's mid. It is piecewise-linear between plate midpoints so the dot lands exactly on each plinth when its plate is centred: `p_i` is the scroll position of plate i, and `t_i` its length ratio.
3. `dot` is set with `const pt = rope.getPointAtLength(L*t); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y)`. The walked path takes `stroke-dasharray = L; stroke-dashoffset = L*(1-t)`.
4. The plinth whose plate is current gets `.is-lit`. The readout line updates text with `textContent`.
5. Plinth numerals are `<a href="#p03">` inside the SVG, so they can be tabbed to and activated. Activating scrolls to the plate with `scrollIntoView({behavior: 'smooth'})`. Keys `J`/`K` and `←`/`→` (when focus is not in an input) step between plates.
6. Mobile: the plan sits in a `<dialog>` opened by `Plan`. A 40px sticky strip under the header shows a straight rope with 8 ticks and the dot driven by the same `t`, plus the current numeral and the title. It is made as an SVG with `viewBox="0 0 390 40"`.
7. Fallbacks:
   - No JS: the plan shows all plinths unlit and the dot parked at 01. Each plinth is a link that jumps to its plate. Plates stack in order.
   - `prefers-reduced-motion`: no smooth scroll and no CSS transitions. The dot jumps straight to each plinth when its plate becomes current. It does not travel between them.
   - Keep `scroll-behavior: smooth` off by default and add it in a `@media (prefers-reduced-motion: no-preference)` block.
   - Optional progressive enhancement: CSS `animation-timeline: scroll()` is not used. JS is needed for `getPointAtLength` anyway, so one code path is simpler and works in all browsers.

## 5. Design tokens
Colour:
- Stone wall `#E9E7E1` (background)
- Plate frame `#DEDBD3`
- Sky tint in plates `#D8DCD6`
- Concrete black `#1B1C1A` (text, rope, footer). Contrast on the wall is about 14:1.
- Secondary text `#4A4C45` (about 7:1)
- Contour grey `#B9B6AC` (decorative only, no text)
- Lichen text/accent `#4F6B22` (about 5.2:1 on `#E9E7E1`; AA for text)
- Lichen fill `#7E9B3F` (dot and ring, non-text, 3:1 against the wall via its black outline)
- Focus ring: 2px `#1B1C1A` with 2px offset `#E9E7E1`.
- Lichen is the only accent, and it means "you have been here" or "you are here" and nothing else.

Type (Google Fonts, both variable):
- `Archivo Narrow` 400–700, https://fonts.google.com/specimen/Archivo+Narrow. Used for numerals, nav and plan labels. Use `font-variant-numeric: tabular-nums`.
- `Fraunces` with the `opsz` axis (9..144), https://fonts.google.com/specimen/Fraunces. Text uses `font-variation-settings: "opsz" 9, "SOFT" 0, "WONK" 0` (low optical size, sturdy and less quirky). Headline uses `"opsz" 48`.
- Display numeral: `clamp(6rem, 22vw, 20rem)`, Archivo Narrow 700, line-height .8, tracking -0.02em.
- Plate numeral: `clamp(2.75rem, 4vw, 4rem)`, 700.
- H1: `clamp(2rem, 3.4vw, 3.5rem)`, Fraunces 400, line-height 1.05, tracking -0.01em.
- Body: `clamp(0.9375rem, 0.9rem + 0.15vw, 1.0625rem)`, Fraunces 400, line-height 1.5, max 58ch.
- Label small: 0.8125rem (13px) Fraunces, line-height 1.4. Never smaller than 13px.
- UI caps: 0.75rem Archivo Narrow 600, uppercase, tracking 0.12em.

Spacing: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 72 / 120 px. Gutter 24px, page margin 24px (16px at 390).
Radii: 0 everywhere, except the dot and the ring (circles). Borders: 1px solid concrete black for rules; no shadows.
Easing: `cubic-bezier(.2,.0,.0,1)` (settle) for the ring and fills at 240ms. The dot is set directly from scroll with no easing, since the scroll is the easing. Shadow fade 600ms `ease-out`.

## 6. Copy deck
- Wordmark: Marrow Street Sculpture Park
- Nav: Plan · Loans 2026–27 · Visit
- Status token: Rope line open until 16:30
- Title sheet kicker: "Winter loan programme · 12 Dec 2026 – 14 Mar 2027"
- H1: "Eight works on loan. One path, walked in order."
- Standfirst: "Marrow Street is eleven acres of former brickworks clay pit. Each winter we hand the plinths to other people's sculpture. Scroll and the dot walks the rope line; the number lights when you arrive."
- Link: "Start at plinth 01 ↓"
- Works (numeral · title · artist · year · material · size · lender):
  1. 01 · *Threshold Weight* · Ines Calloway · 2019 · weathered steel · 310 × 140 × 140 cm · Lent by the artist
  2. 02 · *Eleven Breaths* · Tomasz Hale · 2021 · Portland limestone, 11 blocks · each 60 × 60 × 60 cm · Lent by a private collection
  3. 03 · *Slow Gate* · Adaeze Lindqvist · 2022 · Corten steel ring · 420 cm diameter · Lent by Ferrand Foundation
  4. 04 · *Pond Instrument* · Peter Vass · 2017 · bronze, in water · 190 × 90 × 90 cm · Lent by the artist
  5. 05 · *Hedge Study (Cut)* · Mina Ortolan · 2024 · yew, living · 240 × 400 × 120 cm · Commissioned by Marrow Street
  6. 06 · *Ladder for a Short Winter* · Jun Abeyta · 2020 · cast aluminium · 520 × 60 × 40 cm · Lent by Calder & Moss
  7. 07 · *Mass No. 4* · Corinne Dray · 2018 · poured concrete · 150 × 150 × 150 cm · Lent by the artist
  8. 08 · *Last Bench* · Ewan Strand · 2023 · green oak · 45 × 300 × 70 cm · Lent by a private collection
- Wall text samples:
  - 03: "A ring you can walk through, but not at the speed you arrived at. The steel was left outside for fourteen months before it was moved here, and the rust you see is that wait."
  - 07: "Cast in a single pour on the clay pit's old loading floor. The formwork seams are left on. Touch it; the north face is always cold."
  - 08: "The only work in the park you are expected to use. Sit down. It faces the other seven."
- Label field names: Artist · Year · Material · Size · Plinth · Lent by · On loan until
- Loan list heading: "Coming and going"
  - "Opening · 12 Dec 2026 · Eight works in"
  - "Midwinter swap · 25 Jan 2027 · 06 out, new work in"
  - "Closing · 14 Mar 2027 · All eight out"
- Visit heading: "Rope line rules": "Stay on the gravel. Do not climb 03. Do touch 07. Dogs on leads. Rope line closes at 16:30 in winter."
- Buttons: Plan · Close plan · Next plinth · Previous plinth
- Footer: "Marrow Street Sculpture Park, Marrow Street, Hallam Bridge. Open Wed–Sun, 10:00–16:30. Free entry; plinth guide £3." · "Plan drawn by hand in SVG. Works shown are drawn, not photographed."

## 7. Page structure
1390–1440 wide, then 390.
1. Header, 56px (390: wordmark + Plan, same height)
2. Title sheet and plan, 844px: plan sticky left, "08" numeral + H1 + standfirst right (390: H1 and standfirst first, then the numeral at 40% width; plan hidden in the dialog; sticky 40px rope strip appears under header)
3. Plates 01–08, 8 × ~844px = ~6750px. Plate ≈ 1000 × 780 and label strip ≈ 80px (390: plate full width at 4:3 ≈ 290px tall, label stacked beneath, ~520px per plate; the work is the largest element in each screen)
4. Loan programme, ~420px (390: ~380px, rows wrap)
5. Rope line rules / Visit, ~360px
6. Footer, 360px (390: ~620px stacked)
Total about 9,000px at desktop.

## 8. Watch list
- **Looks like a default map UI or a Mapbox clone:** keep the plan hand-drawn: contours, stipple, scale bar, grid ticks. No pins, no tooltips, no zoom controls.
- **Looks like a blog with a sticky sidebar:** the plate column must be big (about 60% of the viewport) and the sidebar must change. The dot, the walked line and the lit numeral are the point.
- **Lichen used everywhere:** only for "here" and "walked". Links stay concrete black with underline.
- **Faint grey captions:** labels at 13px minimum, `#4A4C45` or darker.
- **JS-positioned labels widening the page (past Critic bug):** every label lives inside the plan SVG with `overflow:hidden`, and the dot is an SVG attribute, never an absolutely positioned div. Set `html, body { overflow-x: clip }` as a belt-and-braces measure and test at 360px.
- **Mobile nav crowding (past Critic bug):** header has the wordmark and a single Plan button only.
- **Layout shift:** plate SVGs have fixed aspect ratio via `viewBox` and `aspect-ratio: 1000 / 780`. Fonts use `font-display: swap` with `size-adjust` fallbacks, or are preloaded.
- **Scroll-jacking:** never hijack the scroll. The dot reads scroll and does not control it.
- **Accessibility:** the plan has `role="img"` plus a text list of the plinths, as `<nav aria-label="Plinths">` using real links. Do not announce the readout on every scroll (`aria-live="off"`); set `aria-current="true"` on the current plinth link. Include a skip link, visible focus on all plinth numerals, and Escape to close the dialog.
- **Sculptures looking like clip-art:** use flat tints (3 values per plate), long shadows and a visible ground line. Keep the same sky and light direction across all eight so they read as a set, like a catalogue photographed on one day.
- **Fake imagery:** state in the footer that the works are drawn. There are no photos and no external images.
