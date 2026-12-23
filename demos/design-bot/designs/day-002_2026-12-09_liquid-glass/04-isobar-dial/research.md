# Isobar Dial — Isobar Weather (research.md)

## 1. Concept
Isobar Weather is a hyper-local forecast app for sailors and hill walkers. The page pins a phone on the left, with a live-drawn pressure map on its screen and one glass selector (Hour / Day / Week) under it. The right column scrolls through forecast chapters. Each chapter sets the selector to a range, and the map rewinds or fast-forwards its isobars to match. The glass is a working optic: a capsule lens that slides between three options, and the labels inside it are a magnified, sodium-orange copy of the options beneath. Visitors will remember sliding the lens from Hour to Week and watching the isobars tighten, drift and relax, with the lens bending the labels as it passes.

Differentiation from today's other designs: Lane Lines also has a springing glass pill over tabs, so this one differs on purpose.
- It is dark graphite, not tile white.
- The lens is **draggable and has three detents** like a physical dial. It also carries a **rotary tick scale** around the map.
- It is **bound to scroll** and **drives a canvas data visualisation**, which the pill does not.
- The refracted layer is a **duplicate inverted label row clipped to the lens**, so no real text is distorted.
- No caustics, no loupe, no giant lettering.

## 2. References
- **Aave, "Building glass for the web"** https://aave.com/design/building-glass-for-the-web (read). Take: toggle-group indicator as a lens over its own content. The displacement map is a small generated PNG, with four-fold symmetry (compute one quadrant and mirror). The map regenerates only when the lens *shape* changes, not when it moves. The specular pass is limited to a lens-sized region. Safari needs a fresh filter ID per update. Keep the filtered DOM small. Do differently: filter only a *decorative duplicate* of the labels. Real labels stay as unfiltered buttons. Size is fixed per breakpoint (three lens sizes), so the map is built once.
- **dev.to, "Liquid glass on the web: 6 ways"** https://dev.to/devyatov/liquid-glass-on-the-web-6-ways-to-build-it-with-css-and-svg-3m07. Take: the plain `backdrop-filter: blur()` fallback tier, and the displacement-on-content approach. Do differently: choose the content-displacement approach only and skip the `backdrop-filter: url()` approach, which is Chromium-only.
- **Frontend Masters / master.dev, "Liquid glass on the web"** https://blog.master.dev/liquid-glass-on-the-web/ (redirected from the earlier URL; I could not fetch the body, so treat support notes as the Scout's: SVG `backdrop-filter` is Chromium-only and Safari caches filter output by ID). Take: ship progressive enhancement, gate with `@supports`.
- **Isobar cartography** (idea, not a site): Met Office-style synoptic charts. Closed contour lines every 4 hPa, with H and L labels in mono. Take: the 4 hPa interval, thin 1px contours, one thicker line every 20 hPa. Do differently: draw them in sodium orange on graphite, with no fills or gradient washes.
- **Marching squares** (technique, public algorithm, e.g. https://en.wikipedia.org/wiki/Marching_squares). Take: contour extraction on a coarse grid (48×64) in a canvas, so there are no libraries and no WebGL. Works in every browser.
- **Spring easing via linear()** https://developer.mozilla.org/en-US/docs/Web/CSS/easing-function/linear. Take: a CSS `linear()` spring with overshoot (Chrome 113, Safari 17.2, Firefox 112). Fallback: `cubic-bezier(.34,1.45,.5,1)`. A JS spring (below) drives the drag.

## 3. Component plan

**Overall layout (≥ 960px):** `display:grid; grid-template-columns: minmax(380px, 5fr) 7fr`. The left stage is `position: sticky; top: 0; height: 100svh`. The right column scrolls.

**Hero** (first chapter, same grid). Left: the stage with the phone (CSS-drawn rounded rect, 300×620, radius 44, 2px border #3A3F47, inner bezel #0E1013). Screen = `<canvas>` isobar map plus HTML overlays. Right: H1 "The pressure is about to change. Know which hour." with a deck, a mono data strip (live-feeling sample: `1009 hPa ↓ 3.2 / 3h · Gust 31 kn · Cloud base 420 m`) and one button "Open the chart". No second button. A single text link "How we model it" sits under it.

**Navigation.** Slim top bar, 56px, solid graphite with a 1px bottom border. It holds the wordmark "Isobar" (a mono glyph of three nested arcs in inline SVG) and three text links, Forecast, Models, Get the app. On ≤ 720px, only the wordmark and one "Get the app" button are visible. Links move to a single `<details>` menu button on the right, so nothing is crowded. Wordmark left, a "Menu" button right, and the CTA lives in the menu and in the sticky stage. The past Critic bug was a tight three-item mobile nav, so this has two items.

**Stage (pinned).**
- Phone with canvas map. Under the map inside the phone sits the **Dial**: a `role="radiogroup"` of three `<button role="radio">` labelled Hour, Day, Week.
- Around the phone, a rotary tick scale is drawn as inline SVG (72 ticks, one long every 6). A small orange index pip rotates 0° / 40° / 80° with the selection. It is decorative and `aria-hidden`.
- Above the map inside the phone: place name "Skye · Sligachan 57.28°N" and a live range caption ("Next 6 h · every 10 min").

**The glass Dial (signature, see §4).** Track 264×56, radius 28, fill #1A1D21, 1px #353A42. Three slots of 88px each.

**Chapters (right column, each ~100svh min, text on solid #14161A, max 56ch).**
1. **01 Hour: "Gusts have a timetable."** Body text, plus a mono table of 6 rows (time, wind kn, gust, pressure, tide state). Setting: Hour.
2. **02 Day: "Read the squeeze."** Explains that tight isobars mean wind. Includes a small inline SVG diagram: two contour spacings with the wind arrow length. Setting: Day.
3. **03 Week: "Plan the window."** A 7-column strip of mono day cells, each with a bar of pressure range and a go/wait label. Not cards: a ruled table with 1px rules. Setting: Week.
4. **04 How it is built.** Three plain facts in a definition list (grid 3 columns, ruled by 1px lines): "1 km grid", "Updated every 10 min", "Offline charts". No icons.
5. **05 Stations.** A ruled list of 6 named invented stations with live-style numbers.
6. **06 Get the app.** One big line, one button.

Scroll binding: an IntersectionObserver (`rootMargin: -45% 0 -45% 0`) on chapters 01–03 sets the dial. Choosing the dial scrolls to the matching chapter (`scrollIntoView({behavior:'smooth'})`, or an instant jump with reduced motion). In the stage, the user can override anytime. Scroll sets dial only if the user hasn't touched it in the last 4 s.

**Footer.** Solid #0E1013, 4-column ruled grid (Product, Charts, Company, Legal), a mono line "Not for navigation. Always carry a chart and a radio." and a large cropped "ISOBAR" word in outlined Schibsted (`-webkit-text-stroke: 1px #353A42`, transparent fill, plain colour fallback). No glass there.

**Pressure map (canvas).** See §4.

## 4. Signature interaction: the glass dial driving the pressure map

**Structure (HTML):**
```
<div class="dial" role="radiogroup" aria-label="Forecast range" data-i="0">
  <div class="dial__row">  <!-- real, visible, unfiltered labels -->
    <button role="radio" aria-checked="true" data-range="hour">Hour</button> … Day … Week
  </div>
  <div class="lens" aria-hidden="true">      <!-- moves with translateX -->
    <div class="lens__inner">                <!-- filter: url(#iso-refract) -->
      <div class="lens__copy">  <!-- duplicate row, orange text on #0E1013, counter-translated so it stays aligned -->
        <span>Hour</span><span>Day</span><span>Week</span>
      </div>
    </div>
    <i class="lens__rim"></i>  <!-- specular rim + chromatic fringe, pure CSS -->
  </div>
</div>
```
The only text that is distorted is the `aria-hidden` duplicate. The real buttons stay selectable and keep real focus rings. The lens's own copy is a "magnified highlighted copy" (scale 1.08, weight 600, colour #FF8A1F on #0E1013, 7.9:1).

**Steps:**
1. On load, generate the displacement map once. Create a 264/3=88×56 canvas. For each pixel in a rounded rectangle (radius 28) compute the distance to the edge. Inside a bevel band of 10 px, set R/G to 128 ± (normal·strength). Outside the bevel and outside the shape, R=G=128 (neutral). Compute one quadrant and mirror it. Export it as a data URL and set it as `<feImage href>` in `<filter id="iso-refract-1">`. The filter is: `feImage → feDisplacementMap (scale 14, xChannelSelector R, yChannelSelector G)` on SourceGraphic. Add a second pass with R shifted by +1px and B by −1px, via `feOffset` and `feBlend`, for a faint chromatic fringe (opacity 0.35). Add `filterUnits="userSpaceOnUse"` and a filter region equal to the lens box.
2. The lens is positioned with `transform: translate3d(x,0,0)`, and the copy inside gets `translate3d(-x,0,0)` so the copy is always aligned with the real row beneath. Only a transform changes during motion. The map is not rebuilt, so battery cost stays low. On Safari, if the lens *size* changes (breakpoint), regenerate and use a new ID (`iso-refract-2`, …).
3. Pointer: `pointerdown` on the lens captures the pointer. `pointermove` sets x directly (clamped 0–176) with a rubber-band beyond. `pointerup` snaps to the nearest detent using velocity (`target = round((x + v*0.12)/88)`). Tap on a label also snaps. Keyboard: Arrow keys move the radio selection (roving tabindex), Home/End jump.
4. Spring: JS integrator. `k=260, c=22, m=1`, stepped in rAF with a fixed 1/120 s substep. Overshoot is ~6%. At rest it stops rAF. The lens also stretches: `scaleX(1 + min(|v|/4000, .12))` and `scaleY(1 - …/2)` while moving.
5. On change, set `data-i` and write `--range` (0,1,2). The map ticks and caption update:
   - **Hour:** field time-step 10 min, contours every 2 hPa, drift speed 1×, the animation loops 6 h in 12 s.
   - **Day:** 1 h steps, every 4 hPa, 1×, loops 24 h in 12 s.
   - **Week:** 6 h steps, every 4 hPa, wider field scale, loops 7 d in 12 s.
   The change cross-fades: the contour level offset and time scale ease over 600 ms (lerp in rAF), so isobars slide and tighten rather than jump.
6. **Map drawing:** a seeded pressure field `P(x,y,t) = 1013 + Σ gaussians` (4 highs/lows moving along fixed paths, seeded PRNG so every visit is the same). Evaluate on a 48×64 grid, run marching squares per level, draw 1px polylines in #FF8A1F at 0.85 alpha (every fifth in 1.6px, with an H/L glyph in Spline Sans Mono 11px at each extremum). Wind arrows: a 6×8 lattice, with each arrow's length proportional to gradient magnitude. Fill is flat #0E1013, with a faint 1px coastline path (inline SVG, hand-drawn invented coast) in #4A5563. No gradients. Canvas size is capped at DPR 2. Pause with IntersectionObserver when offscreen, and `visibilitychange`.
7. A readout under the map updates with the animation clock: `1009 hPa ↓ 3.2 / 3h`.

**Fallbacks:**
- No `feDisplacementMap` on HTML (or `CSS.supports('filter','url(#x)')` false): the filter isn't applied. The lens is a flat orange-on-black copy with the rim only. It looks the same minus the bend.
- `prefers-reduced-motion`: no spring, no stretch, no autoplay of the map. The lens snaps with a 120 ms ease and the map renders a single frame per range, with the time scrubber (a native range input beneath, visible) as the only motion.
- `prefers-reduced-transparency` or `forced-colors`: remove the fringe and rim glow, solid 2px outline on the lens.
- Touch: `touch-action: pan-y` on the dial so the page can still scroll vertically, and horizontal drags go to the lens.
- Canvas failure or JS off: the right column has the full forecast as HTML, so the page works. The map is replaced by a static inline SVG isobar illustration (pre-rendered, same colours).

## 5. Design tokens

**Colour (no gradients anywhere, flat fills only)**
| Token | Hex | Role |
|---|---|---|
| --graphite-950 | #0E1013 | Page base, phone screen, lens interior |
| --graphite-900 | #14161A | Chapter surface |
| --graphite-800 | #1A1D21 | Dial track, table row alt |
| --graphite-600 | #353A42 | Borders, rules |
| --storm-400 | #7C8EA3 | Secondary text, coastline (4.9:1 on #14161A) |
| --storm-200 | #C3CEDB | Body text (11:1) |
| --storm-50 | #EEF2F6 | Headings |
| --sodium-500 | #FF8A1F | Accent, isobars, active labels (7.9:1 on #0E1013) |
| --sodium-300 | #FFB566 | Hover and link underline |
| --sodium-700 | #B85A00 | Pressed state, pip shadow, not for text |
| --alert | #E8503A | Gale warnings only |

**Type**
- Display and UI: **Schibsted Grotesk**, Google Fonts, variable 400–900. Mono and data: **Spline Sans Mono**, Google Fonts, 400/500/600. Load with `display=swap`, with `size-adjust` fallback to system-ui / ui-monospace.
- H1: `clamp(2.75rem, 1.6rem + 4.6vw, 5.5rem)`, 800, line-height 0.96, tracking -0.03em.
- H2 (chapter): `clamp(2rem, 1.4rem + 2.4vw, 3.5rem)`, 700, lh 1.02, tracking -0.02em.
- H3: `clamp(1.25rem, 1.1rem + .6vw, 1.625rem)`, 600.
- Body: `clamp(1rem, .95rem + .2vw, 1.125rem)`, 400, lh 1.6, max 56ch, colour storm-200.
- Data / labels: Spline Sans Mono `clamp(.75rem, .72rem + .12vw, .875rem)`, 500, tracking 0.04em, uppercase for labels.
- Chapter numerals: Spline Sans Mono 500, `clamp(3rem, 2rem + 4vw, 6rem)`, outlined (`-webkit-text-stroke: 1px #353A42`, fallback fill #353A42).

**Spacing (4px base):** 4, 8, 12, 16, 24, 32, 48, 72, 112, 160. Section padding `clamp(72px, 10vw, 160px)`. Gutter 24 / 40.
**Radii:** 4 (table), 12 (buttons), 28 (dial), 44 (phone). **Borders:** 1px #353A42; focus ring 2px #FFB566 with 2px offset.
**Easing:** `--spring: linear(0, .17 4%, .55 10%, .98 17%, 1.06 22%, 1.05 27%, .99 36%, 1 52%, 1)` fallback `cubic-bezier(.34,1.45,.5,1)`; `--out: cubic-bezier(.2,.8,.2,1)`. Durations: 120 (taps), 240 (hover), 600 (map range blend), 900 (chapter reveal, translateY 16px + opacity).

## 6. Copy deck
- **Wordmark:** Isobar
- **Nav:** Forecast · Models · Stations · Get the app. Mobile: Menu.
- **H1:** The pressure is about to change. Know which hour.
- **Deck:** Isobar Weather forecasts on a 1 km grid, built for the places phones usually lose signal: a headland, a col, the far side of a loch. Charts are stored on the phone and sync when you're back in range.
- **Hero button:** Open the chart. **Link:** How we model it
- **Phone caption:** Sligachan · 57.28°N · Next 6 h, every 10 min
- **Dial labels:** Hour · Day · Week. aria-label: "Forecast range"
- **Ch.1 Hour, "Gusts have a timetable."** Wind isn't a number, it's a rhythm. In the hour view, you see gusts to the ten minutes, with the pressure falling beneath them. Leave the mooring at 14:20, not 14:50. The row labelled 15:10 is the one to beat.
- **Ch.2 Day, "Read the squeeze."** Where isobars crowd, air accelerates. Where they spread, it sleeps. The day view lets you watch a front arrive as lines tightening over the ridge, so you know whether the cloud will lift or the wind will. Every 4 hPa is one line. Every 20 is bold.
- **Ch.3 Week, "Plan the window."** Seven days, one question: when is the high holding? The week view widens the grid and marks the days where pressure stays above 1018 and gusts stay below 20 knots. Those are your days.
- **Ch.4 How it's built:** "1 km grid. Land and sea are modelled separately, so a sea breeze doesn't get averaged into a summit." / "Every 10 minutes. New radar and station data are blended in as it lands." / "Offline first. Charts for your route are stored on the phone. No signal, same map."
- **Ch.5 Stations (title: "Stations that answer back"):** invented rows: Sligachan Burn 1009 hPa · 12 kn / Loch Hourn Narrows 1011 · 18 kn / Cairn Gorm Col 998 · 31 kn / Hebrides Sound 1007 · 22 kn / Solent East 1015 · 9 kn / Ben Macdui Plateau 996 · 36 kn
- **Final:** "Carry the chart. Leave the guesswork." Button: Get the app. Small: Free for one route. £3.99 a month for all of them.
- **Footer mono line:** Not for navigation. Always carry a chart, and a radio. © 2026 Isobar Weather Ltd. Made in Inverness.

## 7. Page structure
**1440 wide**
1. Nav 56px.
2. Hero + stage: 100svh (≈ 844). Stage pinned from here through chapter 3 and onward.
3. Ch.1 Hour: ~900.
4. Ch.2 Day: ~900.
5. Ch.3 Week: ~900.
6. Ch.4 How built: ~640 (stage still pinned).
7. Ch.5 Stations: ~560.
8. Ch.6 CTA: ~520. Stage un-pins (the sticky ends with its container, so the grid wraps the chapters 1–5; ch.6 and footer are full width).
9. Footer: ~420.
Total ≈ 5,700px.

**390 wide**
- Grid becomes one column. The stage is NOT pinned full-height: it is `position: sticky; top: 56px` as a compact bar, with the phone's map reduced to a 390×220 strip (canvas full width, no phone frame, no rotary scale) and the dial under it, 264px wide, centred. The sticky bar height is ≈ 340px, which leaves room for reading. If viewport height < 700, the stage is not sticky and the dial sits in-flow at each chapter start (an inline repeated dial would cause duplicate IDs, so instead the map and dial simply sit at the top and a "Back to dial" button appears after chapter 1).
- Everything uses `min-width:0`, `overflow-x: clip` on body, and canvas `width:100%`. No JS-positioned absolute labels: H/L labels are drawn **inside the canvas**, never as DOM nodes, to avoid pushing page width (a past Critic bug).
- Tables become 2-column definition rows. The week strip scrolls inside its own `overflow-x:auto` wrapper with a scroll-snap and a visible edge cue, not the page.
- Chapter numerals shrink to 3rem. Footer in 2 columns.

## 8. Watch list
- **Looks like Lane Lines (glass pill on tabs).** Keep the lens a three-detent dial with drag and a rotary scale. It drives the canvas, it sits in a phone and the palette is dark. Avoid adding a pill under nav or page tabs.
- **Frosted card.** The phone is solid. The lens has no backdrop blur on anything but the 56px track. No glass panels anywhere else. Chapters are on solid ruled surfaces, with no cards, and never cards inside cards.
- **Orange-on-dark turning neon or gradient.** Flat #FF8A1F only. No glow beyond a 1px rim. No gradient washes in the map, background or footer.
- **Phone mockup cliché.** Draw the phone as a thin outline with a map and no app UI chrome, no notch art, no floating mock cards. The dial and map are the interface.
- **Blurred or unreadable text.** Only the aria-hidden duplicate is filtered. Real labels are underneath with selectable text. Body is #C3CEDB on #14161A (11:1).
- **Safari freeze.** Make a new filter ID whenever the map is regenerated. Keep the filter region small (≤ 264×56). Don't animate filter attributes.
- **Battery.** Canvas runs only while visible and capped to 30 fps for Hour and 20 fps for Day/Week. Contours are on a coarse grid. Stop rAF when idle.
- **Mobile layout break.** Follow the 390 notes. No DOM labels positioned by JS. Mobile nav has two items.
- **Generic three-card features.** The "How it's built" block is a ruled three-column definition list with no icons or boxes. Week is a ruled strip.
- **Scroll and dial fighting.** Scroll only updates the dial if the user hasn't touched it for 4 s, and a dial tap scrolls to a chapter. Announce changes via `aria-live="polite"` on the caption.
- **Reduced motion and no-JS.** Included in §4. Test: JS off shows full static content and an SVG map.
