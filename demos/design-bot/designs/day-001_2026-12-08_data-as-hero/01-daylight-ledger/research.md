# Daylight Ledger — research for design 01 of day 001

**Client (invented):** Commonwatt Energy Co-op, Wyrrall Valley. The valley is invented and sits in the southern hemisphere, so 8 December is midsummer.
**Theme:** Readings, Not Dashboards
**Instrument:** five horizon-chart bands, one per source, each spanning 00:00–24:00 across the full width. One sticky hairline time cursor runs over them. Vertical scroll is the clock.

---

## 1. Concept

Commonwatt's site is today's power ledger for the valley. Five full-bleed horizon bands (sun, ridge wind, river, orchard prunings, regional grid) each cover the full 24 hours. They are stacked down the page in the order they matter through the day, so scrolling down the page is the same as moving forward through the day. A single hairline cursor slides left to right as you scroll, and a sticky headline rewrites itself as a plain sentence about that minute, for example "13:40 — the sun carried 61% of the valley.", with the meter ID, unit and timestamp set in mono beneath it.

**What a visitor remembers:** the page's scroll length is the day. Every hour of scrolling is 22% of the screen, and the sentence at the top keeps telling you, minute by minute, who was keeping the lights on.

---

## 2. References

| # | Source | What to take | What to do differently |
|---|---|---|---|
| 1 | Heer, Kong & Agrawala, *Sizing the Horizon* (CHI 2009). https://idl.uw.edu/papers/horizon · PDF: https://hci.stanford.edu/courses/cs448b/w09/Heer-Horizon.pdf | Horizon-chart construction: slice an area chart into equal value bands, overlay them, and make the darker tones mean higher values. Accuracy drops beyond **3 bands**, so cap at 3. Negative values are mirrored and given a second colour. | The paper uses red/blue diverging tones. We use **one shared MW scale for all five sources** (1 band = 2.5 MW), so bands can be compared honestly. Negative grid values (export) are drawn as **hatched graphite, mirrored**, not red. The band scale is printed on every band in mono. |
| 2 | Kate Morley, *National Grid: Live*. https://grid.iamkate.com (source: https://github.com/KateMorley/grid) | Plain-language grouping by source, units on everything (GW, g/kWh, £/MWh), a "past day" framing, and data sources credited at the foot of the page. | That site is a set of sections and charts across four time ranges. We cut it to **one day and one instrument**, and turn the summary figures into a single rewritten sentence. No stat rows. |
| 3 | Setform Surf Forecasts (Awwwards nominee, Nov 2026). https://www.awwwards.com/sites/setform-surf-forecasts | The idea that provenance ("show your sources") can be a feature, and that one animated canvas instrument can lead the UI. | Setform puts provenance in a separate feature. Ours is **inline on every reading**: the meter ID, the averaging window and the timestamp sit in mono next to each number, and there is no separate panel. |
| 4 | Gladeye, *Where Opportunity Takes Root*. https://www.gladeye.com/work/where-opportunity-takes-root | Motion as the storytelling tool, with findings disclosed progressively as you move. | Our motion is never decorative. Only one thing moves when you scroll, which is time: the cursor, the sentence and the reading tags. |
| 5 | Webflow, *Web design trends 2026*. https://webflow.com/blog/web-design-trends-2026 | Instrument-style scroll progress, steps that advance with scroll, and full colour systems instead of one accent. | The scroll indicator *is* the data's x-axis. The five inks are categorical and always mean the same source; none of them is used as a brand accent. |
| 6 | EIA, duck curve explainers. https://www.eia.gov/todayinenergy/detail.php?id=56880 · https://www.eia.gov/todayinenergy/detail.php?id=61103 | The shape of a solar day: midday surplus, then a steep evening ramp. Storage "shortens the duck's neck". | Shown as the grid band's import/export mirror, not as a duck metaphor. The 2028 battery-shed line in the copy closes the story. |
| 7 | web.dev, *New to the web platform in October 2026*. https://web.dev/blog/web-platform-10-2026 · InfoQ on Firefox 159: https://infoq.com/news/2026/12/firefox-159-scroll-animations | `animation-timeline: scroll()/view()` is Baseline Newly available (Chrome/Edge 115, Safari 26, Firefox 159). | Use it **only for secondary effects**: band draw-in and the "how to read a band" fold diagram. The core cursor/sentence mapping is JS, because the sentence is text and the mapping is piecewise. Early Firefox builds had `animation-range` quirks, so test it. |
| 8 | CSS-Tricks / CodePen `@property` integer counter technique. https://css-tricks.com/?p=322391 | We know the technique: a registered integer property tweened into `counter()`. | **We reject it on purpose.** Numbers never count up or tween. They jump to the true value, in tabular figures. A count-up implies values that never happened. |
| 9 | Codrops, *Efecto: ASCII and dithering in WebGL*. https://tympanus.net/codrops/2026/01/04/efecto-building-real-time-ascii-and-dithering-effects-with-webgl-shaders | The texture is a mood ("monochrome feels like old print"). | Rejected as costume for this design. The only texture we use is **1px hatching**, and it has a meaning: forecast, or export. |
| 10 | Fonts: Archivo (Omnibus-Type, Google Fonts, `wdth` 62–125) and Martian Mono (Evil Martians, Google Fonts, `wdth` 75–112.5, `wght` 100–800). https://fonts.google.com/specimen/Archivo · https://fonts.google.com/specimen/Martian+Mono · https://evilmartians.com/products/martian-mono | A real Expanded grotesk from one variable file, plus a mono that has its own width axis so tags can be condensed. | Geist Mono was considered but not used. Vercel notes that the Google Fonts build lacks full `font-feature-settings` support (https://vercel.com/font). |

