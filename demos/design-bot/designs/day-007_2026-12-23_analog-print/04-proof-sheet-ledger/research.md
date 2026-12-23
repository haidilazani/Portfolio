# Proof Sheet Ledger — Greenhithe Mutual Savings (research.md)

Research note: references below come from the Scout's brief URLs and from techniques I know well (feTurbulence, mix-blend-mode, SVG filter primitives). I did not open each page in this run, so the "take / differ" notes describe the ideas, not verified page details. Every technique has a fallback.

## 1. Concept
Greenhithe Mutual Savings publishes its annual report as a press proof. The page is a long editorial ledger, set in three text columns on cool paper, with a narrow left margin of crop marks and red proofreader's marks. Every chart is a printed plate: the black plate is last year, the blue plate is this year, and "both plates" overprints them so the growth shows as pure blue that sticks out past the dark overlap.

**The one thing to remember:** tapping *Black plate / Blue plate / Both plates* on a chart re-pulls the proof. The grain re-seeds, the bars shift by about 1px of misregistration, and overprint turns the shared amount dark navy.

It is deliberately quiet. It is a credit union's report, not a poster. It is dry, trustworthy and numerate. The riso quality comes from restraint and from correct print logic, not from effects.

## 2. References
| Source | Take | Do differently |
|---|---|---|
| https://chrislemke.github.io/website_designs/examples/Risograph.html (Scout) | `mix-blend-mode: multiply` for overprint, and custom-property offsets for misregistration | Offsets are an event (on toggle), at most 1.5px, then settle. They are not constant jitter. The overprint colour is the data (shared amount vs growth). |
| https://www.drupa.com/en/Media_News/drupa_blog/Design/Print_Design_2026_Navigating_Converging_Constraints (Scout) | Purposeful grain, visible overprint, imperfect edges | Grain is allowed only inside plates (bars, dots) as ink dropout. The paper and text stay clean. |
| https://leanrada.com/notes/pure-css-halftone/ and https://css-irl.info/css-halftone-patterns/ (Scout) | Radial-gradient dot screens | Use it once: a 45° blue screen tint behind the "Where the money went" plate and in the dot-plate legend. It is not a photo filter. |
| MDN `feTurbulence`, `feComponentTransfer`, `feDisplacementMap` | Grain as a threshold of turbulence noise. Changing `seed` re-rolls it. | The seed is changed by JS on each toggle, so the re-roll is the interaction. |
| Annual-report editorial design (Stripe Press, Pentagram-style report microsites; general knowledge) | Multi-column long text, running margin notes, tabular figures | Add proofreader's marks that carry content (stet, delete, insert, query) instead of decorative footnotes. |
| Print production convention (crop marks, registration targets, colour bars, slug line) | Slug line text such as "Job 2026-AR / Plate 2 of 3 / 170 lpi" | The slug line is live. It shows the active plate and the seed number. |

## 3. Component plan

### Global
- **Paper:** `#F2F1ED` with a faint static grain from an inline SVG feTurbulence `data:` URI on `body::before` (fixed, opacity .05, `pointer-events:none`). The grain is never above text, only behind it (`z-index:-1`).
- **Page frame:** 1440 wide, max content 1200. Left margin rail is 88px wide, `position: sticky; top:0; height:100vh` on desktop. Below 900px the rail becomes a 20px strip with only crop marks.
- **Crop marks:** four L-shaped hairlines (SVG, 1px, ink black) at each section's corners, inset 12px. They are drawn in CSS with `::before/::after` borders, so no JS is needed.
- **Registration target:** a red circle-and-cross SVG (16px) in the rail, top. It nudges 1px with each toggle.

