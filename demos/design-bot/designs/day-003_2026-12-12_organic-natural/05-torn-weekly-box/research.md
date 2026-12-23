# Torn Weekly Box: Tilth & Tuesday Farm Share

## 1. Concept

Tilth & Tuesday is a 14-acre regenerative vegetable farm on a river floodplain. It sells a weekly box, picked up on Tuesdays. The whole page is one cream tabletop. Torn-paper vegetables lie scattered on it. You drag them into a kraft paper box, and the farmer's handwritten note rewrites itself to describe the box you built, with advice on how to cook it and where on the farm each crop grew.

**Remember:** you pack the box and Mags, the farmer, answers in pen. She says things like "Beets and chard share a pan. Cook the stems first."

**Why it is not generic.** There are no sections, cards or dividers. Paper scraps overlap and drift from one zone to the next. The only colour-blocked containers are torn pieces. The page is light, with cream, beet, squash and chard, so at thumbnail size it differs from the dark umber, kraft grid, linen strips and deep-sea designs already made today.

## 2. References

Honest note: the search tools returned result lists, not full pages. I opened none of these pages. Everything below comes from search summaries plus my own knowledge of the techniques.

| Source | Take | Do differently |
|---|---|---|
| Adobe Terra Memory microtrend, https://www.adobe.com/express/learn/blog/microtrend-terra-memory | Uneven cut-outs, torn edges and collage as a 2026 vocabulary. | Trend pieces stay decorative. Here every scrap is a real product (a vegetable you can pack) and the paper edge carries the meaning. |
| NN/g, "Handmade designs", https://nngroup.com/articles/handmade-designs | Handmade warmth must not hide the real product. | The box contents, price, pickup day and size always stay in plain Outfit. The collage is the interface, not a cover over it. |
| Codrops, SVG feTurbulence texture, https://tympanus.net/codrops/2019/02/19/svg-filter-effects-creating-texture-with-feturbulence/ | `feTurbulence` as a static paper-grain data-URI, plus `feDisplacementMap` to wobble the strokes. | Use it only on static things (grain, map strokes). Do not filter the dragged pieces, because that is a performance risk. |
| CodePen and gist torn-edge examples from the search (clip-path polygon with many jittered vertices; `feTurbulence` + `feDisplacementMap` at scale about 10, baseFrequency 0.05) | Both techniques exist and work. | Seeded polygon generated in JS, so every torn edge is unique but stable between renders. Layer a pale fibre sheet under the colour face to fake the white torn core. These pens add no shadow, so the shadow goes on a wrapper (see Component plan). |
| MDN: `box-shadow` is clipped by `clip-path` | Shadows must live on a parent. | `filter: drop-shadow()` on the wrapper follows the clipped shape, because filters apply after the child's clip. |
| Chrome developer guidance on drag, plus the W3C WCAG 2.2 pages for 2.5.7 Dragging Movements | Use Pointer Events, not the HTML Drag API, which does not fire on touch. Scope `touch-action: none` to a small handle. Track one `pointerId`. Dragging needs a single-pointer, non-drag alternative as well as keyboard. | Tap "Add" button on every piece, keyboard Enter and Space, and a remove button in the box. Dragging is an enhancement. |
| Past Mycelium Plates (8.38): the idea of saved state in sessionStorage and a pointer-driven reveal | Remember the box across reloads. | Different mechanism and a light palette. State is the box, not a trail. |

## 3. Component plan

Global building blocks:
- **TornPiece, the signature component.** Markup is `div.piece` (wrapper) > `div.piece__fibre` + `div.piece__face` + `svg.piece__art` + `span.piece__tape` (label) + `button.piece__add`.
  - `.piece` carries `filter: drop-shadow(0 1px 0 rgb(59 42 32 / .18)) drop-shadow(0 7px 9px rgb(59 42 32 / .22))`.
  - `.piece__fibre` is pale `#FBF7EC` and clipped by polygon A.
  - `.piece__face` is the colour sheet, clipped by polygon B. B is inset about 1.2–2% from A on the torn sides. A thin fibre rim shows there.
  - Polygons come from `tornPoly(seed)`. It uses mulberry32 seeded by the vegetable id. It walks each edge with 26–34 vertices and jitters 0–2.2% inward. Corners stay fixed. On the long tear edges it adds a bite every 4–6 points. It sets `style="clip-path: polygon(...)"`.
  - Fallback: with no JS, CSS holds a hand-written default polygon per piece through a `--tear-a` and `--tear-b` custom property, so edges stay torn.