---

## 3. Component plan

### 3.0 Data model (build this first; everything reads from it)

- Time base: valley time, **UTC+11**. One value per minute, `Float32Array(1440)` per series. Units are MW to 2 dp.
- Series: `sun`, `wind`, `river`, `prunings`, `demand`. Derived: `grid = demand − (sun + wind + river + prunings)`. Positive means import; negative means export.
- **Share of supply** = `source ÷ (sun + wind + river + prunings + max(grid, 0))`. Print this method in the footer.
- Generate the curves by monotone-cubic interpolation through the hourly checkpoints below. Then add **seeded** value noise (mulberry32, seed `20261208`). Use a 3-minute correlation length and these amplitudes: sun ±3%, wind ±6%, river ±0.5%, prunings ±1.5%, demand ±2%. Sun is 0 outside sunrise 05:48 to sunset 20:31.
- Sun cloud event: multiply by a smooth dip to 0.55 between 11:04 and 11:38 (cosine window). This is the "cloud bank" in the copy.
- Prunings: 0 before 16:40, ramps to 1.10 over 20 minutes, holds, banks down from 21:40, and is 0 at 22:30.

Hourly checkpoints (MW):

| hh | sun | wind | river | prunings | demand |
|---|---|---|---|---|---|
| 00 | 0 | 2.60 | 1.48 | 0 | 3.40 |
| 01 | 0 | 2.90 | 1.48 | 0 | 3.10 |
| 02 | 0 | 3.20 | 1.47 | 0 | 2.90 |
| 03 | 0 | 3.40 | 1.47 | 0 | 2.90 |
| 04 | 0 | 3.10 | 1.46 | 0 | 3.00 |
| 05 | 0 | 2.70 | 1.46 | 0 | 3.40 |
| 06 | 0.35 | 2.20 | 1.45 | 0 | 4.10 |
| 07 | 1.40 | 1.80 | 1.45 | 0 | 4.70 |
| 08 | 2.70 | 1.50 | 1.44 | 0 | 4.90 |
| 09 | 3.90 | 1.20 | 1.44 | 0 | 4.60 |
| 10 | 4.80 | 1.00 | 1.43 | 0 | 4.40 |
| 11 | 5.20* | 0.90 | 1.43 | 0 | 4.30 |
| 12 | 5.60 | 1.10 | 1.42 | 0 | 4.50 |
| 13 | 5.70 | 1.50 | 1.42 | 0 | 4.60 |
| 14 | 5.10 | 2.00 | 1.41 | 0 | 4.70 |
| 15 | 4.20 | 2.30 | 1.41 | 0 | 4.80 |
| 16 | 3.10 | 2.40 | 1.40 | 0 | 5.00 |
| 17 | 1.90 | 2.10 | 1.40 | 1.05 | 5.50 |
| 18 | 0.90 | 1.70 | 1.40 | 1.10 | 6.00 |
| 19 | 0.30 | 1.40 | 1.40 | 1.10 | 6.10 |
| 20 | 0.05 | 1.30 | 1.41 | 1.10 | 5.80 |
| 21 | 0 | 1.50 | 1.42 | 1.05 | 5.20 |
| 22 | 0 | 1.90 | 1.44 | 0.60 | 4.50 |
| 23 | 0 | 2.30 | 1.46 | 0 | 3.90 |
| 24 | 0 | 2.50 | 1.48 | 0 | 3.50 |

\*11:00 is the value before the cloud dip is applied. Sanity check: at 13:40, sun ≈ 5.3, wind ≈ 1.85, river 1.41, demand ≈ 4.67. That gives export ≈ 3.9 MW and a sun share ≈ 61–62%. Tune the noise seed or the 13:00/14:00 checkpoints until 13:40 reads **61%**, because the no-JS headline uses that number.

**"Now"**: take the visitor's clock, convert it to UTC+11 and take the minute of the day. Minutes up to now are *metered*; later minutes are *forecast*. Support `?at=HH:MM` to freeze "now" for demos and screenshots. Every 10 s, re-evaluate the current minute's values with a second-level noise term, seeded by `minute*6 + floor(sec/10)`, so the live pill ticks deterministically.

Meter IDs for provenance tags: `SOL-A` (Hollins Flat array), `SOL-R` (612 rooftops, pooled), `WND-01/02/03`, `HYD-01`, `BIO-01`, `GRD-PW` (substation interval meter), `FCST-0500` (day-ahead model).

### 3.1 Navigation (sticky, 56px desktop / 48px mobile)
- Layout: a single row on paper with a 1px hairline bottom border (`--rule`). Left: the wordmark **COMMONWATT** in Archivo wdth 125, wght 700, 15px, tracking 0.06em, with a mono line after it: `ENERGY CO-OP · WYRRALL VALLEY`. Centre-right: links. Far right: the **live pill**.
- Live pill: a 6px square in `--ink` (no dot glow), then `LIVE 16:05:20 · DEMAND 5.01 MW · GRD-PW`. Martian Mono 11px, tabular. The seconds tick every second, and the values update every 10 s. Clicking it scrolls to the current minute in the ledger.
- Hover on links: a 1px underline that draws from the left (`background-size` transition, 160ms). No colour change.
- Mobile: the links collapse behind a text button `Menu`, which opens a full-width sheet of ruled lines (no rounded drawer). The live pill shortens to `LIVE 16:05 · 5.01 MW`.

