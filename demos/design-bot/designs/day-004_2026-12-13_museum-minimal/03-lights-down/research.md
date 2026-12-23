# Lights Down — Noor Photographic Archive

## 1. Concept
A dark room with one print per screen. The prints sit at about 25% exposure, as if the gallery lights are down. Your cursor is a handheld lamp that lifts the exposure inside a soft circle, and a click locks the lamp where it is, so you can leave a pool of light on a face or a doorway and read the caption by it. The interface is only the wall label: a bottom caption strip, a thin plate counter on the right edge, and nothing else.

**The one thing a visitor remembers:** you light the photograph yourself, and you can pin the light.

Noor Photographic Archive (invented): about 4,000 negatives and 11,000 prints of street photography, 1931–1978, from one Mediterranean port city. It sells archival prints made from the negatives on request.

## 2. References
Note: these are partly search summaries. I did not open every page in full.

| Source | Take | Do differently |
|---|---|---|
| Chrome "Interactive Content Reveal" guide, https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/interactive-content-reveal | `mask-image: radial-gradient()` driven by cursor custom properties. Size is registered with `@property` so it can animate. Without `@property` it still works, but the size jumps. | The mask reveals a brighter copy of the same print, not a different image. Position is set directly in JS with no transition, and only radius and edge are eased. |
| Frontend Masters, "CSS Spotlight Effect", https://frontendmasters.com/blog/css-spotlight-effect/ | A spotlight built from gradient layers. Confirms that a cheap CSS-only path exists. | I use a two-layer mask, not blend-mode tricks, because that is predictable on mobile Safari. |
| Tessl "reveal hover effect" skill (two identical-size images stacked under a feathered mask, hidden on coarse pointers) | Two layers with identical geometry. | Here both layers are the same SVG scene with different CSS `filter`. Nothing is loaded twice. On coarse pointers the lamp is replaced by a drag or tap lamp, not hidden. |
| Google Fonts Bodoni Moda, https://fonts.google.com/specimen/Bodoni+Moda | Variable font with `wght` 400–900 and `opsz` 6–96. At large sizes use `opsz` 96 for hairline contrast. | Titles only, at light weight, never in body text. |
| Geist (Vercel), https://vercel.com/font | Neutral grotesque with `tnum`. Good for small exact captions. | Use at 12–13px with a bone colour that passes AA. No mono variant. |
| Museum-site roundups from the day brief (webcitz, numiko) | Large imagery, little chrome. | Take the idea of the label as the interface. Skip the usual nav header. |

## 3. Component plan

All imagery is made in the browser. There are 10 "prints", each an inline SVG scene drawn by hand in black, white and greys. They are fictional street scenes: a tram stop with long shadows, a boy on a handcart, a shuttered café, a laundry line, a barber's window reflection, a crowd under an awning, a staircase with one figure, a wet-cobble crossing, a fruit stall, a harbour wall with a cyclist. Each uses:
- Simple shapes: rects, polygons, ellipses for silhouettes. Gradients for sky and light shafts.
- An SVG filter `feTurbulence` (baseFrequency .8, numOctaves 2) composited with `feColorMatrix` for film grain. One shared `<filter>` defined once and referenced by `<use>` or `filter="url(#grain)"`.
- A fixed `viewBox="0 0 1600 1000"` (or 1000x1250 for portrait prints). Each is wrapped in a frame with a fixed `aspect-ratio`, so there is no layout shift.

### Hero (first screen = print 01, no separate hero)
- Layout: the viewport is `100svh`, background `#141210`. The print is centred, with its height at `min(78svh, 62vw)` for landscape prints and its width capped to `calc(100vw - 7rem)`. That puts work at 60% or more of the viewport.
- Top-left: a tiny wordmark "Noor Photographic Archive" in Geist 12px, tracked 0.08em. Top-right: one text button "Index" (opens an overlay index list).
- Bottom: the caption strip (see below). On first load, a single line is shown, centred over the print at low opacity: "Move the light. Click to hold it." It fades after the first pointer move or after 6s.
- Initial state: the print is at ~22% exposure. On load, the lamp radius animates from 0 to 14vmin over 1.2s, so desktop users see it before they touch anything.