### Masthead (not a centred hero)
- Layout: 12-col grid. Cols 1–8: a left-aligned title in Newsreader at 9vw max. Cols 9–12: a "job ticket" table in mono (Client, Job, Stock, Inks, Run, Proof date).
- Under the title: a rule, then a 3-column lede in text.
- The "Inks" row of the ticket shows three small swatches (Black, Federal blue, Red) with their names. This sets up the plate logic.
- Interaction: none beyond the first plate. A first chart ("Savings, in £m") sits within the first viewport at 1440×900, below the title, so the toggle is discoverable right away.
- Build: CSS grid, `font-variant-numeric: tabular-nums`.

### Navigation
- Desktop: the left rail holds a vertical list of section numbers (01–06) in mono and a red caret `⌃` marking the current section. A caret is an SVG, not an emoji. It uses IntersectionObserver. Labels appear on hover or focus as a tooltip-less text expansion (rail widens its labels with `translate`, no layout shift).
- Mobile (390): no hamburger, so nothing is tight. A top bar holds the wordmark only (`GMS`). A sticky bottom "Contents" `<details>` sheet holds the six links. The summary button is 44px tall. The wordmark is a single line and truncates with no overflow.
- Skip link first in the DOM, visible on focus. `:focus-visible` is a 2px red outline with 2px offset.

### Section 01 — Letter from the chair (text)
- 3 columns using `column-count:3; column-gap:40px; column-rule:1px solid #16181F22`. Drop cap in Newsreader italic, 4 lines tall, in blue.
- Margin marks (red, SVG, in a `grid-column:1` gutter): "stet" next to the fee-freeze sentence, a delete mark next to the sentence about overdraft fees we removed, and a caret-insert next to "and neighbours".
- Mobile: 1 column, with marks inline as small red superscripts that expand to a note on tap (`<details>`).

### Section 02 — The year in plates (signature charts)
Three plates, each a `<figure>` with a caption, a plate toggle and an SVG.
1. **Plate A — Savings held, £m, by year (bars).** Vertical bars. Black is 2024, blue is 2025, for each of 5 quarters.
2. **Plate B — Loans made by purpose (dot plate).** One dot is 10 loans. Black dots are 2024 and blue dots are 2025, in a 45° dot grid.
3. **Plate C — Members, with the 4,812th member marked in red (one dot).** A strip of dots. A red dot is the only red in the chart, and it marks the milestone.
- Toggle: a `role="radiogroup"` of three buttons (see §4).
- Each plate has a slug line under it: `PLATE: BOTH · SEED 0417 · SCREEN 45°`.

### Section 03 — Ledger table
- A true `<table>` of the five-year figures: tabular mono, right-aligned, hairline row rules, red used only for negative or flagged cells. A column of tiny sparkline SVGs in blue.
- Row hover or focus ticks a 2px blue bar at the left. On mobile the table scrolls inside a `overflow-x:auto` wrapper with a visible left fade, so the page does not widen.

### Section 04 — Where the money went (typeset in 3 columns)
- A single-ink list with leader dots. Three columns of text carry copy about lending, with blue 45° halftone behind the pull-figure "£22.6m" at 30% tint. Body text is never on the dot screen. The screen sits in its own block, to the side.

### Section 05 — Notes to the proof (the proofreader's marks key)
- A two-column glossary: what each mark means ("stet = leave as it was", etc.). It teaches the page's visual language and adds a human touch.

### Section 06 — Join / Contact (footer)
- Colour bars strip (three swatches, 100% / 50% / 25% of each ink, built with CSS) as a divider. Beneath it: address, opening hours, FSA-style regulatory line ("Greenhithe Mutual Savings Ltd is a member-owned society..."), and a slug line `Printed 23.12.2026 · 3 inks · no varnish`.
- CTA: "Open a savings account" as a solid blue button with a red registration cross on hover.

## 4. Signature interaction — Plate toggle with re-seeded grain
**Markup:** each chart `<figure data-plate="both">` contains a radiogroup `Black plate | Blue plate | Both plates`. The SVG has `<g class="plate plate-black">` and `<g class="plate plate-blue">`.

