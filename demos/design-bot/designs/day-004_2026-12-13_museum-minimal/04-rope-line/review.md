# Review: Rope Line

Scores: Craft 8.5 · Originality 8.5 · Responsiveness 8 · Accessibility 8.5

## Found
- Concept holds: the sticky hand-drawn plan, walking dot and lit plinth numeral make the map the navigation. It does not read as a map UI or a card grid.
- Desktop first screen fits: plan, 08 numeral, H1 and standfirst. The empty band between the kicker and the numeral is intentional and reads as editorial.
- Mobile nav is not crowded (wordmark and Plan only). The rope strip is clear.
- Plan labels live inside the SVG, so there is no overflow risk. `overflow-x: clip` is set as a backstop.
- Reduced motion, skip link, dialog Escape and focus-visible are all present.
- Weak: the ArrowLeft/Right shortcut ran even when focus was on a control. The plinth links in the SVG had a weak focus indicator, since the outline on SVG anchors is unreliable.
- Still weak: the plates are flat vector drawings, so they carry less presence than photography would. Mobile first screen shows a lot of empty space beside the 08 numeral.

## Changed
- `js/main.js`: ArrowLeft/Right now step plates only when focus is on the body. J/K still work everywhere except inputs.
- `css/styles.css`: added a visible 2px ink focus outline on the invisible hit area of SVG plinth links.
