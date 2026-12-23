# Seed Packets — Hollin Lane Seed Library

## 1. Concept
Hollin Lane Seed Library is a community seed-lending library and heirloom seed shop, and the site is its card-catalogue drawer: a dense, slightly crooked index of kraft packets. Choose one and the envelope flaps unfold in CSS 3D into a full-width planting sheet. As you scroll the sheet, the plant's ink line drawing draws itself stroke by stroke through five growth stages: seed, sprout, seedling, flower and fruit, then seed saved. The visitor will remember scrolling down the page and watching a tomato plant get drawn in ink, ending on a drawn seed that goes back into the drawer. That ending is the library's loan model: borrow, grow, return seed.

## 2. References
Research was thin: two searches plus prior knowledge. I confirmed the technique facts below, but I did not open any gallery sites, so treat the idea sources as inspiration, not audited.

| Source | Take | Do differently |
|---|---|---|
| Adobe Terra Memory, https://www.adobe.com/express/learn/blog/microtrend-terra-memory | Hand-drawn illustration, uneven cut-outs, torn edges | Torn paper is Design 5's device. Here, edges are die-cut and slightly crooked, never torn. |
| Fairwind neo-naturalism, https://fairwindcreative.com/blog/neo-naturalism-the-down-to-earth-graphic-design-trend-defining-2026/ | Low-opacity paper grain over unbleached white | Grain is an inline SVG feTurbulence tile at about 5% opacity. Text contrast stays at or above 4.5:1. |
| NN/g, handmade designs, https://nngroup.com/articles/handmade-designs | Handmade warmth must not hide the product | Every packet shows days to harvest, sow window and loan status in plain type. The catalogue stays scannable. |
| Chrome scroll-driven animations, https://developer.chrome.com/docs/css-ui/scroll-driven-animations | `animation-timeline: view()` and `scroll()` drive the line-drawing | Used with `@supports` plus a small JS scroll-progress fallback. |
| InfoQ, Firefox 159, https://infoq.com/news/2026/12/firefox-159-scroll-animations | Reported Firefox 159 support, so Chrome, Safari 26 and Firefox are all covered. Older sources say otherwise, so keep the fallback. | The fallback is mandatory. |
| CSS 3D envelope pens (forsythrosin, dennisgaebel on CodePen), https://codepen.io/forsythrosin/pen/eYWqKMg | `perspective` on the parent, `preserve-3d` on every wrapper, hinge edge as `transform-origin`, `backface-visibility: hidden` | Write the code from scratch. The flaps carry kraft texture, a stamped glue line and a stamped lot number. |
| Library card catalogues, offline idea | Index tabs, typed cards, "date due" stamps | A returned seed becomes the stamp: a "Seed returned" ledger. |

## 3. Component plan
All of these are new builds. Nothing is adapted from a library.

**Hero ("the drawer")**
- A bone-paper page. A big Literata headline sits left. On the right is a drawn wooden-drawer front: a brass pull and a label-holder reading "SEEDS A–Z" as an SVG.
- Under the headline, a live line shows the date, the next sowing window and how many packets are out on loan.
- The first row of packets peeks up from the bottom edge, so the grid is visible at 1440×900.
- Build: CSS grid. The drawer is inline SVG, with a hairline ink stroke that draws once on load (stroke-dashoffset, 1.4 s).
- Mobile: headline, then a one-line stat, then the packets.

**Navigation**
- Desktop: wordmark left, with a small drawn seed mark. Four index-tab links (Catalogue, Borrow, Sow by month, Visit) sit on the right as little kraft tabs.
- Mobile at 390: wordmark plus one "Menu" button only. Anything else, such as "Join" or a search, goes inside the sheet.
- The menu is a `<dialog>` or a disclosure that slides down like a drawer tray. Escape closes it, focus is trapped, and there is a skip link.