**Steps:**
1. The user picks a plate (click, tap, or arrow keys inside the radiogroup, with roving tabindex, plus Enter/Space).
2. JS sets `figure.dataset.plate`. CSS shows or hides the plates: `[data-plate=black] .plate-blue{opacity:0}` and the reverse. In "both", both are shown and `.plate-blue{mix-blend-mode:multiply}`, so the overlap is dark navy.
3. JS bumps a counter, then sets the `seed` attribute on that chart's `<feTurbulence>` to the new value (1 to 9999). The grain re-rolls.
4. The grain filter: `feTurbulence baseFrequency=".9" numOctaves="2" seed=N` → `feColorMatrix` to alpha → `feComponentTransfer` with a discrete threshold → `feComposite operator="out"` against SourceGraphic. This knocks small specks out of the bars (ink dropout), at 6–10% coverage.
5. For 220ms the incoming plate gets `transform: translate(var(--mx), var(--my))`, with `--mx,--my` random in ±1.5px, then eases to ±0.4px at rest (the rest offset is under 4px, as the quality bar requires). `prefers-reduced-motion`: no offset animation, but the seed still changes.
6. The slug line and an `aria-live="polite"` region update: "Blue plate only. Savings 2025: £31.2m."
7. Overprint reading: bars show black up to the 2024 value, and pure blue from there to the 2025 value, so growth is the blue stub.

**Fallbacks:**
- No SVG filter support or `filter` failing: the bars render solid, with no grain. Everything else works.
- No `mix-blend-mode`: "both" draws the blue at 0.85 opacity over the black, and the overlap is still darker.
- No JS: all plates are visible ("both") and a `<noscript>` table of the figures is shown.
- Touch: the buttons are 44px high with no hover dependency. Keyboard: arrow keys move the choice.
- Performance: filters apply only to the visible `<g>` and are limited to three charts. Re-seeding is throttled to one every 150ms.

## 5. Design tokens

### Colour (three inks plus paper)
| Token | Hex | Role |
|---|---|---|
| `--paper` | `#F2F1ED` | page stock |
| `--paper-2` | `#E9E8E3` | table zebra, code blocks |
| `--black` | `#16181F` | black plate, body text (contrast on paper about 15:1) |
| `--blue` | `#1F3FA0` | federal blue plate, links, drop caps (about 8:1) |
| `--red` | `#D1402B` | proof marks, the single red dot, focus ring (about 4.2:1; used only for marks and large text, never for body copy) |
| `--overprint` | computed (blue × black) ≈ `#10183F` | shown through multiply, never hard-coded in the chart |
| Tints | blue 30% (`color-mix(in srgb, var(--blue) 30%, transparent)`), rule `#16181F22` | screens, hairlines |

No other colour is used. Three inks only.

### Type
- Text and headings: **Newsreader** (Google Fonts, variable, opsz 6–72, weights 400–700, italic). It is a sharp transitional serif.
- Figures and slugs: **IBM Plex Mono** (Google Fonts, 400/500), with `font-variant-numeric: tabular-nums slashed-zero`.
- Fallbacks: `Georgia, 'Times New Roman', serif` and `ui-monospace, Menlo, monospace`.
- Sizes:
  - H1: `clamp(3.25rem, 9vw, 9rem)`, weight 500, tracking -0.025em, leading .92, `font-optical-sizing:auto`
  - H2: `clamp(1.9rem, 3.4vw, 3rem)`, weight 500, tracking -0.015em
  - H3 / plate title: `clamp(1.15rem,1.6vw,1.4rem)`, italic 500
  - Body: `clamp(1rem, .96rem + .2vw, 1.125rem)`, weight 400, leading 1.55, `hyphens:auto`, `text-wrap: pretty`
  - Mono small: `clamp(.72rem,.7rem + .1vw,.8rem)`, tracking .06em, uppercase for slugs
  - Figures big: `clamp(2.5rem,6vw,5.5rem)` in Newsreader at tabular lining figures

