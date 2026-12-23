# Mycelium Plates — Underbough Field Mycology

Research note: web search was thin (two standard searches, no page fetches). Technique claims below rest on web.dev's scroll-snap guidance, Chrome's accessible-carousel guidance, and my own knowledge of the APIs. Homemade Apple, Newsreader and Work Sans are all Google Fonts families (Bunny Fonts mirrors them). I checked Newsreader and Work Sans in search results. I did not confirm Homemade Apple in search, so check the family name when you build and keep the fallback below.

## 1. Concept
Underbough is a field guide you read sideways. Each species is a numbered plate on foxed paper, set in a dark umber room, with a pencilled marginal note beside it. A fine mycelium network grows slowly from wherever you rest your cursor or finger. It threads through the plates and ties together the species you have lingered on, so by the end you hold a map of your own walk, which you can turn into a booking enquiry.
**The one thing remembered:** the network you grew by reading is your walk, and it is carried into the booking form as a "Your walk" list.

## 2. References
- **web.dev, Well-controlled scrolling with CSS Scroll Snap** (https://web.dev/articles/css-scroll-snap). Take `scroll-snap-type: x proximity` with `scroll-snap-align: start` for the folio rail. Do differently: use `proximity`, not `mandatory`, so plates never trap a reader. Mandatory snap feels rushed and mechanical, which the theme rejects.
- **Chrome, accessible carousel guidance** (https://developer.chrome.com/blog/accessible-carousel). Take: all content stays in the accessibility tree, and everything is reachable by keyboard. Do differently: do not use `inert`. Plates are reading content and not a carousel, so all stay readable and focusable. Add a visible "Plate 04 of 12" status and prev/next buttons.
- **Adobe Terra Memory** (https://www.adobe.com/express/learn/blog/microtrend-terra-memory, from the Scout brief). Take: torn edges and an earthy, hand-made feel. Do differently: no collage. The plates are ordered, ruled and numbered like a scientific folio. Imperfection appears only as foxing, pencil and ink bleed.
- **NN/g, handmade designs** (https://nngroup.com/articles/handmade-designs, from the Scout brief). Take: warmth must not hide the product. Do differently: walks, dates, prices and meeting points are plain Work Sans in a ruled table that always stays legible.
- **Biological reference:** botanical and mycological plate conventions (plate number, Latin binomial in italics, authority, scale bar, spore print swatch, "nat. size"). Take the structure. Invent all content.

## 3. Component plan
All components are invented for this brief. There is no `reference/` folder.

**Global**
- Background `#1E1612` umber. Plates are foxed-cream sheets `#EADFC6` that sit on it and are slightly offset, not rotated.
- Paper texture: an inline SVG `feTurbulence` (baseFrequency .8, 2 octaves) used as a data-URI `background-image` at about 6% opacity on the plates only. No full-page grain image. Foxing is 5 to 8 radial-gradient spots per plate, in `rgba(150,95,40,.12)`, placed by hand in CSS custom properties.
- Cream plate text on umber meets 4.5:1 in either direction. Ink on cream `#241A12` on `#EADFC6` is about 13:1. Cream on umber is about 14:1.

**Navigation**
- Mobile and desktop are the same: wordmark "Underbough" on the left and one "Index" button on the right. No Book button in the bar.
- Index opens a full-height umber sheet. It holds a list of the 12 plates, plus Walks and Enquire. It closes on Esc and on link click, and focus returns to the button. Use `<dialog>` or a `hidden` panel with `aria-expanded`.
- A skip link goes to `#folio`.
- On desktop a fixed bottom rule shows "Plate 04 / 12" with a thin progress line. The line is a `scaleX` bar driven by rail `scrollLeft`.

**Hero (frontispiece plate, about 100svh)**
- Left: a title page. "Underbough" in Newsreader italic, huge. A small caps line reads "Field Mycology · Walks & a regional guide". A handwritten note in Homemade Apple, tilted -2°: "go slowly, look under things."
- Right: an inline SVG ink-and-wash drawing of a stalk cross-section. Its gills are many fine lines drawn with `stroke-dasharray` animated over 2.4 s. A spore-print circle `#8C8A86` sits beside it.
- Hint line: "Turn the page →". On touch it is "Swipe to turn".

**Folio rail (main section)**
- `<main id="folio">` is a horizontal scroller (`display:flex; overflow-x:auto; scroll-snap-type:x proximity`). Each plate is `flex:0 0 min(86vw, 980px)`, `scroll-snap-align:start`, with 40px gaps.
- Plate layout (12 plates, on a 12-col grid inside the plate):
  - Left 7 columns: the SVG illustration of the species, with scale bar and a "nat. size" label.
  - Right 5 columns: the plate number in Newsreader (e.g. "04"), the Latin name in Newsreader italic, the common name, and the facts in a Work Sans `<dl>` (habitat, season, spore print, edibility, "Do not eat on this page's word").
  - Marginalia: a short Homemade Apple note beside the figure, each one tilted by its own angle (-4° to 3°) and with a hand-drawn SVG arrow to a detail in the figure.
- Vertical wheel to horizontal: a `wheel` listener on `#folio` converts `deltaY` to `scrollLeft` only when the pointer is over the rail, `deltaX` is small, and the viewport is at least 900px. Use `behavior:'auto'` and a lerped value (factor 0.12) for slowness. Do not call `preventDefault` when the rail is at either end, so the page can continue vertically. Keyboard arrows, Page keys, buttons ("Previous plate" and "Next plate") and native touch scroll all work as they are.
- Under 900px the rail is native touch scroll with no wheel hook. Plates stack the figure over the text, and each is 86vw wide so the next plate peeks in as a cue.

**Species illustrations (all SVG, no images)**
Each of the 12 species is hand-built with paths, as follows. Use a gill pattern from `<pattern>` or `<use>`, and a fill gradient for the cap from the palette.
1. Cep-like bolete, 2. Chanterelle-like, 3. Fly agaric-like, 4. Hen of the woods-like, 5. Horn of plenty-like, 6. Wood blewit-like, 7. Shaggy ink cap-like, 8. Scarlet elf cup-like, 9. Jelly ear-like, 10. Honey fungus-like, 11. Stinkhorn-like, 12. Earthstar-like.
Use invented, honest names. The Latin names must be real species. Mark the guide as "illustrative, not for identification in the field" in the plate footer. The copy states this at the top of the guide.

**Intro and method strip (after the hero, before the rail, about 60vh)**
Three columns of Work Sans on cream: "How a walk runs", "What the guide is", "What we won't tell you" (exact grid references of fruiting sites).

**Walks (after the rail, vertical)**
A ruled table. The columns are Date, Walk, Meeting point, Length, Places left, Price. Rows are `<a>` links to the enquiry form. A hover underline draws left to right in amber.

**Enquiry / Your walk (about 80vh)**
A form with name, email, group size and preferred date. A "Your walk" panel on the left shows a small copy of the grown network and the list of plates the reader visited, like "Plates 02, 04, 09". The list is posted as a hidden field. It is a demo, so the submit button shows an inline confirmation and does not post anywhere.

**Footer**
Colophon in the style of a book. It names the typefaces, says "Set in Newsreader, Work Sans and Homemade Apple", gives the address (invented) and a safety line: "Never eat a fungus on our word. Take it to someone who can hold it."

## 4. Signature interaction — the network
**Build**
- One full-viewport-height `<canvas>`? No. Use one `<svg class="net">` absolutely positioned **inside the rail's scroll content** (width = rail scrollWidth, height = rail height, `overflow:hidden`, `pointer-events:none`, `aria-hidden="true"`). It sits inside the rail so it scrolls with the plates and the network stays anchored to the folio. Because it is inside the scroller and clipped by it, it cannot widen the page.
- Seeds and growth:
  1. On `pointermove` over the rail, record the position in rail coordinates (clientX + scrollLeft − railLeft). Throttle with rAF.
  2. If the pointer has moved less than 6px for 350 ms ("rest"), plant a hypha tip there. It is not planted while moving fast.
  3. Each tip grows in `requestAnimationFrame` steps of about 0.35 px/ms. The direction wanders by ±0.25 rad per step with a slight pull toward the nearest unvisited plate anchor. It forks with 4% probability per 40 px, to a maximum of 3 live tips per seed and about 140 segments in total. Segments are `<path>` elements, with `stroke:#C9902F`, `stroke-width:.6 to 1.1`, and opacity 0.7, then fading to 0.35 over 8 s. Draw them as polylines using `stroke-dasharray` reveals, or simply append points to a `d` attribute.
  4. A plate becomes "visited" when the pointer rests on it for 1.2 s, or when it is focused by keyboard for 1.2 s, or when it is the snapped plate on touch for 1.2 s. Each plate has an anchor point (a small ring at the base of the figure).
  5. On visit, a "connector" hypha grows over 1.4 s, with `ease-out`, along a quadratic curve from the previous visited anchor to this one. The path is a precomputed `<path>` with a slight sag, animated through `stroke-dashoffset`. The anchor ring fills with amber `#B8782A` and the plate number gets a small dot.
  6. The visited list is held in `Set`, stored in `sessionStorage`, and mirrored to a `Your walk` panel. It is restored on reload by redrawing the connectors immediately, with no animation.
- Touch: `pointerdown` plants a tip and holds growth while the finger is down, and a short `touchmove` is treated as scrolling. Growth continues for 1.5 s after release. The visited rule uses the snapped plate, which is the plate whose centre is nearest the middle of the viewport after scroll ends (`scrollend`, with a 150 ms debounce fallback).
- Cap: total live tips 6, and old segments are pruned when above 400 nodes.

**Fallback and accessibility**
- `prefers-reduced-motion: reduce`: no wandering growth. Visiting a plate draws the connector at once, in its final state (`stroke-dashoffset:0`, no transition). No cursor seeds.
- No JS: the SVG shows a static pre-drawn network of 12 anchors and connectors at 25% opacity, and the plates still scroll natively.
- The network is decorative. Screen-reader users get the same function through a real list, "Your walk: plates visited", in an `aria-live="polite"` region that is updated by the Set.
- "Clear my walk" button resets the Set and the SVG.

## 5. Design tokens
**Colour**
| Token | Hex | Role |
|---|---|---|
| `--umber-900` | `#1E1612` | page background |
| `--umber-700` | `#2E221A` | raised panels, nav sheet |
| `--cream` | `#EADFC6` | plate paper |
| `--cream-dim` | `#C9BDA2` | secondary text on umber (about 9:1 on umber-900) |
| `--ink` | `#241A12` | text on cream |
| `--ink-soft` | `#5A4A3A` | secondary text on cream (about 6:1) |
| `--spore` | `#8C8A86` | spore-print swatches, rules (decorative only) |
| `--amber` | `#C9902F` | hyphae, highlights on umber |
| `--amber-deep` | `#8A5A16` | amber on cream, links (about 5:1 on cream, so check at build) |
| `--fox` | `rgba(150,95,40,.12)` | foxing spots |

**Type**
- Newsreader (Google Fonts, variable, italic axis, opsz): titles, Latin names, plate numbers. Weights 300 to 500. Request `ital,opsz,wght`.
- Work Sans (Google Fonts, variable): notes, facts, tables, UI. Weights 400 and 500.
- Homemade Apple (Google Fonts): marginalia only. Never longer than 12 words. Its colour is `#4A3A5A`? No: use `--ink-soft` on cream and `--amber` on umber, so it stays one colour family. Fallback `cursive`. Set `font-size` at 15 to 17 px minimum, since the face is thin, with `line-height` 1.5. Marginalia are never the only carrier of a fact, and each repeats information the main text already has.
- Scale:
  - Display: `clamp(3.5rem, 2rem + 8vw, 9rem)`, Newsreader italic 300, tracking -0.02em, leading 0.95.
  - Plate Latin name: `clamp(1.75rem, 1.2rem + 2vw, 3rem)`, italic 400.
  - Plate number: `clamp(3rem, 2rem + 4vw, 6rem)`, roman 300, `font-variant-numeric: oldstyle-nums`.
  - Body: `clamp(1rem, .95rem + .2vw, 1.125rem)`, Work Sans 400, leading 1.6.
  - Small caps label: `.75rem`, Work Sans 500, tracking 0.14em, uppercase.
  - Marginalia: `clamp(1rem, .95rem + .3vw, 1.2rem)`.
- Spacing: 4, 8, 12, 16, 24, 40, 64, 96, 160 px.
- Radii: 0 on plates. 2px on inputs. No pill shapes. Paper has no radius, and corners get a tiny clip-path chip of 6px on one corner only.
- Borders: 1px `rgba(36,26,18,.35)` hairlines on cream, double-rule (3px gap) at plate head.
- Easing and time: `--ease-grow: cubic-bezier(.22,.61,.36,1)`; durations 600 ms (UI), 1000 ms (reveals), 1400 ms (connector), 2400 ms (hero drawing). No bounce and no overshoot.

## 6. Copy deck
- **Title:** Underbough
- **Hero line:** A field guide you read sideways.
- **Hero sub:** Guided foraging walks through the beech hangers and wet oak woods of the Underbough valley, and a plate-by-plate guide to the fungi we meet there.
- **Hint:** Turn the page →
- **Marginalia (hero):** go slowly, look under things.
- **Nav:** Index · (sheet) Plates, Walks, Enquire, Colophon
- **Intro strip titles/body:**
  - *How a walk runs.* Three hours, eight people, one leader. We walk perhaps two miles. We stop forty times. We pick very little.
  - *What the guide is.* Twelve plates of species we find most often in this valley. Each shows habit, gills or pores, spore print, season and the look-alikes that cause trouble.
  - *What we keep back.* Grid references. A patch that is named in public is a patch that is gone by October.
- **Plates (3 written in full, rest follow this format):**
  - 01 *Boletus edulis*. Penny bun. "Cap the colour of a bread crust. Pores white, then olive." Habitat: beech and oak, on acid soil. Season: Aug to Nov. Spore print: olive-brown. Note: "pores, not gills. check the stem net."
  - 03 *Amanita muscaria*. Fly agaric. "The white warts wash off in rain. The ring stays." Habitat: birch. Season: Sep to Nov. Spore print: white. Note: "looks like a story. is a poison."
  - 06 *Lepista nuda*. Wood blewit. "Lilac gills, a faint smell of orange peel." Habitat: leaf litter. Season: Oct to Dec. Spore print: pale pink. Note: "don't confuse with Cortinarius. rusty print = no."
  - Remaining species 02, 04, 05, 07 to 12 follow the same fields. The Builder writes 2 sentences each, and does not give cooking or edibility advice beyond "Check with an expert".
- **Walks section title:** Walks, autumn and winter
- **Rows (invented):**
  - Sat 10 Oct, Beech hanger, Hollow Lane gate, 3 h, 3 places left, £38
  - Sat 24 Oct, Wet oak and fen edge, Mill Bridge car park, 3 h, 6 left, £38
  - Sun 8 Nov, Winter fungi and lichens, Church stile, 2.5 h, 2 left, £32
  - Sat 5 Dec, Wood blewit and velvet shank, Hollow Lane gate, 2.5 h, 8 left, £32
- **Enquiry title:** Ask for a place on a walk
- **Enquiry sub:** We reply within two days. Eight people at most. Sturdy boots, a basket, a small knife if you have one.
- **Your walk panel:** Your walk so far / "You rested on plates 01, 03 and 06." / Empty state: "Rest your cursor on a plate (or tap and hold) and the threads begin." / Button: Clear my walk
- **Form labels:** Your name, Email, Group size, Preferred walk. **Submit:** Send enquiry. **Confirmation:** "Thank you. We will write back within two days. Your walk list has been sent with it."
- **Safety line (above rail):** Illustrative plates, not for field identification. Never eat a fungus on a guide's word, ours included.
- **Footer:** Underbough Field Mycology · Hollow Lane, Underbough Valley (invented) · Set in Newsreader, Work Sans and Homemade Apple · "Take it to someone who can hold it."

## 7. Page structure
| # | Section | 1440 | 390 |
|---|---|---|---|
| 1 | Nav bar (wordmark, Index) | 72px fixed | same, 56px |
| 2 | Hero frontispiece | 100svh | text then drawing, about 120svh, drawing smaller |
| 3 | Intro strip, 3 columns | about 560px | 1 column, about 900px |
| 4 | Folio rail: 12 plates plus a colophon plate, horizontal | about 100svh − 72 (min 640px), each plate 980px wide | about 86vw wide plates, each about 760px tall, stacked figure above text, swipe |
| 5 | Walks table | about 640px | rows become stacked blocks (date and walk, then details), about 1000px |
| 6 | Enquiry and Your walk | about 760px | stacked, about 1100px |
| 7 | Footer | about 320px | about 460px |

Mobile checks: no horizontal page scroll at 360 px. Only `#folio` scrolls horizontally, and it has `overscroll-behavior-x: contain`. The network SVG lives inside the scroller. No JS-placed absolutely positioned labels outside the scroller. The "Plate 04 / 12" status is in normal flow and fixed to the bottom with `inset-inline:0`, never wider than the viewport. The mobile nav holds the wordmark and Index and nothing else.

## 8. Watch list
- **Earthy palette on a generic layout:** the sideways folio, plate numbering and marginalia carry the idea. Do not turn the plates into rounded cards on a carousel. They are square-cornered sheets with double-ruled headings.
- **Wheel hijack:** it only applies at 900px and over, only when the pointer is over the rail, and it releases at both ends. Buttons and keyboard offer the same control.
- **Handwriting overuse:** Homemade Apple is limited to marginalia, at most 12 words, one per plate, and the page works without it.
- **Network looks like a particle effect:** keep it fine (under 1.1px), amber, slow, with real anchors and a meaning (a visited list). No glow, no blur.
- **Illustrations look like clip-art:** use irregular stroke widths, offset hatching and `feTurbulence` displacement at scale 1.5 on the outlines, applied once as a filter on the figure group. Without the filter, the strokes still read.
- **Unreadable thin script and dim text:** check 4.5:1 for every text colour, and `--amber-deep` on cream.
- **Food-safety:** the copy never claims a species is safe to eat. The disclaimer appears above the rail and in the colophon.
- **Mobile nav crowding (past Critic bug):** wordmark plus one Index control only.
- **JS-placed labels widening the page (past Critic bug):** every JS-created node lives inside `overflow:hidden` containers. Test at 360px.
- **Data attributes:** use `data-plate`, `data-visited` and `data-anchor` consistently, and check that every CSS selector and JS query uses the same names.
- **Reduced motion and no JS:** covered in section 4. Provide visible `:focus-visible` rings in amber, 2px, offset 3px, and close the Index sheet on Esc.
- **Distinct from Seed Packets:** dark umber, horizontal, no kraft envelope, no grid of cards, and no CSS 3D flaps.
