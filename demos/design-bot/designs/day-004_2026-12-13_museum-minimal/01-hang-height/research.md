# Hang Height: Ostrander & Wye

## 1. Concept
Ostrander & Wye is an appointment-only painting gallery, and its whole website is one long white wall that you scroll sideways. Every painting hangs on one shared centreline at 145 cm, at true relative scale, with a small wall label under it. A two-state toggle, **Wall / In a room**, shrinks the wall to real-room scale. A hairline 175 cm figure and a sofa outline then stand still while the paintings slide past them. A live readout says what that does, e.g. "Hangs 37 cm above a 88 cm sofa back" or "Too tall for this sofa."

**The one thing remembered:** the 210 cm painting beside the 24 cm one, with a person's outline standing next to both, and the label under the sofa reading "Does not clear."

Differentiation from past runs: Mycelium Plates used a snap-folio rail, but this is a continuous, unsnapped wall with a physical coordinate system (cm). It has no grain, no organic growth and no handwriting font. The palette is flat and the apparatus is exact, so it should read as a drafting sheet, not a zine.

## 2. References
Only the two feasibility pages below were searched this session. The gallery-site patterns are from general familiarity and were not re-opened, so treat them as ideas only.

- Scroll-driven animations are now Baseline, because Firefox 159 turned them on by default (Dec 2026). Source: https://infoq.com/news/2026/12/firefox-159-scroll-animations and https://web.dev/blog/web-platform-10-2026. Take: a CSS-only way to move the ruler and readout. Do differently: the readout must work without it. Compute it with a rAF-throttled `scroll` listener, and treat CSS timelines as optional polish only.
- Same-document View Transitions are Baseline newly available (Oct 2025: Chrome 111, Safari 18, Firefox 144). Source: https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available. Take: optional use for opening the plate detail. Do differently: the scale toggle does not need it. Use a transitioned `@property` length instead, and no VT types, which Firefox 144 lacks.
- Commercial gallery "viewing room" and art-fair sites (Zwirner, Gagosian, Frieze viewing-room pattern; not opened). Take: the convention of a label with artist, title, year, medium, cm dimensions and a status. Do differently: the label sits on the wall in the scene, not in a card below a grid. The status is a single oxblood dot, not a "Sold / Inquire" button row.
- Architectural elevation drawings and hang-plan sheets (general knowledge). Take: the height ruler, the centreline, and the cm tick marks. Do differently: keep them quiet, as 1px hairlines at AA contrast.
- Museum wall labels: the 12 pt grotesque, left-aligned, tombstone order (artist, title, date, medium, dimensions, accession). Take: the order of the label lines exactly.

## 3. Component plan

All imagery is built in-browser as inline SVG, one `<svg>` per painting, using `viewBox` in cm so the SVG scales with `--u`. There is no external image URL.

### Core scale system (the engine)
```css
@property --u { syntax: "<length>"; inherits: true; initial-value: 3px; }  /* px per cm */
:root { --u: clamp(1.6px, calc(100svh / 290), 3.2px); --wall-h: 300; --eye: 145; }
[data-mode="room"] { --u: calc(var(--u-wall) * .52); }
.wall, .work { transition: --u .7s cubic-bezier(.65,0,.2,1); }
.work { width: calc(var(--w) * var(--u)); height: calc(var(--h) * var(--u)); }
.work { position:absolute; bottom: calc((var(--eye) - var(--h)/2) * var(--u)); }
```
- Every work carries `--w` and `--h` (unitless cm) as inline style. They sit on one centreline at 145 cm, as museum convention requires.
- Wall mode: 300 cm wall ≈ 870 px at 1440×900, so the tallest work (210 cm) is about 640 px, which is more than 60% of the viewport height. Room mode is about half that.
- Work columns: `width: max(work width, 210px)`, painting left-aligned in its column. This guarantees no overlap of fixed-size labels when the scale shrinks. Column gap is a constant 120 cm × `--u`, with a floor of 48px.
- Text is **never** scaled. Only the painted area, silhouette, sofa and ruler follow `--u`.

### Header (a label strip, not chrome)
- Layout: a single 40px row, a hairline underneath, `position: sticky`. Left: "Ostrander & Wye" in 14px Instrument Sans 500. Right: two text links, `Viewing room` and `Visit`. No hamburger at any width.
- Mobile 390: the same row, with the wordmark shortened to "O&W" at ≤ 420px and the two links kept at 13px. This prevents the tight three-item header the Critic flagged last time. Total width must be ≤ 358px, and links get `white-space: nowrap`.

