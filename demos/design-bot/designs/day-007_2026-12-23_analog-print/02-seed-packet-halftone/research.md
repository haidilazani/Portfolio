# Odd Acre Heirloom Seeds: Seed Packet Halftone

## 1. Concept
Odd Acre is a mail-subscription heirloom seed seller. Its site is a kraft-paper shelf of die-cut seed packets. Each packet opens into a full-bleed two-ink plate (leaf green and tomato red, plus one mustard spot per variety) with a caption column of growing notes. A single control, **Ink density**, sets the halftone dot size on every illustration, and the dots swell into solid colour when you hover, focus or press them.

**The one thing to remember:** you turn a dial labelled "ink density" and a tomato goes from a field of tiny red dots to a solid red fruit under your finger.

Different from Registration Drift (poster canvas, sticky ticket sidebar, three drifting fluoro inks): here the layout is a shelf of physical objects, the palette is earthy, the inks are fixed in register, and the interaction is tonal (dot size) rather than positional (drift).

## 2. References
| Source | Take | Do differently |
|---|---|---|
| https://leanrada.com/notes/pure-css-halftone/ (read) | Pipeline: blurred tone, then `contrast(999)` threshold, with a `radial-gradient` tile overlay blended by `screen`. Separate gradient layers per ink, staggered offsets, combined with `background-blend-mode: multiply`. The article warns that colour contaminates the black layer. | Use only two inks plus one spot, not CMYK. Drive each ink from its own greyscale tone layer, which fixes the contamination problem. Dot size is driven by a custom property and a slider. |
| https://css-irl.info/css-halftone-patterns/ (read) | The dot size comes from the gap between gradient stops (`black var(--stop1), transparent var(--stop2)`) under `filter: contrast(50)`. The element needs a solid background or the contrast does nothing. Dots multiply onto a coloured ground. Safari needs `-webkit-mask-image`. | Animate the stops through `@property` registered lengths, with a static fallback. The ink is coloured by a `multiply` layer, never by tinting the contrast layer. |
| https://chrislemke.github.io/website_designs/examples/Risograph.html (from Scout) | `mix-blend-mode: multiply` for overprint and an SVG `feTurbulence` paper grain. | Grain is faint and sits only on the ground and plate margins, never behind body text. |
| Past Odd Acre-adjacent builds (design memory: Mycelium Plates, 8.38) | Horizontal scroll-snap rail, inline-SVG hand-built plates, `feTurbulence` grain, `sessionStorage` visited state. | Packets are die-cut objects with a flap that folds, not folio plates. Opening uses the View Transitions API, not a dashoffset trail. No hyphae. |
| Packaging convention (antique seed packets and WPA-style seed catalogues; general knowledge) | Centred label panel, a "sow by" band, a tiny planting-depth diagram. | Used as a layout language only. No copied artwork or copy. |

## 3. Component plan

### Global ink system
- Ground: kraft `#C9A777`, with `feTurbulence` grain in one inline SVG filter at 6% opacity, `position: fixed; pointer-events: none`, below text.
- Inks: green `#2F6B3A`, red `#D8402B`, and a per-variety mustard spot (`--spot`). Overlap uses `mix-blend-mode: multiply`. Green over red gives about `#5A2E1E`, a believable dark brown. At most 3 inks per view.
- Fixed registration offset of 1.5px on the red layer, so the plates read as printed. No drift. At most 4px.

### Ink density control (global, sticky)
- A `<input type="range" min="0" max="100">` in a pill-shaped "press gauge" at the top of the shelf, and again in the variety plate header. Both write to `--density` on `:root` and persist to `localStorage`.
- Label "Ink density" with a live read-out ("34 lpi, fine" to "9 lpi, coarse"). Steps are keyboard-operable and have an `aria-valuetext`.
- On touch the slider is 44px tall. A "Press and hold the picture" hint applies on touch only.

### Hero
- Layout: left-aligned (not centred). The headline is huge in Gloock on the kraft ground. Below it is a one-line sub and a single text link. A row of three packets peeks in from the right edge, so the shelf is visible above the fold at 1440x900.
- The press gauge sits under the sub, in view on first screen (past Critic: the hero fit well).
- Build: CSS grid, `clamp()` type, packets as inline-SVG die-cut shapes (a rectangle with a zig-zag crimped top, plus a fold flap).

### Navigation
- Wordmark "Odd Acre" (set in Gloock) at left. Desktop: "Shelf", "Subscription", "Sowing calendar", "Cart (0)".
- **Mobile (past Critic: nav was tight):** wordmark plus ONE button, "Menu". Cart goes inside the menu. The menu is a full-width `<dialog>` sheet with links in 28px type. Wordmark is capped at `max-width: 9rem`.