### 3.2 Hero, "The reading" (100vh)
- Layout: 12-column grid, left-aligned. Do not centre it.
  - Rows 1–2: the **reading headline** spans columns 1–11. It is the live sentence for *now*, with the leading source as the subject. The source phrase is set in that source's text-ink with a 2px underline in its full ink (`text-decoration-thickness: 2px; text-underline-offset: 0.12em`).
  - Under it, the provenance line in mono: `8 DEC 2026 · 16:05 UTC+11 · 1-MIN AVG · METERS SOL-A, SOL-R · SHARE OF SUPPLY`.
  - Columns 1–5, lower: an intro paragraph (copy deck). Columns 8–12: a **five-ink key**, a ruled list of five lines. Each line has a 24×8px swatch in the full ink, the source name, the nameplate in mono and the current MW in mono.
  - At the bottom, full-bleed: the **mini-ledger**. Five horizon strips of 18px each, stacked with 2px gaps (98px in total). They show the whole day at a glance, with a dashed graphite NOW line and hatched forecast to its right. Under it sits an hour ruler (00 03 06 … 24) in mono 10px.
  - Bottom-left: one action in mono, `START AT 00:00 ↓`. It is a link to `#ledger`, not a pill button.
- Build: the mini-ledger is one `<svg>` with `viewBox="0 0 1440 98" preserveAspectRatio="none"`, using the same path generator as the big bands (§4). Strokes use `vector-effect: non-scaling-stroke`.
- Load sequence (900ms total, non-blocking): a mono line in the hero's bottom-right reads `Reading 7,200 meter rows… done`. 1,440 minutes × 5 sources is a true count. At the same time, the mini-ledger strips reveal left to right up to NOW (`clip-path: inset(0 100% 0 0)` → `inset(0 calc(100% - var(--now-x)) 0 0)`, 900ms `--ease-out`). Then the forecast hatch fades in at opacity 0→1 over 200ms. With reduced motion, show everything immediately.

### 3.3 "How to read a band" interlude (70vh)
- Layout: columns 1–4 hold the copy. Columns 6–12 hold a 3-step SVG diagram of one sun curve.
  - Step 1: a plain area chart from 0 to 7.5 MW.
  - Step 2: dashed lines cut it at 2.5 and 5 MW.
  - Step 3: the upper slices drop down onto the baseline and overlap, darker tones in front. That is a horizon band.
- Interaction: the fold is driven by `animation-timeline: view()` on the diagram (`animation-range: entry 20% cover 55%`). The three slice groups `translateY` down by the band height while the tints settle.
- Fallback: `@supports not (animation-timeline: view())` shows the three steps side by side as small multiples with captions 1/2/3. That is also the mobile layout.

### 3.4 The ledger (five chapters, ≈ 567vh total)
The whole ledger is one `<section id="ledger">` holding five `<article class="chapter">`. Each chapter covers a time range, and its height is proportional to that range: **1 hour = 22vh**, minimum 80vh.

| Order | Chapter | Time range | Height | Featured band |
|---|---|---|---|---|
| 01 | Wind, "Night shift on Coaldraw Ridge" | 00:00–05:30 | 121vh | wind (slate) |
| 02 | River, "The river doesn't know what time it is" | 05:30–08:30 | 80vh (min) | river (moss) |
| 03 | Sun, "Noon belongs to Hollins Flat" | 08:30–16:30 | 176vh | sun (ochre) |
| 04 | Prunings, "At twenty to five, we light the boiler" | 16:30–19:00 | 80vh (min) | prunings (clay) |
| 05 | Grid, "What we still buy, and what we sell" | 19:00–24:00 | 110vh | grid (graphite, mirrored) |

Each chapter, top to bottom:
1. **Band label row** in mono 11px. Left: `03 / SUN`. Right: `SOL-A + SOL-R · 1-MIN AVG · 1 BAND = 2.5 MW · NAMEPLATE 7.4 MW`.
2. **The band**: full-bleed SVG, 128px tall desktop / 80px mobile, x = 0 → 100vw = 00:00 → 24:00. There is a 1px `--rule` baseline. The NOW line is a dashed `--ink` line (2 3); right of it is forecast hatch.
3. **One fixed annotation** on the band: a 1px leader line from a data point to a mono label, e.g. `13:12 · 4.12 MW EXPORT, DAY'S HIGH`. The annotation's value is computed from the data, never hard-coded.
4. **Chapter copy**: the h2 plus 1–2 short paragraphs. Copy blocks avoid the cursor. In chapters whose range is before 12:00 they sit in columns 7–12, and in chapters after 12:00 they sit in columns 1–6. The sun chapter has two blocks: the first at its top in columns 7–12, the second ~110vh down in columns 1–6, because by then the cursor has crossed noon.

Grid band specifics: the band is split at a mid baseline. **Import** is drawn above the baseline in graphite tints, using the 3-layer horizon. **Export** is mirrored below it as graphite 1px diagonal hatch, with three hatch densities for the three layers (spacing 6px / 4px / 2.5px). Label: `GRD-PW · ABOVE = BOUGHT · BELOW = SOLD`.

