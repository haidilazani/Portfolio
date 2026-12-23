# Review: Proof Sheet Ledger

## Scores
- Craft: 8.5/10
- Originality: 8.5/10
- Responsiveness: 8/10
- Accessibility: 8/10

## Found
- The concept holds together. Three inks, overprint charts, crop marks, a job ticket and a registration target give it a real print-proof identity. It doesn't read as a template.
- Desktop first screen is well composed. The headline, ticket, intro and Plate A all fit above the fold.
- Mobile is clean. The top bar is a short mark (GMS) with a fixed contents sheet, so there is no tight nav. Charts are SVG at two fixed viewBox sizes, so labels can't push the page wider. `overflow-x: clip` is also set on the body.
- Reduced motion is handled in CSS and JS. Focus-visible styles exist. The toggle is a radiogroup with arrow-key support and a live region. The skip link and the Escape-to-close menu work. No undefined references turned up in the JS.
- Weak spots:
  - Some chart and legend micro-labels were 10.5–11px.
  - The Plate A mono labels are still small on phones.
  - I could not run it in a browser, so layouts between 900 and 1100px are judged from the CSS only.
  - The grain filter's noise is heavy on the blue plate. That is deliberate, but it costs some legibility of the bar tops.

## Changed
- Raised the toggle sub-labels from .66rem to .72rem on desktop. On phones they stay at .66rem with tighter tracking so the three buttons still fit.
- Raised the chart axis ticks and the year labels (2024/2025) from 11px to 12px.
