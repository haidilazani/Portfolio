# Review: Underbough (Mycelium Plates)

Scores
- Craft: 8.5/10
- Originality: 8.5/10
- Responsiveness: 8/10
- Accessibility: 8.5/10

## Found
- Strong, authored concept: dark umber page, foxed cream plates, ink drawings, handwritten notes. It does not read as a template.
- Desktop hero fits the first screen and the type scale has a clear hierarchy. Contrast passes on the cream and umber pairs I checked.
- The hyphae network lives inside the scroller's SVG, so it cannot widen the page. This was the failure mode from past runs.
- Mobile nav is just a wordmark and the Index button, so it is not tight.
- Reduced motion is handled. Focus-visible styles exist. The sheet is a modal dialog that traps focus, makes the page inert and closes on Escape. Plates are focusable. The table collapses to cards on mobile.
- The handwritten hero note sat slightly left of the text column on its rotation.
- On mobile the hero plate started well below the fold.

## Changed
- Added left padding to `.hero-note` so the rotated script aligns with the column.
- Tightened mobile hero spacing (top padding, gap, hint margin) so the frontispiece shows sooner.

## Still weak
- The sideways rail on desktop relies on wheel hijacking. It releases at both ends, but some people will still find it odd.
- Web fonts load from Google Fonts. Offline, the fallbacks lose the handwritten character.
- I did not run the page in a browser. These findings come from reading the code and screenshots.