- **Veg art.** Each is an inline SVG cut-paper silhouette made of 2–3 flat paths. A second path is offset 2px in a darker tone to look misregistered. Nothing is an image. Pieces (10):
  1. Beet: round `#8E1B4E` body, a tail and three stems, on a blush sheet.
  2. Rainbow chard: fan of leaves with magenta, orange and yellow ribs, on a green sheet.
  3. Delicata squash: oblong with stripe cut-outs, on an orange sheet.
  4. Lacinato kale: a long frilled leaf drawn with a zigzag path, on a deep green sheet.
  5. Leeks: three long white-and-green bars.
  6. Carrots: a bunch of three wedges with fronds.
  7. Radishes: two circles, red with white tails.
  8. Garlic: a bulb with a papery top.
  9. Yukon potatoes: three lumpy ovals with eye dots, on a soil-brown sheet.
  10. Sage: a sprig of three oval leaves.
- **Paper grain.** `body::after` is `position: fixed; inset: 0; pointer-events: none; opacity: .09; mix-blend-mode: multiply`, with an inline SVG `feTurbulence` (fractalNoise, baseFrequency .8, 2 octaves) as a data-URI background. It is static, not animated, and it never covers body text enough to hurt contrast.
- **Hand-drawn lines.** Use `feDisplacementMap` (scale 2, baseFrequency .03) on strokes of the map and the box outline only.
- **No-boundary technique.** There are no `<hr>`, borders or background bands. Zones are CSS grids whose scraps get negative margins (-60 to -120px) so they overlap the next zone. Each scrap has a rotation of -4° to 4°, and no two neighbours rotate the same way. The paper background is continuous.

**Hero (the tabletop).**
- Layout at 1440: 2-column grid, `1fr 400px`. On the left, a big torn newsprint sheet (`#FBF7EC`, rotated -1.5°) holds the H1 in Bitter 800. A masking-tape strip crosses a corner. A second smaller scrap sits behind with the intro line and plan facts in Outfit.
- Under the headline, the 10 vegetable pieces are scattered in an irregular 5×2 layout (hand-set `translate` and `rotate` per piece, not a uniform grid) starting at about y=560.
- On the right, a sticky column (`position: sticky; top: 24px`) holds the box and, under it, the note. See below.
- Interaction: on load, pieces ease in one at a time. Each starts at `translateY(18px) rotate(+3deg)`, opacity 0, and settles over 1100ms with a 90ms stagger. Reduced motion shows the final state.

**Navigation.**
- Wordmark "Tilth & Tuesday" in Bitter, plus one "Menu" button. Nothing else at 390 (a past Critic bug was a crowded mobile nav).
- At desktop it is a torn strip of cream paper pinned at the top with 4 text links (The box, The map, The week, Sign up) and a beet pill "Join the list". The nav scraps scroll away. Only a small wordmark stays, in a sticky top-left tape label.
- The menu opens as a torn sheet that slides down over 700ms. It closes on Escape and on link click. Focus goes to the first link on open and returns to the button on close. Add a skip link.

**The box (sticky, right column on desktop).**
- Top-down kraft box (`#C9A97A` with a darker `#A8845A` inner shadow), drawn in SVG, with 8 compartments in a 4×2 layout. A hand-drawn dashed outline with displacement shows each empty slot.
- Counter in Outfit: "3 of 8 in the box".
- Drop target is the whole box rect, padded 24px. While a piece hovers over it, the box lid flaps (two SVG paths) rotate open 6° over 600ms, and slots brighten.
- A dropped piece is placed in the next empty slot at scale .5 with a tiny random rotation. It settles over 900ms with ease-out, and its shadow shrinks.
- Tap a piece inside the box to take it out. It returns to the table where it was over 900ms. There is also a "Clear the box" text button.

