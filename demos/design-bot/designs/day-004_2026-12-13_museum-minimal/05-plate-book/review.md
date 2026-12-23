# Review: Plate Book

Scores: Craft 8.5 / Originality 8.5 / Responsiveness 8 / Accessibility 8.5

## Found
- Strong concept: the book spread is the layout. Hairline gutter, vermilion folio and plates with margin captions read as authored, not templated.
- Desktop cover is calm and fits the first screen. The left blank page is intentional.
- Mobile cover left a large dead area under the hint; the plate was capped at 46% height.
- Mobile nav (Ibarra, Contents, Order) fits at 390px with 44px targets.
- Inert and aria-hidden are applied to off-screen pages, and focus is recovered. The live region, skip link and reduced-motion fade are all present. No broken references found.
- Weak spots still: the mobile cover loses the "Studio Ibarra Editions, Porto" line, because the blank page 0 is hidden. Pages that scroll internally are not keyboard-scrollable. The vermilion folio is about 3.6:1 contrast, which passes only as large text.

## Changed
- The mobile cover plate is now allowed 58% height so it fills the page.
- The mobile cover title scales with the viewport (17vw, capped) for a steadier fit on narrow phones.
- Mobile nav button padding is slightly tighter.
- Added focus-visible offsets for the button and the contents rows, so outlines are not clipped.