### 3.5 Sticky instrument chrome (visible only while inside `#ledger`)
- **Reading bar** (sticky under the nav): the compact version of the hero sentence at `--fs-reading-compact`, plus one mono line with all five values at that minute:
  `SUN 5.31 · WIND 1.84 · RIVER 1.41 · PRUNINGS 0.00 · GRID −3.88 MW (SOLD) · 13:40 UTC+11 · METERED`
  It appears when the hero headline leaves the viewport (IntersectionObserver): a 240ms `translateY(-8px)`→0 plus an opacity fade. Background is `--paper`, with a 1px rule below.
- **Hour ruler** sits under the reading bar: full-bleed, 28px, mono 10px, hour ticks every 1h and labels every 3h. Sunrise `↑05:48` and sunset `↓20:31` are marked in `--sun-text`.
- **Time cursor**: one `position: fixed` 1px vertical line in `--ink`. It runs from the ruler's bottom to the viewport's bottom and is moved with `transform: translateX(var(--cx))`. At its top, on the ruler, is a flag: a mono 11px label in a small `--ink` box with `--paper` text reading `13:40`. Where the cursor crosses a visible band, a **reading tag** shows `5.31 MW · SOL-A+R · 13:40`, offset 8px right of the line. The tag flips to the left side when x > 72% of the width.
- **Reading line**: the minute is read at the viewport's vertical middle. Mark that with a 12px horizontal tick on the left margin and a vertical mono label `READING LINE`, so the mechanism is visible.
- **Minimap scrubber** (sticky bottom, 44px): a copy of the mini-ledger at 5px per strip, plus a native `<input type="range" min="0" max="1439" step="5">` styled as a 1px track with a 2×16px `--ink` thumb. It is two-way: scrolling moves the thumb, and dragging or using the keys scrolls the page.

### 3.6 "The day, settled" (≈ 120vh)
- After the last chapter, the five full-size bands **close up**: they are stacked with 4px gaps (no copy between them) so the whole day is visible in one screen. The cursor parks at 24:00 and the reading bar switches to the day summary: "Today the valley made 132 MWh and used 108." (computed from the data; label it *forecast-inclusive* if now < 24:00).
- Three computed annotations sit on the stacked bands, with leader lines: the cloud notch (~11:20), `PRUNINGS LIT 16:40`, and the peak import time.
- Below that is the **ledger table**, a real `<table>` and not cards. Columns: Source · Made (MWh) · Share of supply · Peak (MW @ time) · Meter. The figures are Martian Mono, right-aligned and tabular. Rows are separated by 1px `--rule` lines. The totals row has a **3px double rule** above it, as in an accounts book. The source name in each row carries a 10×10 swatch in its ink.
- A `<details>` element, "Read the whole day as a table (24 rows × 5 sources)", holds an hourly table. It is the accessible alternative and the no-JS fallback.

### 3.7 "What we own" asset register (≈ 100vh)
- A ruled list of six assets, one per line, in a 12-col grid. Columns: name (Archivo wdth 112, 600, 1.5rem) | what it is (body) | nameplate (mono) | commissioned (mono) | an 80×12px inline SVG strip of that asset's day in its ink (the horizon at 1/3 scale, no axes).
- Hover (fine pointer): the row background shifts to `--paper-deep`, and that asset's band in the minimap darkens to its full ink. No lift, no shadow.

### 3.8 Membership (≈ 80vh)
- Layout: the h2 spans columns 1–8. The tariff fact sits in columns 1–5 as a sentence with mono figures, not a stat tile. The CTA block sits in columns 8–12.
- CTA: one solid button, `--ink` background with `--paper` text, 0 radius, 52px tall, label `Buy a share — $250`. On hover the background becomes `--sun` and the text stays `--ink`. That is the only place an ink is used as a fill outside the data, and it is on purpose: the sun is what you are buying into. A secondary text link sits under it.

### 3.9 Footer (≈ 420px)
- At the top, a **24-hour signature strip**: the five mini-ledger strips at 4px each, full-bleed. This is the only graphic in the footer.
- Three columns: **Method** (how the readings are made), **Sources & meters** (a list of IDs), and **Co-op** (address, registration, AGM date). All in body/mono at small sizes.
- Bottom line in mono: `PAGE RENDERED 8 DEC 2026 16:05:20 UTC+11 · DATA SEED 20261208 · NO COOKIES`.

---

## 4. Signature interaction: scroll scrubs the day

**Mechanism, step by step**

1. **Build data** on `DOMContentLoaded` (§3.0). Precompute per-minute shares and the leading source.
2. **Draw bands.** For each series, compute three layer paths with a shared band size `B = 2.5 MW`. Layer *k* (k = 0, 1, 2) has height `clamp(v − k·B, 0, B) / B × bandHeight`, drawn up from the baseline. Sample every 2 minutes (720 points) and build `M…L…Z` paths in a `viewBox` of `0 0 1440 128`. Draw layer 0 (34% tint), then layer 1 (66%), then layer 2 (100% ink) on top. Clip the metered part to `x ≤ nowX` and draw the forecast part again with `mask="url(#hatch)"` for `x > nowX`. Grid: the positive part goes above the mid-baseline with the same layering; the negative part is mirrored below with hatch patterns.
3. **Measure chapters** on load and on `ResizeObserver`: for each chapter store `{top, height, start, end, source}` (the top is document-relative). Store `ledgerTop` and `ledgerBottom`.
4. **On scroll** (passive listener, coalesced to one `requestAnimationFrame`):
   `y = scrollY + innerHeight × 0.5` (the reading line).
   - `y < ledgerTop` → **live mode**: cursor at NOW, sentence = leading source at now, present tense.
   - inside chapter *c* → **scrub mode**: `minute = c.start + (y − c.top) / c.height × (c.end − c.start)`, rounded to an integer.
   - `y > ledgerBottom` → **settled mode**: cursor at 1440, sentence = day summary.