### Spacing, radii, borders
- Scale (px): 4, 8, 12, 16, 24, 32, 48, 72, 112, 168. Section padding: 112 desktop, 64 mobile.
- Radii: 0 everywhere. The only round shapes are dots and the registration target.
- Borders: 1px hairline `#16181F`; 2px rule above section titles; 3px double rule above the footer.

### Motion
- `--ease-press: cubic-bezier(.2,.8,.2,1)`. `--ease-settle: cubic-bezier(.34,1.3,.5,1)` (a small overshoot for the misregistration settle).
- Durations: 120ms for hover, 220ms for plate nudge, 360ms for plate fade, 600ms for the rail caret.

## 6. Copy deck
**Wordmark:** Greenhithe Mutual Savings (mobile: GMS)
**Nav:** 01 Letter · 02 Plates · 03 Ledger · 04 Lending · 05 Proof marks · 06 Join

**Masthead**
- Eyebrow (mono): ANNUAL REPORT 2026 · PROOF 3 OF 3
- H1: *The members' year, pulled in two inks.*
- Lede: Greenhithe Mutual Savings has been owned by the people who bank with it since 1948. This is our year in figures, printed the way we like our money: plainly, and with the working shown.
- Ticket: Client — Greenhithe Mutual Savings · Job — AR/2026 · Stock — Paper white · Inks — Black, Federal blue, Red · Run — 4,812 (one per member) · Proof — 23 December 2026
- Pointer to the plates: *Black is 2024. Blue is 2025. Where they overlap, the page goes dark. Where blue sticks out, that is growth.*

**01 Letter from the chair** (H2: *A good year is a dull one*)
Members saved £31.2m with us in 2025, up £1.5m on the year before. We lent £22.6m of it back to people within eleven miles of the Greenhithe branch: a roof in Swanscombe, a van for a joiner in Northfleet, a first deposit on a flat above the chemist.
We did not open a new branch. We did not buy a new logo. We froze every fee for the third year running and took the overdraft charge off altogether.
Our 4,812th member joined on 9 October. She is the red dot on page four. She opened a children's account for her grandson, and she asked whether the form could be shorter. We have shortened it.
— Margaret Oyelaran, Chair
Margin marks: *stet* by "froze every fee"; *delete* by "overdraft charge"; *insert* by "within eleven miles".

**02 Plates** (H2: *Three plates of the year*)
- Toggle labels: Black plate · Blue plate · Both plates. Helper (mono): "2024 / 2025 / Overprint"
- Plate A title: *Savings held, £m, by quarter.* Caption: Every quarter closed higher than the same quarter of 2024. The blue stub above the dark is the growth.
- Plate B title: *Loans made, by purpose.* One dot is ten loans. Caption: Home repairs overtook cars for the first time: 142 loans against 131.
- Plate C title: *Members, one dot each hundred.* Caption: 4,812 members. The red dot is the last one to join before the year closed.
- Data (£m, Q1–Q4 2024 / 2025): 28.4, 29.0, 29.7, 30.1 / 29.6, 30.2, 30.8, 31.2. (Check: Q4 2025 = year-end £31.2m; the year-end 2024 figure is 29.7 in the table, so use Q4 2024 = 29.7 and set the series as 27.9, 28.5, 29.1, 29.7 for 2024.)
- Loans (2024 / 2025): Home repairs 118 / 142 · Vehicles 131 / 131 · Debt consolidation 96 / 88 · Education and training 41 / 57 · Emergency 64 / 52.
- Members by year: 2021 3,940 · 2022 4,115 · 2023 4,380 · 2024 4,601 · 2025 4,812.

**03 Ledger** (H2: *Five years, to the pound*)
Table columns: Year · Savings £m · Loans £m · Members · Dividend % . Rows: 2021 24.1 / 15.2 / 3,940 / 1.1 · 2022 26.0 / 16.9 / 4,115 / 1.6 · 2023 27.8 / 18.8 / 4,380 / 2.4 · 2024 29.7 / 20.9 / 4,601 / 2.9 · 2025 31.2 / 22.6 / 4,812 / 3.1.
Note: The 2022 dividend rate reflects the rate rise that came part-way through the year.

