# Review: Registration Drift

Scores
- Craft: 8.5/10
- Originality: 9/10
- Responsiveness: 8/10
- Accessibility: 8/10

I read the screenshots and the code. I did not run the page in a browser.

## Found
- The concept is strong. Misregistered CMYK-style type, a halftone sun, a hatched slab and a live registration readout all come from the same idea. It passes the generic-look test.
- The desktop first screen holds together. The sidebar "ticket" nav, the plate-nudge controls and the hero headline are clearly ranked.
- Mobile nav is not tight. It has the wordmark and Menu, and Book sits in a bottom bar.
- There is no horizontal overflow risk. The body and sections use `overflow-x: clip`.
- Focus-visible styles exist, reduced motion is handled, and the skip link and the Escape-to-close menu are in place.
- The code has no broken references. The `data-*` selectors match the markup.
- Weak spot: on mobile, the navy "WEEKEND." overlaps the dark hatched slab, so the last letters lose contrast. This is partly deliberate.
- Weak spot: a stray teal sliver sits above the CTA row on mobile, probably a slab edge. It is harmless.
- Weak spot: the hero caption and the mono labels are small, about 11–12px.

## Changed
- Nothing. I found no defect worth risking the signature interaction for.