5. **Write the frame** (no layout reads):
   - `root.style.setProperty('--cx', minute/1440 * innerWidth + 'px')`. The cursor uses `transform: translateX(var(--cx))`.
   - Set the cursor flag text `HH:MM`.
   - Sentence: subject = **the chapter's source** (not the leading source; this keeps the subject stable within a chapter and lets the copy and the sentence agree). Tense depends on the minute: before now → past ("carried"), within ±1 min of now → present ("is carrying"), after now → forecast ("should carry", plus `FORECAST · FCST-0500` in the mono line). Grid chapter variants are in the copy deck.
   - Percentages are integers and MW values have 2 dp, all `tabular-nums`. **Never tween numbers.**
   - Reading tags: only for bands whose rect intersects the viewport. Use an IntersectionObserver to maintain a `visibleBands` set, so the scroll handler does not call `getBoundingClientRect`.
   - Minimap thumb `value = minute`.
6. **Subject swap**: when the chapter changes, the source phrase does a vertical roll. It sits in an `overflow: clip` inline-block; the old phrase goes to `translateY(-100%)` and the new one comes in from `100%`, over 240ms `--ease-out`. Its colour changes to the new source's text-ink at the same moment. Digits never roll.
7. **Live → scrub hand-off**: when the mode changes from live to scrub, the cursor glides from NOW to the mapped minute with `transition: transform 700ms var(--ease-inout)`. The transition is removed once it has run, so scrubbing stays 1:1 with no lag.
8. **Pointer** (`@media (pointer: fine)`): on `pointermove` over a band, show a ghost cursor (a 1px dotted `--ink-2` line) and a tag for *that band only* at the pointer's minute. The sentence does not change, because scroll owns the sentence. **Click** a band → `scrollTo` the y-position that maps to that minute (`behavior: 'smooth'`, or `'instant'` under reduced motion).
9. **Keyboard and assistive tech**: the minimap's `<input type=range>` (`aria-label="Time of day"`, `aria-valuetext="13:40, sun 5.31 megawatts"`). Arrow keys step 5 min, PageUp/Down step 60 min, Home/End go to 00:00 and 24:00. Each `input` event scrolls to the mapped y. The headline has `aria-live="off"`; a visually hidden `aria-live="polite"` region announces the full sentence only on chapter change or after 600ms of scroll idle.
10. **Live tick**: every 10 s, recompute the current minute. If the minute has advanced, extend the metered clip by one minute (`--now-x`), move the NOW lines, and if in live mode, update the sentence.

**Fallbacks**
- **No JS**: the HTML ships with the 13:40 sentence ("13:40 — the sun is carrying 61% of the valley.") and its provenance line. The cursor and minimap are `hidden`. Chapter copy and the hourly `<details>` table still render. A `<noscript>` line in mono reads: `THE LIVE BANDS NEED JAVASCRIPT. THE SAME READINGS ARE IN THE TABLE BELOW.`
- **No `animation-timeline`**: band draw-in shows the final state, and the fold diagram becomes three static steps. The core interaction does not depend on it.
- **Reduced motion**: no roll, no glide, no draw-in, and the loader text appears without animation. The cursor still tracks scroll, because it is direct manipulation rather than animation. Live values still update.
- **Small or short viewports** (< 600px tall): drop the second mono line from the reading bar, keeping only the sentence and time.

---

## 5. Design tokens

### Colour
| Token | Hex | Role |
|---|---|---|
| `--paper` | `#F6F3EA` | Page ground ("daylight paper white") |
| `--paper-deep` | `#EDE8DA` | Row hover, the reading bar's under-rule zone |
| `--ink` | `#1B1C1A` | Text, cursor, rules of emphasis, primary button |
| `--ink-2` | `#5D5B53` | Secondary text, mono provenance |
| `--rule` | `#D9D4C5` | Hairlines, band baselines, table rules |
| `--sun` | `#D4920F` | Ochre, sun ink (fill only) |
| `--sun-text` | `#9A6600` | Sun ink for any text/underline on paper (≥3:1 large, ≈4.6:1 small) |
| `--wind` | `#4E6A80` | Slate, wind (OK as text) |
| `--river` | `#5E7A2E` | Moss, hydro (fill) |
| `--river-text` | `#4A6322` | Moss for small text |
| `--prunings` | `#B5532F` | Clay, biomass (OK as text) |
| `--grid` | `#2F3133` | Graphite, grid import/export |

Horizon tints (use `color-mix(in oklab, var(--x) 34%|66%, var(--paper))`; sRGB fallbacks below):

| Source | 34% layer | 66% layer | 100% layer |
|---|---|---|---|
| Sun | `#EAD2A0` | `#DFB35A` | `#D4920F` |
| Wind | `#BDC4C6` | `#8799A4` | `#4E6A80` |
| River | `#C2CAAA` | `#92A36E` | `#5E7A2E` |
| Prunings | `#E0BDAA` | `#CB896F` | `#B5532F` |
| Grid | `#B2B1AC` | `#737371` | `#2F3133` |

