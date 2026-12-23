# Registration Drift — Tallow & Tint Print Co-op

## 1. Concept
Tallow & Tint is a community risograph co-op, and its site is one oversized poster sheet. Three spot inks (fluoro pink, teal, yellow) are separate layers that sit on a visible 12-column registration grid, with crop marks, colour bars and a sticky job-ticket sidebar. The inks drift out of register as you scroll and move the pointer (never more than 4px at rest), and they snap into perfect register when you book a workshop slot.

**Remembered:** the headline's three inks visibly misprinted, then locking into one crisp word with a small "REGISTERED" stamp the moment you book.

## 2. References
- Risograph example, https://chrislemke.github.io/website_designs/examples/Risograph.html (read). Take: `mix-blend-mode: multiply` on layers, offsets of 1–3px, an feTurbulence grain overlay. Do differently: the offset is driven by custom properties, is event-based and not a constant animation, and each ink is a real DOM layer, not a pseudo-element on one box.
- Pure CSS halftone, https://leanrada.com/notes/pure-css-halftone/ (read). Take: radial-gradient dot screens, with different angles per ink. It needs blur and contrast thresholding, which is fragile. Do differently: use no photos. Halftone only fills shapes (a sun disc, tint bars, a gradient-ramp swatch) with `radial-gradient` plus `mask-image` linear ramps, and never touches text.
- CSS-IRL halftone patterns, https://css-irl.info/css-halftone-patterns/ (from the Scout brief, not opened). Take: conic/radial dot lattices rotated with `transform: rotate()` on an oversized pseudo-element, clipped by the parent.
- Print Design 2026, drupa blog (from the Scout brief). Take: visible overprint, imperfect edges, purposeful grain. Do differently: make the print apparatus (crop marks, colour bars, ink-order swatches, job ticket) the interface.
- Past runs in the memory (Mycelium Plates): the inline `feTurbulence` paper grain worked. Keep it, but swap the foxing for ink speckle.

## 3. Component plan
Global: `body` is warm stock cream with an inline-SVG feTurbulence grain on a fixed `::before` (pointer-events none, opacity .35, `mix-blend-mode: multiply`). No raster files. Faint 12-col registration grid lines (1px, 12% pink) toggled by the "Grid" ticket switch. Crop marks are in the four corners of each section, made from CSS borders on pseudo-elements.

**Ink layer system.** Each ink-bearing element is built with a helper: `<h1 class="ink-stack" data-text="..."><span class="i i-y">TEXT</span><span class="i i-t">TEXT</span><span class="i i-p">TEXT</span></h1>`. Duplicates are `aria-hidden` except one. Each `.i` is absolutely stacked, `mix-blend-mode: multiply`, and `transform: translate(calc(var(--dx-p) * 1px), calc(var(--dy-p) * 1px))` with its own variables. The root holds `--dx-p, --dy-p, --dx-t, --dy-t, --dx-y, --dy-y`. Put `isolation: isolate` on the sheet. Pink on yellow gives orange, teal on pink gives deep violet-brown, and teal on yellow gives green. These are the believable third colours.

**Hero (poster sheet, ~100vh at 1440).**
- Layout: a 12-col grid. Giant "REGISTER" / "YOUR" / "WEEKEND" in Anton at ~22vw, the three lines offset on different columns (cols 1–9, 3–12, 1–10), as an ink-stack. A halftone yellow sun disc (radial-gradient dots, 52vh) overprints behind the type, and a teal rotated rectangle with a 45° line screen overprints the pink. Beside it, a small mono caption: "Pink / Teal / Yellow. Three drums, one sheet."
- Interaction: the pointer sets the drift (see §4). A "Run status" mono line in the hero reads "REG ±3.2px".
- Build: CSS grid, absolute-positioned shapes in %, text as live text.

