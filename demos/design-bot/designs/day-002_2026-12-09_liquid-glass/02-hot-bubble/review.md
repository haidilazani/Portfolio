# Review: Soffiato Glassworks ("Hot Bubble")

Scores: Craft 8 / Originality 8.5 / Responsiveness 7.5 / Accessibility 8

## Found
- The concept holds. Each vessel is an irregular silhouette that bends a giant ghost word, and the gallery scrolls sideways under a kiln timeline. It does not read as a template.
- The lens displacement map was only 120x168 px, so the bent letters in the hero had stair-stepped edges (visible in desktop.png).
- On mobile the "Scroll sideways" hint sat flush against the caption border.
- Mobile nav is simple (wordmark and Menu), so the past "tight nav" failure is not present.
- No stage labels are positioned by JS, so there is no overflow risk of that kind. `overflow-x:clip` is set on html and body.
- Reduced motion switches off the pin. Focus-visible styles, the skip link, the menu focus trap, Escape-to-close and the form's aria-invalid are all in place.
- The "data-" attribute names used in the HTML and JS match.

## Changed
- js/main.js: the displacement map is now 240x336, which smooths the glass edges. It is built once per vessel.
- css/style.css: below 1100px the hero text has 20px of bottom padding, so the hint no longer touches the caption.

## Still weak
- I could not run it in a browser, so the lens effect and the scroll behaviour are unverified beyond reading the code.
- The ghost words (#2A1308 on #0D0907) are deliberately very low contrast. That is fine because they are decorative and hidden from assistive tech.
- The hero is crowded on short mobile viewports because the caption and timeline both sit at the bottom.
- The Process and Commission sections below the gallery are more conventional than the gallery.