### Navigation
- There is no top menu. Navigation is: (a) vertical scroll with `scroll-snap-type: y mandatory` on the main container; (b) the right-edge counter, which is a list of 10 ticks and a number; (c) keyboard: PageUp/PageDown, J/K, and the arrow keys when the lamp is not focused; (d) "Index" opens a full-screen `<dialog>` list of plates with number, title and year, set as a ruled list.
- Mobile 390: header is only the wordmark (shortened to "Noor Archive") and "Index". Nothing else, to avoid the cramped nav bug from past runs. Both items are at least 44px tall.

### Print section (x10, each `100svh`, snap-align start)
- Structure: `<section class="room"> <figure class="print"> <div class="layer base"> + <div class="layer lit"> </figure> <figcaption class="label">`.
- `.base`: the SVG with `filter: brightness(.28) contrast(1.05)`.
- `.lit`: the same SVG, produced by `<use href="#print-03">` inside a second `<svg>`, with `filter: brightness(1.05) contrast(1.08)` and `mask-image: radial-gradient(circle var(--r) at var(--x) var(--y), #000 0, #000 55%, transparent 100%)`.
- `--x`, `--y` are set in px relative to the print on pointermove, throttled through `requestAnimationFrame`. `--r` is registered with `@property` as `<length>` and transitions over 400ms with `cubic-bezier(.2,.7,.2,1)`.
- Lock: the click sets `data-locked="true"` on that print. The lamp stops following. The lit circle shrinks by 8% and a hairline ring (1px, `#8d8a84`) is drawn at its edge to show it is held. Click again to release.
- A locked light persists per print. If you scroll away and come back it is still lit. State is kept in a JS object, with no storage needed.
- Image swap: no layout shift because every frame has a fixed aspect ratio and an explicit size.

### Wall label (caption strip), pinned to the bottom edge
- Layout: fixed to the bottom of each section (`position: sticky; bottom: 0` in the section, so it never leaves the screen). Three columns on a 12-column grid at 1440: [plate no. + title, cols 1–5] [description, cols 6–9] [print data, cols 10–12, right-aligned].
- Contents: title in Bodoni Moda (clamp 1.5–2.25rem), then Geist 13px lines: place, year, photographer, "Gelatin silver print, 30 x 40 cm, edition of 12", and an accession number.
- Below the print data: a text link "Enquire about this print" which opens a mailto and shows the price band as "Print from £340".
- Caption colour `#d8d2c4` on `#141210` has a ratio above 11:1. Never go below `#b9b3a6` for any text.
- Mobile 390: the three columns stack to title, then one line of data, then the link. The label is at most 22svh high, and the print is height-capped to 56svh, so work is still above 60% of the viewport's visible space.

### Side counter (right edge, 56px wide)
- A vertical column with the number "03" in Geist tabular numerals (silver `#9a9a9a`, but the number is `#c9c9c9` for AA), then a thin 1px line, then "10". Beside it are ten ticks. The active tick is 18px wide and the others 8px. The counter is `position: fixed; right: 0`, set to `pointer-events: none` except for ticks, which are buttons.
- Driven by IntersectionObserver (threshold .6) setting `aria-current`.
- Mobile: the counter moves to the right edge as a 24px strip with only the ticks, and the number moves into the caption.

### Index dialog
- A native `<dialog>` with `showModal()`. A ruled list: plate number | title | place | year, on `#0d0c0b`. Hover or focus on a row shows a tiny greyscale thumbnail made from the same SVG at 120px. Enter jumps to the print with `scrollIntoView`.

### Final screen: "The Print Shop" (the 11th snap section, not a print)
- Not a card grid. A single column of text on the dark wall, in the same label typography: how prints are made (from the negative, on fibre paper, selenium toned), sizes and prices as a plain ruled table with tabular numerals, and a contact line.
- No image here. The lamp still works, but acts on the text: the mask lifts the text colour from `#8d8a84` to `#e8e2d4` inside the circle. This is the same effect applied to the text (an additional `.lit` copy of the text block).

### Footer
- One line, in the caption style: "Noor Photographic Archive · 14 Quay Lane · By appointment · archive@noor-photo.example". Then "Lights down since 1931. Nothing on this page moves unless you do."

## 4. Signature interaction: the lamp