Rules: the inks appear **only** in data (bands, swatches, the subject phrase) and in the single membership hover. No gradients anywhere. Hatch patterns are SVG `<pattern>` elements: 1px lines at 45°. Forecast hatch uses the layer tint with 3px spacing. Export hatch uses `--grid` with 6/4/2.5px spacing.

### Type
- **Display:** Archivo variable (Google Fonts). `https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap`. Headlines use `font-variation-settings: "wdth" 125`.
- **Mono:** Martian Mono variable (Google Fonts). `https://fonts.googleapis.com/css2?family=Martian+Mono:wdth,wght@75..112.5,100..800&display=swap`. Tags use `wdth` 87.5 (condensed enough to fit on the cursor); the table uses 100.
- **Figures:** `font-variant-numeric: tabular-nums` everywhere numbers change. **Verify Archivo's `tnum`**: in DevTools, compare the width of "1111" with "0000" at the headline size. If they differ, wrap the headline digits (`<span class="fig">`) in Martian Mono `wdth` 112.5, `wght` 500. That is a deliberate fallback that still reads as "numbers are readings".
- Fallback stacks: `Archivo, "Helvetica Neue", Arial, sans-serif` / `"Martian Mono", ui-monospace, "SF Mono", Menlo, monospace`.

| Role | Family / axes | Size | Line-height | Tracking |
|---|---|---|---|---|
| Reading (hero) | Archivo wdth 125, wght 600 | `clamp(2.5rem, 1.2rem + 5.4vw, 6.75rem)` | 0.98 | -0.02em |
| Reading (sticky bar) | Archivo wdth 125, wght 600 | `clamp(1.25rem, 0.85rem + 1.8vw, 2.5rem)` | 1.05 | -0.01em |
| H2 chapter | Archivo wdth 125, wght 600 | `clamp(1.75rem, 1rem + 2.6vw, 3.5rem)` | 1.0 | -0.015em |
| H3 / asset name | Archivo wdth 112, wght 600 | `clamp(1.125rem, 1rem + 0.6vw, 1.5rem)` | 1.15 | 0 |
| Body | Archivo wdth 100, wght 400 | `clamp(1rem, 0.95rem + 0.25vw, 1.1875rem)` | 1.55 | 0; max 36ch |
| Mono tag / provenance | Martian Mono wdth 87.5, wght 500, UPPERCASE | `clamp(0.6875rem, 0.65rem + 0.15vw, 0.8125rem)` | 1.3 | 0.02em |
| Mono table figure | Martian Mono wdth 100, wght 400 | `0.9375rem` | 1.4 | 0 |
| Ruler labels | Martian Mono wdth 87.5, wght 400 | `0.625rem` | 1 | 0.04em |

### Spacing (4-based)
`--s-1: 4px; --s-2: 8px; --s-3: 12px; --s-4: 16px; --s-5: 24px; --s-6: 32px; --s-7: 48px; --s-8: 64px; --s-9: 96px; --s-10: 128px; --s-11: 192px`.
Grid: 12 columns, gutter 24px (16px mobile), page margin `clamp(16px, 4vw, 56px)`. Bands, rulers, the cursor and the minimap are **full-bleed** (0 margin), so x maps to the whole viewport width. Labels stay inside the page margin.

### Radii and borders
- Radius **0** everywhere, including buttons, the cursor flag and focus rings.
- Hairline: `1px solid var(--rule)`. Emphasis rule: `1px solid var(--ink)`. Totals: `3px double var(--ink)`.
- Focus: `outline: 2px solid var(--ink); outline-offset: 3px`.

### Motion
| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Reveals, subject roll, draw-in |
| `--ease-inout` | `cubic-bezier(0.65, 0, 0.35, 1)` | Live→scrub cursor glide |
| `--t-hover` | 160ms | Underlines, row hover |
| `--t-roll` | 240ms | Subject phrase swap, reading bar reveal |
| `--t-glide` | 700ms | Cursor hand-off only |
| `--t-draw` | 900ms | Loader band reveal |
| Scrub | 0ms | The cursor follows scroll 1:1. No lerp, no smoothing library (no Lenis), no scroll-jacking. |

---

## 6. Copy deck

**Nav:** `Ledger` · `Sources` · `Membership` · `Method` · live pill `LIVE 16:05:20 · DEMAND 5.01 MW · GRD-PW`
Wordmark: **COMMONWATT** / `ENERGY CO-OP · WYRRALL VALLEY`

**Hero reading (no-JS default):**
> 13:40 — the sun is carrying 61% of the valley.

Provenance: `8 DEC 2026 · 13:40 UTC+11 · 1-MIN AVG · METERS SOL-A, SOL-R · SHARE OF SUPPLY`

Hero intro:
> Commonwatt is 2,140 households and 61 orchards that own their own power. This page is today's ledger: every megawatt the valley made or bought, minute by minute, counted by the meters that measured it. Scroll down to move through the day.

Hero action: `START AT 00:00 ↓`
Loader line: `Reading 7,200 meter rows… done`

Five-ink key (hero):
- Sun — Hollins Flat + 612 roofs — `7.4 MW`
- Ridge wind — Coaldraw Ridge, 3 turbines — `6.9 MW`
- River — Pell's Weir — `1.6 MW`
- Prunings — packhouse boiler — `1.2 MW`
- Grid — Pell's Weir substation — `8 MVA link`

