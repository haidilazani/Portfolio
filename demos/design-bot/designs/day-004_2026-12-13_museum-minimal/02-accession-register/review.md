# Review: Accession Register

Scores: Craft 8 / Originality 8.5 / Responsiveness 8 / Accessibility 8

## Found
- The design reads as authored: split ledger and plate, a specimen drawing with registration marks, mono labels, and a hairline grid. It does not fall back on a generic hero.
- At 1440px the 660px ledger pane was too narrow for five columns. Class and Locality were clipped ("Ammon…", "19…"), and the year was unreadable.
- The search hint was cut off ("TO FOCU…") at desktop width.
- Mobile looks good. The plate sits on top with prev/next/label controls, the nav is short, and the first screen has no horizontal overflow. I checked this in the screenshot and the CSS only, not by resizing a browser.
- Focus-visible styles, reduced-motion handling and ellipsis on table cells are present.

## Changed
- Shortened the hint copy so it fits on one line.
- Widened the year column to 64px.
- Gave Locality 160px at 1400px and up.
- Moved the Class column to 1800px and up, so it only appears where there is room for it.

## Still weak
- I did not run the page in a browser, so the column change is checked against the CSS and screenshot only.
- Truncated names and localities still rely on ellipsis, with no tooltip.
- The ledger is dense on tablet widths, and I did not check 768px in a browser.