### Hero / the wall (100svh minus header)
- There is no hero headline above the wall. The first thing on screen is the wall itself, plus a first label at the left: the exhibition title as a wall text panel (see copy), 280px wide, hung on the wall like intro text.
- The wall is `overflow-x: auto`, with `scroll-snap-type: none`. A mouse wheel's vertical delta maps to horizontal only while the pointer is over the wall and `|deltaY| > |deltaX|`. The scroller is `tabindex="0"` with `role="region"` and `aria-label="Gallery wall, scrolls sideways"`. ←/→ move by one work, and Home/End jump to the ends.
- Background: flat `#EFECE6`. The floor is a 3 cm skirting strip in `#E3DFD7` with a 1px line in `#CFCAC0`. There is no grain and no gradients, apart from one 6% ambient-light falloff made with a CSS `radial-gradient` on a pseudo-element, which must stay barely visible.
- Fixed-left height ruler (`position: sticky; left: 0`): ticks every 50 cm from 0 to 300 are drawn with `repeating-linear-gradient` in `--u` units. The 145 cm line is a 1px dashed line across the whole wall in `#8A8378`, labelled "145 cm: centreline" in the ruler in mono 11px.
- Bottom bar (sticky, 56px): left, the readout "Plate 03 of 08 · 412 cm along wall". Centre, the scale toggle. Right, a minimal progress hairline whose fill uses `transform: scaleX()`.

### Paintings: 8 works, built as SVG recipes
Dimensions are cm, H × W. Artists are invented. The status dot sits in the label, and **reserved** is the only oxblood dot. `Available` uses an empty 1px ring, and `Sold` shows no dot and the word "Placed".

| Plate | Artist, title | H×W | Year | Medium | Status | SVG recipe |
|---|---|---|---|---|---|---|
| OW-001 | Ilse Karrow, *Slate Hour (Tuesday)* | 198×152 | 2025 | Oil on linen | Reserved | Tall field `#5E6A6B` over a lower band `#2F3A3C`, with a thin horizontal seam at 62%. A `feTurbulence` baseFrequency .9 grain at 8% opacity gives a painted surface. |
| OW-002 | Ilse Karrow, *Slate Hour (Sunday)* | 40×30 | 2025 | Oil on panel | Available | The same recipe at small size, reversed, with a light top `#C9CFCB` and a darker bottom. |
| OW-003 | Dov Ellery, *Four Walls of Rain* | 210×280 | 2024 | Oil and graphite on canvas | Available | A `#D9D2C3` ground, with 4 vertical graphite strokes (1.5 cm wide, `#3A3631`, a displacement filter `feDisplacementMap` scale 3 for wobble). |
| OW-004 | Noemi Arkwright, *Pink Room, Late* | 90×120 | 2026 | Acrylic on canvas | Available | A `#C9877B` rectangle inset on `#E8D5C8`, with a 2 cm unpainted edge showing raw linen `#D8CBB4`. |
| OW-005 | Dov Ellery, *Study for a Door* | 61×46 | 2024 | Oil on paper, framed | Reserved | An ochre `#B8913F` rectangle, a black `#1E1C1A` narrow arch, and an inner shadow made with a CSS inset box-shadow equivalent in SVG. |
| OW-006 | Tamsin Oyelaran, *Weather for Anyone* | 150×150 | 2025 | Oil on linen | Available | A concentric-square sequence of 7 `rect`s moving from `#2C4A3E` to `#E9E2CF`, each offset by a slight hand-drift of ±0.6 cm. |
| OW-007 | Tamsin Oyelaran, *Weather for No One* | 150×150 | 2025 | Oil on linen | Placed | The same seven squares in a warm sequence `#6B1F26`-free, using `#7B4E2E` → `#EADFC8`. Oxblood is not used in the artwork. |
| OW-008 | Noemi Arkwright, *Small Pink Room* | 24×18 | 2026 | Acrylic on board | Available | A 24×18 version of OW-004. It is the smallest work, and it makes the 210 cm piece look huge. |

Each SVG gets a 1px inner stroke `rgba(0,0,0,.12)` to mimic the canvas edge, plus a soft 0 1px 0 shadow below it (`#00000014`, no blur halo). No glow.

