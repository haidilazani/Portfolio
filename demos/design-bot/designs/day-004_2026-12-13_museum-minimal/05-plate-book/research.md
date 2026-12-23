# Plate Book — Studio Ibarra Editions

Research note: web search returned mostly summaries (web.dev snap patterns, Ryan Mulligan's keyboard-nav post, publisher catalogue pages). I read summaries, not full pages. Techniques below are standard platform features (scroll-snap, Pointer Events, transforms), so feasibility risk is low.

## 1. Concept

The whole site is one book: a 16-folio sampler of Studio Ibarra's new monograph *Tide Tables* by Noemí Aranda, with the publisher's catalogue as its contents page and the order form as its last page. There is no scrolling and no chrome. The interface is two facing pages, folio numbers in the lower corners, a running head, and a single hairline gutter. Turning is a flat slide. The visitor will remember that the only coloured thing on the page is the vermilion folio number, which marks where you are the way a thumb does in a real book.

## 2. References (ideas borrowed, not code)

| Source | Take | Do differently |
|---|---|---|
| web.dev "Building a tabs component" https://web.dev/articles/building/a-tabs-component | Horizontal `scroll-snap-type: x mandatory` track with full-width children is the no-JS base. | Use it only as the fallback. With JS, switch to a transform track so drag and keys share one code path. |
| Ryan Mulligan, "Horizontal scroll list and custom keyboard navigation" https://ryanmulligan.dev/blog/project-keyboard-navigation/ | Bind arrow keys on a focusable scroller. | Bind on `document`, with the stage as `role="region"` and a live region announcing "Pages 4–5 of 15". |
| Publisher catalogues (Phaidon https://www.phaidon.com/about-phaidon/, Art/Books https://artbook.com) | Catalogue as a contents list: number, author, title, year, extent. | Put it inside the book as folio-linked contents, not a product grid. |
| Munch Museum publishing https://munchmuseet.no/en/about/publishing/award-winning-book-design | Book design as the argument. | Keep the book's own grammar: folios, running heads, outer-margin captions. |
| Past run, Horizontal scroll-snap folio rail (8.38) | Snap track reliability. | One page unit, no rail of thumbnails. |

Differentiation from today's four: Hang Height is a sideways wall, Accession Register is a table, Lights Down is dark and full-bleed, Rope Line is a map. Plate Book is bright paper, two facing pages, no scroll, no cursor effect, no typed jump.

## 3. Component plan (all invented; no library components)

**Stage.** `100dvh`, paper `#F3F1EA`, no page scroll on desktop. Track of pages, each `50vw` on desktop and `100vw` below 760px. Offscreen spreads get `inert` and `aria-hidden`.

**Running head (top, 12px Hanken uppercase).** Left: "Tide Tables · Aranda". Right: two text buttons, "Contents" (jumps to p.2) and "Order" (jumps to p.15). Each is 44px high with a 1px underline on focus and hover. On 390 the left text becomes "Ibarra" only and the buttons stay, so the bar fits with no wordmark clash. This addresses the past tight-nav bug.

**Folios (bottom corners).** Left page folio bottom-left, right page folio bottom-right, each a `<button>` (the left one turns back, the right one turns forward). Hanken 600, 24–28px, tabular. The vermilion one is the page just turned to: right folio after forward, left folio after back. The other is black. A 1px vermilion underline sits under the active number only.

**Gutter.** One fixed overlay, `pointer-events:none`, at the centre: a 1px line `rgba(10,10,10,.35)` plus a 28px-wide gradient on each side (`rgba(10,10,10,.16)` fading to transparent, left side mirrored). It is the only shadow in the design. Hidden below 760px.

**Spreads (S0–S7):**
- **S0, p.0|1, Cover.** Left: blank paper with tiny colophon line ("Studio Ibarra Editions, Porto"). Right: title *Tide Tables* in 7rem Hanken 700, -0.05em, author, "Monograph, 96 pp", and a tall bar plate (SVG bands). Hint: "Press → or drag to open".
- **S1, pp.2|3, Contents and note.** Left: the five catalogue titles as a ruled list (number, title, author, year, folio, with 1px rules between rows). Row 1 links to p.4. Others are marked "Catalogue only" and expand to a two-line description in place, with no layout shift because the row height is reserved. Right: a 90-word note from the publisher.
- **S2, pp.4|5, Two plates.** Left: Plate 1 (ink bands). Right: Plate 2 (ochre disc). Each plate is about 600×750 with a caption in the outer margin column.
- **S3, pp.6|7, Double-page plate.** One contour-field SVG across the gutter. The gutter overlay lies on top, as in a real book. Caption at the bottom-right outer margin.
- **S4, pp.8|9, Essay and small plate.** Left: pull sentence in Hanken 600 at 2.25rem plus 3 short Caslon paragraphs. Right: Plate 3, a small halftone grid (about 320×400) sitting low on a large white page. This is the "hang" rhythm break.
- **S5, pp.10|11, Two plates.** Plate 4 (torn strips) and Plate 5 (slate and bone diptych crop).
- **S6, pp.12|13, Specification and last plate.** Left: spec table. Right: Plate 6, a single black rectangle with grain.
- **S7, pp.14|15, Colophon and order.** Left: colophon (set in Hanken Grotesk and Libre Caslon, printed Porto). Right: price €68, edition of 1,200, button "Reserve a copy" (a `mailto:` link) and the line "Ships from Porto in the first week of March."

**Plates, all made in the browser.** Inline SVG with fixed `viewBox` plus `aspect-ratio`, so there is no shift.
1. Ink bands: 31 `<rect>`s of varying height in blacks and slate `#5B6770`, with `feTurbulence` (baseFrequency .012 x, .6 y) feDisplacementMap scale 6 for wet edges.
2. Disc: ochre `#B8892F` circle on bone `#E6E1D3`, edge roughened with the same displacement, `feTurbulence` fractalNoise multiplied for cotton-rag grain.
3. Contour field (double): about 40 stacked sine paths generated in a build-time JS snippet and inlined, stroke 1px, black on bone.
4. Halftone grid: 7×9 circles with radius from a fixed array.
5. Torn strips: 9 polygons with jittered edges (hand-written points).
6. Black rectangle: `#0A0A0A` with subtle noise filter on a bone mat.
Filters run once and are never animated.

**Footer.** There is none. The last spread is the footer. Its bottom line: "© 2026 Studio Ibarra Editions · Rua das Flores 41, Porto · info@ibarra-editions.example".

## 4. Signature interaction: the flat spread turn

1. On load JS adds `.is-js` to `<html>`. Without it, the track is `overflow-x:auto; scroll-snap-type:x mandatory` and each spread is a snap point, so a no-JS reader still works. With `.is-js` the track is `overflow:hidden` and moved by `transform: translateX()`.
2. State is `spread` (0–7). Page width `W = 50vw` on desktop with step 2, or `100vw` on mobile with step 1. `translateX = -(spread × step × W)`.
3. Keys: ← and → turn, Home goes to the cover, End goes to the order page, and PageUp and PageDown turn too. Keys are ignored when the focus is on an input.
4. Drag: `pointerdown` on the stage (ignoring links and buttons) sets `touch-action: pan-y`. `pointermove` after a 6px horizontal threshold sets the track to base + dx (clamped, with rubber-band resistance at the ends). On release, turn if |dx| > 18% of W or velocity > 0.5 px/ms, otherwise snap back.
5. The transition is `transform 560ms cubic-bezier(.22,.8,.18,1)`. Release snap-back is 380ms. `will-change: transform` is set only during the transition.
6. The vermilion folio switches class on `transitionstart`. The active folio gets `data-current`.
7. The hash updates (`#p6`) via `history.replaceState`, so a link opens the right spread.
8. A visually hidden `aria-live="polite"` region reads "Pages 6 and 7 of 15".
9. Reduced motion: transition 0ms and the new spread fades in over 120ms opacity. Drag still works, with no rubber-band.
10. Fallback if pointer events fail: the folio buttons and keys still turn.

## 5. Design tokens

**Colour**
- Paper `#F3F1EA`: page.
- Bone `#E6E1D3`: plate ground.
- Ink `#0A0A0A`: text, rules, plates.
- Ink-2 `#3A3833` (about 10:1 on paper): secondary text. No light greys for text.
- Slate `#5B6770`: plate colour only.
- Ochre `#B8892F`: plate 2 only (the work, not the interface).
- Vermilion `#EE3A10` (about 3.4:1 on paper): used only on the current folio, at 24px or larger and weight 600, which counts as large text. Check with a contrast tool before shipping. Nothing else uses it.

**Type**
- Hanken Grotesk (Google Fonts, variable 100–900): display, headings, folios, labels.
- Libre Caslon Text (Google Fonts, 400, 400i, 700): body and captions.
- Display: `clamp(3rem, 2rem + 4.2vw, 6.5rem)`, 700, -0.05em, line-height .9.
- Spread title: `clamp(1.5rem, 1.2rem + 1vw, 2.25rem)`, 600, -0.03em.
- Body (Caslon 400): `clamp(1rem, .95rem + .15vw, 1.0625rem)`/1.55, max 54ch.
- Caption (Caslon 400 italic): `clamp(.8125rem, .78rem + .1vw, .875rem)`/1.4, in Ink.
- Label (Hanken 500 uppercase): `.75rem`, +0.06em.
- Folio (Hanken 600): `clamp(1.5rem, 1.3rem + .5vw, 1.75rem)`, `font-variant-numeric: tabular-nums`. If Hanken lacks `tnum`, set folios in a `ch`-wide right-aligned box and verify.

**Spacing** (4px base): 4, 8, 12, 16, 24, 32, 48, 64, 96. Page padding is top 64, bottom 72, gutter side 16, outer side 24. Caption column is `clamp(6.5rem, 8vw, 8rem)`.
**Radii** are 0 everywhere. **Borders** are 1px Ink. Rules between list rows are 1px at 100% Ink.
**Motion**: page turn 560ms `cubic-bezier(.22,.8,.18,1)`; snap-back 380ms the same curve; hover 120ms linear; fade 120ms.

## 6. Copy deck

- **Running head**: Tide Tables · Aranda / Contents / Order.
- **Cover**: *Tide Tables*. Noemí Aranda. Monograph, 96 pages, 24 × 32 cm. Studio Ibarra Editions, Porto. Hint: "Press → or drag to open."
- **S1 title**: "In print".
 - 01 Tide Tables, Noemí Aranda, 2026, p.4
 - 02 Forty Doors, Ilse Vermeulen, 2025
 - 03 The Grey Index, Tomás Quiroga, 2025
 - 04 Lamp Black, Yoo-jin Seo, 2024
 - 05 Notes for a Wall, Ibarra & Ndlovu, 2023, out of print
- **Note**: "Noemí Aranda spent eleven winters photographing and then inking the tide tables posted at the harbour in Aveiro. The book prints 44 of the sheets at the size she made them, on uncoated cotton stock, with nothing laid over the ink. We have kept the captions in the margin so the pages can stay quiet."
- **Captions** (Caslon italic):
 - "Pl. 1. Tide Table, Ría de Aveiro, 2019. Ink on cotton rag, 76 × 61 cm."
 - "Pl. 2. Low Water (Ochre), 2021. Gouache on rag, 61 × 61 cm."
 - "Pl. 3–4. Contour Field, 2022. Pen on vellum, two sheets, 61 × 91 cm each."
 - "Pl. 5. Ledger, 2023. Ink on rag, 40 × 51 cm."
 - "Pl. 6. Strips, 2023. Torn paper on board, 64 × 50 cm."
 - "Pl. 7. Slack Water (Black), 2024. Ink on rag, 76 × 61 cm."
- **Essay pull sentence**: "The sea does not repeat itself. The table says it will."
- **Essay body**: "Each sheet begins as a column of numbers. Aranda keeps the columns and lets the numbers go, so what stays is the rhythm: a high, a low, a long pause at slack water. Look at the black plate on p.13 for a long time. It is the pause."
- **Spec (p.12)**: Format 24 × 32 cm, portrait. Extent 96 pp, 44 plates. Paper: Munken Pure 150 g, uncoated. Binding: sewn, exposed spine. Edition: 1,200, numbered. Language: English and Portuguese.
- **Order (p.15)**: "€68. Edition of 1,200." Button "Reserve a copy". Line "Ships from Porto in the first week of March. Payment by invoice."
- **Colophon**: "Set in Hanken Grotesk and Libre Caslon Text. Printed in Porto on uncoated stock. Plates were scanned at 1,200 dpi."
- **Footer line**: © 2026 Studio Ibarra Editions · Rua das Flores 41, Porto · info@ibarra-editions.example.

## 7. Page structure

Desktop 1440×900, one viewport, no scroll. Each of 8 spreads is 1440×900. Mobile 390×844: each of the 16 pages is a full-screen page, with the pairs split in two.

| Spread | Desktop | At 390 |
|---|---|---|
| S0 cover | blank + cover | cover alone, p.0 skipped |
| S1 contents / note | two pages | contents page, then note page |
| S2 two plates | 2 × (600×750 plate + caption column) | each plate full-bleed 390×520 (about 62% of height), caption beneath |
| S3 double plate | one SVG across 1440 | split into two 390 crops (SVG `preserveAspectRatio` slice), p.6 then p.7 |
| S4 essay / small plate | text left, small plate right | text page, then small plate centred low |
| S5 two plates | as S2 | as S2 |
| S6 spec / black plate | table left, rectangle right | spec stacks as a definition list |
| S7 colophon / order | two pages | colophon page, then order page |

At 390 the gutter overlay is hidden, the running head is "Ibarra · Contents · Order", and the folio sits at the lower corner of each single page, with the vermilion one being the current page.

## 8. Watch list

- **Looks like a flipbook widget.** No 3D, no curl, no paper-texture skeuomorphism, no page edges. Only a flat slide and one gutter line.
- **Empty minimalism.** Every page needs one of: plate, caption, folio, running head. The white on S4 is deliberate and must hold a single small plate low on the page.
- **Grey caption trap.** Captions are Ink at 13px minimum, never light grey.
- **Vermilion creeping.** It is allowed on the current folio and its underline only. No buttons, links or hover states.
- **Mobile nav tightness.** No wordmark on 390. Two buttons of 44px in the running head.
- **Overflow from JS-positioned parts.** Nothing is absolutely positioned by JS except the track transform. The track is `overflow:hidden` on a `100vw` stage with `min-width:0`.
- **Layout shift.** Plates have fixed viewBox and `aspect-ratio`. The expanding contents rows have reserved height.
- **Keyboard traps.** Offscreen spreads are `inert`. Folio buttons and running head buttons are real `<button>`s with a visible 2px Ink focus outline offset 3px. Skip link goes to the stage.
- **Looks like the other four.** No sideways scroll wall, no table, no cursor effect, no dark room, no map. Bright paper plus facing pages is the thumbnail identity.
- **Filter performance.** Run each `feTurbulence` once on static SVG, never animate, and cap at 6 plates.