**Sentence templates** (`{t}` = HH:MM, `{p}` = integer %, `{mw}` = 2 dp):
- Sun: "{t} — the sun {carried / is carrying / should carry} {p}% of the valley."
- Wind: "{t} — the ridge wind {…} {p}% of the valley."
- River: "{t} — the river {…} {p}% of the valley."
- Prunings: "{t} — orchard prunings {…} {p}% of the valley." Before 16:40: "{t} — the boiler is cold. Prunings: 0%."
- Grid, importing: "{t} — we {bought / are buying / should buy} {p}% from the regional grid."
- Grid, exporting: "{t} — the valley {sent / is sending / should send} {mw} MW back over the hill."
- Settled: "Today the valley made {X} MWh and used {Y}."
- Mono line suffixes: `METERED` / `LIVE` / `FORECAST · FCST-0500`.

**How to read a band**
H2: **One band, folded three times**
> Each coloured strip is a day of output, left to right, midnight to midnight. A tall area chart would take a screen per source, so we cut it into 2.5 MW slices and lay them on top of each other. The darker the colour, the higher the output. Every band uses the same scale, so a dark stripe means the same megawatts wherever you see it.
Diagram captions: `1 · THE DAY AS AN AREA` · `2 · CUT AT 2.5 AND 5 MW` · `3 · FOLDED: DARKER = MORE`

**Chapter 01, Wind** · `01 / RIDGE WIND` · `WND-01–03 · SCADA 1-MIN · 1 BAND = 2.5 MW · NAMEPLATE 6.9 MW`
H2: **Night shift on Coaldraw Ridge**
> Three turbines, 2.3 MW each, on the ridge the drovers used to avoid. After midnight the wind comes down the valley, and the ridge does most of the work while everyone sleeps. Whatever the valley doesn't use goes over the hill to the regional grid, and we're paid for every unit.
Annotation: `{time} · {mw} MW · NIGHT'S HIGH`

**Chapter 02, River** · `02 / RIVER` · `HYD-01 · 1-MIN AVG · FLOW AT GAUGE PW-2 · NAMEPLATE 1.6 MW`
H2: **The river doesn't know what time it is**
> Pell's Weir has turned water into work since 1896: first a flour mill, now us. In December it makes about 1.4 MW at noon and at 3 a.m. alike. That is why its band is nearly a flat line: dull to look at, and the most dependable thing we own.
Annotation: `FLOW 6.1 M³/S · STEADY ±0.5%`

**Chapter 03, Sun** · `03 / SUN` · `SOL-A + SOL-R · 1-MIN AVG · 1 BAND = 2.5 MW · NAMEPLATE 7.4 MW`
H2: **Noon belongs to Hollins Flat**
> 11,200 panels on a paddock that floods once every forty years, plus 612 members' roofs counted on one pooled meter. By ten o'clock the valley makes more than it uses.
Second block:
> The notch just after eleven is a single cloud bank. It took 34 minutes to cross the array. At {peak export time} we were sending {mw} MW over the hill, enough to run the next valley's main street with power to spare.
Annotation: `{time} · {mw} MW EXPORT · DAY'S HIGH`

**Chapter 04, Prunings** · `04 / PRUNINGS` · `BIO-01 · CHP ELECTRICAL OUTPUT · NAMEPLATE 1.2 MW`
H2: **At twenty to five, we light the boiler**
> The packhouse burns what the orchards cut back in winter: prunings, split bins, pip waste. It runs only for the evening rise, when the sun is going and the kettles are coming on. Tonight that is about 1.1 MW, from roughly 3.8 tonnes of wood.
Annotation: `16:40 · LIT`

**Chapter 05, Grid** · `05 / REGIONAL GRID` · `GRD-PW · INTERVAL METER · ABOVE = BOUGHT · BELOW = SOLD`
H2: **What we still buy, and what we sell**
> Between six and nine in the evening the valley wants more than it makes, so we buy the difference through the substation at Pell's Weir. Everything below the line is power we sold back at midday. By 2028 we want a battery shed big enough to keep the afternoon for the evening, and this band should get thinner every year.
Annotation: `{time} · {mw} MW BOUGHT · EVENING PEAK`

**The day, settled**
H2: **The day, settled**
Table caption: `8 DEC 2026 · 00:00–24:00 UTC+11 · MWH = MEGAWATT-HOURS · FORECAST AFTER {now}`
Columns: `Source` · `Made (MWh)` · `Share of supply` · `Peak (MW @ time)` · `Meter`
Totals row: `Made locally` · `Used by the valley` · `Net to the regional grid`
Details summary: `Read the whole day as a table (24 rows × 5 sources)`

**What we own**
H2: **Six things the valley owns outright**
- **Hollins Flat array**: 11,200 panels on a flood paddock. `4.5 MW · 2023`
- **Members' roofs**: 612 roofs, one pooled meter. `2.9 MW · since 2016`
- **Coaldraw Ridge turbines**: three machines, one ridge. `3 × 2.3 MW · 2021`
- **Pell's Weir**: run-of-river on the old mill race. `1.6 MW · 1896, refitted 2019`
- **Packhouse boiler**: orchard prunings into heat and power. `1.2 MWe · 2024`
- **Pell's Weir substation link**: our line to everyone else. `11 kV · 8 MVA`

**Membership**
H2: **Own a piece of the ridge**
> One share costs $250 and carries one vote, however many shares you hold. Members pay **24.6 c/kWh**, a price set at the annual meeting rather than by a market. The share register is open: 2,140 households, 61 businesses, 3 schools.
Button: `Buy a share — $250`
Secondary link: `Read the 2025–26 accounts (PDF, 2.1 MB)`
Meeting line (mono): `NEXT MEMBERS' MEETING · THU 18 FEB 2027 · 19:00 · MILL HALL, PELL'S WEIR`

