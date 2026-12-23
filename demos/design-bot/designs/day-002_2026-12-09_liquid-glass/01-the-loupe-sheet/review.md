# Review: The Loupe Sheet

Scores: Craft 8 / Originality 8.5 / Responsiveness 7.5 / Accessibility 7.5

## Found
- Strong concept: specimen-sheet layout, one glass loupe, solid paper under all text. It does not read as generic.
- Desktop hero: the headline was small for the space and left a large dead gap above the paragraph. The outlined "00" floats without anchoring.
- The loupe docks over the plate caption in the first screen. This is the signature, but it hides the caption text.
- Mobile nav is clean (wordmark plus Index). The plate and lens fit without overflow in the screenshot.
- Reduced motion, focus-visible, the skip link and tap-target sizes are handled in CSS. The loupe tab uses larger controls on coarse pointers.
- I did not run the page in a browser. I checked the code by reading it and did not re-check the JS behaviour.

## Changed
- Desktop hero headline raised to a clamp of 3.5rem to 6.75rem, so it fills its columns better and has more presence.
- Added `text-wrap: balance` on the hero title.
- Made the hero "00" slightly softer (opacity .9) so it sits back from the plate.

## Still weak
- The gap between the hero headline and the paragraph remains on tall viewports.
- The loupe covers the hero caption until it is dragged.
- The bold outline numerals are decorative and lack a strong anchor in the hero.
- I did not re-screenshot after the changes.
