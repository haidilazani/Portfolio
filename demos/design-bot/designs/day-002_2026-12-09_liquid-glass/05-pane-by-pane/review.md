# Review: Pane by Pane (Clerestory)

Scores: Craft 8 / Originality 8.5 / Responsiveness 8 / Accessibility 8

## Found
- Blueprint concept is distinctive: draggable glass pane over a drawing, with dimension chips and a readout. It doesn't read as generic.
- The "Mullion 1:5" label sat under the pane's "Move" grip at the start position, leaving a stray "M" fragment.
- On desktop the hero copy panel ended well above the plate and readout, leaving a large empty block.
- Skip link, focus-visible styles, reduced-motion and reduced-transparency handling, and keyboard control of the pane are all present. The mobile nav is a clean Index toggle.
- Not verified in a browser: the 1024 and 768 layouts, checked by reading the CSS only.

## Changed
- Moved the Mullion label to 62% / 66% so it clears the pane at its start position.
- Made `.hero__copy` stretch to the plate's height and centre its content at 1000px and wider.

## Still weak
- Hero copy is left-heavy with whitespace under the CTAs on very wide screens.
- Small mono labels (.58-.68rem) are tiny on mobile.
