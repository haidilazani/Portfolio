# The Loupe Sheet: Halden & Orre Opticians

## 1. Concept
A lookbook for an invented pair of independent lens grinders, laid out as a printed specimen sheet on bone paper: oversized frame numerals, hairline rules, mono captions. One real optic sits on top of it, a round glass loupe you drag. It magnifies the page beneath it and reveals micro-engraving that is invisible at normal size. Released near a frame, it snaps to that frame's lens spec.
**Remember:** the page is full of tiny hidden writing, and the loupe is the only way to read it.

Glass job (only one): a magnifier that selects and reveals. All body text lives on solid bone paper and is never filtered. Only the lens interior, a clone, is magnified and bent.

## 2. References
- Aave, "Building glass for the web" (https://aave.com/design/building-glass-for-the-web). Borrow: displacement only inside the lens shape, a faint chromatic fringe (~0.2), a specular rim at 45°, and regenerating the map only when the shape changes, not when it moves. Differ: they refract live DOM through backdrop filters. I magnify a cloned layer, which works in all engines, and keep the displacement map static. Their note that Safari caches filters by ID and limits the source size is why my clone covers only the sheet and the filter ID is fixed, with a new ID only if the map changes.
- master.dev / Frontend Masters, "Liquid glass on the web" (https://blog.master.dev/liquid-glass-on-the-web/). Borrow: `backdrop-filter: url()` works only in Chromium, so progressive enhancement is mandatory. Differ: I do not use backdrop-filter for the core effect.
- DEV, "Liquid glass on the web: 6 ways" (https://dev.to/devyatov/liquid-glass-on-the-web-6-ways-to-build-it-with-css-and-svg-3m07). Borrow: the CSS-only specular rim (inset box-shadows plus a gradient) as the fallback look.
- Print specimen sheets and optician lens charts (idea only). Borrow: the numbered frames, spec tables and registration marks as the visual language. No site is copied.

## 3. Component plan

### Magnifier mechanism ("clone lens")
- `.field` wraps the whole sheet content (everything from hero to the last frame).
- JS makes `.lens` (position:fixed, 168px circle desktop, 132px mobile, `border-radius:50%`, `overflow:hidden`, `pointer-events:none` except the grab ring).
- Inside, `.lens-inner` holds a deep clone of `.field` (`aria-hidden="true"`, `inert`, ids stripped), width equal to the field and `transform-origin:0 0`.
- On each pointer move: set `.lens-inner` transform to `translate(-(px - fieldLeft)*Z + r, -(py - fieldTop)*Z + r) scale(Z)`, where Z is the zoom (default 2.2) and (px,py) is the lens centre. Move the lens with `translate3d`. Everything runs in one rAF, and the transform is the only thing that changes.
- The clone is rebuilt on resize (debounced 200 ms) and after fonts load. Scroll is accounted for using field rect math. `position:fixed` makes the lens follow the viewport and the clone offset is recomputed on scroll.
- The clone has `.is-clone` CSS that reveals the hidden layer: `.secret{opacity:0}` in the page becomes `.is-clone .secret{opacity:1}`. Secrets are micro-engravings: lens spec strings, a grinder's tally marks, "H&O 1974" on the temple of a frame, and ruler ticks. Each is 6–8px mono (aria-hidden decoration; the same info is in readable text elsewhere).
- Optional barrel bend (enhancement): `.lens-inner{filter:url(#bulge)}` with an `feImage` (inline data-URI radial map generated once on canvas, 168px) plus `feDisplacementMap scale=14`. It is static, so the ID never changes. It is wrapped in `@supports` and is skipped if `prefers-reduced-motion` or on touch devices with weak GPUs (check `matchMedia('(pointer:coarse)')`, in which case use a plain scale).
- Rim: three stacked layers on `.lens::after`: (a) `box-shadow: inset 0 0 0 1px rgba(255,255,255,.7), inset 2px 2px 6px rgba(255,255,255,.55), inset -3px -4px 10px rgba(26,26,24,.18)`; (b) chromatic fringe from two thin pseudo-rings, a `#d6453d` ring offset +1px and a `#3d6fd6` ring offset −1px at 35% opacity with `mix-blend-mode:multiply`; (c) a conic-gradient specular glint at 45° (white, 0.5 alpha, 18° wide). The glass is nearly clear, with no frost and no tint beyond `rgba(255,255,255,.04)`.
- Thin amber (#B5651D) crosshair ticks at the top, bottom, left and right of the rim.
- Fallbacks: no JS means no lens, and the sheet reads complete. `prefers-reduced-motion`: no spring on snap and no easing, the lens jumps. `prefers-reduced-transparency`: lens gets an opaque bone ring, no glint, no fringe. No `@supports (filter:url(#x))` means no bulge.

### Hero (frame 00, about 900px)
12-col grid. Left cols 1–7: giant "H&O" frame numeral? No: the oversized numeral is "00" in Young Serif, 30vw clamp, outlined ink at 1px (`-webkit-text-stroke`, with solid color fallback), clipped by the grid. Headline in cols 2–8 over it on solid bone (the numeral is placed behind with `z-index:-1` and low contrast, as a decoration only). Right cols 9–12: a plate of an SVG spectacle frame, drawn by hand in inline SVG (round panto frame, 2 rims, bridge, temples, stroke ink, amber tortoiseshell fill via an SVG pattern of random blobs, `feTurbulence` plus a threshold `feComponentTransfer`, static, no animation). Mono caption under it: "Plate 00 · Panto 46, tortoise, CR-39". A line of micro-instruction: "Drag the loupe. Small print is hiding." with a hint arrow. The loupe starts docked over the frame plate so its first behaviour is seen at once (it magnifies the temple engraving "H&O No. 0412").

### Navigation
A slim top rule, not a glass bar. Left: wordmark "Halden & Orre" in Young Serif 20px. Right (desktop): mono links "Frames", "Lenses", "The Bench", "Visit", plus a loupe toggle button ("Loupe: on/off"). At 390: wordmark and a single "Index" text button that opens a full-width solid bone sheet with the 4 links (no logo-plus-two-buttons crowding; the loupe toggle moves into the sheet). Esc closes it, focus is trapped, and a skip link is the first focusable element.

### Frames sheet (section 01, "The Collection", 5 frames)
Asymmetric 12-col. Each frame is a specimen: giant numeral (01–05, Young Serif 18vw, ink outline), an SVG drawing of the frame (rectangular, round, cat-eye, aviator-lite, rimless, each drawn with paths), a mono spec table (Lens, Index, Base curve, Material, Weight), and a short serif caption. Positions alternate across offset column spans (1–5/7–12, 3–8/9–12, 2–6/8–12, etc.), with plates overlapping the numerals slightly (z-index) for editorial tension. Each frame has `data-snap` with the spec for the lens readout.
- Snap: loupe has a mono readout tab below it ("FRAME 03 · +2.25 / 1.60 · BC 4.0"). When released within 140px of a frame's centre, it eases (320 ms `cubic-bezier(.2,.8,.2,1)`, or an `linear(...)` spring where supported) to the frame's snap point and swaps Z to that frame's declared zoom (2×, 2.5×, 3×). A tiny snap tick appears on the frame's numeral (amber underline).
- A "Jump" row of 5 mono buttons ("01 02 03 04 05") sits below the hero for keyboard and touch users, and these also snap the loupe.

### The Lenses (section 02, ~900px)
A single wide ruled table of 4 lens types (Single vision, Progressive, Blue-filter office, Photochromic), with three columns of specs and one sentence each, solid ground, with hairline rules. A static SVG ray diagram shows each lens (a line, a convex curve, a focal point) in ink with an amber focal ray. No filter. Secrets are hidden here too (axis tolerances).

### The Bench (section 03, ~800px)
Process in 5 numbered steps (Blank, Generate, Polish, Edge, Fit) in a horizontal mono timeline made of CSS grid, stacked at 390. A pull-quote from the grinder in Young Serif 40px, without a face or a photo. A small SVG of a lens blank turning, rotating at 12 rpm (CSS), stopped under reduced motion.

### Visit / Footer (~600px)
A big "Book a fitting" with a mono address, hours, and a form with name, email and a lens checkbox (native `<select>`), amber submit. Footer: a ruled strip with © line, "Ground by hand in Hallowby, Norfolk", and a back-to-top. The last secret: the loupe reveals "Mind the step" engraved on the footer rule.

## 4. Signature interaction, step by step
1. On load, a lens of 168px docks over Plate 00. A one-line hint fades after the first drag.
2. The user grabs the lens (pointerdown on `.lens-grab`, `setPointerCapture`, `touch-action:none` on the grab only) and drags. Page scroll is not blocked outside the lens.
3. Each frame (rAF): lens translate, clone offset recalc. The clone shows the page at 2.2× with the secret layer turned on, plus the optional bulge.
4. Wheel over the lens (or the ± keys or a slider in the readout tab) changes Z between 1.6× and 4×. The lens holds position while the page scrolls. The clone offset updates on scroll.
5. On release within 140px of a frame snap point, it eases there and the readout shows the spec, announced in an `aria-live="polite"` region.
6. Keyboard: the lens is a `role="application"`-free `button` with an aria-label ("Loupe. Arrow keys move, 1–5 snap to frames"). The arrows move 24px (Shift: 96px).
7. Fallback chain: no JS means no lens (the content is complete). Reduced motion means jumps. `prefers-reduced-transparency` means an opaque ring. Mobile: lens 132px, starting docked at the bottom-right above the safe area, and it can be dragged anywhere.

## 5. Design tokens
Colours
- Bone paper `#EFE8DA` (ground)
- Bone deep `#E3DAC8` (rules fill, table stripes)
- Graphite ink `#1D1D1B` (text, 14:1 on bone)
- Graphite soft `#4A4A45` (secondary, 7:1 on bone)
- Tortoise amber `#B5651D` (accent, large text and graphics only; 3.9:1, so for small text use `#8F4B10`, 5.6:1)
- Glass white `rgba(255,255,255,.7)`; fringe red `#D6453D`, fringe blue `#3D6FD6`, only on the rim.

Type (Google Fonts, `display=swap`)
- Young Serif 400: display. h1 `clamp(2.75rem, 1.2rem + 6.2vw, 7rem)`, line-height .98, tracking -0.02em. h2 `clamp(2rem, 1.2rem + 3vw, 4rem)`. Numerals `clamp(7rem, 4rem + 18vw, 20rem)`.
- Geist Mono 400/500: specs and captions, 12–13px, uppercase for labels, tracking .06em. Secret layer 7px.
- Body: Young Serif at 1.0625rem/1.6 would be heavy, so body copy is Geist (sans) 400 at `clamp(1rem, .95rem + .2vw, 1.125rem)`/1.6 from Google Fonts. Keep a 62ch measure.

Spacing: 4, 8, 12, 16, 24, 40, 64, 104, 168 px. Grid 12 col, 24px gutter (16 at 390), 40px outer margin (20 at 390).
Radii: 0 on the sheet; 50% only on the lens; 2px on buttons.
Borders: 1px ink hairline rules, 2px ink for section rules, crop marks of 12px at the sheet corners.
Easing: `--ease-out: cubic-bezier(.2,.8,.2,1)`, `--ease-snap: linear(0,.55 18%,1.05 40%,.98 62%,1)` with ease-out fallback. Durations: 140 hover, 320 snap, 600 reveals.
Reveals: `animation-timeline: view()` for frame entries inside `@supports`, otherwise static.

## 6. Copy deck
- Wordmark: Halden & Orre
- Nav: Frames · Lenses · The Bench · Visit · Loupe on/off (mobile: Index)
- H1: "Ground by hand. Read it closer."
- Sub: "Two lens grinders, one bench in Hallowby. Every pair is cut from the blank, polished and fitted by us. The sheet below holds five frames, and the small print is hidden on purpose."
- Hint: "Drag the loupe over the page. There is writing too small to see."
- Primary button: "Book a fitting". Secondary text link: "See the five frames".
- Frames: 01 "Panto 46": "A round rim, 46 mm, in tortoise acetate. Sits light, ages well." 02 "Quay": "Square and a little stubborn. Built for people who talk with their hands." 03 "Marlow": "Cat-eye, softened. The lenses do the work, so the line is calm." 04 "Wick": "Thin metal, keyhole bridge. 14 grams, and you forget it." 05 "Bare": "Rimless. The lens is the frame."
- Spec labels: Lens, Index, Base curve, Weight, Material. Sample: "Index 1.60 · BC 4.0 · 14 g · Cellulose acetate"
- Lenses H2: "Four ways to bend light." Rows: Single vision ("One distance, ground to your prescription."), Progressive ("Near, middle, far, with no line to see."), Office ("Filters the blue-heavy glare of screens, without a yellow cast."), Photochromic ("Clear indoors, darkens within a minute outdoors.")
- Bench H2: "Five steps, one bench." Steps: Blank, Generate, Polish, Edge, Fit. Quote: "A lens is done when you stop noticing it." — Iris Orre, grinder.
- Visit H2: "Come in and be measured." Fields: Name, Email, Lens type. Submit: "Request a slot". Hours: "Tue–Sat, 10–5:30".
- Footer: "© 2026 Halden & Orre Opticians. Ground by hand in Hallowby, Norfolk." · "Back to top"
- Secret strings (revealed only through the loupe): "H&O No. 0412", "n=1.60 · +2.25", "ground Tuesday", "mind the step", "Orre left, Halden right".

## 7. Page structure (1440 / 390)
1. Header rule: 72px / 60px.
2. Hero, frame 00: ~900px / ~760px. The numeral shrinks and the plate stacks under the headline.
3. Jump row (01–05) and intro: 160px / 200px (wraps to 2 rows).
4. Frames 01–05: ~620px each, about 3100px / each ~720px stacked, with numerals at 7rem and plates full width.
5. Lenses table: ~900px / table turns into stacked definition rows, ~1300px.
6. The Bench: ~800px / timeline goes vertical, ~1100px.
7. Visit and footer: ~700px / ~900px.
Constraints for 390: `overflow-x:clip` on body, and numerals use `max-width:100%` with clamp (never absolute pixel offsets set by JS). The lens is `position:fixed` and clamped to the viewport on every move and resize. The mobile nav is wordmark plus one Index button only.

## 8. Watch list
- Lens looks like a blurred card: no `backdrop-filter` blur and no tint. It is clear with a hairline rim, and the content inside is the magnified clone.
- Cloned layer drifts or misaligns: derive the offset from `getBoundingClientRect` at every frame, rebuild the clone on font load and resize, and test at both widths with scroll.
- Hidden text becoming an accessibility problem: the secret layer is aria-hidden and decorative, and its content is duplicated in readable spec tables.
- Safari/filter pitfalls: the bulge map is static with one ID, the clone is small, and the filter is skipped if unsupported. The core magnification uses only transforms.
- Horizontal overflow from giant numerals (a past bug with JS-positioned labels): use CSS-only positions, `overflow-x:clip`, and clamp the lens in JS.
- Mobile nav crowding (a past bug): wordmark plus a single Index button.
- Generic editorial look: keep the amber used sparingly (snap ticks, focal rays, submit), vary column spans per frame, and keep the drawn tortoise pattern as the one rich texture.
- Performance: one clone and one small lens, so one transform per frame, with no `will-change` elsewhere.
- Contrast: small amber text uses `#8F4B10`. Body text is never inside the lens.