**Catalogue grid (the packet index)**
- 12 packets in an irregular grid: 4 columns at 1440, 2 at 390. Each packet has its own rotation, from -2.2° to 2.4°, set through `--r`. Offsets are set via `--dy` and are deterministic, not random on every load.
- A packet is a `<button>` styled as an envelope:
  - kraft face with a tomato-red stamped variety name in Karla small caps;
  - a small ink line sketch of the seed;
  - a bottom strip with "sow Mar–May · 85 d";
  - a tiny loan chip, "In drawer" or "Out · back Oct".
- Hover and focus: the packet lifts 6 px and straightens to 0°, over 600 ms ease-out, and the top flap cracks open about 8°.
- Filter row above the grid: All, Sow now, Easy first year, Needs space. Filtering uses `hidden` plus a slow fade. Do not rebuild the grid on filter, so it never jumps.
- Packet list (invented):
  1. Hollin Red tomato
  2. Ash Lane runner bean
  3. Marrow Cottage calendula
  4. Dunmore beetroot
  5. Old Pond lettuce
  6. Penny Bridge sweet pea
  7. Kettle Green kale
  8. Orchard Gate carrot
  9. Blackthorn Gate pea
  10. Sunday Market sunflower
  11. Tallow borage
  12. Millstone parsnip

**Packet opening (planting sheet)**
- Selecting a packet triggers an unfold (see section 4). The grid collapses to a one-row tray of mini-packets at the top, so you can switch plants without going back. The sheet opens full width below it.
- The sheet holds a sticky left column (stage name, day count, a mini ruler) and, on the right, a tall ink drawing.
- The plant has 5 stages in a 500vh scroll track:
  - **1 Seed**: the seed outline and a dotted soil line.
  - **2 Sprout**: root and cotyledons.
  - **3 Seedling**: true leaves.
  - **4 Flower and fruit**: the truss, with the fruits filled in red.
  - **5 Seed saved**: a drawn fruit cut open and seeds counted onto a drying sheet.
- Beside each stage is a typed card: sow depth, spacing, days, and one hand-written-style tip (Literata italic).
- Below the track: "Borrow this packet" (the loan form) and a small table. The page remains useful without the animation.

**How borrowing works** (section after the grid)
- Three numbered steps on a ledger. "Borrow" is a rubber-stamp card. "Grow" shows a drawn row of plants. "Return" shows a drawn seed envelope. The copy is plain and short.

**Return ledger**
- A typed table of recent returns, with 6 entries, one per row. Each row has a date stamp, the variety, the grams returned and the grower's first name. Entries are fictional but plausible and carry no photos. Each row draws its underline (stroke) as it enters.

**Visit and join**
- Opening hours, the address of the fictional building, and a plain form (name, email, "What will you grow?").
- A stamp-style submit button.

**Footer**
- A drawer-bottom: dark ink on kraft, with the wordmark, hours, a "Seeds are saved, not sold" line, and a drawn row of seeds that fill in on enter. Include a small credit line.

## 4. Signature interaction: the packet unfolds, the plant draws itself

Steps:
1. The user selects a packet button. JS sets `data-open="true"` on the packet and `aria-expanded="true"`. The planting sheet is revealed as a `<section>` with `hidden` removed.
2. **Unfold** in CSS 3D. Structure: `.packet` (perspective 1100px) > `.env` (preserve-3d) > `.flap-top`, `.flap-left`, `.flap-right` and `.flap-bottom`, each with `transform-origin` on its hinge edge and `backface-visibility: hidden`. On open:
   - the top flap rotates `rotateX(0 → -178deg)` over 900 ms;
   - the side flaps rotate `rotateY(±150deg)` over 900 ms, delayed 150 ms;
   - the bottom flap goes `rotateX(170deg)` over 900 ms, delayed 300 ms;
   - the envelope scale and translate expand to full width, then cross-fade into the planting sheet at 1200 ms.
   - Easing: `cubic-bezier(.22,.7,.2,1)`. No bounce.
   - Each flap has a back face with the plain inside paper colour.
