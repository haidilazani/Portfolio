# Pane by Pane: Clerestory Facade Engineering

## 1. Concept
A drafting-table website. The page is a sheet of off-white paper on a visible millimetre grid, with cyanotype-blue linework and one safety-yellow marker. A single grey glass pane, a real rectangle with a thickness, sits on the sheet. You drag it across the drawings. Under the pane the linework bends according to the glass spec you chose (Clear, Low-iron, Laminated), and a mono readout gives the spec, the thickness and the pane's position in millimetres.
**Remember:** the drawing visibly kinks under the glass, and a yellow dimension line reads out the pane's size and position as you drag.

The glass has one job: it shows how a spec distorts an image. All text (headings, body, dimensions, title block) is HTML on solid paper and is never filtered. Only the linework SVG layers are bent.

## 2. References
- Aave, "Building glass for the web" https://aave.com/design/building-glass-for-the-web. I read it. Take these ideas: apply `feDisplacementMap` to the live content, so nothing under the glass is a screenshot. Generate the map from the lens shape, compute one quadrant and mirror it, and regenerate it only when the pane's size changes, never when it moves. Add a faint chromatic fringe. In Safari, give the filter a new ID on every map change, because Safari caches by ID, and keep the filtered region small. Do differently: Aave puts glass on UI controls. Here it is a drawing tool with a spec readout, and its variants differ physically.
- Frontend Masters / master.dev, "Liquid glass on the web" https://blog.master.dev/liquid-glass-on-the-web/. The scout noted that `backdrop-filter: url(#f)` works in Chromium only. Take the warning. Do not use it. Instead, put a clone of the linework inside the pane and filter the clone (a plain `filter: url()` on a DOM element works in Chrome, Safari and Firefox). The fallback is a plain tinted pane with an offset ghost line and no bend.
- dev.to, "Liquid glass on the web: 6 ways" https://dev.to/devyatov/liquid-glass-on-the-web-6-ways-to-build-it-with-css-and-svg-3m07. Take the comparison of approaches, and use the "filter on a clone" route for portability.
- Drafting conventions (title block, sheet numbers, revision table, dimension lines with ticks). These come from general architectural drawing practice. I did not copy a site. Do differently: make them live. Sheet numbers are anchors, the revision table is the nav, and dimensions come from the real pane.
- Earlier designs today (Loupe Sheet: round loupe that magnifies; Lane Lines: sliding pill; Hot Bubble; Isobar Dial). Differ: this pane is rectangular, opaque-grey and spec-driven, it bends rather than magnifies, and nothing is round.

## 3. Component plan

**Global layer.** A fixed-size page `background` made of two stacked CSS `repeating-linear-gradient` grids: 1px lines at 8px (millimetre, cyanotype at 10% alpha) and 1px at 40px (centimetre, 22% alpha). Use paper `#F4F1E8`. It does not scroll with an image, so it costs nothing. A thin sheet border frame (2px ink) with corner registration marks, drawn in CSS.

**Navigation.** A top strip styled as a drawing index: `CLERESTORY` wordmark (Bricolage 700) on the left. On desktop, a mono row `S-01 Practice · S-02 Specs · S-03 Sheets · S-04 Contact`. On mobile (390), only the wordmark and a `Index` button, which opens a full-width list below it (not an overlay). Close on Escape and on link tap. Each link is at least 44px tall. This addresses the past mobile-nav tightness: only two items on mobile and `min-width:0` on the wordmark.

**Hero (Sheet 00, about 100vh).** Left 7 columns: the H1 over the grid on solid paper. Right 5 columns (stacked above on mobile): "the Plate", a ~520×420 drawing of a curtain-wall mullion section and a facade elevation, as inline SVG, 1.5px ink-blue strokes. The glass pane (240×180 desktop, 150×120 mobile) rests on the drawing at load. It is not hidden, and a yellow hand-drawn-style arrow with the label `DRAG THE PANE` hangs beside it. Below the drawing sits the spec switch (a three-segment radio group, solid, not glass) and the readout.

**The drawing and pane technique.** See section 4.

**Sheet 01: Practice (about 700px).** Two columns: a 3-sentence statement, and a ruled table "Scope of services" with four rows (Façade design review, Glass specification, Thermal stress and breakage analysis, Site mock-up testing). The table rows have a yellow marker highlight on hover (`background-size` transition on a yellow linear gradient). A big numeral `01` in outline text (`-webkit-text-stroke`) is decorative.

