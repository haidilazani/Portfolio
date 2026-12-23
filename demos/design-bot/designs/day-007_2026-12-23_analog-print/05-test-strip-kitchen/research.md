# Test Strip Kitchen — Marigold Miso Works

Research note: budget was tight, so I built on the Scout's linked technique sources plus known, stable CSS/SVG features. I did not open every page. Each technique below has a fallback.

## 1. Concept
The whole site is one printer's colour test sheet pulled off a press. It has swatch bars, a registration target, a step wedge and crop marks, and each product's data sits in those furniture elements. A tall sticky "bottle plate" holds a label printed in three inks. A loupe follows the cursor over the paper and shows fibres and halftone rosettes. Clicking a swatch re-prints the label in a different spot ink.
**Remember:** hold a loupe over a miso label and watch ochre and vermilion overprint into a third, orange-red colour.

## 2. References
- Risograph demo, https://chrislemke.github.io/website_designs/examples/Risograph.html. Take `mix-blend-mode: multiply` overprint and custom-property offsets. Do differently: offsets are an event (a swatch swap), not constant jitter. Rest offset is at most 2px.
- Pure CSS halftone, https://leanrada.com/notes/pure-css-halftone/ and https://css-irl.info/css-halftone-patterns/. Take radial-gradient dot grids, with a rotated second grid to form rosettes. Do differently: the dots are only visible inside the loupe at 3x. Flat areas stay clean, so type stays sharp.
- Creative Bloq 2026 texture trend, https://www.creativebloq.com/design/graphic-design/texture-warmth-and-tactile-rebellion-the-big-graphic-design-trends-for-2026. Take warmth and tactility as the mood. Do differently: the tactility is functional. It is a test sheet, not decoration.
- Print-industry colour bars (Pantone-style swatch chips, GATF/Brunner targets, step wedges). Take the furniture as the information architecture. Do differently: use the furniture for product data (fermentation months, salt %, koji ratio) instead of ornament.
- The sibling designs today are posters, packets, a wall and a ledger. This one is a lab/tool sheet with a loupe. It is the only one with a sticky tall object and an optical-instrument interaction.