**Farmer's note (beside or under the box).**
- A lined sheet (`#FFFDF5`, ruled lines in `#C9D6D0`), taped on. It is written in Gaegu 700 at about 26px, in `#2A3B6B`-free ink colour: use `#3B2A20`.
- The note is composed from per-vegetable lines plus a few combo lines (see the copy deck). Each new line is revealed left to right with `clip-path: inset(0 100% 0 0)` going to `inset(0)` over 1200ms. Removed lines fade over 600ms. Lines that stay do not re-animate.
- The note region is `aria-live="polite"`. A separate visually hidden status says "Beets added. 3 of 8 in the box."
- Ink is soil brown, so contrast with the cream sheet is above 10:1.

**"Where it grew" farm map.**
- An overlapping scrap of cream map paper, tilted 1.2°, with an SVG map: 10 wobbly bed shapes in two rows, a barn rectangle, a hoop house, a river drawn as two hand-wobbled lines with hatching, and a hand-drawn compass. Bed numbers are in Gaegu.
- When a vegetable is in the box, its bed fills with that vegetable's colour at .85 opacity over 1200ms and gets a small stroke-dashoffset "scribble" fill (hatching lines drawing in). When it leaves, the fill fades out.
- On first view, bed outlines draw in via `stroke-dashoffset`, 1400ms, staggered. Reduced motion shows the final drawing.
- The caption names the beds picked: "Beds 2, 4 and 7 today."

**The week (how it works).**
- A long torn receipt strip, vertical on mobile and slightly diagonal on desktop. It has 4 stops with hand-written times: Sat, Mon, Tue, Next Tue. Not icon cards.
- Interaction: the strip's pencil line draws down as you scroll, using `animation-timeline: view()` where supported. Fallback: an IntersectionObserver that adds a class so a CSS transition draws it. Without either, it is fully drawn.

**Plans.**
- Three torn order slips at different angles, pinned over each other by tape. Each has a name, price, size and a plain line.
- "Join" opens the form. Form fields (name, email, size) are in Outfit with a bottom border only, on a torn paper sheet. The button label is "Save this box as my first week".

**Footer.**
- A kraft strip with a torn top edge (the same `tornPoly` function, `clip-path`). Soil-brown `#3B2A20` text area below. It has the address, pickup hours, a short thank-you, and the wordmark very large in Bitter, cropped at the bottom edge.

## 4. Signature interaction: drag vegetables into the box

1. Each piece has a grip: a small piece of tape at its top edge, 44×28px. Only the grip has `touch-action: none`. The rest of the piece scrolls normally on touch.
2. `pointerdown` on the grip records the `pointerId`, calls `setPointerCapture`, and measures the offset between the pointer and the piece. It then sets the piece's `z-index` high and adds `is-lifted`. That class raises the scale to 1.05, straightens the rotation, and deepens the shadow (`drop-shadow(0 20px 22px ...)`) over 500ms. The piece follows the pointer using `transform: translate3d`, updated in `requestAnimationFrame`. It ignores other pointers.
3. While over the box (a rect test on each frame), the box adds `is-ready` (lid flaps open 6°, empty slots brighten).
4. `pointerup` over the box: the piece flies to the next empty slot and settles. Its scale goes to .5 and its rotation to a random value in ±6°. The shadow shrinks. This takes 900ms with `cubic-bezier(.22,.61,.36,1)`. The pointer capture is released. The counter updates, the map bed fills, and the note's new line starts to reveal.
5. `pointerup` elsewhere: the piece goes back to its resting place over 900ms with the same easing. It does not bounce or snap.
6. If the box already has 8, the piece goes back and the note says "That's eight. Swap one out." The counter stays at 8.
7. State is saved in `sessionStorage` (`tt-box`) as a list of ids. On load, the box is rebuilt with no animation.
8. **Non-drag paths (WCAG 2.5.7).** Every piece has an "Add to box" button (the "+" on the piece, a 44×44 target). It does the same as a drop. Keyboard: Tab to the button, then Enter or Space. In the box, each item is a button with "Remove beets from the box". On mobile the tray (below) is the target for both drag and tap.
9. **Reduced motion.** Pieces appear in place instantly. No lift animation. The note lines appear at once. Dragging still works, because the piece follows the pointer and there is no easing.
10. **No JS.** The page shows a pre-filled sample box with 6 vegetables and the matching note, all statically written in the HTML. Pieces stay on the table with no buttons.