**Navigation.** The sticky job-ticket sidebar sits on the left at 280px on desktop. It is a cream strip with a perforated right edge (`radial-gradient` holes), and the 1px border is ink-black-teal. Contents: the job number "JOB 0412", wordmark "Tallow & Tint", links (Run, Zines, Prints, Workshops, Studio, Visit) as mono with "01–06" numbers and an active ink dot, a live registration meter (three little bars for the p/t/y offsets), and a "Book a slot" button. At ≤900px the sidebar becomes a top bar with only the wordmark and one "Menu" button (a `<dialog>` sheet). The Book button moves into the sheet and into a fixed bottom bar (this avoids the past bug of a tight mobile nav with wordmark, Book and Menu all in one row).

**Section: The Run (intro/manifesto).** Two columns on the grid (cols 1–5 heading, 7–12 body). Heading "Three drums. Zero shortcuts." Body in solid ink on cream with no grain behind it. A colour bar strip at the bottom (CMYK-style swatches: pink, teal, yellow, plus overlaps) acts as a legend of overprint, with labels "P+T", "T+Y", "P+Y", "P+T+Y".

**Section: Ink Order (explainer, interactive).** Three toggle chips (Pink, Teal, Yellow) reorder the ink stack for a sample poster (SVG shapes), to show that ink order changes the overprint. Actually, multiply is commutative, so the toggles turn each ink on or off, with a labelled result. This is honest: "Multiply is order-blind, as riso inks are translucent. What changes is which inks overlap." Build: `<input type=checkbox>` + CSS `:has()`, with an opacity fallback.

**Section: Shelf (zines and prints).** A staggered grid of 6 items. Each is a flat-ink SVG cover (not photographs): geometric compositions with 2–3 inks, a title in Anton, and a mono spec line (edition, paper, inks). The offsets sit on grid columns with differing row spans. Hover/focus: that cover's inks shift 3px, then settle (150ms). Add-to-bag is a text link "Add to run".

**Section: Workshops (booking, drives the signature).** A "press-time table" of 6 upcoming sessions as rows: date, title, seats left as a row of small squares (filled = booked), price, "Book" button. Clicking Book opens an inline ticket panel (not a modal) with name and email, and a "Confirm" button. On confirm, the registration snaps. Rows are real `<button>`s and the panel is a `<form>`.

**Section: Studio (the people and the machines).** Two risograph drums described as type blocks, with a spec list in mono (Drum 1 Fluoro Pink, Drum 2 Teal, Drum 3 Sunshine Yellow, A3 max, 120 gsm uncoated). No face photos or fake testimonials. In their place, one real-sounding line from the co-op charter.

**Section: Visit/Footer.** An oversized "TRIM HERE" with a dashed scissors line (CSS dashed border plus an inline SVG scissors), the address, hours in mono, and a sign-up field "Next run notice". The footer uses crop marks on all four corners, and a colour-bar strip as the bottom border.

## 4. Signature interaction — Drift & Snap
Drift model: three vectors, each with a target and a current value, stored on `document.documentElement.style` as `--dx-p` etc. (unitless px numbers).
1. Rest state: each ink has an offset magnitude of ≤3px (e.g. pink 2,−1; teal −2,1; yellow 1,2). This is under 4px.
2. Scroll: `scroll` events (rAF-throttled) add `velocity * k` to the offsets, capped at ±14px at maximum. When the scroll stops (120ms idle), the target eases back to rest over 700ms (`cubic-bezier(.2,.8,.2,1)`). So misregistration is an event, never constant jitter.
3. Pointer: `pointermove` over the hero shifts the inks in opposite directions as a function of the cursor's distance from the sheet centre, with a max of ±8px. Pink moves with the cursor, teal against, yellow at 0.4×. On `pointerleave`, they return to rest.
4. Keyboard and touch: a ticket control "Nudge plate" (three sliders, `<input type=range>` for X/Y of each drum, labelled; arrow keys work) lets people nudge manually. Touch uses `touchmove` / scroll velocity and the `deviceorientation` is not used. The sliders are the guaranteed path.
5. Snap: on booking confirm, JS sets `data-registered="true"` on the root. Offsets animate to exactly 0,0 with a 600ms overshoot easing (`cubic-bezier(.34,1.56,.64,1)`). The ticket meter reads "REG 0.0px", and a rotated "REGISTERED" stamp (a pink/teal overprinted ring) fades in. The drift is then damped to ±0.5px for the session (`sessionStorage`), and an aria-live message says "Booked. Plates registered."
6. Fallback: with `prefers-reduced-motion: reduce`, there is no scroll/pointer drift and no animation. The offsets stay fixed at rest values, and snap swaps instantly. Without `mix-blend-mode` support (very rare), the inks fall back to `opacity: .8` on pre-mixed colours. Without JS, the rest offsets still show and the form posts normally.

