# Review: Kelp Tide (Kelpwright)

Scores: Craft 8 / Originality 8.5 / Responsiveness 8 / Accessibility 8

## Found
- Depth gauge labels sat on the baseline at each tick, so the "0" label was clipped in half by the SVG edge and the others looked slightly low against their ticks.
- Desktop hero is strong: big Caslon headline, staggered lines and the live depth rail make it authored. It fits the first screen.
- Mobile: nav is just wordmark and Menu, so it is not cramped. The mini depth readout overlaps the kelp, but it stays legible on its dark plate. Headline is on the small side at 390px.
- Skip link, focus-visible, reduced-motion handling and overflow-x clipping are present. I did not find any overflow risk in the CSS. Contrast of mist text on the teal is fine.
- I did not run a browser. Review is from the screenshots and a read of the CSS and the gauge markup. I did not check the rest of the page or main.js in depth.

## Changed
- css/styles.css: set `overflow: visible` on the gauge ruler SVG and `dominant-baseline: central` on its labels. Labels now centre on their ticks and the "0" is no longer clipped.

## Still weak
- The mobile hero headline could be larger.
- The mini gauge on mobile covers part of the kelp illustration.