**Mobile tray (390).** The box and note move into a bottom tray that is fixed (`position: fixed; bottom: 0`) and collapsed to a 64px bar. The bar reads "Your box · 3 of 8" with an "Open" button. Opening shows a sheet up to 72vh with the box and note. Respect `env(safe-area-inset-bottom)`. The page body has bottom padding so the tray covers nothing. Do not position anything with JS coordinates outside the viewport. Put `overflow-x: clip` on `html` and `body`, and test at 360px with no horizontal scroll.

## 5. Design tokens

**Colour**

| Token | Hex | Role |
|---|---|---|
| `--newsprint` | `#F2EAD7` | Page tabletop |
| `--newsprint-lite` | `#FBF7EC` | Torn fibre and big sheets |
| `--paper-note` | `#FFFDF5` | Farmer's note sheet |
| `--beet` | `#8E1B4E` | Primary accent, links, CTA fill (white text 8.6:1) |
| `--beet-deep` | `#6B1239` | Hover |
| `--squash` | `#D9801F` | Fills and sheets only. Never small text on cream. |
| `--chard` | `#3F7D4B` | Fills, map beds, focus-free accents |
| `--chard-deep` | `#2C5A36` | Green text, 7:1 on cream |
| `--soil` | `#3B2A20` | Body text and ink (about 11:1 on newsprint) |
| `--kraft` | `#C9A97A` | The box, footer top |
| `--kraft-deep` | `#A8845A` | Box inner shadow |
| `--rule` | `#C9D6D0` | Note ruling |
| `--focus` | `#1F5FBF` | Focus ring, 3px with 3px offset. It is the one cool colour, kept for accessibility. |

Dark text on `--squash` is `#2A211B` (about 6:1). Pale-sheet colours for pieces: blush `#E9C9C4`, sage `#CFDDBF`, butter `#F0D9A0`, bark `#8A6A4F` with cream label.

**Type** (Bunny Fonts or Google Fonts; link with `display=swap`)
- Bitter (variable 100–900), Google Fonts. Headlines at 800, tracking -0.015em. H1: `clamp(2.9rem, 1.6rem + 5.6vw, 6.4rem)`, line-height .98. H2: `clamp(1.9rem, 1.2rem + 2.6vw, 3.4rem)`. H3: `clamp(1.3rem, 1.1rem + .8vw, 1.8rem)`.
- Outfit (variable 300–700), Google Fonts. Body at 400, `clamp(1rem, .96rem + .2vw, 1.125rem)`, line-height 1.6. Labels at 600, 0.78rem, uppercase, tracking .1em.
- Gaegu (400, 700), Google Fonts. Note: `clamp(1.35rem, 1.2rem + .6vw, 1.75rem)`, line-height 1.55 (match the ruling at 30px). Tape labels: 1.1rem.
- Do not repeat Fraunces, Instrument Sans, Archivo, Martian Mono, Geist or Young Serif.

**Spacing** (in rem): 0.25, 0.5, 0.75, 1, 1.5, 2.5, 4, 6, 9. Overlap margins are -3.75rem to -7.5rem.

**Radii:** 0 on paper (torn edges only). Buttons are `2px` with a small `border-radius: 255px 15px 225px 15px / 15px 225px 15px 255px` hand-drawn feel for the CTA only. Form fields have no radius.

**Borders:** none on layout. A 1.5px dashed `--soil` at .5 opacity for the empty slots, and a 2px solid `--soil` underline for form fields.

**Shadows (paper):** rest `drop-shadow(0 1px 0 rgb(59 42 32/.18)) drop-shadow(0 7px 9px rgb(59 42 32/.22))`. Lifted `drop-shadow(0 20px 22px rgb(59 42 32/.28))`.

**Motion:** `--ease-grow: cubic-bezier(.22,.61,.36,1)`. Durations: hover 500ms, lift 500ms, settle 900ms, ink reveal 1200ms, map fill 1200ms, line draw 1400ms, page-in 1100ms. No bounce, spring or overshoot.

## 6. Copy deck

**Nav:** The box · The map · The week · Sign up. Menu button: "Menu". Pill: "Join the list". Skip link: "Skip to the table".

**Hero**
- Eyebrow: "Tilth & Tuesday Farm Share · 14 acres, one river"
- H1: "Build Tuesday's box."
- Sub: "Every week we cut about thirty things from the ground. Drag what you would eat into the box. Mags writes back."
- Hint under pieces: "Drag by the tape, or press +."
- Facts scrap: "Pickup Tuesday, 3–7 pm, at the barn · From $28 a week · No contract, skip any week"