**Footer**
Method:
> Readings are one-minute averages from our own meters. Grid exchange comes from the interval meter at Pell's Weir substation. Forecasts come from our day-ahead model, run at 05:00 each morning. Share of supply = source output ÷ (all local generation + grid import). All times are valley time, UTC+11.
Sources & meters: `SOL-A · SOL-R · WND-01 · WND-02 · WND-03 · HYD-01 · BIO-01 · GRD-PW · FCST-0500`
Co-op: `Commonwatt Energy Co-operative Ltd · Mill Hall, Pell's Weir Road, Wyrrall Valley · hello@commonwatt.coop`
Bottom line: `PAGE RENDERED 8 DEC 2026 16:05:20 UTC+11 · DATA SEED 20261208 · NO COOKIES`

---

## 7. Page structure

| # | Section | ≈ Height @1440×900 | At 390×844 |
|---|---|---|---|
| 0 | Nav (sticky) | 56px | 48px. Links behind `Menu`; live pill shortened. |
| 1 | Hero: reading, intro, five-ink key, mini-ledger | 100vh (900px) | Headline runs 3–4 lines at 2.5rem. The key moves under the intro as a stacked ruled list. Mini-ledger strips are 14px each (78px total). Ruler labels show 00 06 12 18 24 only. |
| 2 | How to read a band | 70vh (630px) | Shown as three static small-multiple steps stacked vertically (no fold animation). ≈ 900px. |
| 3 | Ledger: 5 chapters (sticky reading bar, ruler, cursor, minimap) | ≈ 567vh (≈ 5,100px) | Same vh mapping (1h = 22vh). Bands 80px tall. Copy is full-width under each band; the left/right avoidance is dropped. Reading bar: sentence at 1.25rem (max 3 lines) plus the time only, without the five-value line. Reading tags only for the featured band. Minimap strips 4px each. Total sticky chrome ≈ 48 + 104 + 24 = 176px. |
| 4 | The day, settled: closed-up bands, annotations, ledger table, details | ≈ 120vh (1,100px) | Stacked bands 48px each. The table drops the Meter column into a second line per row (`display: grid` rows, still a semantic `<table>`). |
| 5 | What we own: asset register | ≈ 900px | Each row becomes name / description / mono specs / strip, stacked, with a 1px rule between rows. |
| 6 | Membership | ≈ 700px | Single column; button full width. |
| 7 | Footer with signature strip | ≈ 420px | Columns stack; the signature strip stays full-bleed. |
| | **Total** | **≈ 9,800px** | ≈ 10,500px |

The sticky chrome (reading bar, ruler, cursor, minimap) exists **only** between the top of `#ledger` and the end of section 4's closed-up bands. Use `position: sticky` inside a wrapper spanning sections 3–4, so it releases naturally.

---

## 8. Watch list

1. **It turns into a dashboard.** Risk: someone adds a row of "Today: 132 MWh / 61% renewable / 2,140 members" tiles. Fix: no stat tiles anywhere. Every aggregate is either a sentence (reading bar, settled line) or a row in a ruled table. The hero has one sentence, not KPIs.
2. **Count-ups and tweened digits.** Fix: numbers jump to their true values; `tabular-nums` on every changing figure; no `@property` counters.
3. **Rainbow soup.** Five strong inks can look like a children's chart. Fix: inks appear only in the data, the swatches and the single subject phrase. Everything else is ink on paper. Horizon tints come from `color-mix` against paper, never from opacity over other content, and never from gradients.
4. **Gradient-fill area charts and glow.** Fix: flat stepped tints only, 1px hairlines, and hatch for uncertainty and export. No `filter: drop-shadow` and no blur.
5. **Icon clichés.** A sun icon, a wind-turbine glyph or a leaf. Fix: no icons at all. Sources are named in words and identified by ink and meter ID.
6. **"Eco" beige.** The paper drifts to oatmeal, the type goes soft and rounded, and it reads as a farm shop. Fix: keep `#F6F3EA` (cool enough), use the Expanded grotesk at 600 with tight tracking, use 0 radius, and use mono for anything numeric. It should look like a meter book, not a lifestyle brand.
7. **Wide type everywhere.** Fix: `wdth 125` only for the reading sentence, the h2s and the wordmark. Body text runs at `wdth 100` and asset names at `112`.
8. **Scroll-jacking.** Fix: native scroll, no smoothing library, no pinning that changes scroll speed. Chapter height carries the time mapping, so the page never steals the wheel.
9. **A horizon chart nobody can read.** Fix: the "How to read a band" fold comes before 00:00, every band prints `1 BAND = 2.5 MW`, and every band carries at least one annotation with a leader line and real values.
10. **Fake liveness.** Random jitter on every frame looks like a screensaver. Fix: seeded noise, a 10 s cadence, past/present/forecast tense in the sentence, hatched forecast to the right of NOW, and `?at=` for reproducible screenshots.
11. **Sticky chrome eats the screen.** Fix: the reading bar stays at or under 2 lines desktop and 3 lines mobile, the five-value mono line is dropped on short viewports, and the chrome releases after "The day, settled".
12. **The centred hero.** Fix: the headline is left-aligned across 11 columns, the key is offset to the right, and the only call to action is a mono link. There is no button pair.