3. **Sheet reveal.** The sheet's background is bone paper with a faint ruled grid. The sticky stage panel appears.
4. **Draw on scroll.** Every stroke is an SVG `<path pathLength="1">` with `stroke-dasharray: 1; stroke-dashoffset: 1`. A track of 500vh contains the sticky `<svg>`. Each stage group has `--s` (start) and `--e` (end) between 0 and 1.
   - Modern path: `animation: draw linear both; animation-timeline: --track; animation-range: ...`, with `view-timeline: --track` on the track and stage-specific ranges in `animation-range`. `@keyframes draw { to { stroke-dashoffset: 0 } }`. Fruit fills use an `@keyframes fill` that animates `fill-opacity`.
   - Fallback: a ~30-line JS handler (`requestAnimationFrame`, passive scroll) computes progress 0–1 and sets `--p` on the track. Each path uses `stroke-dashoffset: calc(1 - clamp(0, (var(--p) - var(--s)) / (var(--e) - var(--s)), 1))`. Use JS when `CSS.supports('animation-timeline: view()')` is false.
   - The stage label and day counter update on `--p` thresholds. The text is written into the DOM by JS, with static text as the default.
5. **Switching plants.** Selecting a mini-packet in the tray swaps the SVG `<symbol>` set (each plant is its own `<svg>` group) with a 500 ms fade. Scroll resets to the track start.
6. **Close.** The "Back to the drawer" button, Escape, or the browser back button (use `history.pushState` with the plant slug) refolds the flaps over 700 ms.

Fallbacks and constraints:
- **No 3D transforms or JS:** the sheet shows as a `<details>`-like open section, and the drawing is shown complete.
- **`prefers-reduced-motion: reduce`:** no flap animation, no draw, and no hover tilt. The sheet opens instantly with all five stages drawn and printed as five stacked figures with captions.
- **Hover-less touch:** the unfold plays on tap. The packet's tilt is static.
- Keyboard: packets are real buttons, with `:focus-visible` rings (2 px ink offset 3 px). After opening, focus moves to the sheet heading.
- Do not position JS-placed labels with `absolute`. Stage labels live in the sticky panel's normal flow, so no horizontal scroll at 360 px. Set `overflow-x: clip` on the root, but do not rely on it.
- The 3D unfold never leaves the viewport width. Flaps are clipped by the `.packet` wrapper (`overflow: clip`) when rotating.
- Data attributes: `data-open` and `data-stage` are used only as CSS hooks. Test each selector in the built page.

## 5. Design tokens

Palette (checked ratios are approximate, so re-verify in build):
| Role | Hex |
|---|---|
| Bone paper (page) | `#F3EBDA` |
| Bone deep (sheet ruling, rules) | `#E4D8BF` |
| Kraft (packets) | `#B98A57` |
| Kraft dark (shadow, flap inside) | `#8F6538` |
| Ink (linework, text) | `#1D1A16` |
| Ink soft (secondary text; ≥4.5:1 on bone) | `#4A4238` |
| Tomato-seed red (stamps, fruit) | `#C23B22` |
| Leaf green (one only: leaves, "in drawer" chip) | `#4F7A32` |
| Drawer wood (hero drawer fill) | `#6B4A2B` |

Grain: inline SVG feTurbulence (baseFrequency .8, 2 octaves) as a data-URI background on `body::before` at 0.05 opacity with `pointer-events: none`. Add a second kraft fibre pattern at 0.12 on packets only.

Type (Google Fonts or Bunny Fonts; Literata is a variable font):
- **Literata** (opsz axis, 400–800, italic) for headings and body.
  - h1: `clamp(2.6rem, 1.4rem + 5.2vw, 6rem)`, 600, line-height 1.0, tracking -0.02em.
  - h2: `clamp(1.9rem, 1.2rem + 2.6vw, 3.4rem)`, 600.
  - h3: `clamp(1.25rem, 1.1rem + .7vw, 1.7rem)`, 600.
  - Body: `clamp(1.0625rem, 1rem + .25vw, 1.1875rem)`, 400, line-height 1.6.
