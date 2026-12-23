# Review: Gig Poster Wall (Basement Hours)

Scores
- Craft: 8.5/10
- Originality: 8.5/10
- Responsiveness: 8/10
- Accessibility: 8/10

Found
- The concept is strong: a taped, tilted paper wall with a peel-to-reveal interaction. The palette is limited and the type is bold. It doesn't read as generic.
- Desktop hero and wall fit the first screen well. The ticket bar at the bottom is clear.
- Mobile header is clean (logo and Night counter), so the tight-nav failure mode is not present.
- Focus-visible styles, reduced-motion rules and overflow-x clipping exist. The wall wrapper clips overflow.
- On mobile, 68px tape strips covered the date text on the first poster.
- I judged the code from the screenshots plus a grep of the CSS and JS. I did not read every line, and I did not run the page.

Changed
- css/styles.css: on screens under 720px, poster tape is smaller (44x16) and sits closer to the corner, so it no longer hides poster text.

Still weak
- The mobile hero hint card and the title card are tall, so the first poster only appears at the fold.
- The orange on cream small print is passable but not strong.