### Shelf (horizontal packet rail)
- A horizontal scroll-snap rail (`scroll-snap-type: x proximity`) with 8 packets, each 280x400 at 1440 wide. It sits on a wooden-edge shelf line drawn with a CSS `repeating-linear-gradient` and a 2px dark rule.
- Each packet: crimped top, a label panel with the variety name in Gloock, a latin name in small caps, a "Days to harvest" band, and a halftone illustration (tomato, bean, beet, sunflower, squash, carrot, kale, nasturtium).
- Hover or focus: the packet tilts -2deg and lifts. The halftone dots swell to 70% solid (the signature below). A "Open packet" cue appears.
- Rail is a `<ul>` with `tabindex="0"`, arrow-key scroll, and visible prev/next buttons. Rail overflow is clipped to the container so it never widens the page (past Critic: JS-positioned labels pushed the page wider). **No absolutely positioned labels set by JS.** Use CSS grid and `overflow-x: clip` on `body`.
- Mobile: packets 78vw wide, snap centred, and the next packet peeks.

### Variety plate (full-bleed page)
- Open via a link to `#/variety/slug`, or a hash-routed panel. Use `document.startViewTransition` when available, with `view-transition-name: packet-<slug>`. The packet morphs and the flap folds open. The fallback is an opacity cross-fade by class toggle.
- Layout at 1440: a 12-col grid. Plate takes cols 1 to 8 (a full-height two-colour illustration, background is the variety's pale tint). Caption column takes cols 9 to 12 on the kraft ground with solid, high-contrast text (`#1F1A12` on `#E9D9B8`, never over grain).
- Caption column: variety name, one-line character, a facts list (sow, depth, spacing, days, seeds per packet), "Growing notes" paragraphs in Public Sans, a mustard spot-colour tag for "Odd Acre says", and a button, "Add to my box".
- The plate carries trim marks (crop ticks via CSS `linear-gradient` corners) and a small registration target (SVG circle plus cross) in each corner. A colour bar of the three inks sits at the foot, as on a press sheet.
- The close button "Back to the shelf" returns focus to the packet that was opened.

### Subscription ("The Box")
- Three monthly seasons shown as three **horizontal strips** (not three icon cards): "Spring box, 6 packets", "Summer box", "Autumn garlic and cover crops". Each has a price, a ship date, and a mini halftone strip. One plain table is avoided. A single button, "Start my box".

### Sowing calendar
- A 12-month strip. Each variety is a row of dots (SVG circles), and dot size encodes how good the sowing window is. It uses the same density tool, so the dots read as halftone data.
- Mobile: it scrolls inside its own `overflow-x: auto` wrapper with a fixed `min-width: 640px`.

### Footer
- Looks like the back of a packet: a "Packed for" date, a lot number, a germination test line, and a small registration mark. Links: Shipping, Seed saving, Contact. Newsletter field: "Postcard when the frost date moves."

## 4. Signature interaction: Ink density

How it works (build spec):
1. Each illustration is an inline SVG made from **tone layers**: an ink-red layer and an ink-green layer, each a set of soft greyscale gradient shapes (`<radialGradient>` shading on fruit shapes), with the page's `--spot` mustard as a third flat layer.
2. Each tone layer sits in a wrapper (`.ink`) with `background: #fff` inside an isolated stacking context (`isolation: isolate`). The wrapper has a `::after` dot screen:
```css
@property --dot { syntax: '<length>'; inherits: true; initial-value: 3px; }
.ink { position: relative; background:#fff; filter: contrast(24) ; mix-blend-mode: multiply; }
.ink::after { content:""; position:absolute; inset:0;
  background: radial-gradient(circle at center, #000 calc(var(--dot) * .35), transparent var(--dot));
  background-size: var(--cell) var(--cell); mix-blend-mode: screen; }
```
   The tone SVG is blurred 1.5px. The dot screen and tone are thresholded together by `contrast()`, so dark tones give big dots and light tones give small dots. The layer colour then comes from a sibling `multiply` layer with `background: var(--ink)`. The green screen is rotated 15deg and the red screen 45deg (via `background-position` offset and a rotated pseudo-element) so rosettes form like real screens.
3. `--cell` is set from the slider: `--cell: calc(4px + (var(--density) * 0.18px))`. At 0 the dots are tiny (4px) and fine. At 100 they are coarse (22px).
4. **Hover, focus-visible and `:active`** (touch: a pointerdown/up class `.is-pressed`) transition `--dot` and the blur toward solid: `--dot: calc(var(--cell) * 1.1)` and `contrast` is lowered so the dots merge into flat colour. Transition is 450ms `cubic-bezier(.2,.7,.2,1)`. This works because `--dot` is a registered `@property`.
5. Slider `input` event sets `--density` on `:root` through one `requestAnimationFrame`-batched call. No other JS.
6. The packet halftone also responds to the slider when the user is not hovering, so the page changes all at once.

**Fallbacks:**
- No `@property` support (older Firefox): the dots still respond to the slider (the value is set from JS as a plain number) but without the animated hover. The hover swaps to a class that sets the solid colour step instantly.
- No `filter: contrast` threshold rendering, or `@supports not (mix-blend-mode: multiply)`: show the flat SVG illustration at 100% with a CSS hatched `repeating-linear-gradient` overlay and hide the slider's effect by setting `aria-disabled`. Keep the label "Ink density (not available in this browser)".
- `prefers-reduced-motion: reduce`: no transition and no tilt. Hover changes dot size instantly and the View Transition is skipped.
- Performance: the filter is only on 8 visible shelf items plus the open plate. Use `content-visibility: auto` on off-screen packets, and drop to a static, pre-thresholded SVG pattern if the `matchMedia('(max-width: 600px)')` device is low-power. Do not animate `filter` per frame. Animate `--dot` only on the hovered element.
- The keyboard: the slider works with arrow keys and Home/End. The "solid" state is bound to `:focus-within` on the packet, so keyboard users see the swell.

## 5. Design tokens

**Colour**
| Token | Hex | Role |
|---|---|---|
| `--kraft` | `#C9A777` | Page ground |
| `--kraft-light` | `#E9D9B8` | Caption column, text panels |
| `--kraft-dark` | `#8E6B3F` | Rules, shelf edge |
| `--leaf` | `#2F6B3A` | Ink 1 |
| `--tomato` | `#D8402B` | Ink 2 |
| `--mustard` | `#E5A823` | Spot ink for the tomato plate (default) |
| `--spot-beet` | `#B8326B` | Beet plate spot |
| `--spot-bean` | `#E2B93B` | Bean plate spot |
| `--spot-squash` | `#D98324` | Squash plate spot |
| `--ink` | `#1F1A12` | Body text, 12.5:1 on `--kraft-light` |
| `--paper` | `#F6EEDC` | Plate tint |
Each variety uses exactly one of the spot colours. The brief says one spot per variety, and the total stays at three inks per view.

**Type** (Google Fonts or Bunny Fonts)
- Display: **Gloock** 400. H1 `clamp(3.5rem, 2rem + 7vw, 9rem)`, line-height 0.92, tracking -0.01em. H2 `clamp(2rem, 1.2rem + 3vw, 4rem)`.
- Body and notes: **Public Sans** (humanist enough, and available on Google Fonts) 400/600. Body `clamp(1rem, .95rem + .2vw, 1.125rem)`, line-height 1.6. Notes max 62ch.
- Labels: Public Sans 600 uppercase, `0.72rem`, tracking 0.14em.
- Numbers (lot, dates): `font-variant-numeric: tabular-nums`.

**Spacing:** 4, 8, 12, 16, 24, 40, 64, 104, 160px (`--s1` to `--s9`).
**Radii:** packets 4px top corners and a 0 crimped top. Pills 999px. Buttons 2px.
**Borders:** 2px `--ink` for packets and buttons, 1px `--kraft-dark` for rules. Shadows are a hard offset `4px 4px 0 rgba(31,26,18,.25)`, with no blur.
**Easing:** `--ease-out: cubic-bezier(.2,.7,.2,1)`, `--ease-io: cubic-bezier(.65,0,.35,1)`.
**Durations:** 120ms (press), 280ms (tilt), 450ms (dot swell), 600ms (packet open).
**Focus:** 3px `--ink` outline plus 3px `--mustard` offset ring.

## 6. Copy deck
- **Nav:** Shelf, Subscription, Sowing calendar, Cart (0). Mobile: Menu.
- **Hero H1:** "Seeds with a past, packed in a small field's worth of ink."
- **Hero sub:** "Odd Acre saves and sells 48 heirloom varieties, grown on nine acres in the Ouse valley. Every packet is printed in two inks on recycled kraft, and every one has a story that outlasts the season."
- **Link:** "See the shelf"
- **Gauge:** label "Ink density". Read-out "Fine, 34 lpi". Hint "Turn it up. Hover a packet to fill it in."
- **Shelf title:** "This month on the shelf". Sub: "Eight packets. Open one for the full plate and the growing notes."
- **Packets (name, latin, days, spot):**
  1. Marglobe Tomato, *Solanum lycopersicum*, 80 days, mustard.
  2. Cherokee Trail Bean, *Phaseolus vulgaris*, 65 days, mustard.
  3. Bull's Blood Beet, *Beta vulgaris*, 55 days, magenta.
  4. Mammoth Grey Sunflower, *Helianthus annuus*, 90 days, mustard.
  5. Crown Prince Squash, *Cucurbita maxima*, 110 days, orange.
  6. Chantenay Red Core Carrot, *Daucus carota*, 70 days, orange.
  7. Lacinato Kale, *Brassica oleracea*, 60 days, mustard.
  8. Tall Nasturtium, *Tropaeolum majus*, 55 days, orange.
- **Sample plate (Marglobe):** Tagline "The tomato your grandfather swore by." Facts: Sow indoors 6 to 8 weeks before the last frost. Depth 6mm. Spacing 60cm. Days 80. Seeds per packet about 40. Growing notes: "Marglobe was bred in 1917 to beat wilt, and it still sets fruit in a cold, wet June. Pinch nothing. Stake it and let it sprawl. Pick when the shoulders are fully red, because the green ring around the stem is flavour you won't get from a shop tomato. Save seed by scooping a ripe fruit into a jar for three days, rinsing, and drying the seeds on a plate." Odd Acre says: "Our Marglobe has been saved in the same three rows since 2011."
- **Plate button:** "Add to my box". Back: "Back to the shelf".
- **Subscription title:** "The Box. Six packets a season, posted in a card sleeve."
- **Strips:** "Spring box. Ships 1 March. £18." "Summer box. Ships 1 June. £18." "Autumn box. Ships 1 September. £22, garlic included." Button "Start my box". Sub-line "Skip a season any time. No contract."
- **Calendar title:** "When to sow". Note: "Bigger dots mean a better window."
- **Footer:** "Packed by hand at Odd Acre, Lot 26-12, tested for germination at 92% or better. Links: Shipping, Seed saving, Contact. Newsletter: 'A postcard when the frost date moves.' Button 'Send me the postcard'."

## 7. Page structure
| # | Section | Height at 1440 | At 390 |
|---|---|---|---|
| 1 | Header | 72px | Wordmark plus a "Menu" button, 60px |
| 2 | Hero, with gauge and peeking packets | 860px | Headline 3.5rem, gauge full width, one packet peeks, about 820px |
| 3 | Shelf rail | 640px | Packets 78vw, about 560px |
| 4 | Variety plate (opens as an overlay route, 100vh) | 900px | Plate on top at 70vw tall, caption below, about 1700px |
| 5 | The Box | 560px | Strips stack, about 900px |
| 6 | Sowing calendar | 520px | Inner horizontal scroll, about 480px |
| 7 | Footer | 360px | About 520px |

At 390: no horizontal page scroll (`overflow-x: clip` on `html`). The slider is full width and 44px tall. The View Transition is kept but simplified.

## 8. Watch list
- **Looks like a filter on a photo:** there are no photos. Every illustration is a hand-built SVG tone layer, and the dots exist because each ink has its own screen angle.
- **Dull "craft brand" look:** kraft plus green is a common vibe. Counter it with a hard, saturated tomato red, trim marks, registration targets, and the press colour bar. Also use Gloock at very large size.
- **Spotted gradient mess:** the dot screens must multiply. Test that green over red gives brown, not mud. Keep the mustard to a single shape per plate.
- **Grain hurting legibility:** body text sits only on `--kraft-light` panels with no grain overlay (the grain layer is masked out of the caption column).
- **Slider as decoration:** the slider must change every illustration at once, persist, and come with the "hover fills it in" cue.
- **Mobile nav crowding:** wordmark plus one Menu button only.
- **JS-placed labels causing overflow:** use CSS grid and `clip`. Check at 390 for page scroll width equal to the viewport.
- **Three icon cards:** the Box is three horizontal strips. No icons at all, with halftone strips instead.
- **Constant jitter:** none. The 1.5px offset is static, and motion happens only on interaction.
- **Heavy filters:** limit contrast filters to visible illustrations, and note the fallback is flat SVG.
- **Reduced motion and keyboard:** every hover state also exists on `:focus-visible`. Add a skip link, and return focus after closing the plate.