- **Karla** (400, 700) for packet labels and nav: uppercase or small caps, `clamp(.75rem, .72rem + .15vw, .85rem)`, tracking .14em. Stamp rule: `rotate(-1.5deg)`, a 2 px red border at 85% opacity, and a slight `mix-blend-mode: multiply`.
- Variety names on packets: Literata 700 italic.

Spacing: 4, 8, 12, 16, 24, 32, 48, 72, 112, 160 px (`--s1` to `--s10`). Section padding `clamp(64px, 10vw, 160px)`.

Radii: packets 3 px, flaps 0, tabs 6 px 6 px 0 0, buttons 2 px. No pill shapes.

Borders: 1.5 px ink for line components, 2 px red for stamps, a dashed 1 px ink for "cut here" lines.

Shadows: single soft drop, `0 10px 18px -10px rgba(29,26,22,.45)`. No glows.

Easing and durations: `--ease-grow: cubic-bezier(.22,.7,.2,1)`. Hover 600 ms. Flap unfold 900 ms. Sheet fade 500 ms. Line draw is scroll-linked with linear easing. Hero draw 1400 ms. Filter fade 500 ms.

## 6. Copy deck

**Wordmark:** Hollin Lane Seed Library
**Nav:** Catalogue · Borrow · Sow by month · Visit. Mobile button: Menu.

**Hero**
- Eyebrow: "Drawer 1 of 1 · Open Tue, Thu, Sat"
- H1: "Borrow a packet. Grow it out. Bring back the seed."
- Sub: "Hollin Lane is a seed library in a converted parcel office. 212 varieties, none of them hybrids, all of them saved by neighbours within eight miles. Join free, borrow up to six packets a year, and return seed from the plants that did best."
- Live line: "Sow now: tomatoes (under glass), sweet peas, broad beans. 41 packets out on loan."
- Primary: "Open the drawer". Secondary text link: "How borrowing works".

**Catalogue**
- H2: "The drawer, A to Z"
- Intro: "Pick a packet to unfold it. Each one comes with a planting sheet and the story of who saved it first."
- Filters: All · Sow now · Easy first year · Needs space
- Packet label examples:
  - "HOLLIN RED · Tomato · Sow Mar–Apr · 85 days · In drawer"
  - "ASH LANE · Runner bean · Sow May · 70 days · Out, back Oct"
  - "MARROW COTTAGE · Calendula · Sow Apr–Jun · 60 days · In drawer"

**Planting sheet (Hollin Red tomato)**
- H2: "Hollin Red. A tomato that forgives you."
- Lede: "Saved on Hollin Lane since 1961 by a retired signalman who didn't believe in feeding them. Fat, ribbed, a little lopsided, and sweeter than anything in a shop."
- Stage 1, Seed, day 0: "Sow 5 mm deep in a pot of seed compost. Keep it at 18–21 °C. Label it, because you will forget."
- Stage 2, Sprout, day 8: "Two seed leaves, a pale root. Don't water from above. Let the tray drink from below."
- Stage 3, Seedling, day 28: "First true leaves, which smell like tomatoes. Pot on, burying the stem to the first leaf."
- Stage 4, Flower and fruit, day 70–85: "Pinch the side shoots. Yellow flowers on the truss, then green fruit, then red. Harvest when it gives under your thumb."
- Stage 5, Seed saved, day 95: "Scoop the seed from your best fruit. Ferment three days in a jar, rinse, dry on a plate, and write the name on the envelope. That's the return."
- Facts: Sow depth 5 mm · Spacing 45 cm · Height 1.6 m · Sun: full
- Button: "Borrow this packet". Back: "Back to the drawer".

**How borrowing works**
- H2: "Three steps. One of them is waiting."
- 1 Borrow: "Pick up to six packets. Sign the card. Each packet has enough for a short row."
- 2 Grow: "We'll text you a sowing reminder, and the librarian is on the lane on Saturdays if something goes wrong."
- 3 Return: "At the end of the season, bring back seed from your best plant. If it failed, bring back the story. That helps too."

