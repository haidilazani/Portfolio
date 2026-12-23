# Review: Seed Packet Halftone (Odd Acre)

| | Score |
|---|---|
| Craft | 8.5 |
| Originality | 8.5 |
| Responsiveness | 8 |
| Accessibility | 8.5 |

## Found
- Strong, authored concept. The halftone ink system is built from CSS dot screens, a contrast threshold and multiply blends. The slider changes dot size live. Hard offset shadows, crimped packet tops and registration marks keep the print language consistent.
- The desktop hero fits the first screen: headline, copy, slider and three packets on a board. The upper right is a little empty because the packets sit low.
- Mobile nav is clean (wordmark and Menu only). Nothing is positioned by JS, so nothing can widen the page. `overflow-x: clip` is set on html, body and the hero.
- Accessibility holds up:
  - The skip link works and `:focus-visible` styles exist, including the slider thumb.
  - The dialogs use `showModal`, close on Escape and return focus to the opener.
  - Reduced motion is handled in CSS and JS.
  - The calendar table has a caption and sr-only labels.
  - Touch targets are at least 44px.
  - The form has aria-invalid and a live message.
- No broken references, undefined variables or bad selectors found. Scroll work is minimal. Rail items use `content-visibility`.

## Changed
- Nothing. I found no defects I could fix without risking regressions, and I had no browser to re-check the layout.

## Still weak
- The upper right of the desktop hero is empty. Larger or higher packets would balance it.
- On mobile the hero packets fall below the fold, so the first screen shows no illustration.
- Fonts load from Google Fonts. Without a network the fallback serif and sans change the look.
- Plate dialog layout on 900px and below was reviewed in code only.