**Vegetable pieces** (name, bed, note line in Gaegu):
1. Beets, Bed 4: "Beets from bed 4. Roast them whole, skins on. The skins slip off after."
2. Rainbow chard, Bed 2: "Chard, bed 2. The stems are the best part. Cook them first, leaves last."
3. Delicata squash, Bed 7: "Delicata, bed 7. Do not peel it. The skin goes soft in the oven."
4. Lacinato kale, Bed 3: "Kale, bed 3. Frost sweetened it. Strip the ribs and rub it with salt."
5. Leeks, Bed 5: "Leeks, bed 5. Wash between the layers, there is always grit."
6. Carrots, Bed 6: "Carrots, bed 6. Leave an inch of top on and they keep for weeks."
7. Radishes, Bed 1: "Radishes, bed 1. Butter, salt, bread. That is the recipe."
8. Garlic, Cured shed: "Garlic from the cured shed. Keep it in a paper bag and it lasts to March."
9. Yukon potatoes, Bed 8: "Yukons, bed 8. Dug Saturday, so they still taste of dirt in a good way."
10. Sage, Bed 9: "Sage, bed 9. Fry a few leaves in butter and go from there."

**Combo lines** (shown in addition when both are in the box):
- Beets + chard: "Beets and chard are cousins. Cook the greens in the pan you roasted the beets in."
- Beets + carrots: "Shave the beets and carrots raw with lemon. Do not overthink it."
- Delicata + sage: "Delicata and sage: brown butter, twenty minutes, dinner."
- Leeks + potatoes: "Leeks and potatoes: soup. You already know."
- Kale + garlic: "Kale and garlic in a hot pan, two minutes."
- Radishes + sage: skip. (No combo defined.)

**Note frame**
- Empty: "Tuesday, early. The box is empty. Pick what you'd actually eat and I'll tell you what to do with it. — Mags"
- With any items, opening: "Hi. Here's your week:" (stays at top)
- 1–3 items closing: "A light box. Add a few more if you cook a lot."
- 4–7 items closing: "Good box. Nothing in it will fight with anything else."
- 8 items closing: "That's eight. Heavy one. Lift with your knees. — Mags"
- Full box attempt: "That's eight. Swap one out."
- Weight line, Outfit small: "About {n × 1.3} lb in the box."

**Map section**
- H2: "Where your box grew."
- Body: "Ten beds, 14 acres, and a river that floods us every few winters and leaves silt that grows the best carrots we have. When you pack the box, the beds light up. Walk out and see them on Tuesday."
- Caption (live): "Beds 2, 4 and 7 today." Empty: "Pick something. The map will light up."
- Map labels: Barn · Hoop house · River · Bed 1–9 · Cured shed

**The week**
- H2: "How a week goes."
- Saturday, "We dig, cut and bunch. Everything is picked within 72 hours of your pickup."
- Monday, "We text you what made it. If the frost took the kale, we say so."
- Tuesday, "3–7 pm at the barn. Bring a bag or take the box. The box goes back to us."
- Next Tuesday, "Skip a week or change size. One text, no form."

**Plans**
- H2: "Two sizes. Same dirt."
- Small share: "$28 a week. Feeds two. About 8 lb, 6–8 kinds of vegetable."
- Full share: "$44 a week. Feeds four. About 14 lb, 8–10 kinds of vegetable."
- Fortnight: "$31 or $48, every other Tuesday. Same boxes, half the commitment."
- Line: "Pay by the month. Skip any week with 48 hours' notice. Workshare spots: 6, trade four hours a week for a free box."

**Form**
- H2: "Save your first week."
- Body: "We cap shares at 120 so every box gets packed by hand. Tell us what you built and Mags will pack close to it."
- Fields: Name · Email · Size (Small / Full)
- Button: "Save this box as my first week"
- Note when box is empty: "Build a box first, or just send your name and we'll pick for you."
- Thank-you: "Got it. Mags will write to you by Friday."

