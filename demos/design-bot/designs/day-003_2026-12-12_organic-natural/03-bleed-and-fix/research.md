# Bleed and Fix — Ninefold Dyeworks

Research note: searches returned building-block docs, not gallery pages. Feasibility claims below come from MDN/Smashing and are marked where they need a browser test. Nothing is copied from any site.

## 1. Concept
Ninefold Dyeworks is a plant-dye studio that sells linen yardage and yarn. Its site is a long dye-bath index: nine linen strips, one per plant, on an undyed-linen page. Hover or tap a strip and the colour wicks into the cloth from the point you touched, faster along the warp than across it, with a soft ragged edge, and then settles. Click or tap "Fix" and it stays for good, which opens the pinned recipe card.

**Remembered:** the page begins undyed. Each visitor dyes it themselves, a strip at a time, and the strips they have fixed stay coloured for the rest of the visit, saved in sessionStorage. By the end of the page they have built their own sample book.

## 2. References
| Source | Take | Do differently |
|---|---|---|
| MDN feTurbulence / feDisplacementMap (https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/feTurbulence, .../feDisplacementMap) | Perlin noise as a displacement map breaks up a shape edge. | Use anisotropic noise (baseFrequency "0.006 0.08") so the edge streaks along the warp threads, and keep the filter static. Animate the shape, not the noise. |
| CodePen "grainy faded edge" (https://codepen.io/anon/pen/LYgqPbQ) | Chain erode, blur, then fine-noise displacement for a soft, grainy edge. | Run it on an SVG `<mask>` shape rather than an image. Add a darker tidemark ring, because real dye pools at its edge. |
| Smashing, SVG displacement filtering (https://www.smashingmagazine.com/2021/09/deep-dive-wonderful-world-svg-displacement-filtering/) | Filters get expensive when large or animated. | Apply the filter only to the one circle in the hovered strip, with an explicit filter region. Never animate baseFrequency. |
| Cambridge Botanic Garden dye catalogue (https://www.botanic.cam.ac.uk/collections/botanic-dyes/) and Wild Colours (https://wildcolours.co.uk/) | The sample-card idea: swatch, plant, mordant, process. Their colour pairings rarely clash, so the palette can stay narrow. | Make it a designed index with a verified recipe on each card, not a catalogue table. |
| Adobe Terra Memory, from the day brief (https://www.adobe.com/express/learn/blog/microtrend-terra-memory) | Torn edges and paper warmth. | Skip collage. The only paper-like parts are the pinned recipe cards, which have a cut edge, and the linen weave. |

Differentiation from today's other designs: Seed Packets is a kraft grid with 3D flaps. Mycelium Plates is a sideways scroller on dark umber. This one is a light, horizontal-strip layout that scrolls vertically, and its interaction is a flat colour wash with no line drawing.

## 3. Component plan
All imagery is inline SVG or CSS. No raster images.

**Linen weave (global):** the SVG filter `#weave` has two feTurbulence passes, "0.9 0.012" for warp threads and "0.012 0.9" for weft, blended with feBlend multiply. It is applied to the strip bases, and also to the dye layer as a multiply texture so the colour sits in the cloth. Page grain is a tiny inline SVG noise data-URI at opacity .05 on `body::before` with `pointer-events:none`. Text contrast is checked without the grain.

**Header/nav:** the wordmark "Ninefold" in Spectral italic on the left, and one text button "Index" on the right that opens a full-height linen sheet listing the nine plant links, Visit and Orders. Nothing else shows on mobile, so the tight-nav bug from the past critic cannot recur. The sheet closes on Esc, on link click and on focus loss. Include a skip link and `:focus-visible` rings of 2px indigo.

**Hero (about 760px at 1440):** a 12-column grid. Left, cols 1-7: the H1 in Spectral Light, ~clamp(3rem, 8vw, 7.5rem), with the single word "bleed" in italic. Below it sits a 2-line deck and one text link, "Begin at bath one ↓". Right, cols 8-12: a linen strip 100% wide, 380px tall, rotated -1.2deg, hung from two SVG pins on a drawn thread. A tiny caption says "Touch the cloth." On load, after 900ms, a one-shot madder wash starts from the strip's centre. It runs slowly, stops at 45% and then rests. This teaches the gesture without any instruction. Reduced motion shows it at 45% with no animation.

**Dye-bath index (core, nine strips):** a CSS grid with a left spine, cols 1-1 on desktop, holding a hand-drawn vertical thread (SVG path, stroke-dasharray, drawn as the section scrolls into view with IntersectionObserver) and a bath numeral for each strip ("I", "II" … "IX") in Spectral italic. Each row is a `<article class="bath">`:
- Strip, cols 2-8, at 200px height with a 2px deckle edge made from a clip-path polygon with a slightly jagged top and bottom. Inside: a base layer of undyed linen (weave), a dye layer (colour rect masked by the wash), and a label. The label is the plant name in Spectral Light italic at clamp(2.2rem, 5vw, 4.5rem). It sits on the strip with `mix-blend-mode:normal`, and its colour flips from ink to linen once the wash passes 55% coverage, so it stays legible. The Latin name sits below it in Hanken Grotesk caps at .72rem, tracking .14em.
- Recipe card, cols 9-12, offset 24px down, rotated ±1.5deg alternately, with a pin SVG, a paper background `#F7F2E7`, a 1px walnut hairline, and a cut-edge bottom (clip-path zigzag). It holds the measurements as a Hanken Grotesk definition list: **Mordant** (alum 15% WOF), **Dye** (plant weight, % WOF), **Bath** (temperature and time), **Shade** (name), and **Lightfast** (rating 1-5 as five small squares). A "Fix this bath" button sits at the bottom. Before a bath is fixed, the card's values are blurred a little (`filter:blur(0)` with opacity .55), with no hiding, and it is readable. After fixing, they sharpen over 1.2s. This is not a gate, only a reward.
- Mobile: the card drops below the strip, offset 16px right, with a width of 92%. The pin is hidden.

**Overdye interlude (after bath IV):** a 2-strip row, "Indigo + Weld = Green". If both are fixed, a third strip dyes automatically with the weld wash multiplied over indigo. If not, it shows an outline with the line "Fix baths III and II to see the green." A multiply blend of two masked layers is enough: `mix-blend-mode:multiply`.

**Colourfast ledger (after bath IX):** a tabular, three-column mini table, "Washes survived / Sun hours / Rub test", in Hanken Grotesk tabular-nums, with hairline rules. The honest-numbers block, per the NN/g trust warning that handmade must not hide the product. Text: "Elderberry is on the list because we tell you which ones fade."

**Shop strip ("Take some home"):** three linen-card products shown as type only, with no imagery: "Linen yardage, 4 m, any bath, £86", "Yarn skein, 100 g, any bath, £24", "Sample book, nine swatches 10 × 10 cm, £18". The swatch square for each is a mini dyed rect. The button is "Order from the next batch".

**Footer:** a dark walnut band (`#2B2019`) with the wordmark large in Spectral Light italic at 20vw, cropped with overflow hidden. Below it sit the address, the dye-day schedule, and a small line, "Dyed in Dorset hard water. It makes the reds browner." A single-line email link. This sits above a ~1px linen rule.

## 4. Signature interaction: Bleed and Fix
**Markup per strip:** one inline `<svg>` that fills the strip, with `viewBox` set to the strip's pixel size by a ResizeObserver, so circles stay circular. It contains:
```
<defs>
 <filter id="wick-N" x="-30%" y="-60%" width="160%" height="220%">
  <feTurbulence type="fractalNoise" baseFrequency="0.006 0.08" numOctaves="3" seed="N" result="fibre"/>
  <feDisplacementMap in="SourceGraphic" in2="fibre" scale="70" xChannelSelector="R" yChannelSelector="G" result="d1"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="N" result="grain"/>
  <feDisplacementMap in="d1" in2="grain" scale="9" xChannelSelector="G" yChannelSelector="B" result="d2"/>
  <feGaussianBlur in="d2" stdDeviation="1.6"/>
 </filter>
 <mask id="m-N"><g filter="url(#wick-N)"><ellipse class="wash" .../></g></mask>
</defs>
<rect class="base" fill="#EFE8DA" filter="url(#weave)"/>
<rect class="dye" fill="var(--dye)" mask="url(#m-N)" style="mix-blend-mode:multiply"/>
<g mask="url(#m-N)"><ellipse class="tide" .../></g>
```
Apply `filter="url(#…)"` as an SVG attribute on SVG elements inside the inline SVG. Do not use CSS `filter:url()` on HTML elements, because that is where Safari and Firefox behave differently. Define the filter region explicitly, as above.

**Steps:**
1. `pointerenter` (mouse) or `pointerdown` (touch) on the strip. Record the local x, y. Set the ellipse centre there.
2. JS runs a Web Animations API animation on the ellipse's `transform: scale(0 → 1)`, with `transform-box:fill-box; transform-origin:center`. Duration is 1600ms, easing `cubic-bezier(.22,.61,.36,1)`. The ellipse has rx = 1.3 × strip width and ry = 0.55 × strip width, so the wash wicks faster along the warp than across it, and by 100% it covers the strip.
3. While the wash grows, the `tide` ring (a stroke of the same ellipse in a darker mix, 6px wide, opacity .5) fades to opacity .12 over 2400ms, the "settling". The tidemark remains faintly visible.
4. `pointerleave` without a fix: the wash retreats to scale .38 over 3200ms, with ease-in-out. The cloth keeps some dye ("it never fully lets go"). The next enter starts from the current scale, not from 0, using `anim.commitStyles()`, so there are no jumps.
5. Click, tap or Enter on the strip (or the card's "Fix this bath" button): the wash goes to scale 1 and is locked. The strip's `data-fixed="true"` attribute is set, the card sharpens, the name flips to linen, and the bath ID is written to sessionStorage. A tiny "Fixed" tag in Hanken Grotesk caps appears on the strip. Pressing it again ("Rinse") returns it to .38 slowly.
6. Keyboard: each strip is a `<button>`-like element with `role="button"`, `tabindex="0"` and `aria-pressed` reflecting the fixed state. Focus triggers the bleed from the centre. Enter or Space fixes the strip.

**Performance:** only one filtered mask is animated at a time (the active strip). Strips off-screen are not touched. Strips use `content-visibility:auto`. If the frame time is above 24ms in a 20-frame sample, JS sets `data-lite` and replaces the displacement filter scale 70 with a radial-gradient CSS mask that grows through an `@property --r`.

**Fallbacks:**
- `prefers-reduced-motion`: no animation. Hover and tap set the wash straight to .38, and Fix sets it to 1. The state is shown through a plain 200ms opacity change.
- No SVG filter/mask support, or `data-lite`: fall back to the CSS radial-gradient mask with a `@property --r` transition (Chrome, Safari, and Firefox 128+). If `@property` is unsupported, a hard-edged clip-path circle transition is acceptable.
- No JS: all strips render at .38 coverage with their recipe cards open.

## 5. Design tokens
**Colour (all slightly desaturated)**
| Token | Hex | Role |
|---|---|---|
| --linen | #EFE8DA | page, undyed base |
| --linen-deep | #E2D8C3 | alternate bands, hairlines on strips |
| --card | #F7F2E7 | recipe cards |
| --ink | #2A2118 | body text (≈13:1 on linen) |
| --walnut | #4B382A | headings, footer, link hover |
| --muted | #6A5846 | captions (≈5.6:1 on linen) |
| --madder | #A5473F | bath I, accent |
| --weld | #C9A23F | bath II |
| --indigo | #2F4262 | bath III, links, focus ring |
| --walnut-dye | #5B4332 | bath IV |
| --onion | #B9722F | bath V |
| --goldenrod | #B8A04C | bath VI |
| --alder | #7A5C47 | bath VII |
| --elderberry | #6B4F67 | bath VIII (fades; shown honestly) |
| --oakgall | #3A3A3C | bath IX (iron grey) |

Text on dyed strips: the name is linen `#F7F2E7` on madder, indigo, walnut, alder, elderberry and oak gall. Weld, onion and goldenrod keep ink-coloured names, and a contrast check is needed on each (weld with ink gives ≈7:1).

**Type**
- Spectral (Google Fonts, weights 200, 300, 300i, 400i). It is used for all display type and plant names.
  - H1: `clamp(3rem, 8vw, 7.5rem)`, 300, tracking -0.02em, line-height .95.
  - Plant names: `clamp(2.2rem, 5vw, 4.5rem)`, 300 italic. Spectral's italic has long terminals. Add `font-feature-settings:"swsh","dlig"` where available, and `font-variation` is unavailable, so do not use it.
  - H2: `clamp(1.8rem, 3.2vw, 3rem)`, 300.
  - Body: `clamp(1.05rem, 1.1vw, 1.2rem)`, 300 weight, line-height 1.6.
- Hanken Grotesk (Google Fonts, variable 400-600). Used for measurements and labels.
  - Measurements: `.95rem`, 500, `font-variant-numeric: tabular-nums`.
  - Labels: `.72rem` caps, 600, tracking .14em.
  - Buttons: `.85rem`, 600, tracking .06em.
- Preload both with `display=swap`. Avoid Fraunces, Instrument Sans, Archivo, Geist and Young Serif.

**Spacing:** 4, 8, 12, 16, 24, 40, 64, 104, 168px (use `clamp` between 64 and 168 for section padding).
**Radii:** 0 on strips (deckle clip-path). Cards: 2px. Buttons: 999px for pills, but only one pill style is used, the "Fix" button.
**Borders:** 1px hairlines in walnut at 25% opacity. The card cut edge is a clip-path zigzag at 6px.
**Easing:** `--grow: cubic-bezier(.22,.61,.36,1)` (the wash, 1600ms); `--settle: cubic-bezier(.45,.05,.25,1)` (retreat, 3200ms); `--soft: cubic-bezier(.4,0,.2,1)` (UI, 400-700ms); the thread draw is 2200ms. No bounce or overshoot anywhere.

## 6. Copy deck
**Nav:** Ninefold · Index · (sheet links) The nine baths / Overdye / Colourfast / Take some home / Visit

**Hero H1:** "Nine plants. Nine baths. Let the cloth *bleed*."
**Deck:** "We dye linen and wool in a shed in Dorset, with plants we grew, foraged or bought from people who did. Touch a strip below and watch what the cloth takes up."
**Link:** "Begin at bath one ↓"  **Caption:** "Touch the cloth."

**Index intro (H2):** "The dye-bath index"
"Each strip was dyed on 14 g/m² … " is not needed. Use: "Every strip is a real 10 × 40 cm swatch from the last batch, shown here as a stain. The card beside it is the recipe, exactly as we run it."

**Baths (name — Latin — shade — recipe line):**
- I. *Madder* — Rubia tinctorum — "Brick, going to rose" — Mordant: alum 15% WOF + cream of tartar 6%. Dye: dried root 100% WOF. Bath: 70 °C, 60 min, never above 80 °C or it browns. Lightfast 4/5. "Roots three years in the ground. Four dye days from one lot."
- II. *Weld* — Reseda luteola — "Cold lemon" — Alum 15%, chalk 3%. Dye: dried plant 60% WOF. 80 °C, 45 min. Lightfast 5/5. "The oldest clean yellow in Europe. Grows on our verge."
- III. *Indigo* — Indigofera tinctoria — "Deep denim, in three dips" — No mordant. Fructose vat, pH 10.5. Dip 2 min, air 5 min, repeat. Lightfast 5/5. "Cloth comes out green and turns blue in the air. Wait for it."
- IV. *Walnut* — Juglans regia — "Dark chocolate" — No mordant needed. Dye: green hulls 200% WOF. 85 °C, 90 min. Lightfast 3/5. "Hulls from a hedge orchard near Bridport, collected in October."
- V. *Onion skin* — Allium cepa — "Burnt apricot" — Alum 10%. Dye: skins 50% WOF. 75 °C, 45 min. Lightfast 3/5. "Saved by two cafés. Skins from forty onions give a metre of colour."
- VI. *Goldenrod* — Solidago canadensis — "Hay-gold" — Alum 15%. Dye: flowers 100% WOF, 80 °C, 60 min. Lightfast 3/5. "Picked in September, when the verges go yellow."
- VII. *Alder cone* — Alnus glutinosa — "Warm taupe" — Iron 2% afterbath. Dye: cones 80% WOF, 85 °C, 75 min. Lightfast 4/5. "Cones gathered along the river after the first frost."
- VIII. *Elderberry* — Sambucus nigra — "Dusk plum, then fading" — Alum 15%. Dye: berries 150% WOF. 60 °C, 45 min. Lightfast 1/5. "Beautiful and fugitive. Keep it out of the sun, or choose another."
- IX. *Oak gall* — Quercus robur — "Iron grey" — Gall tannin 15%, then iron 3%. 60 °C. Lightfast 4/5. "Galls are wasp-made. Handle with care."

**Buttons:** "Fix this bath" / "Rinse" (when fixed) / "Order from the next batch"
**States:** "Fixed" tag, "3 of 9 baths fixed" counter in the spine.
**Overdye H2:** "Two baths, one green" — "Indigo is blue. Weld is yellow. Put the cloth in one, then the other, and it comes out green. We can't buy that colour. We make it."
**Colourfast H2:** "What fades, and how fast" — table of nine rows with washes survived (40°C), hours in sun, rub test. Note: "Elderberry is on the list because we tell you which ones fade."
**Shop H2:** "Take some home" — Products as above, each with: "Dyed to order in the next batch, ships in 3 weeks."
**Footer:** "Ninefold Dyeworks · Unit 4, Mill Yard, Bridport DT6 · Dye days: Tuesday and Friday · hello@ninefold.example" / "Dyed in Dorset hard water. It makes the reds browner." / "© 2026 Ninefold Dyeworks. All colours are plants."

## 7. Page structure
| # | Section | Height @1440 | At 390 |
|---|---|---|---|
| 0 | Header | 72 | wordmark + "Index" only |
| 1 | Hero | ~760 | stacked: H1, deck, then hanging strip 220px tall |
| 2 | Index intro | ~320 | single column |
| 3 | Baths I-IV (4 × ~320) | ~1280 | each ~540: strip 180 + card below |
| 4 | Overdye interlude | ~480 | the two strips stack, the green strip below |
| 5 | Baths V-IX (5 × ~320) | ~1600 | each ~540 |
| 6 | Colourfast ledger | ~620 | table becomes a stacked list of rows |
| 7 | Take some home | ~520 | products stacked |
| 8 | Footer | ~520 | wordmark 24vw, address stacked |

Total at desktop: ~6,000px. Spine thread is hidden at 390 and replaced by the bath numeral above each strip. There is no horizontal overflow at 360px: strips and cards use `max-width:100%`, with rotations ≤1.5deg on cards that have `margin-inline:8px`. Use `overflow-x:clip` on `body` as a belt-and-braces measure. Do not place JS-positioned labels absolutely outside the container.

## 8. Watch list
- **Beige page + serif = generic earthy theme.** The fix is that the page really is undyed, and colour only arrives through the visitor's touch. Keep the palette on the strips only.
- **The bleed turns into a round blob.** The anisotropic noise and the 1.3:0.55 ellipse are essential. Test that the edge streaks along the horizontal, and use a different seed for each strip.
- **Three-column card grid.** The strips are horizontal bands, and the cards are pinned off-grid with a rotation. Do not make them equal-height boxes.
- **Hover-only discovery.** Touch and keyboard must work. The auto-run hero wash teaches the gesture.
- **Text on dye legibility.** The name flips colour at 55% coverage, and the weld/onion/goldenrod names stay dark. Check at the intermediate state with a text-shadow of 0 0 12px at the edge colour only if it fails.
- **Heavy filter jank on phones.** One animated filter at a time, the `data-lite` fallback, and no animated baseFrequency.
- **Hand-made that hides the product.** The recipe, price and lightfast numbers are always visible, and the card is never hidden behind the interaction.
- **Past critic bugs:** the mobile nav is wordmark + one control only. No JS-placed absolute labels. Data attributes (`data-fixed`, `data-lite`) must each have a matching CSS selector. Test `[data-fixed="true"]` against the markup. Honour reduced motion, `:focus-visible`, the skip link and Esc-to-close.
- **Not repeating other fonts:** Spectral + Hanken Grotesk only. No script font.
- **Colour cliché:** no purple-blue gradients. Indigo is a flat, grey-leaning navy, used for links and as a single bath.