## 5. Design tokens
Colour:
- Stock cream `#F4EBD6` (background); deep stock `#EADFC4` (panels).
- Fluoro pink `#FF48B0` (ink 1); Teal `#00A7A0` (ink 2); Sunshine yellow `#FFE600` (ink 3). Overprints come from multiply.
- Text ink `#1A1A2E` (near-black blue-black, only for body copy and rules; not a fourth ink, it counts as a "key" mono-use. Keep it to text and hairlines so the three spot inks remain the only colours).
- Grid line `rgba(255,72,176,.14)`.
- Focus ring `#00706B` 3px with 2px offset (contrast on cream ≥ 4.5).

Type:
- Display: Anton (Google Fonts), weight 400, uppercase, tracking `-0.01em`, line-height .88. Size `clamp(4.5rem, 20vw, 22rem)` for hero, `clamp(2.5rem, 7vw, 6rem)` for section heads.
- Body: Space Grotesk? No. Use "Work Sans" (Google Fonts), 400/600, `clamp(1rem, .95rem + .3vw, 1.125rem)`, line-height 1.55.
- Mono: "Courier Prime" (Google Fonts) 400/700, `clamp(.75rem, .72rem + .15vw, .875rem)`, tracking .04em, uppercase for ticket labels.
- Display sub: Anton at `clamp(1.25rem, 2vw, 1.75rem)`.

Spacing: 4px base: 4, 8, 12, 16, 24, 32, 48, 72, 112, 168. Grid gutter 16px (24px at ≥1200). Sidebar 280px.
Radii: 0 everywhere, except the sun disc and the stamp ring (50%) and 2px on inputs. Borders: 1.5px solid text ink for UI, 1px dashed for trim lines.
Easing: `--ease-out: cubic-bezier(.2,.8,.2,1)`, `--ease-snap: cubic-bezier(.34,1.56,.64,1)`. Durations: 150ms (hover), 400ms (panel), 600ms (snap), 700ms (drift return).

## 6. Copy deck
- Tab title: Tallow & Tint — risograph print co-op.
- Nav: Run / Zines / Prints / Workshops / Studio / Visit. CTA: "Book a slot". Ticket header: "JOB 0412 · SHEET 1 OF 1".
- Hero H1: "REGISTER YOUR WEEKEND." Sub: "Tallow & Tint is a three-drum risograph co-op. We print zines, posters and small editions, and teach you to run the press on Saturdays." Buttons: "Book a workshop" / "See the shelf". Mono caption: "Pink · Teal · Yellow. Misregistration is part of the charm. Until you book."
- Run: Title "Three drums. Zero shortcuts." Body: "Every colour on this page is a separate pass through the press. Where two inks cross, they make a third. We don't use black, we don't use photos, and we leave the paper warm. A3 maximum, 120gsm uncoated, soy-based inks, dry in an hour."
- Ink Order: Title "Pick your inks." Body: "Switch drums on and off. Notice what pink over yellow makes. That's a job you can't get from a desktop printer." Result labels: "Pink + Yellow = Orange", "Teal + Yellow = Green", "Pink + Teal = Plum".
- Shelf: Title "On the shelf." Items: "Field Notes for Bad Weather — 32pp zine, 2 inks, edition of 150, £7"; "Tide Table — A3 print, teal + yellow, ed. 60, £22"; "Nightbus Maps vol. 3 — 24pp zine, 3 inks, ed. 120, £8"; "Allotment Almanac — A2 poster, pink + teal, ed. 40, £34"; "Small Loud Things — risograph sticker sheet, £4"; "Co-op Calendar 2027 — 13 sheets, 3 inks, £18". Link: "Add to run".
- Workshops: Title "Learn the drums." Sessions: "Sat 9 Jan · Riso 101: Your first two-colour print · 3 seats left · £48"; "Sat 16 Jan · Zine in a Day · 5 left · £62"; "Wed 20 Jan · Layer Separation for Beginners (evening) · 2 left · £35"; "Sat 30 Jan · Overprint Lab · 4 left · £54"; "Sat 6 Feb · Posters at A2 · 6 left · £58"; "Sun 14 Feb · Print your own valentines (adults only, we mean it) · 8 left · £30". Form labels: Name, Email, "Confirm booking". Success: "Booked. Plates registered. We'll email you the studio door code."
- Studio: Title "Who runs the press." Body: "Eleven members, one landlord who likes us, and a 1998 machine named Doreen. Members get drum time at £6 an hour. Everyone else gets a workshop and a lot of ink on their sleeves." Spec list as above. Charter line: "Nothing leaves the studio that someone here wouldn't hang on their own wall."
- Footer: "TRIM HERE." "Unit 4, Candle Yard, Greenhithe Road. Open Thu–Sat, 11–6. Next run notice:" button "Send me the proof". Small: "© 2027 Tallow & Tint Print Co-op. Printed by hand, coded by less hand."
- Ticket controls: "Nudge plate", "Pink X / Y", "Teal X / Y", "Yellow X / Y", "Grid on/off", "Reset".