**Sheet 02: Specs (about 900px).** Three "spec cards" laid out as one ruled table, not cards: Clear, Low-iron, Laminated. Columns: Composition, Light transmission, Visible edge colour, Typical use, Weight kg/m². Selecting a row also selects the spec on the pane, so this table is a second control for the same state. Each row carries a small 120×60 swatch drawing of a glass edge section (inline SVG: stacked rectangles, hatching for the PVB interlayer).

**Sheet 03 to 06: Case studies (numbered drawing sheets), about 640px each.** Four sheets, each with a title block at the bottom-right (project, sheet no., scale, glass spec, checked by). The drawing is an inline SVG made of one plan, section or elevation per project, drawn with paths (about 30 to 60 lines each, generated by a small JS function from parameters so file size stays small). The pane can be dragged over any of them (see below). The hover and focus state of a sheet raises a yellow revision cloud (an SVG path with scalloped arcs) around its key detail.
1. Sheet 03: Harbour Tower, 62 storeys, 4,100 unitised panels (wind-load and thermal-stress review).
2. Sheet 04: Mitchell Gallery roof, 11 m laminated rooflight spans.
3. Sheet 05: Quay Street Library, low-iron glass fins.
4. Sheet 06: Ferrous Museum atrium, a post-breakage retrofit.

**Sheet 07: Method (about 500px).** A horizontal revision table (Rev A to D) in a four-step list: Survey, Model, Mock-up, Sign-off. At 390 it becomes a vertical list.

**Contact and footer (title block).** The footer is a full drawing title block: a ruled grid of cells (Firm, Drawing title, Scale 1:1, Sheet 07 of 07, Date, Drawn, Checked, Email, Phone, City). One cell holds the CTA. A marker-yellow `Request a review` button. Bottom row: `© 2026 Clerestory Facade Engineering Ltd. Not for construction.` At 390, cells stack in two columns.

## 4. Signature interaction: the dragged pane

**Structure.**
- Each drawing is two layers: `.ink` (the SVG linework, inline) and, inside the pane, a clone `.ink--clone` with the same SVG markup, positioned with `transform: translate(-paneX, -paneY)` against the pane so it lines up exactly with the real linework beneath.
- The pane is a single absolutely-positioned `div.pane` (`overflow:hidden; border-radius:2px`) in a fixed sheet container, `touch-action:none` while dragging only on the pane itself (so the page scrolls on touch everywhere else).
- Text is never inside `.ink` or the clone. Labels are HTML in a separate layer above the pane z-index, so the glass never filters a word. Dimension numerals that are SVG text are `aria-hidden` duplicates outside the filtered group.

**Steps.**
1. On load, JS clones the active sheet's `.ink` into the pane, and builds an inline `<filter id="bend-N">` with `feImage` (the displacement map as a data-URL PNG made on a small canvas) → `feDisplacementMap` (scale from spec) → `feColorMatrix` (grey-green tint) → optional `feOffset`+`feBlend` (laminated ghost).
2. The map is a rounded-rectangle bevel map: the edge band (about 18px) pushes pixels inward, with a flat neutral centre, so the lines kink only near the edge. Compute one quadrant and mirror it. Regenerate only on pane resize or spec change.
3. Dragging uses Pointer Events (`pointerdown` → `setPointerCapture` → `pointermove` sets `transform: translate3d`, which does not rebuild the filter). A `requestAnimationFrame` loop updates the clone offset and the readout. Clamp the pane to the sheet. Arrow keys move by 8px (Shift 40px), and the pane is a `role="application"` with `tabindex=0` and an `aria-label`, so it works by keyboard.
4. The pane can travel between sheets. When its centre is over a different sheet's rect, re-parent it and swap the clone. Do this with `IntersectionObserver` + a hit test on drag end only, to avoid per-frame work.
5. Specs (set via the radio group or the spec table) change three things:
   - **Clear** (soda-lime, 6 mm): displacement scale 10, tint `#9AA7A3` at 18%, faint green edge (`#7FA393`).
   - **Low-iron** (extra-clear, 8 mm): scale 7, almost no tint (`#C9D3D0` at 8%), a white edge, and the cleanest bend.
   - **Laminated** (6+6 with 1.52 mm PVB): scale 13, plus a second ghost copy offset by 2 to 3px at 35% opacity (the interlayer double image), tint at 24%.
   Switch IDs when the spec changes (`bend-clear-3`, `bend-clear-4`) so Safari does not serve the cache.