**04 Lending** (H2: *Where the money went*)
Pull figure: £22.6m lent, 1,309 times.
Body: Lending stays local on purpose. A loan officer at the Greenhithe branch reads every application, and the average decision takes two working days. We turned down 87 applications, and 61 of those people came back with a smaller figure and were approved. We would rather have the conversation than the form.
List with leaders: Home repairs … 142 · Vehicles … 131 · Debt consolidation … 88 · Education … 57 · Emergency … 52 · Other … 839 (note: summarise to match "1,309" if used; builder may reduce Other to 839).

**05 Proof marks** (H2: *How to read the margins*)
- Stet — leave it as it was.
- Delete — we took this out.
- Insert — we added this.
- Query — we are not sure; ask us.
- Red dot — one member, counted.

**06 Join** (H2: *Come and be counted*)
Body: Open an account with £1 and a proof of address. Branch opening hours: Mon–Fri 9:30–16:30, Sat 9:30–12:30.
Buttons: Open a savings account · Read the full report (PDF)
Footer: Greenhithe Mutual Savings Ltd · 14 Station Road, Greenhithe · Member-owned since 1948. Your deposits are protected up to the legal limit. Slug: PRINTED 23.12.2026 · 3 INKS · NO VARNISH

(The copy deck is invented content for an invented client. Keep totals consistent: the builder should compute the "Other" row so that the loans list sums to 1,309, or drop the total.)

## 7. Page structure (1440 / 390)
| # | Section | 1440 height | 390 changes |
|---|---|---|---|
| 0 | Masthead + ticket + Plate A teaser | 900 | Ticket drops below the title as a 2-col mono grid. Title at 3.25rem. |
| 1 | Letter, 3 columns | 800 | One column; marks become inline `<details>` notes. |
| 2 | Plates A, B, C | 1,900 (about 620 each) | Each plate is full width, with bars 24px min. Toggle fills the width, 3 equal 44px buttons. |
| 3 | Ledger table | 560 | Wrapper scrolls horizontally; the first column is sticky. |
| 4 | Lending with dot-screen block | 780 | The screen block goes above the text; one column. |
| 5 | Proof marks key | 520 | One column. |
| 6 | Join + footer | 640 | Buttons stack, full width. |
Total about 6,100px desktop, about 8,400px mobile. Left rail disappears at ≤900, replaced with the bottom Contents sheet.

## 8. Watch list
- **Looks like a plain corporate report:** keep the margin marks, slug lines and plate toggle visible in the first viewport. Use red only on marks.
- **Grain on text:** grain lives only inside chart plates. Keep body text and the table on clean paper.
- **Constant jitter:** nudge only on toggle, settle in 360ms, and disable it under reduced motion.
- **Overprint that is not believable:** use true multiply on both plates with the same source-over fallback; check that the overlap is a dark navy. Do not set a purple.
- **More than 3 inks:** audit every tint and make sure it is a transparency of one of the three inks.
- **Red overused or low contrast:** red is for marks, the one dot and focus only. Never use it for body copy.
- **Mobile nav tightness (past bug):** wordmark only in the top bar, with Contents in a bottom sheet. Nothing competes with it.
- **JS-positioned labels widening the page (past bug):** put all chart labels inside the SVG with a `viewBox` and `width:100%`. Add `overflow-x:clip` on `body`. Never absolutely position labels from JS.
- **Chart a11y:** each plate has `<title>`/`<desc>` plus an off-screen table; the toggle state is announced by the live region.
- **Hero/first-screen fit:** check at 1440×900 and 390×844 that the toggle and the first plate are visible without scrolling.
- **Three-column text with orphaned breaks:** use `break-inside: avoid` on headings and notes; fall back to one column under 900px.
- **Performance:** at most three filtered SVGs, filter regions kept tight (`x/y/width/height` set), no raster files.