Steps:
1. Every print has two stacked layers (`base` dim, `lit` bright). `lit` is masked by a radial gradient at `(--x, --y)` with radius `--r`.
2. On `pointermove` over the figure, compute the cursor position relative to the figure box. Write `--x` and `--y` inside `requestAnimationFrame`. The system cursor is replaced by a 6px bone-colour dot (`cursor: none` on figure only, and the dot is a `pointer-events: none` fixed element positioned via transform).
3. On `pointerenter`, animate `--r` to 15vmin. On `pointerleave`, animate it to 0, unless the lamp is locked.
4. Wheel or `[` / `]` keys change the radius between 8 and 30vmin, while the pointer is over the print. Plain scroll still moves between prints, so do not hijack the wheel unless Alt is held. Use `[` and `]` as the main control.
5. Click (or Space/Enter when the print is focused) toggles lock. The lock keeps the lamp at its current position and adds an `aria-pressed="true"` state to the figure. Announce through a visually hidden `aria-live="polite"` region: "Light held on plate 03."
6. Touch: pointerdown and drag move the lamp (set `touch-action: pan-y` on the print so vertical scroll still works. Horizontal drag is the lamp, and a tap locks it). If this conflicts with scroll in testing, make a long-press (350ms) start lamp drag.
7. Keyboard: the figure has `tabindex="0"` and `role="button"`. Arrow keys move the lamp 4% of the figure per press (Shift = 12%). Enter/Space locks.
8. Reduced motion: no radius transition and no initial intro sweep. The lamp appears at full size at the position of the last pointer event, or at the centre. Snap scrolling stays. The caption stays static.
9. Fallback without `mask-image`/`@property`: `@supports not (mask-image: radial-gradient(#000, transparent))` makes the print display at brightness .75 with no lamp, with an "Exposure: Full" note. If `@property` is missing, only the radius jump differs.
10. Performance: only the in-view print gets listeners (IntersectionObserver). The SVG grain filter is applied to the base group once. Keep each scene under ~6KB. Use `will-change: mask-position` only on the active print.

## 5. Design tokens

### Colour
| Token | Hex | Role |
|---|---|---|
| `--wall` | `#141210` | Page background, warm near-black charcoal |
| `--wall-deep` | `#0d0c0b` | Dialog, print mat |
| `--bone` | `#e8e2d4` | Titles, locked text |
| `--bone-dim` | `#c9c2b2` | Caption body (AA, about 10:1) |
| `--silver` | `#a3a29e` | Numerals, tick marks (about 7:1 on wall) |
| `--rule` | `#3a3631` | Hairlines |
| `--accent` | `#d9a441` | The only accent: a dim tungsten amber, used only for the locked state ring and the "Print from" price |

### Type
- Display: **Bodoni Moda** (Google Fonts, variable, `opsz` 6–96). Use `font-variation-settings: "opsz" 96`. Weight 400. Titles only. Tracking `-0.01em`. Titles use `clamp(1.5rem, 1.1rem + 1.6vw, 2.5rem)`.
- Caption: **Geist** (Google Fonts, or Bunny Fonts). 400 and 500 weights. Caption `clamp(.75rem, .72rem + .1vw, .8125rem)` (12–13px), line-height 1.5, tracking `0.01em`. Labels in small caps style: uppercase 11px `0.14em`. Minimum 12px for body text. Use 11px uppercase only for the plate-number label, which is also repeated in aria text.
- Numerals: `font-variant-numeric: tabular-nums;` everywhere there are numbers.
- Plate number large: Bodoni Moda `clamp(2.5rem, 2rem + 2.5vw, 4rem)` in `--silver`, used in the caption strip next to the title.

### Spacing, radii, borders
- Spacing scale (rem): 0.25, 0.5, 0.75, 1, 1.5, 2.5, 4. Page gutters `clamp(1rem, 3vw, 3rem)`.
- Radii: 0 everywhere, except the lamp ring (circle).
- Borders: 1px `--rule`. No shadows. No gradients except inside the prints and the lamp mask.

### Motion
- `--ease-lamp: cubic-bezier(.2,.7,.2,1)`, 400ms for radius.
- `--ease-snap: cubic-bezier(.65,0,.35,1)`, 600ms for counter ticks and caption fade-in.
- Caption fade-in on section entry, 500ms, opacity only.

## 6. Copy deck