6. The readout, a mono strip under the plate: `PANE 240 × 180 mm · X 312 · Y 088 · SPEC LAMINATED 6+6 / 1.52 PVB · REFRACTION n 1.52`. The numbers update with `textContent` only on rAF. A yellow dimension line with end ticks is drawn as an SVG overlay above and to the left of the pane and follows it.
7. The fringe: two box-shadows (an inset 1px white highlight at the top and left, an inset 1px `#5E7C8C` at the bottom and right) plus a 1px cyan/red offset on the clone via `drop-shadow` if the browser allows. It is optional.

**Fallbacks.**
- No `filter: url()` support, or `prefers-reduced-transparency: reduce`: skip the displacement. The pane stays a flat translucent grey rectangle (`rgba(150,165,162,.35)`) with the ghost offset line so the spec still reads. The readout still works.
- `prefers-reduced-motion`: no inertia, and no animation of the pane back to its home position. Dragging itself is user-driven, so it stays.
- Safari size cap: the filtered clone is only the pane's own box (at most 280×220), so it stays under the limit.
- No JS: the pane is a static grey rectangle in the plate, and the sheet and table content are plain HTML.
- Battery: only one filter is live. The filter runs only while the pane exists on the active sheet. Detach the clone from the other sheets (`display:none`).

## 5. Design tokens

**Palette**
- Paper `#F4F1E8` (surface)
- Paper-shade `#E9E5D6` (table zebra)
- Ink (cyanotype) `#12356B` (headings, linework, 11.5:1 on paper)
- Ink-soft `#3C5F94` (secondary lines, grid at alpha). Text use only at 18px and above (5.0:1).
- Grid `#12356B` at 10% and 22% alpha
- Marker yellow `#FFD400` (highlights, button fill, dimension line; text on it is `#12356B`, 8:1)
- Glass grey `#8E9FA0` (pane tint), glass edge `#CFE0DC`
- Alert red for revision clouds `#C8362B`, used once.

**Type**
- Headings: Bricolage Grotesque (Google Fonts, variable, axes opsz and wdth 75 to 100). H1 `clamp(2.6rem, 1.2rem + 6vw, 6.4rem)`, weight 700, tracking -0.03em, wdth 85. H2 `clamp(1.8rem, 1.2rem + 2.4vw, 3.2rem)`, 600.
- Body: Bricolage Grotesque 400 at `clamp(1rem, .95rem + .25vw, 1.15rem)`, leading 1.55. (One family for text keeps type on solid ground. Mono is for data only.)
- Mono: IBM Plex Mono (Google Fonts) 400 and 500, `clamp(.72rem, .7rem + .15vw, .85rem)`, uppercase, tracking .06em for dimensions, labels and readout.
- Numerals for sheets: Bricolage 800 at `clamp(5rem, 3rem + 12vw, 12rem)`, `-webkit-text-stroke: 1.5px ink; color: transparent`.

**Spacing:** an 8px base (matches the millimetre grid): 8, 16, 24, 40, 64, 96, 144. Section padding `clamp(48px, 8vw, 128px)` vertical.
**Radii:** 0 everywhere; the pane has 2px. Buttons are square.
**Borders:** 1px ink for tables, 2px ink for sheet frames, dashed 1px for construction lines.
**Easing/duration:** `--ease-out: cubic-bezier(.22,.8,.2,1)`, hover 180ms, spec change cross-fade of the tint 240ms, menu 260ms. No spring on the pane itself, so it tracks the pointer 1:1.

## 6. Copy deck
- **Wordmark:** Clerestory
- **Nav:** Practice · Specs · Sheets · Contact; mobile: Index
- **H1:** Every pane is a decision. We draw it before you build it.
- **Hero sub:** Clerestory Facade Engineering checks, specifies and tests structural glass for towers and museums. Drag the pane over the drawing to see what a spec does to the view.
- **Pane hint:** Drag the pane.
- **Spec switch:** Clear 6 mm · Low-iron 8 mm · Laminated 6+6
- **Readout labels:** PANE · X · Y · SPEC · n
- **Primary button:** Request a review. **Secondary link:** See the sheets
- **S-01 title:** What we do on a glass job. Body: "We are eleven engineers in a loft above a glazier's yard. We check the thermal stress before a pane is cut, and we specify what goes in the opening. We stand next to the mock-up while it is hit, soaked and pushed." Services: Façade design review / Glass specification and sourcing / Thermal stress and breakage analysis / Mock-up and site testing.
- **S-02 title:** Three glasses, three kinds of bend. Intro: "Specs differ in what you see through them and what they do when they fail. Choose a row and the pane follows." Rows:
  - Clear: Annealed or toughened soda-lime, 6 mm. Transmission 88%. Green edge. Typical use: vision panels.
  - Low-iron: Extra-clear, 8 mm. Transmission 91%. Almost no edge colour. Typical use: galleries, fins.
  - Laminated: 6+6 with 1.52 mm PVB. Transmission 84%. Holds together when broken. Typical use: rooflights, overhead.
