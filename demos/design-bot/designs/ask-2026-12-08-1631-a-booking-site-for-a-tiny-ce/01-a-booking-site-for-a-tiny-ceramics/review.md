# Review: Barro & Fogo

Scores
- Craft: 8/10
- Originality: 8/10
- Responsiveness: 6.5/10 (could not run a browser; the mobile fix is unverified)
- Accessibility: 8/10

## Brief check
- Warm and editorial: yes. Paper and terracotta palette, Fraunces at large sizes, ruled sections.
- Big type: the heat-lit "Fogo" fills the hero.
- One live element showing which kiln is firing: yes. The word "Fogo" fills with heat from the active kiln's temperature. A strip shows both kilns, a live sentence, and a preview scrubber for when nothing is lit.
- Booking: a seven-day session list with inline hold forms, validation and a reference code. It is honest that nothing is charged.

## Found
- mobile.png shows the first screen wider than 390px. The nav "Menu" button is gone, "Book" is cut off, and the live sentence, eyebrow and sample-firing note are clipped at the right edge. The cause is likely something in the hero or kiln sections being wider than the viewport. This matches the past failure mode. I could not find a single culprit by reading the code.
- Mobile nav was tight (wordmark, Book and Menu).
- Absolutely positioned kiln-curve stage labels, set by JS, could push the page wider on small screens.
- The data-kiln attribute is used consistently, so the past data-source/data-src bugs are not present.
- The desktop hero fits the first screen, including the kiln strip and slider. The "Back to the live clock" button is clear.
- Reduced motion is handled, and focus-visible styles exist. The skip link works. The menu closes on Escape.
- The word "Fogo" has a dark stroke and a rough filter. It reads a little muddy at the edges, but it is distinctive.

## Changed
- Added `overflow-x: clip` on `.hero`, `.sec` and `.foot`, so no child can widen the layout.
- Added `min-width: 0; max-width: 100%` on the hero children and the kiln blocks, so grid items cannot grow past their tracks.
- Added `overflow-wrap: break-word` on the live sentence, hero subtext, eyebrow and mode note.
- At 480px and below: a tighter nav gap, a smaller wordmark, and smaller Book and Menu buttons so all three fit in 390px. Kiln-curve stage labels are smaller.

## Still weak
- I could not render the fix, so re-shoot mobile.png and check that nothing is wider than 390px.
- The "Fogo" stroke and filter could be softer.
- "Four ways in" shows its pot illustrations only on hover or focus. On touch devices the first one stays active.