## 7. Page structure
1440 wide:
1. Sidebar (sticky, 280px, full height) + content area 1160px.
2. Hero: 900px.
3. The Run: 640px.
4. Ink Order: 760px.
5. Shelf: 1200px (3 cols x 2 rows, staggered).
6. Workshops: 820px.
7. Studio: 640px.
8. Footer/Visit: 520px.
Total ≈ 5500px.

390 wide:
- Sidebar becomes a 56px top bar (wordmark left, "Menu" right) and a fixed bottom "Book a slot" bar. The nudge sliders go inside the menu dialog. Registration meter becomes one line under the top bar.
- Hero type is 24vw, stacked on 4 columns, the sun shrinks to 60vw. The 12-col grid becomes 4 col (line display reduced to every third line).
- Shelf is a single column. Workshops rows stack (date + title on one line, seats + price + Book on the next).
- Pointer drift is removed. Scroll drift is capped at ±6px.
- Make absolutely positioned layers `overflow: clip` on the section to prevent horizontal overflow (a past bug). Test at 390 for `scrollWidth === clientWidth`.

## 8. Watch list
- **Looks like a halftone filter on a photo:** there are no photos. Every image is a flat vector in ≤3 inks.
- **Constant jitter:** drift only comes from scroll velocity or pointer, and rests at ≤3px. Test it at rest.
- **Neon glow / purple gradient:** no blur, no box-shadow glows, no gradients except halftone dot ramps. Pink + teal overlap is plum, only on small shapes.
- **Fourth ink creep:** only the near-black text colour is allowed beyond the three inks, and only for text and hairlines.
- **Grain hurting legibility:** grain is opacity ≤.35 and body paragraphs sit on a solid `#F4EBD6` panel with the grain layer beneath. Yellow text on cream is never used.
- **Contrast:** yellow and pink on cream fail contrast, so they are never used for small text. Use the text ink on top.
- **Generic centred hero / three icon cards:** the hero is asymmetric on the grid, and the shelf is staggered with spans.
- **Heavy duplicated DOM for ink stacks:** use it only for the hero, the section heads and the stamp (≈6 elements). Duplicates are `aria-hidden`.
- **Mobile nav crowding:** one row with the wordmark and Menu only.
- **Horizontal overflow from offsets or crop marks:** `overflow: clip` on sections, and the marks are inset.
- **Same as others today:** keep a cream sheet with three inks and a sidebar, so it differs from the seed-shelf, poster wall, ledger and test-strip designs.
- **Accessibility:** a skip link, visible focus rings, the sliders are labelled, `aria-live` for snap, and reduced motion respected.
