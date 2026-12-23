# Review: Seed Packets

Scores: Craft 8, Originality 8, Responsiveness 7.5, Accessibility 8.

## Found
- Concept holds. Crooked kraft packets, stamped labels, a drawer front and an ink plant that draws on scroll. It does not read as a generic earthy template.
- Desktop hero fits the first screen. The packets peek at the bottom edge and the nav tabs look authored.
- Mobile nav is wordmark plus Menu only, so it is not tight. No absolutely positioned JS labels, so the horizontal-overflow risk is low.
- The mobile screenshot caught the drawer banner before its fade-in finished, so it looked like an empty brown slab. Even after the fade-in, the 112px banner cropped the label tightly.
- JS is clean. Reduced motion is handled, `:focus-visible` styles exist, Escape closes the sheet and the menu, and `inert` is used on the collapsed catalogue.
- I did not run the page in a browser, so none of this is tested at runtime.

## Changed
- Mobile drawer banner is now 132px tall, so the SEEDS A-Z label sits comfortably inside the crop.

## Still weak
- The mobile hero shows the drawer as a plain slab. It never shows the brass pull.
- The 3D unfold depends on `preserve-3d` and was not tested in Safari or Firefox.
- The hero drawer is a large flat brown block that adds little weight to the desktop composition.