- **S-03 to S-06 sheet titles and captions:**
  - Harbour Tower, 62 storeys. "4,100 unitised panels. We re-ran the thermal stress on the south face and moved 212 panels from annealed to heat-strengthened before fabrication."
  - Mitchell Gallery rooflight. "An 11 m span in laminated glass over a painting hall. The mock-up carried a person-load for 72 hours."
  - Quay Street Library. "Low-iron glass fins, 12 mm, with the bolts hidden in the stack."
  - Ferrous Museum atrium. "A broken pane in the second year. We traced it to an edge flaw and re-cut the batch."
- **Title block labels:** PROJECT · SHEET · SCALE · GLASS · CHECKED
- **S-07 title:** How a review runs. Steps: A Survey (we read the drawings and visit) · B Model (stress, wind, thermal) · C Mock-up (hit it, soak it) · D Sign-off (one page you can hand to the glazier).
- **Contact:** "Send us the elevation. We will reply with the three questions we would ask the glazier." Email `studio@clerestory.example`. Phone `+44 20 7946 0173`. Address: "Unit 4, Wharf Yard, London E14."
- **Footer:** © 2026 Clerestory Facade Engineering Ltd. Not for construction.

## 7. Page structure
| Section | 1440 | 390 |
|---|---|---|
| Nav | 64px | 56px, wordmark and Index only |
| Hero (H1 + plate + pane) | 860px | about 1100px, H1 above, plate full-width (pane 150×120) |
| S-01 Practice | 700px | stacked, about 900px |
| S-02 Specs table | 900px | a table becomes stacked rows (spec name as row heading), about 1100px; no horizontal scroll |
| S-03 to S-06 sheets | 640px each | about 520px each; the drawing scales by `viewBox`, the title block moves below |
| S-07 Method | 500px | vertical, about 640px |
| Title-block footer | 380px | about 520px |

Mobile rules: `overflow-x: clip` on the body, every SVG has `max-width:100%`, the readout is two lines of mono wrapped (`overflow-wrap:anywhere`) and is in normal flow. No JS-positioned absolute labels outside the sheet container (the past kiln-label overflow bug). Dimension overlays are drawn inside the SVG viewBox, so they cannot widen the page.

## 8. Watch list
- **Looks like a blueprint theme skin.** Put real content in the drawings (a mullion section, the pane's sizes, laminated hatching), not decorative lines. Keep the yellow to marker uses only.
- **The pane becomes a frosted card.** It must have no `backdrop-filter` blur, a visible edge, a clone that really bends, and a readout. Keep it semi-clear, never a milky fill.
- **Text under the glass gets distorted.** Never place HTML text in the filtered clone. Labels sit above the pane.
- **Alignment drift between the clone and the real drawing.** Compute the offset from `getBoundingClientRect` relative to the sheet on each rAF and on resize. Test at 390 and after a font load.
- **Safari filter cache.** Fresh filter ID on every map or spec change.
- **Battery.** Only one clone is live, the filter region stays 280×220 or less, and the map is not rebuilt during a drag.
- **Mobile.** The pane's drag area must not trap scrolling (`touch-action:none` on the pane only). Add a visible "Move pane" handle on the pane's bottom edge, which is at least 44px wide, and arrow-button controls under the readout as an alternative.
- **Contrast.** Ink-soft at less than 18px is not used for body text. Yellow is never used as a text colour on paper.
- **Generic grid-of-three.** Specs are a ruled table, not three cards. Case studies are sheets with title blocks, each with a different drawing and layout flip.
- **Similarity to the Loupe Sheet.** Rectangular, bending (not magnifying), on a visible grid, and driven by spec data, with no round shapes anywhere.
