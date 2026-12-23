# Kelp Tide: Kelpwright Sea Pantry

## 1. Concept

Kelpwright Sea Pantry is one deep sea-green page, and you read it by descending. A fixed depth gauge counts from 0 m (the tide line, where the kelp is cut) to 18 m (the seabed, where the dulse grows). Each product sits at the depth where it really grows, so scrolling is the same trip the harvester makes. Huge organic blobs breathe and morph behind the text, and kelp fronds sway harder the faster you scroll.

**The one thing a visitor remembers:** the depth number in the margin ticking down as you scroll, and the water changing colour with it. Sugar kelp is at 3 m, dulse at 11 m, and they are different products because the water is different.

Why it is not generic, and not like today's other three designs:
- It is the only dark page of the day. The others are warm paper, kraft, linen or umber.
- It is a vertical, single-axis descent with a fixed instrument. The Mycelium Plates page scrolls sideways and the Seed Packets page uses a grid.
- Its motion is physical. It is driven by scroll velocity and a slow breathing loop, not by cursor trails or hover washes.

## 2. References

Research limits: the searches returned thin results, so the ideas below are my own synthesis. The sources only back up the technique details.

| Source | Take | Do differently |
|---|---|---|
| [Lenis README](https://raw.githubusercontent.com/darkroomengineering/lenis/main/README.md) (lerp-smoothed scroll, rAF loop) | The idea of a lerped value chasing a target each frame. I use it for scroll velocity only. | Do not install Lenis or hijack scroll. Native scroll stays, which is better for accessibility and for iOS address-bar resizing. I write a ~10 line lerp for `--vel`. |
| [Codrops: scroll-based animation in Three.js](https://tympanus.net/codrops/2022/01/05/crafting-scroll-based-animations-in-three-js/) (`previous = lerp(previous, current, ease)` in the render loop) | Damped scroll-to-value mapping. | No WebGL. Everything is SVG and CSS. |
| "Scroll down the ocean" pages (a search result described the pattern; I did not open a specific site) | A persistent depth gauge. Lazy-load assets by depth. Mobile address-bar resizing breaks depth markers. | Compute depth as `scrollY / (docHeight − innerHeight)` and not from fixed pixel markers, so address-bar changes cannot break it. Anchor the markers to section elements with IntersectionObserver. |
| [Can I use: `d` as CSS property supports `path()`](https://caniuse.com/mdn-svg_elements_path_d_path) and the [SVG WG thread](https://lists.w3.org/Archives/Public/public-svg-issues/2024Apr/0015.html) | Reason to avoid CSS `d: path()` morphing. Safari does not support it, and Firefox is uncertain or buggy. | Morph with JS. I interpolate numbers in a generated path whose structure is the same in every state, then set the `d` attribute each frame. This works in every browser. |
| [Adobe Terra Memory](https://www.adobe.com/express/learn/blog/microtrend-terra-memory) and [daisyUI organic UI](https://trends.daisyui.com/organic-atmospheric-ui/) (from the Scout brief) | Blob shapes, uneven edges, gentle biophilic motion. | The blobs are not decoration. Each blob is the silhouette of the thing at that depth: a kelp bulb, a dulse frond mass, a nori sheet, a salt pan. They carry product information. |
| [NN/g handmade designs](https://nngroup.com/articles/handmade-designs) (from the Scout brief) | The handmade look must not hide the product. | Every product block has a plain spec table (weight, price, origin, ingredients) in Figtree. |

## 3. Component plan

All new builds. There is no reference library for this run.

### Global
- Page background is a fixed layer whose colour interpolates with depth. Scroll progress `p` (0–1) is written to the `--depth` CSS variable and to `data-zone` on `<html>`. The background is a `linear-gradient` between zone colours. Use `@property --p` (registered `<number>`) so the gradient stop can be transitioned. Fallback: in unsupported browsers the zone colour steps in a 1200 ms `background-color` transition on `<body>`.
- Grain: an inline SVG `feTurbulence` (baseFrequency .8, 2 octaves) as a data-URI background on `body::after`. Opacity .06, `mix-blend-mode: soft-light`, `pointer-events:none`. It is not a full-page image.
- Light caustic bands in the first two zones only: 3 absolutely positioned wide ellipses (`radial-gradient`), opacity .05–.08, slowly drifting via `transform: translate3d` over 40 s linear alternate. They fade out by 8 m.

### Depth gauge (the instrument)
- Desktop: a fixed left rail, 72 px wide. A 1 px vertical line in `--salt` at 30% opacity. Tick marks every 1 m (short) and every 3 m (long, with a number in Figtree 12 px tabular-nums). A rust-orange triangle marker slides along the rail to match progress. A readout above it shows `07.4 m` in Libre Caslon Display 28 px.
- The ticks are built as one inline SVG with `<pattern>`. The rail height is 100vh. The pattern offset is translated with `--depth`, so the ruler scrolls past a fixed marker, like a dive line. This is cheap to build and reads clearly.
- Mobile (390): no rail. A fixed readout, bottom-left, 12 px from the edge, `07 m` in Caslon with a 2 px rust vertical bar 40 px tall that fills with progress. `position:fixed; pointer-events:none; width:auto`. It sits outside the document flow, so it cannot widen the page.
- The readout has `aria-hidden="true"`. A visually hidden `<p>` in each section states its depth in words ("Depth: three metres").
- Section depth markers: each product section has a horizontal hairline across the full text width with the depth label (`3 m · sugar kelp`) hung on it.

### Navigation
- Desktop: a top-right fixed cluster of four text links (Pantry, The Cut, Tide Table, Wholesale) plus one rust pill "Order a box". The wordmark "Kelpwright" is top-left, to the right of the rail. Nav text is Figtree 14 px, 500, tracking .04em.
- Mobile: wordmark and one "Menu" text button only. There is no "Order" button in the header. The Order link goes inside the menu panel and at the end of the page. This avoids the tight header found in the earlier Critic review.
- The menu panel is a full-screen overlay that opens with `clip-path: circle()` growing from the button over 900 ms `cubic-bezier(.22,.7,.2,1)`. Fallback: opacity fade. Close on Escape and on link click. Focus is trapped in the panel while open, and returns to the button on close. Use `inert` on `main` while it is open.
- A skip link ("Skip to the pantry") is the first focusable element.

### Hero: 0 m, "Tide line"
- Layout: a full-viewport first screen (100svh). The upper 38% is salt-white-on-teal "air" (a slightly lighter band, `#1F3B38`) with a wavering surface line drawn as an SVG path (slow `d` morph, same JS helper). Below the line, the water starts.
- Headline in Libre Caslon Display at `clamp(3.5rem, 11vw, 11rem)`, stacked over three lines, set off-axis: line 1 flush left, line 2 indented 18%, line 3 indented 6%. Letter-spacing −0.02em. Line-height .92.
- A big blob (a kelp bulb, ~70vw wide) sits behind the headline, offset right and cropped by the viewport edge. Its fill is `#1B3A36` with a 1 px `--salt` stroke at 20%.
- Three tall kelp fronds rise from the bottom edge of the hero. They are SVG paths, stroke `#3E6B55`, width 6–14 px with `stroke-linecap: round`. They sway (see Signature).
- A small caption bottom-right: "Scroll to go down. 18 m to the bottom." with a thin animated arrow that shifts 6 px slowly (2.4 s ease-in-out, infinite).
- Hero CTA is a single text link with an underline-draw, "Start at the surface ↓", plus the "Order a box" pill in the nav. This is not the two-button centered hero.

### Section 1: 0–2 m, "What we do"
- A short statement in an off-axis column (grid columns 5–11 of 12) with a small 2-column aside of facts in the left columns: "Cut by hand, at low tide", "Dried within 6 hours", "Nothing added to the salt".
- Text drifts in: each paragraph translates from `translateY(24px)` and `translateX(±16px)` to 0, with opacity 0 to 1, over 1200 ms, when it enters the viewport (IntersectionObserver adds `.in`). Alternating sides.

### Section 2: 3 m, Sugar Kelp (Product 01)
- A blob (kelp-bulb state) fills the left 55% at 70vh, with the product name set at 9vw Caslon across the blob and out of it, with `mix-blend-mode: normal` and a text-shadow-free approach. Contrast is secured because the blob is a dark fill and the text is salt.
- Right column: spec table in a `<dl>`: Form: whole dried ribbons, 60 g. Taste: sweet, faintly of cold iron. Use: simmer 8 minutes in broth. Price: £9. A "Add to box" text button with underline-draw.
- A "dulse stripe" sample: a 1.5 px rust line that draws from left to right (stroke-dashoffset) when the section enters, 1400 ms.

### Section 3: 6 m, Kelp Salt (Product 02)
- Layout inverts: blob on the right, text left. The blob here is a salt-pan silhouette: wide and low.
- A CSS-only crystal pattern fills the blob at low opacity (`repeating-conic-gradient` and radial dots, `#EEF0E8` at .08).
- A text list of 3 variants, as a vertical list of rows (name, notes, weight, price) with hairline dividers. Rows reveal a rust underline on hover, with a 600 ms ease-out. No card boxes.

### Section 4: 9 m, Wakame Ribbons and Nori Sheets (Products 03 and 04)
- Two products side by side on a slightly offset 12-col grid, with the second one pushed 12vh lower ("staggered"). Each has a smaller blob (a ribbon bundle and a flat sheet).
- A hand-drawn-looking "haul tag" for each: a rotated rectangle outline with a punched hole (SVG), carrying the batch number and date. The rotation is −2° and 1.5°. The tags are the one tactile paper cue on a dark page.

### Section 5: 11 m, Dulse (Product 05, the hero product)
- The water is darkest and most blue-green here. The rust accent is at full strength. The dulse blob is filled with `#B4512C` at 90% and a lighter edge stroke, and is the only warm large shape on the page. It stops the eye.
- Large quote-style line in Caslon at `clamp(2rem,5vw,4.5rem)`: "Dulse tastes like bacon until you stop expecting it to."
- A recipe strip: three short rows (Pan-fry in butter, Crumble over eggs, Stir into soda bread) in Figtree.

### Section 6: 14 m, The Cut (the method)
- Four steps in a vertical timeline on a single hairline, with step numbers in Caslon. Steps: Read the tide table. Row out at slack water. Cut above the holdfast so it regrows. Dry on racks inside six hours.
- A small SVG map of the coast in line drawing: an irregular coastline path that draws itself on enter, with three dots for the harvest coves (Skerry Nine, Grey Ledge, Little Haar).

### Section 7: 16 m, Tide Table / Boxes
- Three sizes of box as a plain pricing table (rows, not cards): The Sampler (£34), The Larder (£68), The Winter Store (£140). Each row lists contents. A text "Choose" link on each row.
- Below the table, a note: "Ships Tuesdays. Packed in paper, not plastic."

### Section 8: 18 m, Seabed / Footer
- The background reaches its darkest (`#07100F`). A row of short, stiff dulse-coloured fronds along the bottom edge sway slowly.
- A final big line in Caslon: "That's the bottom. Come up with something to eat."
- Footer in 3 columns: address and contact, links, newsletter (email field, "Send me the tide table"). A small print line at the end. A "Back to the surface" button scrolls to the top with `scrollTo({behavior:'smooth'})` (instant under reduced motion).

## 4. Signature interaction

**Breathing blobs and velocity-swayed fronds.**

### Blob morph
1. Each blob is one `<path>` generated from a list of 10 radii around a centre (angles evenly spaced). The helper `blobPath(radii, cx, cy)` converts the points to cubic Béziers with Catmull-Rom to Bézier conversion, so every state has the same command structure: `M` + 10 `C` + `Z`.
2. Each blob has 3 states A, B, C (arrays of 10 radii), unique to that product's silhouette. A is the static HTML `d` attribute, written into the markup. This is the reduced-motion and no-JS state.
3. A single rAF loop (one for the whole page) runs while any blob is within 1.5 viewports of the screen (IntersectionObserver toggles a `.live` flag). It keeps a phase `t` per blob and interpolates radii between states with a slow sine ease: `r = mix(A, B, s1) then mix(that, C, s2)`, with periods of 9–14 s (different per blob so they never sync).
4. Depth adds a second influence: when the section is centred on screen (`dist` close to 0), the blob swells 6% and its morph speed doubles. This gives the "breathes as you pass each depth" effect. Easing is lerp 0.04 per frame, so there is no snap.
5. The `d` attribute is written once per frame per live blob. Only 1–3 blobs are live at once.

### Frond sway
1. Fronds are SVG `<g class="frond">` with a base pivot (`transform-origin: 50% 100%` with `transform-box: fill-box`). Each is a tapered path (a closed filled path, not a stroke, so it tapers like a real frond), with 2 or 3 small leaf-blades.
2. CSS idle sway: an inner `<g>` has `animation: idle var(--dur) ease-in-out infinite alternate` rotating ±2.5°. The durations vary per frond (5–9 s) and use negative delays.
3. Velocity sway: JS measures `dy = scrollY − lastY` per frame, with a lerped `vel = vel + (dy − vel) * 0.08` (clamped ±60). It writes `--vel` on `:root` as a unitless number. Each outer `<g>` uses `transform: rotate(calc(var(--vel) * var(--k) * 0.12deg)) skewX(calc(var(--vel) * var(--k) * 0.05deg))`. `--k` is per frond (−1.4 to 1.4) so they lean in different directions. Because it is the outer group, it does not collide with the idle animation on the inner one.
4. When you stop scrolling, `vel` decays and the fronds drift back over ~1.5 s. When you scroll up, they lean the other way.

### Fallbacks
- `prefers-reduced-motion: reduce`: the rAF loop never starts. Blobs stay at state A. Fronds have no animation. `--vel` stays 0. Text reveals show immediately (the `.in` class is added at load). Background colour still changes with depth, but with no transition. Menu uses fade only.
- No JS: all content is in the HTML, with zone colours set statically per section (`data-zone` on each section sets its own background band).
- Low-power: if the average frame time over the first 60 frames is above 24 ms, stop the morph loop and keep only the CSS idle sway.
- Pause the loop on `document.hidden`.
- Mobile: keep the blob morph, and reduce the velocity sway factor by half.

## 5. Design tokens

### Colour
| Token | Hex | Role |
|---|---|---|
| `--abyss` | `#07100F` | Seabed background, footer |
| `--deep` | `#0E1B1A` | Main background, zone 3 |
| `--sea` | `#13302D` | Zone 2 background (3–9 m) |
| `--shallow` | `#1F3B38` | Surface band, zone 1 |
| `--kelp` | `#3E6B55` | Frond fill, blob strokes |
| `--slate` | `#5B7176` | Hairlines, secondary shapes |
| `--salt` | `#EEF0E8` | Primary text (about 15:1 on `--deep`) |
| `--mist` | `#A9B8B0` | Secondary text (about 8:1 on `--deep`) |
| `--dulse` | `#D9693B` | Accent text, links, marker (about 5.1:1 on `--deep`, so it is OK for text at 16 px and above) |
| `--dulse-deep` | `#B4512C` | Dulse blob fill only. Do not use it for text on dark. |

Rule: no text is placed on `--dulse-deep`. Text over it is `--abyss` at 18 px or larger (about 4.6:1 or above, verify when built), or it is not placed there at all.

### Type
- Display: **Libre Caslon Display** (Google Fonts; one weight, 400). Use the display cut only at large sizes.
  - Hero: `clamp(3.5rem, 11vw, 11rem)`, tracking −0.02em, leading .92.
  - Section titles: `clamp(2.5rem, 8vw, 8rem)`, tracking −0.015em, leading .95.
  - Pull lines: `clamp(2rem, 5vw, 4.5rem)`, leading 1.05.
  - Depth readout: 28 px, `font-variant-numeric: tabular-nums`.
- Text: **Figtree** (Google Fonts; variable 300–900). Use 400, 500 and 600 only.
  - Body: `clamp(1rem, 0.95rem + 0.3vw, 1.125rem)`, leading 1.6, weight 400, measure 60ch maximum.
  - Spec labels: 12 px, weight 600, uppercase, tracking .12em, colour `--mist`.
  - Nav: 14 px, weight 500, tracking .04em.
- Fallbacks: `'Libre Caslon Display', 'Libre Caslon Text', Georgia, serif` and `Figtree, system-ui, sans-serif`. Use `font-display: swap`. Preconnect to Google Fonts and load only the weights used.
- Avoid for today: Fraunces, Instrument Sans, Archivo, Martian Mono, Geist, Young Serif.

### Spacing, radii, borders
- Spacing scale (rem): 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4.5, 6.5, 9, 12. Section vertical padding is `clamp(6rem, 14vw, 12rem)`.
- Grid: 12 columns, 24 px gutters, 1440 max with 72 px left padding to clear the rail. Mobile has 20 px side padding.
- Radii: 0 for UI (tables, tags), 999px for the single pill. Blobs are the only soft shapes.
- Borders: 1 px hairlines at `rgba(238,240,232,.18)`.

### Motion
- `--ease-grow: cubic-bezier(.22,.7,.2,1)`: long ease-out for reveals and the menu. Durations are 900–1400 ms.
- `--ease-tide: cubic-bezier(.45,0,.55,1)`: for idle sway and breathing, 5–14 s.
- Hover: 600 ms with `--ease-grow`. No bounce, no spring, no overshoot.
- Background zone colour transition: 1200 ms.

## 6. Copy deck

### Meta
Title: Kelpwright Sea Pantry — hand-cut sea vegetables and seaweed salt
Description: Sugar kelp, dulse, wakame and kelp salt, cut by hand from cold-water coves and dried within six hours.

### Navigation
Pantry · The Cut · Tide Table · Wholesale · Order a box · Menu · Close

### Hero (0 m)
Eyebrow: Kelpwright Sea Pantry · Skerry Nine, north coast
H1: **Cut at low tide. / Dried by noon. / Eaten for years.**
Sub: We row out at slack water and cut sea vegetables by hand. Then we dry them on racks before the salt air turns. This is what is down there, in the order it grows.
Link: Start at the surface ↓
Caption: Scroll to go down. 18 m to the bottom.

### 0–2 m: What we do
Title: Three people, one boat, one stretch of coast.
Body: Kelpwright is Marit, Dov and Ines. We cut sugar kelp, wakame, nori and dulse from six coves where the water stays under 10°C all year. Cold water grows slow and sweet. We cut above the holdfast, so the plant grows back, and we take no more than a third of any stand.
Facts: Cut by hand, never dredged · Dried within 6 hours · Nothing added to the salt

### 3 m: Sugar Kelp
Label: 01 · 3 m
Title: Sugar Kelp
Body: Long, wide ribbons with a white bloom of natural sugar on the surface. Leave the bloom on. It is the flavour.
Specs: Form: whole dried ribbons, 60 g · Taste: sweet, minerally, a little like cold iron · Use: simmer 8 minutes in broth, or soak and slice into salads · Price: £9
Button: Add to box

### 6 m: Kelp Salt
Label: 02 · 6 m
Title: Kelp Salt
Body: Flaked sea salt, toasted kelp powder and nothing else. Use it where you would use salt and a stock cube.
Variants (name · notes · weight · price):
- Plain · kelp and salt, 80/20 · 120 g · £7
- Smoked · alder-smoked over the racks · 120 g · £8
- Dulse & Pepper · dulse flakes, black pepper · 100 g · £8

### 9 m: Wakame and Nori
Label: 03 · 9 m
Title: Wakame Ribbons
Body: Tender, dark green, quick. Two minutes in hot water and it is ready for miso.
Specs: 40 g · £8
Label: 04 · 9 m
Title: Nori Sheets
Body: Pressed thin on bamboo, toasted over the stove. They crackle and taste of the beach in the evening.
Specs: 10 sheets · £10
Tag text: Batch 14 · Cut 3 Oct · Grey Ledge

### 11 m: Dulse
Label: 05 · 11 m
Title: Dulse
Line: Dulse tastes like bacon until you stop expecting it to.
Body: Soft, red-brown, and salty-sweet. Fry it in butter and it goes crisp and smoky. It grows deepest of what we cut, and it is the one we run out of first.
Recipes: Pan-fry in butter until crisp · Crumble over eggs · Stir into soda bread dough
Specs: Flakes 50 g · £11 · Whole leaf 30 g · £9
Button: Add to box

### 14 m: The Cut
Title: How we cut
Steps:
1. Read the tide table. We cut only between half-ebb and slack.
2. Row out. The cove must be flat and the water clear enough to see the holdfast.
3. Cut above the holdfast. The plant regrows from there.
4. Rack within six hours. Wind, not heat. Then jar.
Coves: Skerry Nine · Grey Ledge · Little Haar

### 16 m: Tide Table (boxes)
Title: Boxes
Rows:
- The Sampler · kelp, kelp salt, wakame, nori · £34
- The Larder · all five sea vegetables, two salts, a recipe card · £68
- The Winter Store · a full year of staples, in four jars and two sacks · £140
Link: Choose
Note: Ships Tuesdays. Packed in paper, not plastic.

### 18 m: Seabed
Line: That's the bottom. Come up with something to eat.
Newsletter label: Get the tide table, once a month
Field placeholder: you@example.com
Button: Send me the tide table
Footer: Kelpwright Sea Pantry, Skerry Nine Quay, North Coast · hello@kelpwright.example · Wholesale: chefs and shops welcome · © 2026 Kelpwright. Cut by hand.
Button: Back to the surface

## 7. Page structure

Total length is roughly 9,500 px at 1440 wide (about 10 screens), which gives a comfortable 18 m scale.

| # | Section | Depth | Height at 1440 | At 390 |
|---|---|---|---|---|
| 0 | Header (fixed) | — | 72 px | Wordmark and Menu only; the 40 px depth marker is fixed bottom-left |
| 1 | Hero | 0 m | 900 px (100svh) | 100svh. Headline `~3.5rem` stays on 3 lines, no indent past 8%. One frond group. |
| 2 | What we do | 0–2 m | 760 px | One column, facts under the text |
| 3 | Sugar Kelp | 3 m | 900 px | Blob above, text below, blob 60vw tall |
| 4 | Kelp Salt | 6 m | 900 px | Same order as above. Variant rows stack their notes under the name. |
| 5 | Wakame and Nori | 9 m | 1100 px | Stacked, with no stagger offset. Tags rotate less (±1°). |
| 6 | Dulse | 11 m | 1000 px | Blob above, quote under it |
| 7 | The Cut | 14 m | 1000 px | Timeline hugs the left edge, the map goes under the steps |
| 8 | Boxes | 16 m | 800 px | Rows become stacked blocks with the price right-aligned |
| 9 | Seabed and footer | 18 m | 900 px | Footer columns stack |

At 390:
- No horizontal scroll at 360. Blobs sit inside an `overflow: clip` wrapper on every section (use `overflow-x: clip` on `body` and on the sections, not `hidden`, to avoid breaking `position: sticky` and fixed elements).
- The hero headline is allowed to wrap, with `overflow-wrap: anywhere` as a safety net.
- The rail is replaced by the small fixed readout. Nothing is JS-positioned in absolute pixels. Markers use percentage `top` values inside a `position: relative` rail, so they cannot widen the page.
- Touch targets are at least 44 px.

## 8. Watch list

| Risk | How to avoid it |
|---|---|
| A dark blue-green page with big serif text reads as "a luxury brand template". | Make the depth gauge truly functional and always visible, with the ruler scrolling past a fixed marker. Keep the off-axis headline stagger. Use the dulse-orange blob as the single warm shape. |
| Blobs are decoration. | Each blob is a product silhouette (bulb, salt pan, ribbon, sheet, frond mass) with a unique state set. Put a label on each blob (`01 · 3 m`). |
| Looks like the Mycelium Plates (also dark). | That page is umber, horizontal, and cursor-driven. This one is teal-green, vertical, and driven by scroll depth. Keep the palette teal and slate with no brown. |
| Product details disappear in the mood. | Spec lists in `<dl>` with real weights and prices. Use plain rows. No cards. |
| Fixed readout or JS-placed markers widen the page on mobile (a past Critic bug). | `overflow-x: clip`, fixed readouts use `left: 12px` and a fixed `width`, and percentage positions in a relative container. Test at 360 px. |
| Mobile nav is crowded (a past Critic bug). | Wordmark and a single Menu button. "Order a box" lives in the overlay and the footer. |
| Motion is bouncy or fast. | Only the two easing curves in section 5. Maximum sway ±8°. Velocity clamp ±60. Nothing is faster than 900 ms. |
| Low contrast of dulse and mist on dark. | Check body text at 4.5:1 or above. Use `--dulse` only at 16 px or larger. Never put text on `--dulse-deep`. Grain at .06 opacity. |
| Heavy performance cost. | Only 1–3 live blobs. One shared rAF loop. Pause when hidden. Frame-time check turns off morphing on slow devices. Grain is a small SVG data-URI, not an image. |
| Attribute hooks that do not match (a past bug class). | Use `data-zone` and `data-blob` only. Write a quick check at build time that every `[data-blob]` has the `d` target and that every selector in CSS has a matching element. |
| Reduced motion is forgotten. | Static state A in the markup. Do not start the loop. Reveals show on load. Check `matchMedia` changes live. |
| Fonts: Libre Caslon Display is thin at small sizes. | Use it only at 28 px and above. All smaller text is Figtree. |
