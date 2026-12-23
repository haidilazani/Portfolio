# Review: Lights Down

Scores: Craft 8.5 / Originality 8.5 / Responsiveness 8 / Accessibility 8.5

## Found
- Concept is carried through: the lamp, the lock, the label as the only interface. It does not read as a generic dark portfolio.
- Desktop first screen is strong. The print fills about 70% of the viewport and the caption strip is well ranked.
- Mobile header is only "Noor Archive" and "Index", so the past tight-nav failure is not present.
- No JS-positioned absolute labels, so no overflow risk. `overflow-x: clip` is set.
- Reduced motion, focus-visible, skip link, keyboard lamp, aria-live, the Full-light fallback and the dialog all exist and are wired correctly. I found no undefined variables or missing elements in the JS.
- Weak: on mobile the print was short (about 400px in a 600px stage), leaving dead black bands above and below it.
- Weak: the scenes are vector with heavy grain, so they are a little illustrative. That is acceptable for an invented archive.
- Weak: the intro lamp on mobile is small until the user touches the print.

## Changed
- Mobile landscape prints: aspect ratio .86 to .72, so the work takes more of the screen. The SVG already uses `slice`, so nothing distorts.

Not verified by running: I did not re-screenshot after the change.