**Footer**
- Large wordmark: "Tilth & Tuesday"
- "Wickett Bend Road, 4 miles past the bridge. Pickup Tuesday 3–7 pm. Questions: hello@tilthandtuesday.example"
- "Grown without sprays. Fed with compost and cover crops. Cut by hand."
- Small: "Every torn edge on this page is different. We checked." (the edges are generated, so that line is true).
- "© 2026 Tilth & Tuesday Farm Share. An invented farm for a design exercise."

## 7. Page structure

Heights at 1440 wide. There are no dividers. Each zone overlaps the next by about 80–120px.

1. **Nav + hero sheet**, 0–900px. Torn nav strip, the H1 sheet, intro scrap, and the sticky box and note at right.
2. **The table**, 700–1750px. 10 pieces in the irregular 5×2 scatter with a small hint scrap ("Drag by the tape, or press +"). The box stays sticky at right.
3. **Note + map**, 1650–2650px. The sticky column ends here. The map scrap tilts in on the left and the final note state sits on the right. Map and live caption.
4. **The week**, 2550–3350px. A diagonal torn receipt strip with 4 stops. It sits beside an oversized "Tuesday" word cut out of a torn sheet in Bitter 800, `clamp(6rem, 18vw, 16rem)`, cropped.
5. **Plans + form**, 3250–4250px. Three order slips overlap at different rotations. The form sheet is under them on the right.
6. **Footer**, 4150–4800px. Kraft torn top, soil-brown lower block, cropped wordmark.

**At 390 wide**
- The nav is wordmark plus Menu only.
- H1 is about 3rem. The hero sheet is full width with 16px margins.
- The 10 pieces go into a 2-column tilted grid with small stagger offsets. Each is about 165px wide with a 44px "+" and a tape grip.
- The box and note move into the fixed bottom tray (64px collapsed, 72vh open).
- The map goes full width, and bed labels scale with the SVG `viewBox` (no JS-placed absolute labels).
- The week strip is a single column with the pencil line on the left.
- Plans stack with only 1–2° rotations, and overlaps reduce to -24px.
- No horizontal scroll at 360px. Total height is about 6200px.

## 8. Watch list

| Risk | Avoidance |
|---|---|
| Earthy palette on a standard card layout | No cards, columns of equal size, or section bands. Check that at thumbnail size you can see overlapping, tilted scraps. Vary the size, rotation and overlap of every scrap, and never put three alike in a row. |
| Torn edges look like one repeated shape | Seed each polygon by vegetable id and make each edge different. Never reuse a polygon. Mix fine fibres with larger bites. |
| Clip-path kills the shadow | Shadow is always on the wrapper through `filter: drop-shadow`. Never use `box-shadow` on a clipped element. |
| Cutesy cottagecore | Keep it flat cut-paper, newsprint and ink. Copy is dry and practical (grit, frost, lifting with your knees). No flowers, no script flourishes, no emoji. |
| Mess hides the product | Prices, pickup day and size are always set in Outfit on plain cream. Contrast over 4.5:1. The collage never sits under body text. |
| Drag is the only way in (a11y and mobile) | "+" button, keyboard, tap-to-remove, and a no-JS pre-filled box. `touch-action: none` on the tape grip only, so scrolling is not trapped. |
| Mobile nav crowding (past Critic bug) | Wordmark + Menu only. Tray replaces the sticky box. |
| JS-placed labels widening the page (past Critic bug) | No absolutely positioned JS labels. Map labels live inside the SVG viewBox. `overflow-x: clip` on html and body. Test 360px. |
| Heavy grain hurting text | A small static inline SVG at about .09 opacity, with `pointer-events: none`. Never animate it. |
| Bounce or snap | Long ease-out only, 500–1400ms. Pieces never overshoot. |
| Perf with ten filtered pieces | Only the dragged piece changes its transform. Use `will-change: transform` only while lifted. If a low-end device stutters, drop to a lighter single shadow. |
| `animation-timeline: view()` unsupported | IntersectionObserver fallback adds a class, and the final fallback is a fully drawn line. |
| Data attributes mismatched with CSS | Use `data-veg`, `data-bed`, and `data-state` only where CSS selectors target them. Verify each one by testing it (`[data-bed="4"]` on the map must match `data-bed="4"` on the piece). |
| Resembles other designs today | No kraft packet grid (kraft is only the box and footer). No horizontal scroll, no dye wash, no network and no dark mode. The palette is light with magenta, orange and green. |