## 3. Component plan
**Global.** The page is a "sheet" on cool grey newsprint (#D8DBDC). Crop marks sit at the sheet's four corners, drawn with inline SVG. Paper grain is an inline SVG feTurbulence (baseFrequency 0.8, 2 octaves) used as a `<rect>` filter in a fixed, pointer-events:none overlay at opacity .10 with `mix-blend-mode: multiply`. Paper grain is excluded from text areas by giving text blocks a solid paper-coloured background.

**Hero (first screen at 1440x900).** Asymmetric split, 7/5. The left has a huge headline set in Bricolage Grotesque at 700 with opsz and wdth axes pushed (wdth 75, tight). Beside it sits a horizontal CMYK-style "swatch bar" of the three inks plus the overprints: ochre, vermilion, soy, ochre×vermilion, soy×ochre. Those are the real swatch controls. Under the headline are a small-caps line and a registration target built with SVG (concentric circles and crosshair). The target is also the "Loupe on/off" button. The right is the sticky bottle plate (see below).

**Navigation.** The top is a thin "slug line" like the text printers put outside the trim: `MARIGOLD MISO WORKS · JOB 0412 · 3 INKS · PRESS 23 DEC`, with four links in small caps: Pastes, Method, Pantry, Order. Mobile: wordmark left plus one "Menu" button. The slug text is hidden under 600px, and the menu opens as a full-width sheet list. Do not cram Book/Order beside Menu. Order lives inside the menu and as a sticky bottom bar on product pages.

**Bottle plate (sticky).** The right column is `position: sticky; top: 24px; height: calc(100svh - 48px)`. It is an inline SVG jar-and-label drawing made of three stacked `<g>` ink layers (ochre fill, vermilion fill, soy line-work). Each has `mix-blend-mode: multiply` and its own `--dx/--dy` offset, 0 to 2px at rest. The label has the product name, batch no. and a stylised marigold made of overlapping circles. A tick-mark strip down the plate edge shows fill level.

**Product test sheet (main section).** Four products, each a "strip": a row on the left column made of a swatch bar (ink for that miso), a step wedge (a 10-step gradient of stepped tints, an inline SVG of rects with `opacity` steps, showing fermentation: 3 to 24 months with the step lit for this paste), and a data table of salt %, koji ratio and grain. Selecting a strip's name sets it as the product shown on the plate. Layout is a 2-column CSS grid, with the strips in column 1 and the plate in column 2, sticky.

**Method section.** The "registration target" block. A large SVG target with 4 steps (Soak, Koji, Press, Wait) placed on its four quadrants. A step wedge below runs the months. Text is solid on a paper block.

**Pantry (condiments).** A "colour bar" strip of 6 small chips (shoyu-koji, sesame tare, yuzu kosho, etc.). Each chip is a 3-line data note. These are horizontal blocks, not icon cards.

**Order/footer.** A dark soy-brown "press sheet" with an order form: jar size as radio chips, quantity, and a vermilion "Pull the proof" submit button. The footer has a slug line, address and crop marks. A last line reads "Printed in 3 inks. Fermented in 1."

## 4. Signature interaction: the loupe and the re-print
**Loupe (pointer).**
1. The loupe is a 168px circular `div` (`border-radius:50%`, 2px soy border, an inset shadow ring, `overflow:hidden`) in a fixed layer with `pointer-events:none`. It is active only over `.sheet` while Loupe is on (default on for fine pointers).
2. On `pointermove` (rAF-throttled) it sets `translate3d` to the pointer.
3. Inside it sits a clone of the sheet's core (`.plate-and-strips`), created once with `cloneNode(true)`, then given `inert`, `aria-hidden="true"`, and its ids stripped. It is scaled `scale(2.6)`, with `transform-origin: 0 0` and a translate of `-(pointerX*2.6 - r)` so the matching point stays under the lens. Only the plate and strips are cloned, never the whole page. Re-sync the clone's state (the `data-ink` attribute) whenever it changes.
4. The magnified layer also gets two extra overlays that show only in the lens:
 - a fibre layer: SVG feTurbulence with baseFrequency 0.02 x 0.5 (stretched strands) plus feColorMatrix, multiplied at .25
 - a rosette layer: two radial-gradient dot grids (8px cell), one rotated 15° and one 75°, in ochre and vermilion at 0.5 opacity, clipped by the ink shapes via CSS mask on the label group
5. Outside the lens, the dots and fibres are hidden, so body type stays sharp.

**Keyboard.** The target button (`aria-pressed`) toggles the loupe. When it is on, the loupe appears at the focused element's centre. Arrow keys nudge it 24px (Shift 96px) while the `.sheet` has focus, and `Esc` turns it off. A visible hint reads "Loupe: arrows to move".

**Touch.** On the bottle plate and strips, press-and-hold for 250ms starts the loupe and dragging moves it, offset 72px above the finger so the finger doesn't cover it. The plate has `touch-action: pan-y` until the hold fires. Release hides it.

**Swatch re-print.**
1. The swatch bar is a `role="radiogroup"` made of `<button role="radio">` chips (ochre, vermilion, soy, ochre×vermilion, soy×ochre).
2. Click or Enter/Space sets `data-ink` on `.plate`. A JS class `reprint` runs for 520ms.
3. The old ink layer is pulled out (opacity 0, translateX -6px, 120ms). The new layer comes in 3px off-register (`--dx:3px; --dy:-2px`) and eases to 0 over 420ms with `cubic-bezier(.2,.9,.2,1)`. A small "PASS 2/2" slug on the plate ticks over.
4. Overprint swatches show both layers multiplying into a third colour: ochre #E0A030 × vermilion #E8452C gives roughly #D2501F.
5. The page's `--spot` also recolours the active strip's swatch bar, step-wedge lit cell and button, so the choice has consequences.

**Fallbacks.** Without JS, the loupe is not shown (hidden via `.js` class gating) and the swatches are links to `#product-n` anchors with static plates. `prefers-reduced-motion`: the re-print is instant, with no offset animation. If `mix-blend-mode` is unsupported (rare), the layers use pre-computed overprint fills.

## 5. Design tokens
**Palette.** (Three inks only, plus paper.)
- Newsprint paper `#D8DBDC` (surface). Lighter text block `#E6E8E8`.
- Miso ochre ink `#E0A030`
- Vermilion ink `#E8452C`
- Soy brown ink `#3B2416`, which doubles as text colour (contrast on #E6E8E8 is above 12:1)
- Overprints (computed by multiply): ochre×vermilion about `#D2501F`; soy×ochre about `#2F1B0E`.
- Vermilion is never used for small body text (contrast is only about 3.2:1 on paper). Use it for fills, large display and borders only.

**Type.**
- Display: Bricolage Grotesque (Google Fonts, variable: opsz 12..96, wdth 75..100, wght 200..800). H1 `clamp(3.5rem, 9vw, 9rem)`, wght 760, wdth 80, line-height .88, tracking -0.03em. H2 `clamp(2rem, 4.4vw, 4rem)`.
- Labels: Barlow Semi Condensed (Google Fonts), 500/600, `font-variant-caps: all-small-caps`, `letter-spacing: .12em`, size `clamp(.72rem,.8vw,.85rem)`.
- Body: Barlow, 400, `clamp(1rem, 1.05vw, 1.125rem)`, line-height 1.55.
- Numbers in data tables: `font-variant-numeric: tabular-nums`.

**Spacing.** 4/8/12/16/24/40/64/104px. Sheet padding `clamp(16px, 3vw, 48px)`.
**Radii.** 0 everywhere except the loupe, targets and radio chips (50%). **Borders.** 1.5px soy solid, with 0.5px hairlines for crop marks.
**Easing.** `--ease-press: cubic-bezier(.2,.9,.2,1)`, `--ease-snap: cubic-bezier(.5,0,.1,1)`. Durations: 120 / 240 / 520ms.
**Misregistration.** At rest at most 2px. During re-print at most 3px for 420ms. Under `prefers-reduced-motion` it is 0.

## 6. Copy deck
- Slug: "Marigold Miso Works · Job 0412 · Three inks, one paste"
- H1: "Pulled fresh off the press. Aged to taste."
- Sub: "Small-batch miso, fermented 3 to 24 months in cedar vats in Hokkaido-style cold cellars, then printed on the label in just three inks."
- Nav: Pastes · Method · Pantry · Order
- Loupe label: "Loupe" / hint "Move the lens, look at the paper."
- Swatch bar label: "Pick a spot ink. The label re-prints."
- Products:
 1. "Barley Red" — "18 months. Salt 11.5%. Koji ratio 1.2:1. Dark, sweet and long, for braises and glazes."
 2. "Chickpea White" — "4 months. Salt 8%. Koji ratio 1.6:1. Pale and soft, for dressings and butter."
 3. "Black Garlic" — "12 months. Salt 10%. Koji ratio 1:1. Deep and tar-sweet, spooned on roast squash."
 4. "Sesame Tare" — "6 months. Salt 9.5%. A loose paste for noodles and cold tofu."
- Method title: "Four passes, like a press run"
 - "Pass one: Soak. Soybeans and grain rest 14 hours."
 - "Pass two: Koji. 48 hours at 30°C until the rice turns white and furry."
 - "Pass three: Press. Beans mashed, koji and salt folded in, packed to the lip."
 - "Pass four: Wait. Weighted, covered, left for months."
- Pantry title: "Proof of the pantry": "Yuzu kosho, shoyu-koji, pickled ume, chili crisp, barley tea, koji salt."
- Order title: "Pull the proof"; fields "Jar size: 250g / 500g / 1kg"; button "Pull the proof"; note "Ships in 2 days, packed in kraft and crinkle paper. 14 jars per vat run, so some pastes sell out."
- Footer: "Marigold Miso Works, 41 Cooper's Row, Unit 3. Open Saturdays 9 to 2. Printed in 3 inks. Fermented in 1."

## 7. Page structure
1440 wide:
1. Slug nav, 56px.
2. Hero split with headline, swatch bar, target (and sticky plate begins), 860px.
3. Product strips, 4 x 300px = 1200px, plate sticky alongside.
4. Method with registration target, 760px.
5. Pantry colour bar, 520px.
6. Order, 640px.
7. Footer, 280px.

At 390 wide: a single column. The plate stops being sticky and becomes a 60svh sticky strip pinned at the top of the product section only (`position: sticky; top: 0` inside its section wrapper, so it cannot overflow). Swatches become a horizontal scroll row with `scroll-snap`. The step wedge goes to 5 steps. The loupe is reduced to 120px and works by press-and-hold. All absolutely-positioned labels are inside SVG `viewBox`es, never pinned by JS, so nothing widens the page. Add `overflow-x: clip` to `.sheet`. The nav shows a wordmark and a single Menu button.

## 8. Watch list
- Looks like a halftone filter on a photo: there are no photos. All imagery is SVG vector. The halftone appears only in the lens.
- Loupe feels gimmicky: it must reveal real detail (fibres, rosettes) and be useful for one thing, which is seeing the overprint.
- Cloned DOM bugs: strip ids, mark `inert`, re-sync `data-ink`, and clone only the plate and strips.
- Heavy grain hurts legibility: text sits on solid blocks and grain is at most 10%.
- Constant jitter: misregistration only fires on swatch change.
- Vermilion on body text fails contrast: restrict it to fills and display.
- Generic three-card row: the products are strips with data, not cards. The Pantry is a bar of chips.
- Mobile nav tightness: one Menu button only.
- Sticky plate overflowing on mobile: wrap it in a section-bound sticky and cap its height at 60svh.
- Too many inks: only ochre, vermilion and soy. The paper's grey is not an ink. Do not add a fourth ink for hover states.
- Reduced motion: no animated offsets, the loupe still works (it is user-driven).
- Resembling today's other designs: no 12-column grid overlay, no packet shapes, no tilted posters, no plate toggles. The test-sheet furniture and the loupe are the distinct pieces.