**Ledger**
- H2: "Returned this autumn"
- Entries: "12 Oct · Hollin Red · 14 g · Maren"; "9 Oct · Ash Lane runner · 60 g · Devi"; "7 Oct · Calendula · 8 g · Joss"; "5 Oct · Dunmore beetroot · 22 g · Ines"; "3 Oct · Kettle Green kale · 5 g · Tomasz"; "1 Oct · Sweet pea · 30 g · Priya".
- Note: "All first names are used with permission."

**Visit and join**
- H2: "Come and take a look."
- Body: "Old Parcel Office, 4 Hollin Lane. Tue and Thu 4–7 pm, Sat 10–2. Bring a jar if you've got one."
- Form labels: "Your name", "Email", "What will you grow?" Submit: "Sign my card".

**Footer:** "Seeds are saved, not sold. Hollin Lane Seed Library is run by volunteers and funded by a dozen very patient neighbours." · "Hours" · "Catalogue" · "Return seed" · "© 2026 Hollin Lane. Invented for a design study."

## 7. Page structure

| # | Section | 1440 height | 390 changes |
|---|---|---|---|
| 1 | Nav | 72 px | Wordmark + Menu only, 60 px |
| 2 | Hero with drawer and first packet row peeking | 900 px | Headline, live line, one button; the drawer SVG shrinks to a small banner. ~820 px |
| 3 | Catalogue filter and packet grid (12 packets) | ~1300 px | 2 columns, ~1900 px; rotations reduced by a third |
| 4 | Planting sheet (opens inline; collapsed by default). Sticky stage panel, 500vh track | ~3600 px open | Drawing on top (sticky 55vh), stage card below; track 400vh; labels in flow |
| 5 | How borrowing works | 700 px | Stacked, ~1100 px |
| 6 | Return ledger | 600 px | Rows wrap to two lines, ~700 px |
| 7 | Visit and join | 650 px | Stacked, ~900 px |
| 8 | Footer | 360 px | ~520 px |

Before a packet is opened, the sheet region shows a default state: a preview of the Hollin Red sheet with the drawing complete. This avoids an empty section for search engines, no-JS users and reduced-motion users.

## 8. Watch list
- **Generic "earthy" look.** Earth tones on a stock card grid would be easy. Keep the crooked per-packet rotation, the kraft fibre texture, stamps and flaps. Do not centre the hero.
- **Looks like the other designs today.** Avoid torn edges (Design 5), blobs (Design 4), dye bleeds (Design 3) and mycelium networks (Design 2). This design is cut, folded, stamped and inked only. It is light, bone and kraft, not dark umber.
- **The unfold lags or breaks.** Test Safari and Firefox. If `preserve-3d` flattens, make sure every wrapper declares it. Fall back to a simple scale and fade.
- **Line drawing is too fast or janky.** Use one SVG, `pathLength="1"`, and no filters on animated strokes. Use `vector-effect: non-scaling-stroke` only if line weight gets inconsistent.
- **Packet grid is unreadable at small size.** Keep each variety name at least 16 px. Don't rotate packets more than 2.4°. Straighten them at 390 px.
- **Mobile nav tightness.** Wordmark plus Menu only, nothing else.
- **Horizontal scroll at 360 px.** No absolute JS-placed labels. Rotated packets sit in padded cells, so their corners don't overflow. Check at 360.
- **Grain hurts contrast.** Grain at 5% only, with body text on bone at `#1D1A16`. Check ink soft on kraft: do not put small text on kraft in ink soft. Use ink.
- **Stamp text unreadable.** Red `#C23B22` on bone is about 4.7:1, so use it only at 14 px and larger or bold. Never use it for body text.
- **Reduced motion.** Provide the static five-stage drawing. Also test `data-` hooks on `data-open`.
- **Fake charm.** No emoji, no clip-art leaves. Draw each plant as real botanical line work from simple Béziers. Keep imperfect wobble in the paths, but keep the copy honest, with real quantities.
- **No-JS.** Everything content-wise is in the HTML. The catalogue is a list of links to anchors, so the sheet works without JavaScript.