### Wall label (under each work)
- Position: left-aligned to the painting edge, `margin-top: 28px` (constant, not scaled), width 210px.
- Lines, in tombstone order:
  1. Artist, 13px/1.35 Instrument Sans 500, `#2B2723`.
  2. *Title*, 13px italic, with the year after it. Use real italic: `ital` is available on Google Fonts' Instrument Sans.
  3. Medium, 12px, `#5A544C`.
  4. `198 × 152 cm`, in 11px DM Mono with `font-variant-numeric: tabular-nums`.
  5. Plate row: `OW-001` in mono, and the status. Reserved: a 7px oxblood circle plus the text "Reserved". Available: a 7px 1px-ring circle plus the text "Available" (the ring is identical in size, so labels don't shift).
- Interaction: the label and painting are one `<a>` (or `button`). Click, Enter, or Space opens the plate detail panel. Hover raises only a 1px underline under the artist name. Do not use scale, shadow or glow.

### Plate detail (the only overlay)
- A right-hand sheet, 360px wide, over a 24%-dimmed wall (`#2B2723` at 0.24), not a lightbox. It contains the label in 15px, a 3-line note, and a "Request a viewing" link to the Viewing room section with the plate pre-filled in the hash (`#viewing?plate=OW-003`).
- It is a `<dialog>` opened with `showModal()`, with focus return and Escape. The scrim is a flat colour.
- Optional enhancement: a View Transition on the painting's `view-transition-name`. Wrapped in `if (document.startViewTransition)` and `prefers-reduced-motion: no-preference`.

### Below the wall (normal vertical flow, after 100svh)
1. **Viewing room** (`#viewing`): two-column label text, left 5 columns title, right 7 columns a table of appointment slots. The slots are a plain `<fieldset>` of radio buttons arranged like a hang schedule, with the date in mono. Submit label: "Request this hour". It uses a `mailto:` fallback and has no JS requirement.
2. **Visit**: address as a wall label, hours, and a simple SVG plan of the gallery (two rooms, a door) drawn in 1px lines.
3. **Footer**: a 3-line label (see copy), no social icon row.

### Footer
A plain tombstone label: "Ostrander & Wye · 14 Calloway Mews, London N1 · By appointment, Tue–Sat". A 48px row at the bottom with "Wall text set in Instrument Sans and DM Mono." Nothing else.

## 4. Signature interaction: the scale toggle
**Control**: a two-segment `<button role="switch">` pair or a single `<button aria-pressed>` reading **Wall** | **In a room**. It sits in the bottom bar, is 44px high (touch target), and is keyboard operable (Space/Enter). A global shortcut is `R` (shown only in a `title`).

Step by step:
1. Initial state: `data-mode="wall"` on `<main>`. The silhouette (175 cm) stands at the start of the wall, in a hairline stroke, beside the first work for scale. Stroke `#8A8378`, no fill. No sofa.
2. The user presses the toggle. JS first records the plate currently centred in the viewport (`anchorId`) and its offset from the viewport centre.
3. JS sets `data-mode="room"`, so `--u` transitions from ~3px/cm to ~1.6px/cm over 700 ms (`cubic-bezier(.65,0,.2,1)`).
4. In the same frame, JS runs a rAF loop for the transition's duration to keep `anchorId` centred: `scroller.scrollLeft = anchor.offsetLeft + anchor.offsetWidth/2 - viewportW/2 + savedOffset`. This stops the "swim" caused by every column changing width.
5. The sticky figure (175 cm) and sofa (215 × 88 cm, outline only, 1px `#8A8378`, a 42 cm seat line) fade in (opacity, 300 ms). They are `position: sticky` at 50% of the viewport, anchored to the floor line. The works then pass behind them as the visitor scrolls.
6. The readout updates on scroll (rAF-throttled) with the centred plate:
   - Bottom of work = 145 − H/2. If bottom ≥ 88 + 20, it reads "OW-006 · hangs 37 cm above a sofa back".
   - If lower, it reads "OW-003 · does not clear an 88 cm sofa. Needs a clear wall."
   - Always also: "Figure 175 cm. Work is 62% of figure height." (H / 175, rounded).
   - The readout is in an `aria-live="polite"` region, debounced to settle after 400 ms so it doesn't chatter.
7. Pressing again reverses it. The figure and sofa stay in the DOM, and their opacity drops to 0 while they are `aria-hidden`.

**Fallbacks**
- `prefers-reduced-motion: reduce`: no transition and no rAF loop. The mode swaps instantly, the anchor is restored once, and the figure and sofa appear without a fade.
- No `@property` support: `--u` still changes, only without the tween, and the anchor logic runs once after the change.
- No JS: the wall is static in `wall` mode, and the toggle is hidden by `[hidden]` until JS removes it.
- Mobile 390: wall `--u` clamps at 1.6px/cm, so the 280 cm work is 448px, and the user scrolls sideways. Room mode is 0.52×, so the sofa is 215×.83 ≈ 180px. The figure is 145px tall, an honest but small result. The toggle moves to a full-width segmented control in the bottom bar.

## 5. Design tokens

**Colour**
| Token | Hex | Role |
|---|---|---|
| `--wall` | `#EFECE6` | Wall, page background |
| `--ink` | `#2B2723` | Warm graphite, primary text (contrast on wall ≈ 12:1) |
| `--ink-2` | `#5A544C` | Secondary text (≈ 6.4:1, AA) |
| `--line` | `#CFCAC0` | Hairlines, decorative only |
| `--guide` | `#8A8378` | Centreline, silhouette, sofa. These are decorative strokes, and the text labels beside them use `--ink-2` |
| `--floor` | `#E3DFD7` | Skirting and the floor strip |
| `--reserved` | `#6B1F26` | Oxblood. **Only** for the reserved dot, plus the focus ring on reserved plates. It is never a button fill |
| `--scrim` | `rgba(43,39,35,.24)` | Detail-sheet dimming |

**Type**
- **Instrument Sans**: Google Fonts, variable, wght 400–700 plus italic. It has no 300, so the "light" feel comes from small sizes and 400 weight with tracking at 0 to .005em, not from a lighter weight. https://fonts.google.com/specimen/Instrument+Sans
- **DM Mono**: Google Fonts, wght 300/400. Use 400 in 11px labels for AA, and 300 only above 14px. It carries dimensions and plate numbers, with `font-variant-numeric: tabular-nums`. https://fonts.google.com/specimen/DM+Mono
- Load with `display=swap` and `<link rel=preload>` for the two used weights. Provide a fallback `system-ui` stack with `size-adjust` so there is no layout shift.

| Role | Size | Weight | Tracking |
|---|---|---|---|
| Wall-panel title (exhibition) | `clamp(1.5rem, 1.1rem + 1.4vw, 2.25rem)` / 1.1 | 400 | -0.01em |
| Label artist | 13px (`.8125rem`) / 1.35 | 500 | 0 |
| Label body | 12px / 1.4 | 400 | 0.005em |
| Mono (dims, plates, ruler) | 11px / 1.3 | 400 | 0.02em |
| Section title (below wall) | `clamp(1.25rem, 1rem + .9vw, 1.75rem)` | 400 | -0.005em |
| Body (below wall) | `clamp(.9375rem, .9rem + .15vw, 1rem)` / 1.55 | 400 | 0 |

Text minimum is 12px for non-mono and 11px for mono, always at AA. No grey below `--ink-2` is used for text.

**Spacing** (4px base): 4, 8, 12, 16, 24, 32, 48, 72, 120. The constants are the label offset 28px, the work gap 120 cm × `--u` (min 48px), and the wall edge padding 160 cm × `--u`.

**Radii**: 0 everywhere, as a wall has no rounded corners. The only round items are the 7px status dots.

**Borders**: 1px `--line` for hairlines. The focus ring is a 2px `--ink` outline with a 3px offset, and 2px `--reserved` on reserved plates.

**Easing and durations**: scale `cubic-bezier(.65,0,.2,1)` 700ms; sheet in `cubic-bezier(.2,.7,.2,1)` 320ms; fades 200–300ms; hover underline 120ms linear.

## 6. Copy deck

**Title / meta**: Ostrander & Wye · Painting, by appointment. Meta description: "Eight paintings on one wall at true scale. Ostrander & Wye shows contemporary painting in two rooms in Islington, by appointment."

**Nav**: Viewing room · Visit

**Wall panel (intro, hung before work 01)**
> **Eight paintings, one wall**
> Every work here hangs on a 145 cm centreline, at its real size relative to the others. Scroll sideways to walk the wall. Switch to *In a room* to see what each would do above a sofa.
> On view 4 December – 28 February.

**Toggle labels**: `Wall` · `In a room`. A hint under the toggle reads "Scale 1 : 1 relative. Figure is 175 cm."

**Readout strings**
- "Plate 03 of 08 · 412 cm along wall"
- "OW-006 · hangs 37 cm above a 88 cm sofa back"
- "OW-003 · does not clear an 88 cm sofa. Needs a clear wall."
- "Work is 120% of figure height."

**Label example**
> Ilse Karrow
> *Slate Hour (Tuesday)*, 2025
> Oil on linen
> 198 × 152 cm
> OW-001 · ● Reserved

**Plate detail note (OW-003)**: "Four graphite strokes and a ground the colour of wet plaster. It takes a whole wall, and it is meant to. Ellery made it in a boat shed in Whitstable over eleven weeks. We would rather you saw it from across the room."

**Status legend** (bottom-left of the wall panel): "● Reserved · ○ Available · Placed means sold."

**Viewing room section**
- Title: "Viewing room"
- Body: "We show by appointment so that you can have the room to yourself. Choose an hour and a plate, and we will hang it on the long wall, off the shelf, under the north light. Allow forty minutes. Tea is made."
- Fieldset legend: "Choose an hour" with slots like `Tue 15 Dec · 11:00`, `Wed 16 Dec · 14:00`, `Fri 18 Dec · 10:30`, `Sat 19 Dec · 12:00`.
- Fields: Name, Email, "Plate (optional)". Button: "Request this hour". Confirmation: "Received. We will confirm by email within a working day."

**Visit**
> 14 Calloway Mews, London N1 8QT
> Tuesday to Saturday, by appointment only, 10:00 to 18:00
> Step-free entrance on the mews. Two rooms, one door.
> hello@ostranderwye.example

**Footer**: "Ostrander & Wye · Painting · est. 2017" / "Wall text set in Instrument Sans and DM Mono." / "© 2026 Ostrander & Wye Ltd."

## 7. Page structure

| # | Section | Height @1440 | At 390 |
|---|---|---|---|
| 0 | Skip link, then the sticky header | 40px | Same, wordmark "O&W", two links, no menu |
| 1 | The wall: the ruler, the intro panel and works 01–08. This is a horizontal scroller, about 4,600px long at wall scale. | `100svh − 96px` (about 800px) | Same, `--u` ≈ 1.6px/cm. Intro panel is 240px. |
| 2 | Bottom bar: readout, toggle, progress | 56px (sticky) | Two rows (readout, then a full-width toggle), 96px |
| 3 | Viewing room | ~620px | Single column, slots stacked, 44px radio targets |
| 4 | Visit with a plan SVG | ~420px | Single column, plan scales to 100% |
| 5 | Footer | 120px | 160px |

At 390 the page must not scroll horizontally on `body`. Set `overflow-x: clip` on `html` and keep all the sideways movement inside the wall scroller. `min-width: 0` on flex children, and no JS-positioned absolute labels anywhere. The sticky figure and sofa are positioned only by CSS, with `left: 50%`, inside the scroller.

## 8. Watch list
- **Looks like a generic portfolio carousel.** Avoid by keeping the real cm sizes, the ruler, the centreline and tombstone labels. If works are the same size, the concept has failed.
- **Looks empty because of whitespace.** The ruler, the centreline, the skirting, the plate numbers and the readout provide the structure. Never leave a gap bigger than 120 cm × `--u` with nothing in it.
- **Labels too small and grey.** Use 12–13px at `--ink` or `--ink-2`, never `--guide` for text.
- **Oxblood spreads.** One dot size, one meaning (reserved). It must not become a button or link colour.
- **The toggle jumps or swims.** Anchor to the centred plate each frame, and test at both 1440 and 390.
- **Scale toggle becomes a gimmick slider.** Keep exactly two states, and tell the truth in the readout about whether the work clears the sofa.
- **Layout shift on font load.** Use `size-adjust` fallbacks, and fix the label width at 210px.
- **Wheel hijack frustration.** Map vertical wheel to horizontal only over the wall, and allow native trackpad horizontal scrolling. Never trap the page: the wall ends, and the page continues down after the last plate. Add a visible "Skip the wall" link to `#viewing` after the header.
- **Mobile nav tight.** Two links only, with the "O&W" short wordmark below 420px.
- **Absolute JS labels widen the page.** There are none. The labels are in flow within each column.
- **Reduced motion.** There is a no-tween path for every animation (see section 4).
- **Painting recipes look like flat placeholder rectangles.** Add the grain filter, the 2 cm raw-linen edge and the displacement wobble, and keep the wall lighting at 6%. Check each at both scales.
- **Accessibility.** Each work has an `aria-label` of "OW-001, Ilse Karrow, Slate Hour (Tuesday), 198 by 152 centimetres, reserved", and the SVGs get `role="img"` with a `<title>`.

Sources used for feasibility: [InfoQ on Firefox 159 scroll animations](https://infoq.com/news/2026/12/firefox-159-scroll-animations), [web.dev, New to the web platform in October](https://web.dev/blog/web-platform-10-2026), [web.dev, same-document view transitions Baseline](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available).
