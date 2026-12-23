# Hot Bubble: Soffiato Glassworks

## 1. Concept
Soffiato Glassworks is a studio of glassblowers who make vessels and lighting to commission. The site is a horizontal gallery of seven single objects, each on a full-bleed dark panel. Giant letters behind each object (the vessel's name) are bent by the vessel as it crosses them. A thin process timeline (Gather, Blow, Anneal, Cold-work) is pinned to the bottom edge and lights up as you pass.

**One thing to remember:** a vessel drifts across the word *AMBER* and the letters swell, shear and split inside its belly, then snap back when it leaves. Body text never touches the glass.

## 2. References
| Source | Take | Do differently |
|---|---|---|
| https://aave.com/design/building-glass-for-the-web (read) | Displacement map generated once per shape, with only a quadrant computed and mirrored. Move the filter region instead of rebuilding the map. Fresh filter ID on update, because Safari caches by ID. Faint chroma fringe plus specular rim. Keep the filtered DOM small. | Their glass sits over UI controls. Ours is an irregular blown-glass silhouette over giant type. We build the map once per vessel, never per frame. |
| https://dev.to/devyatov/liquid-glass-on-the-web-6-ways-to-build-it-with-css-and-svg-3m07 (from Scout) | `backdrop-filter: url(#f)` is Chromium-only, so a cross-browser route needs a filtered copy of the content. | We skip backdrop-filter entirely. The vessel holds a clone of the lettering inside a clip, and the filter is on the clone. This works in Chrome, Safari and Firefox. |
| https://frontendmasters.com/blog/liquid-glass-on-the-web/ (from Scout; now at blog.master.dev) | Progressive enhancement. `@supports` gating. Safari ID caching. | Same rules. The fallback is a magnifier made from CSS scale, with no filter. |
| Horizontal pinned galleries (common GSAP ScrollTrigger and CSS `animation-timeline` pattern, from knowledge, not opened) | Vertical scroll mapped to horizontal translate of a track. | No GSAP. Use native scroll-snap on a real horizontal scroller on touch, and a wheel-to-scrollLeft mapping on desktop. This keeps it accessible and makes the page scroll in a way the browser understands. |

Not copied from any real brand. All imagery is SVG and CSS.

## 3. Component plan

### Core technique: the "clone-in-clip" vessel
The giant word is the **background**, a real `<h2 aria-hidden="true">` per panel, absolutely positioned, with a font size of about 38vw. Each vessel is:
```
<figure class="vessel" style="--x: ...">
  <svg class="vessel-body" viewBox="0 0 400 560"> silhouette paths: tint fill (cobalt/amber at 18-30% alpha), rim stroke, specular arcs </svg>
  <div class="lens" style="clip-path: url(#clip-ember)">   // or CSS path() clip
    <div class="lens-copy" aria-hidden="true" style="filter:url(#refract-ember)">
       <span class="giant">AMBER</span>   // same font, size, line-height as the background word
    </div>
  </div>
</figure>
```
1. The `.lens-copy` clone must line up exactly with the background word. JS runs in a rAF-throttled scroll handler. It sets `translate3d(-dx, -dy, 0)` on `.lens-copy`, where dx and dy are the offset between the vessel's box and the background word's box. The clone then looks like the same word seen through the glass. Offsets are read in one batch (`getBoundingClientRect`) and written in another.
2. The filter `#refract-ember` is one `feImage` plus `feDisplacementMap` (`scale` 60-90, `xChannelSelector="R"`, `yChannelSelector="G"`). The map is a data-URI SVG: two overlaid radial gradients (R and G channels, neutral `#808080` mid) shaped as a bulge, then a thicker ring so the edge bends hard. It is built once per vessel at load. The filter ID is unique per vessel, and a new ID is made on resize (Safari cache rule).
3. Optional second primitive for the chroma fringe: run the displacement three times at scale 60, 66 and 72, isolate R, G and B with `feColorMatrix`, and combine with `feBlend mode="screen"`. Do this only on the desktop hero vessel. Others use a single pass.
4. Only the vessel nearest the viewport centre gets the live filter (`data-live="true"`, set with IntersectionObserver). Neighbours show the clone with plain `transform: scale(1.08)` and no filter. This keeps the filtered area to one box of about 420x560 px, which meets the "small filtered regions" rule.
5. The map is not rebuilt as the vessel moves. The vessel and clone move together, and the clone's counter-translate keeps the lettering fixed in page space.

**Fallbacks**
- No SVG filter on HTML (check with `CSS.supports('filter','url(#x)')` plus a UA test for Safari's size ceiling): `.lens-copy` loses the filter and gets `transform: scale(1.12)`. The vessel then acts as a plain magnifier.
- `prefers-reduced-motion`: no scroll-linked counter-translation. Each panel becomes a static card with the vessel resting over the word, the displacement frozen at its centre position, and native scroll-snap still works.
- `prefers-reduced-transparency`: tints go to opaque `#1A2A55` or `#6A2E08`, the clone is removed, and the word shows solid behind the vessel.
- No JS: panels stack vertically as normal blocks, each with the vessel above the word and no clone.

### Hero (panel 0)
Full-viewport furnace-black panel. The word **SOFFIATO** in Gloock fills the width at about 21vw, in `#2A1308` on `#0D0907` (a low-contrast ghost, because it is decorative). The first vessel, a cobalt-tinted carafe called *Notte*, rests at the centre, slightly overlapping the word. Over a 1.5 s idle loop (a slow sine on the vessel's y, 8 px) the displacement makes the letters breathe. Small solid text sits bottom-left on solid black: the wordmark, one sentence, and "Scroll sideways →". There is no hero button pair.

### Navigation
- Top-left wordmark "Soffiato" in Gloock. Top-right: `Gallery`, `Process`, `Commission`. The one dominant action is a plain text link, `Commission a piece`, with an underline.
- On mobile (390): wordmark left and a single "Menu" text button right. There is no CTA in the bar. This avoids the tight wordmark/Book/Menu crowding that past runs had. The menu is a full-screen solid `#0D0907` sheet, closes on Escape and on link tap, and traps focus.
- Nav sits on solid black (no glass bar).

### Gallery track (7 vessel panels)
- `main` contains `.track`, with `display:flex` and each panel `flex: 0 0 100vw; height: 100svh` (panel widths vary: 100vw, 120vw for wide pieces).
- Desktop: the track sits inside a sticky wrapper whose height is `track scrollWidth + 100vh`. Vertical scroll sets `translateX`. Use CSS `animation-timeline: view()` or a small JS (`scroll` handler plus rAF) as fallback. Keyboard: arrow keys and Tab scroll the page, and each panel's focus link calls `scrollIntoView`.
- Mobile: no pinning. `.track` becomes `overflow-x: auto; scroll-snap-type: x mandatory; overscroll-behavior-x: contain`. The vessel is smaller (60vw wide). Touch swipe moves it natively, and the scroll handler reads `track.scrollLeft`. `html, body { overflow-x: clip }` and `max-width: 100%` stop page-level overflow.
- Each panel: giant word behind, vessel in front. A small caption block on solid ground (a `#0D0907` panel with 1px border) holds name, dimensions, edition and a link, "Enquire about Ember". Text is `#F4EBDD` on `#0D0907` (about 16:1).
- Per-panel palettes: each panel changes background tint (cobalt `#0B1B3F`, ember `#2A0F05`, smoke `#171310`), but the furnace-black base stays.

### Pinned process timeline (bottom)
- A fixed bar, 56 px tall, on solid `#0D0907` with a 1px top border `#3A2A1E`. Four stops: `01 Gather`, `02 Blow`, `03 Anneal`, `04 Cold-work`, with a molten-orange progress line.
- Each of the seven vessels is tagged with a stage it is "at" (for example, *Notte* is annealing at 510 °C). The active stop lights up as the panel crosses. A mini temperature readout shows a value tied to scroll (1,150 °C at Gather, 480 °C at Anneal, ambient at Cold-work). It is real text, updated through `aria-live="off"`.
- Mobile: the stop labels become the numerals 01-04, with the active label expanded beneath. Height 48 px, with `padding-bottom: env(safe-area-inset-bottom)`.

### Process panel (after the gallery)
Four steps as a horizontal row of solid panels. Each has a large Gloock numeral, a title and two sentences. An inline SVG drawing of the step (pipe, gather blob, jacks, lehr) is drawn in 1.5px `#F4EBDD` strokes. There is no glass here.

### Commission panel (last)
Solid form on dark ground: name, email, what it is for (select: Table, Light, Vase, Architectural), rough size, deadline. The button is "Send the brief". Inputs have `#F4EBDD` 1px borders and a visible focus ring in `#FF7A1A`.

### Footer
One row on solid black: address, hours, Instagram-free contact email, "Furnace lit Tue to Sat from 6:00." A big Gloock "Soffiato" outline at the bottom, cropped by the viewport edge. The page's horizontal motion ends with the footer panel as the last panel.

## 4. Signature interaction: vessel bends the word
1. **Setup.** Each panel has `.word` (background) and a vessel with a `.lens-copy` clone of the same word. JS measures `wordRect` and `vesselRect` for each panel on load and on resize (debounced 150 ms). It also builds a unique filter with a new ID, and assigns it to the vessel.
2. **Scroll.** On each scroll frame (rAF, passive listener), JS computes the offset `d = word.left - vessel.left` and `e = word.top - vessel.top`. It sets `--dx`, `--dy` on the vessel as CSS custom properties. The clone uses `translate3d(var(--dx), var(--dy), 0)`. The word appears to continue through the vessel, so the vessel acts as a window.
3. **Travel.** The vessel has a slight parallax (it moves at 0.85x the track speed) so it slides across the word. The displacement map therefore samples different letter parts every frame. The letters visibly swell in the belly and squeeze in the neck.
4. **Edge.** Over the clone sits the vessel SVG: a rim stroke in `rgba(255,255,255,0.35)`, a specular arc, and an inner shadow. Chroma fringe (desktop hero vessel only) adds a 1-2 px R/B split.
5. **Budget.** Only the vessel closest to centre has the live filter. A neighbouring vessel receives `data-live="false"` and drops its filter attribute. If the frame time exceeds 20 ms for 30 frames (measured with rAF deltas), JS lowers the displacement scale to 30, and then disables the filter, falling back to the magnifier.
6. **Fallback.** See §3. In every fallback the vessel still shows the word through it at 1.08-1.12x, so the idea reads even without distortion.
7. **Touch.** Swipe scrolls natively. There is no drag-handling code on the vessel itself.

## 5. Design tokens

### Colour
| Token | Hex | Role |
|---|---|---|
| `--furnace` | `#0D0907` | Base background |
| `--soot` | `#171310` | Alternate panel, form fields |
| `--ember-deep` | `#2A0F05` | Amber panel background |
| `--cobalt-deep` | `#0B1B3F` | Cobalt panel background |
| `--ghost` | `#2A1308` | Giant background lettering on furnace (decorative) |
| `--ghost-cobalt` | `#16306B` | Lettering on cobalt panels |
| `--molten` | `#FF7A1A` | Accent: progress line, focus ring, links |
| `--molten-hot` | `#FFB347` | Highlight in amber glass |
| `--cobalt-glass` | `#2F5BFF` at 24% alpha | Vessel tint |
| `--warm-white` | `#F4EBDD` | Text |
| `--ash` | `#B9AC9A` | Secondary text (about 8.8:1 on furnace) |
| `--line` | `#3A2A1E` | Borders |

Contrast: `#F4EBDD` on `#0D0907` is about 16:1. `#FF7A1A` on `#0D0907` is about 7.6:1. The ghost lettering is decorative only and `aria-hidden`.

### Type
- **Gloock** (Google Fonts, Latin only, weight 400): display, names, numerals. Giant words `clamp(9rem, 38vw, 34rem)`, line-height 0.8, tracking -0.02em. H1 wordmark `clamp(4rem, 13vw, 12rem)`. H2 `clamp(2.2rem, 4.5vw, 4.5rem)`, tracking -0.01em.
- **DM Sans** (Google Fonts, variable 400-600, `opsz`): body `clamp(1rem, 0.95rem + 0.25vw, 1.125rem)`, weight 400, line-height 1.55. Labels 0.75rem, weight 500, tracking 0.14em, uppercase.
- Use `font-display: swap` plus `size-adjust` metrics fallbacks (Georgia for Gloock). Because the clone must align with the word, both use the same class and the same font stack, and align after `document.fonts.ready`.

### Spacing, shape, motion
- Spacing scale (px): 4, 8, 12, 20, 32, 52, 84, 136.
- Radii: 0 on panels, inputs and buttons (the glass supplies the curves). Pills only on the timeline stop dot (999px).
- Borders: 1px `--line`.
- Easing: `--ease-out: cubic-bezier(.2,.8,.2,1)`, `--ease-inout: cubic-bezier(.65,0,.35,1)`. Durations: 180 ms hover, 420 ms menu, 900 ms panel text reveal, 6 s vessel idle sine.

## 6. Copy deck
**Hero:** H1 `Soffiato`. Line: "Glass blown to order, from a furnace that never quite cools."
Hint: "Scroll sideways →"

**Nav:** Gallery · Process · Commission · "Commission a piece" · Menu / Close

**Vessels (panel titles, captions)**
1. *Notte*. Carafe, cobalt. "H 34 cm. Blown in one gather, then cased in clear. Edition of 12."
2. *Amber* . Pendant lamp. "Ø 28 cm. Iron and copper oxide give the colour. Dimmable, 2700 K."
3. *Tide*. Footed bowl. "Ø 40 cm. The rim is pulled while the glass is still moving."
4. *Smoke*. Decanter. "H 29 cm. Selenium grey, fire-polished neck."
5. *Cinder*. Chandelier cluster. "Seven pieces, hand-hung. Made to fit your stairwell."
6. *Lume*. Table lamp. "H 46 cm. Opal inside, clear outside."
7. *Ring*. Mirror frame. "Ø 80 cm. A single blown torus, cut and ground flat."
Each link: "Enquire about {name}".

**Process panel title:** "Four rooms, one day, six weeks."
01 Gather. "A pipe goes into the furnace at 1,150 °C and comes out with a honey-thick blob."
02 Blow. "Two people, one breath. The shape is decided in under three minutes."
03 Anneal. "The piece cools in the lehr for 14 to 48 hours. Skip it and the glass cracks."
04 Cold-work. "We grind, polish and sign. Then we photograph it, then we pack it."

**Commission:** H2 "Bring us a room, a table, a light that is missing." Body: "Tell us the space, the size and the date. We reply within two working days with a sketch and a price." Button "Send the brief". Success: "Received. We will write back by Thursday."

**Footer:** "Soffiato Glassworks, Unit 4, Brickfield Yard. Furnace lit Tue to Sat from 6:00. hello@soffiato.example" · "© 2026 Soffiato Glassworks"

## 7. Page structure
| Section | 1440 | 390 |
|---|---|---|
| Top bar | 72 px | 56 px, wordmark + Menu only |
| Hero panel | 100svh | 100svh, vessel 60vw |
| Gallery panels x7 | 100svh each, horizontal | 100svh each, snap-scroll |
| Process panel | 100svh | 4 stacked solid cards, height auto |
| Commission panel | 100svh | Stacked form, height auto |
| Footer | 280 px | 420 px stacked |
| Pinned timeline | 56 px bottom | 48 px, numerals |

At 390: no horizontal page overflow (`overflow-x: clip` on html). Labels are not absolutely positioned by JS. All offsets are written as CSS transforms inside `overflow: hidden` panels, so no label can widen the page.

## 8. Watch list
- **Frosted card look.** Never use `backdrop-filter` blur on rectangles. Avoid by keeping glass as irregular silhouettes only.
- **Unreadable text.** No body copy behind or inside the glass. Captions sit on solid blocks.
- **Misaligned clone.** If the clone drifts from the word, the effect reads as a glitch. Align after `fonts.ready`, re-measure on resize, and test at 390 and 1440.
- **Safari filter cache.** Unique filter IDs per vessel, and a new ID on resize.
- **Battery.** One live filter at a time, with an adaptive scale downgrade and a magnifier fallback.
- **Purple-blue slide.** Cobalt is a tint inside vessels and on one panel. The rest is furnace-black and orange. No gradients on text.
- **Generic horizontal gallery.** Counter with pinned process timeline temperature readout, giant per-panel words, and distinct panel colours.
- **Resemblance to The Loupe Sheet.** That design has a draggable round loupe on a cream page. Here the glass is not draggable, is not round, and the page is dark and scroll-driven.
- **Mobile nav crowding.** Wordmark and Menu only, with the commission link inside the menu.
- **Keyboard access.** Horizontal scroll mapping must not trap vertical scroll. Provide skip link, focus-visible rings, and Escape to close the menu.
