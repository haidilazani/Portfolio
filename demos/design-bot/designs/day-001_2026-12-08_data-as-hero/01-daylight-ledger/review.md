# Daylight Ledger: Critic review

| | Score |
|---|---|
| Craft | 7.5 / 10 |
| Originality | 8.5 / 10 |
| Responsiveness | 6.5 / 10 (was 4 before fixes) |
| Accessibility | 7.5 / 10 |

## What I found

**It passes the generic-look test.** Nothing is centred, there's one mono call to action, no stat tiles, no gradients, glow or glass, and no icon cards. The horizon-band instrument and the scroll-is-the-clock idea are authored and specific. The type pairing (Archivo at 125 width with Martian Mono) and the ink-on-paper palette hold together, and the sun phrase in `--sun-text` with an ochre underline is a nice touch.

**Broken. Fixed.**
1. **Scrub mode crashed.** The chapters and `.subj` use `data-source`, but `app.js` read `dataset.src`. So `st.chapters[i].src` was `undefined`, and the first scroll into `#ledger` threw `TypeError: Cannot read properties of undefined (reading 'name')` in `sentence()` / `tagText()`. The reading bar, flag, tags and slider value text never updated. The signature interaction was dead.
2. **The subject colour never changed.** `setSubject` wrote `data-src`, but the CSS colours `.subj[data-source=…]`. When the subject moved from sun to wind, grid and so on, the colour stayed on the original ink.
3. **The mobile page was about 500px wide on a 390px screen** (see `shots/mobile.png`: the intro, the provenance line, the key's live values, the live pill and the Menu button were all cut off). The cause was annotation labels anchored at the data point with `white-space: nowrap`. The sun label "13:12 · 4.12 MW EXPORT · DAY'S HIGH" started at 55% of the width and ran past the edge, and the settled "CLOUD BANK" label did the same.
4. **The mobile nav could not fit**: wordmark + pill + Menu came to about 450px. Between 860 and 970px the desktop nav also collided, because the long pill plus four links needed about 980px.
5. **Desktop hero:** at 1440×900 the mini-ledger, which is the hero's "whole day at a glance", was almost entirely below the fold and its hour ruler was hidden. Vertical spacing was loose: wide gaps above and below the key and a 48px pad over the action row.
6. In "START AT 00:00↓" the space before the arrow was lost to inline-flex whitespace collapsing, and the hover animated `padding`, which caused layout shift.
7. Reading tags on mobile ran off-screen: about 230px of text, flipped only past 72% of the width.
8. The minimap slider could take keyboard focus while it was translated off-screen. Under reduced motion, UI transitions (the reading bar, minimap slide, hover states) still ran.

**Still weak (not fixed, by choice or by scope)**
- Desktop hero composition. The headline balances to about 820px, which leaves a large empty block top-right and a second void between the intro and the key. It's deliberate per the brief, but the top half feels underfilled at 1440 and wider.
- The fold diagram keeps the "5 MW / 2.5 MW" cut lines after the fold, which muddies step 3.
- The spec'd asset-row → minimap highlight is not built.
- Bands are clickable by mouse only. Keyboard users get the slider, which is acceptable, but the bands themselves are not operable.
- The annotation label positions are measured with `offsetWidth`, so they depend on the web font having loaded. They are re-placed on `fonts.ready`, but a slow font load can show a brief jump.
- I could not re-shoot the screenshots. The layout maths has been checked by hand but not seen in a browser.

## What I changed

**js/app.js**
- `reading()`, `setSubject()` and `measure()` now read and write `dataset.source` (this fixes the scrub crash and the subject colour).
- `placeAnnot()` measures each label once and picks a side that fits inside the page margin, clamping if neither side fits. The side annotations choose left or right by fit. New `placeAnnots()` runs on render and again on `fonts.ready`.
- `tagText(src, m, short)` drops the meter ID on small screens. Reading tags flip at 50% of the width on mobile (72% on desktop).

**css/style.css**
- `.ledger, .settled { overflow-x: clip }` as a safety net against full-bleed overflow.
- Nav: the wordmark and Menu button are `flex: none`. The pill shrinks and ellipsises (`.live__txt`). The short pill now starts at ≤1099px. At ≤479px the wordmark is 13px and the pill is 10px with tighter padding. The old 380px rule is replaced.
- Hero: `--fs-reading` is now height-aware (`min(1rem + 4.8vw, 10.5vh)`). Tighter rhythm: top pad 3.5vh, provenance 16px, mid gap 4.5vh, key rows 7px, description line-height 1.35, foot pad 32px. The mini-ledger and ruler now fit on a 1440×900 first screen.
- `.start`: a real gap before the arrow, the underline sits closer to the text, and the hover nudges the arrow down instead of animating padding.
- `.minimap:focus-within` slides the scrubber into view when it is focused.
- Added a `prefers-reduced-motion: reduce` block that switches off UI transitions. The cursor still tracks scroll 1:1, as the brief asks.
- Cleaned up the duplicate `align-items` on `.wordmark`.
