# Review: Bleed and Fix (Ninefold Dyeworks)

**Craft 8.5 / Originality 8.5 / Responsiveness 8 / Accessibility 8**

## Found
- Strong concept: colour exists only on the cloth, the page is linen and walnut. Not a generic hero; the hanging strip and deckled index cards feel authored.
- Hero copy said "Touch a strip below" while the touchable cloth sits beside it on desktop.
- Several labels were 0.62rem (about 10px): tally caption and mobile table labels.
- Unfixed recipe cards were blurred 0.6px at 72% opacity, which hurt legibility of real information.
- Past failure modes checked: mobile nav is just wordmark plus Index (fits at 390). No absolutely positioned JS labels that widen the page; `overflow-x: clip` on body. Skip link, Escape to close the sheet, focus-visible rings, inert sheet and reduced-motion handling are all present. No broken data attributes.
- JS is safe: ResizeObserver and animation paths are guarded, the frame sampler drops to a light blur on slow devices, and the wash runs only on the hovered strip.

## Changed
- Hero deck now says "Touch the cloth and watch what it takes up. Then try the nine strips below."
- Card recipe pre-fix state: opacity .82, blur .35px.
- Raised tally caption and mobile table labels to .7rem.

## Still weak
- The desktop hero leaves some empty space below the fold line; the cloth could be larger.
- Strip text over mid-tone dyes (goldenrod, onion) relies on a transition for contrast and could be tight mid-bleed.
- Order buttons only open a mailto.
- Not run in a live browser here; judged from the screenshots and code.