- Wordmark: Noor Photographic Archive
- Header button: Index
- Intro line: Move the light. Click to hold it.
- Hint after lock: Light held. Click again to release.
- Plate titles and data (each: no., title, place, year, data):
  1. 01 · *Tram Stop, Afternoon* · Harbour Road · 1936 · Gelatin silver print, 30 × 40 cm
  2. 02 · *The Handcart* · Salt Market · 1941
  3. 03 · *Shutters Down at the Café Zahir* · Old Quay · 1948
  4. 04 · *Washing Line, Fourth Floor* · Tanners' Row · 1952
  5. 05 · *The Barber's Window* · Rue des Orfèvres · 1955
  6. 06 · *Under the Awning, Rain* · Market Hall · 1957
  7. 07 · *One Figure on the Stair* · Customs House · 1961
  8. 08 · *Crossing, Wet Cobbles* · Harbour Road · 1964
  9. 09 · *Oranges, Closing Time* · Fruit Row · 1971
  10. 10 · *Cyclist at the Harbour Wall* · East Mole · 1978
- Caption sentence per print (one line each), e.g. 01: "The tram was late. Nobody in the frame is looking at it." 03: "Shot at 4 p.m. The owner is standing in the doorway, left of centre. Find him." 07: "The only print in the archive with a figure and no shadow."
- Print data: "Printed from the original negative on fibre paper. Edition of 12. Print from £340."
- Link: Enquire about this print
- Final section title (Bodoni): The Print Shop
- Final body: "Every print is made by hand from the original negative, in the room below this one. Fibre paper, selenium toned, dried flat for three days. We write the plate number on the back in pencil."
- Table: 20 × 25 cm — £340 / 30 × 40 cm — £520 / 40 × 50 cm — £780 / 50 × 60 cm — £1,150
- Button: Request a print
- Footer: Noor Photographic Archive · 14 Quay Lane · By appointment · archive@noor-photo.example. "Lights down since 1931."
- Counter aria: "Plate 3 of 10"

## 7. Page structure

| Section | Height at 1440 × 900 | At 390 × 844 |
|---|---|---|
| Header strip (fixed) | 48px | 48px, "Noor Archive" and "Index" only |
| 01–10 Prints | 10 × 100svh, snap-aligned | 100svh each. Print is height-capped to 56svh. Caption stacked at 22svh. Counter shrinks to ticks |
| 11 The Print Shop | 100svh | Content scrolls inside a normal-flow section (min-height 100svh), because it may exceed one screen. Snap is `proximity` here |
| Footer | 120px | 2 lines |
| Index dialog | overlay | Full-screen, list rows 56px |

`html { overflow-x: clip }`. Do not position anything with JS other than CSS variables on the print figure, since that caused overflow on small screens before.

## 8. Watch list
- **Looking like a generic dark portfolio.** Avoid grids, hover cards and fancy cursors. Keep the label, the counter and the lamp as the only parts of the interface. Keep amber to one use.
- **Prints that look like clip art.** Draw them with depth: three planes (foreground silhouettes, middle architecture, sky) plus grain and a vignette. Add long shadow wedges and a light shaft gradient. Give each print a different crop and camera height.
- **Caption contrast.** Every caption colour must be AA on `#141210`. Check the dim 22% exposure doesn't make the print unreadable: the base layer must be at least `brightness(.28)`, and one important subject per print must be visible without the lamp.
- **Lamp is only for mouse users.** Provide touch, keyboard and a fallback. Add a visible "Light: Full" toggle in the label strip that turns off the dim effect for anyone who wants the print at full brightness (this also serves low-vision users and reduced motion).
- **Snap scroll trap.** Never trap keyboard focus. Make sure `scroll-snap-type: y mandatory` is `proximity` below 700px height or when `prefers-reduced-motion` is set.
- **Mobile header cramped.** Two items only, as above.
- **Duplicating SVG work.** Use `<use>` for the lit layer so the DOM does not double.
- **Didone overuse.** Bodoni only for titles, plate numerals, and the final section heading. Everything else is Geist.
- **Layout shift.** Reserve aspect-ratio boxes and set the label's min-height.
- **Distinct from today's other designs.** Dark and full-bleed where the others are light and tabular or horizontal. No sideways scroll, no table at the top level, no split pane.
