# Accession Register: Halden Natural History Collection

## 1. Concept
The catalogue is the page. A ruled, dense index of 36 specimens runs down the left. Each row begins with its accession number, and a large specimen plate sits in a sticky pane on the right. The visitor types a number, such as `1931.14.207`, anywhere on the page. A typewriter caret walks across the register, the row lights up, and the plate crossfades in place with zero layout shift. The interface is a ledger, not an app.

**Remembered:** typing digits and watching the register answer them one character at a time. The matching rows narrow, the caret strikes down the column, and the plate "develops" in the pane.

Thumbnail identity (must differ from the other four designs): a light, cream **two-column ledger**. The left side is a dense text table and the right is one big plate. It is not a wall, a dark room, a map or a book spread.

## 2. References
- **V&A Explore the Collections** (https://www.vam.ac.uk/info/explore-the-collections). Idea taken: the object record as the front door, with a catalogue-style data block. Different here: no card grid and no facets. The whole catalogue is one table, and the record is a label beside the plate.
- **Getty OSCI report, "Three Approaches to Online Catalogues"** (https://www.getty.edu/publications/osci-report/three-approaches/). Idea taken: a "book-like" catalogue that stays distinct from the marketing site. Also its caution that users lose track of whether they are inside the catalogue. Different here: a persistent "Register / entry N of 36" status line always says where you are.
- **Axiell / Spectrum 5.0 object records** (https://help.collections.axiell.com/en/Topics/Object%20catalogue.htm). Idea taken: real field names for the label (Object name, Field collector, Locality, Date collected, Medium/preparation, Dimensions, Condition, Accession). Different here: shown as a typeset wall label with hairline leaders, not a form.
- **MDN CSS View Transitions** (https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_view_transitions). I checked the page. It confirms `document.startViewTransition()` with feature detection, and `::view-transition-*` can be disabled for reduced motion. **Decision:** do not depend on it. The plate crossfade uses two stacked absolutely positioned layers and an opacity transition. This is feasible everywhere and cannot shift layout. Optional enhancement: wrap the swap in `startViewTransition` only if available and reduced motion is off. A single `view-transition-name: plate` applies to the pane, with the default crossfade.
- **Past in-house design "Mycelium Plates"** (design memory, 8.38). Idea kept: hand-built inline SVG species plates with an feTurbulence ink texture, plus inline paper grain. Different here: plates are drawn on a scientific-illustration grid (scale bar, plate number, orientation marks) with no organic cursor growth. The paper is cooler and flatter.

## 3. Component plan

### Global
- Two-column grid at ≥1024 px. Left: register, 46%, scrolls. Right: plate pane, 54%, `position: sticky; top: 0; height: 100svh`. The plate takes ≥60% of the viewport area.
- Page background `#F3EEE0`. Paper grain from an inline SVG `feTurbulence` data-URI at 4% opacity, on `body::before` with `pointer-events: none`.

### Header (a single ruled strip, 40 px, not a nav bar)
- Left: `HALDEN NATURAL HISTORY COLLECTION` in Martian Mono 11 px, tracked uppercase. Middle (≥768 px): `Register · About the catalogue · Cite · Visit the stores`. Right: the live status `Entry 07 / 36`.
- Mobile (390): only the wordmark `HALDEN N.H.C.` and a single `Index` text button that scrolls to the register. Do not add a menu, which avoids the past "tight nav" bug. Other links go into the footer.

### Search line ("the typewriter")
- A ruled input row at the top of the register. It looks like a ledger line: label `Go to No.`, then an `<input inputmode="numeric" autocomplete="off" aria-label="Go to accession number">` in Martian Mono 20 px. Placeholder shows `1931.14.207` as an example.
- The caret is a custom 0.6 ch × 1.1 em ink block. It is a `<span>` that follows `selectionStart`, measured with a hidden mirror span. With JS off, the native caret remains.
- Hint line below: `Type any part of a number. ↑ ↓ to move. Enter to open. / to focus.`

### Register (the table)
- `<table>` with a real `<caption class="sr-only">`, `<thead>` and `<th scope="row">` for numbers. Columns at 1440: **No.** (Martian Mono, 148 px) · **Name** (Source Serif 4 italic binomial, plus common name) · **Class** · **Locality** · **Yr**. At <1024 px drop Class and Yr, so three columns.
- Rows are 44 px tall with 1 px `#B9C6D0` bottom rules, plus a heavier 1 px ink rule every 6 rows, like a ledger's page rules. Roman-numeral group headings sit in the rule rows, such as `I. Invertebrate palaeontology`.
- Each row is `<tr tabindex="0" aria-selected>` driven by a roving tabindex. It could also be a button inside the first cell. Prefer a `<button>` containing the number, with `aria-controls="plate"`. Click, Enter or Space selects.
- Selected row: ink background `#16191C`, cream text, and a 3 px vermilion tick in the left margin. Hover: 1 px ink underline only.
- Typing filters by *prefix/substring match on digits only*. Non-matches fade to 28% opacity but **never reflow or hide**, so the register never shifts. The first match scrolls into view (`scrollIntoView({block:'center'})`) and is selected. Matched digits are underlined in the number cell.

### Plate pane
- Top line (Martian Mono 11 px): `PLATE 07` left, `Scale 1:1.5` right.
- Plate stage: a fixed `aspect-ratio: 4/5` box, `max-height: calc(100svh - 260px)`. Two stacked inline SVG layers, A and B. The swap writes the new SVG into the hidden layer and toggles `data-on`, using a 420 ms opacity crossfade with a 40 ms slight stagger. A scale bar and registration crosshairs are drawn in the SVG, so they crossfade too.
- Below the plate, the **wall label**: a fixed-height block (`min-height: 188px`, so there is no shift) with a two-column definition list in Source Serif 4 at 14–15 px, with dotted leaders: Name, Collector, Locality, Date, Preparation, Dimensions, Condition, Accession.
- Plate generation (all in the browser, no images). Use parametric SVG generators, one per family, with the entry's seed:
  1. ammonite: logarithmic spiral with septa ticks
  2. trilobite: segmented ellipses along a spine
  3. beetle: ellipse elytra with a centre split and leg polylines
  4. moth: mirrored paths with vein lines
  5. fern pinna: recursive branches
  6. feather: rachis plus barbs by loop
  7. gastropod shell: stacked offset ellipses
  8. quartz cluster: hexagonal prisms with a clip-path
  9. leaf venation
  10. radiolarian: concentric rings plus spokes
  
  Style is ink line `#16191C` at 1.1 px, hatched fills made of `<pattern>` lines, and one `feTurbulence` + `feDisplacementMap` (scale 1.6) for hand-printed wobble. Wrap the filter use in `@supports`. Without it, clean lines remain fine.

### Footer
- A ruled "colophon" in three columns: stores visiting hours, citation format (`Halden Natural History Collection, HNHC 1931.14.207, accessed …`) with a `Copy citation` button, and the register's revision date. The mobile-only link list lives here.

## 4. Signature interaction: the typed accession jump
1. On load, focus is not stolen. The `/` key or a tap on the search line focuses the input. Pressing any digit key while nothing is focused also focuses the input and inserts that digit.
2. Each keystroke (`input` event, debounced to 0 ms) normalises the value: strip non-digits and dots, and auto-insert dots at the 1931.14.207 pattern (4.2.3).
3. Matching: compare the digit string to each row's digits. Rows that match get `data-hit`. The others get `data-miss` (opacity 0.28). The row count shows in the status: `3 of 36`.
4. The caret: a block `<span>` positioned with `transform: translateX(ch * n)`. It advances with a 60 ms `steps(1)` jump per character, like a typewriter strike. Also, a 1 px ink "strike line" briefly (120 ms) underlines the first-hit row's number cell, and the number there darkens digit by digit.
5. The first hit becomes the selected row if there is a unique match or if Enter is pressed. A single match selects it immediately. Plate swap: write layer B, then crossfade. Update `aria-live="polite"` status: `Entry 07 of 36: Ammonite, 1931.14.207`.
6. `Esc` clears. `↑/↓` move among hits. If nothing matches, the status says `No such number. Nearest: 1931.14.198` (the nearest by numeric distance) and the register is unchanged.
7. URL hash `#1931.14.207` is set via `history.replaceState`, so the entries can be cited and deep-linked. On load, honour the hash.
- **Reduced motion:** no caret strike animation (the caret just moves), no crossfade (instant swap), and `scrollIntoView` uses `behavior:'auto'`.
- **No-JS fallback:** the table renders server-side order, rows are `<a href="#1931.14.207">` linking to sections each holding a plate. The plate pane shows the first specimen. `:target` selection also works in CSS for the pane when plates are pre-rendered as `<section>`s. (Builder: pre-render all 36 labels in HTML, generate SVGs in JS only.)

## 5. Design tokens

### Colour
| Token | Hex | Role |
|---|---|---|
| `--paper` | `#F3EEE0` | page ground |
| `--paper-2` | `#EAE4D2` | plate pane ground, header strip |
| `--ink` | `#16191C` | text, selected row, plate lines |
| `--ink-2` | `#3F4A52` | secondary text (7.9:1 on paper) |
| `--rule` | `#B9C6D0` | pale blue-grey row rules |
| `--rule-strong` | `#7F93A3` | group rules, input underline |
| `--tick` | `#B23A1E` | the single accent: selected tick, caret, and the hit digits. Used only for "you are here". AA on paper: 5.3:1 |

### Type
- **Source Serif 4** (Google Fonts, variable, opsz axis 8–60, weights 400/600, italic). Body 15–16 px.
- **Martian Mono** (Google Fonts, variable width/weight). Numbers, labels, status. `font-variant-numeric: tabular-nums` and `font-feature-settings: "zero" 1` if supported.
- Scale:
  - `--t-display: clamp(2rem, 1.4rem + 2vw, 3.25rem)`: the page title only, Source Serif 4 400, opsz 60, tracking -0.01em
  - `--t-h: clamp(1.125rem, 1rem + 0.5vw, 1.5rem)`: plate title, italic
  - `--t-body: clamp(0.9375rem, 0.9rem + 0.15vw, 1rem)`
  - `--t-label: 0.875rem`: label text, 500
  - `--t-mono: clamp(0.6875rem, 0.66rem + 0.1vw, 0.75rem)`, tracking 0.08em, uppercase for mono labels
  - `--t-search: clamp(1.125rem, 1rem + 0.5vw, 1.375rem)`

### Spacing, radii, borders
- 4 px base: 4/8/12/16/24/40/64. Row height 44 px (mobile 52 px for tap targets).
- Radii: 0 everywhere. Borders: 1 px hairlines only. No shadows.

### Motion
- `--ease: cubic-bezier(.2,.0,.0,1)` for the crossfade, 420 ms. Caret steps: 60 ms `steps(1)`. Row state: 120 ms linear. All wrapped in `prefers-reduced-motion: no-preference`.

## 6. Copy deck
- **Wordmark:** Halden Natural History Collection
- **Nav (≥768):** Register · About the catalogue · Cite · Visit the stores
- **Title block (above the search line):** "The Register" and the sub: "36 of 41,208 specimens, entered by hand between 1931 and 2019. Type a number to open its plate."
- **Search label:** Go to No. · placeholder `1931.14.207`
- **Status:** `Entry 07 / 36`
- **Group headings:** I. Invertebrate palaeontology · II. Entomology · III. Botany, vascular · IV. Mineralogy · V. Ornithology, skins and feathers · VI. Marine invertebrates
- **Sample rows (No. · Name · Locality · Yr):**
  - 1931.14.207 · *Asteroceras obtusum*, ammonite · Lyme Regis, Dorset · 1931
  - 1931.14.198 · *Calymene blumenbachii*, trilobite · Dudley, West Midlands · 1931
  - 1938.02.044 · *Carabus nemoralis*, bronze carabid · Halden Wood, Northumberland · 1938
  - 1947.09.310 · *Biston betularia* f. *carbonaria*, peppered moth · Manchester · 1947
  - 1952.21.006 · *Osmunda regalis*, royal fern, pinna · Cumbria · 1952
  - 1956.07.119 · *Quartz* on haematite, cluster · Egremont, Cumbria · 1956
  - 1963.33.071 · *Pica pica*, magpie, secondary feather · Halden campus · 1963
  - 1971.12.502 · *Cepaea nemoralis*, banded snail · Chiltern escarpment · 1971
  - 1984.05.013 · *Acer campestre*, field maple leaf · Hampshire · 1984
  - 1993.18.240 · *Actinomma* sp., radiolarian, mounted slide · Challenger Deep core · 1993
  - Fill to 36 entries in the same pattern.
- **Wall label fields:** Name / Collected by / Locality / Date / Preparation / Dimensions / Condition / Accession. Example for 1931.14.207: *Collected by* R. A. Thornley · *Date* 14 Aug 1931 · *Preparation* "Pyritised shell in limestone nodule" · *Dimensions* "62 × 58 × 21 mm" · *Condition* "Good. Outer whorl chipped." Add a one-sentence note: "Thornley's field book records it as 'found in the third bed above the shales, loose'."
- **Buttons:** Copy citation · Open entry · Clear (search) · Previous / Next (mobile plate bar)
- **Empty state:** "No such number. Nearest: 1931.14.198."
- **Footer:** "The register is revised quarterly. Last revision 4 December 2026." · "Stores open to researchers Tue–Thu, 10:00–16:00, by appointment." · "Cite as: Halden Natural History Collection, HNHC 1931.14.207." · "© University of Halden. Specimens drawn for the catalogue, not photographed."

## 7. Page structure
**1440 wide**
1. Header strip, 40 px.
2. Split main, one `100svh` viewport. Left register column (46%): title block 168 px, search line 88 px, then the table (36 rows × 44 px + 6 group rows ≈ 1,900 px) scrolling inside the page flow. Right column (54%): sticky plate pane with plate stage ~560 × 700 and label block 188 px.
3. Footer colophon, ~280 px.
Total about 2,300 px.

**390 wide**
- The header is the wordmark and an `Index` button only.
- The plate pane becomes a sticky top block, `position: sticky; top: 0; height: 56svh`. It has the plate, a one-line label (No., name) and an `Expand label` `<details>` that overlays the lower half, so the label does not push the table down. It has Previous / Next buttons at 44 px.
- Below it: the search line (sticky, under the plate), then the 3-column table with 52 px rows. Tapping a row selects it and scrolls the page so the plate shows. The full label lives in the `<details>`.
- No JS-positioned absolute labels beyond the caret. The caret is clipped inside its `overflow:hidden` input wrapper, so it cannot widen the page. Set `html { overflow-x: clip }` and `min-width: 0` on grid children.
- Footer stacks to a single column.

## 8. Watch list
- **Looks like a generic data table:** use the ledger details: heavier rule every 6 rows, Roman-numeral group rows, italic binomials, a vermilion margin tick, and the paper grain. The plates must be genuinely drawn, with scale bars.
- **Accent creep:** vermilion only for selection, caret and hit digits. Never on links or buttons. Buttons are ink underlines.
- **Layout shift on swap:** fixed aspect-ratio stage, fixed-height label, and both SVG layers stacked. Filtered rows fade and never collapse.
- **Resembling Hang Height:** that design is a sideways wall with a silhouette. Here it is a vertical text-dense ledger with no horizontal scroll and no scale toggle. Keep the plates in a flat 2D style with no room scale.
- **Hitting the AA bar:** the smallest text is 11 px mono in `--ink-2` or `--ink` only. Don't use `--rule` for text.
- **Mobile plate pane eating the screen:** cap it at 56svh and keep the table at least 40% visible. Test at 360.
- **Caret misalignment:** if mirror measurement fails, fall back to the native caret (`caret-color: var(--tick)`) and hide the custom one.
- **Keyboard traps:** `/` and digit capture must not fire while typing in other inputs or with modifier keys. `Esc` clears. Focus-visible gets a 2 px ink outline offset by 2 px.
- **Filter performance:** only 36 rows, so a plain loop is fine. SVG generation is lazy and cached per entry.
- **feTurbulence on big SVGs is slow on low-end phones:** apply the displacement filter to the plate only once the swap ends. Skip it when `prefers-reduced-motion` or on a narrow viewport.
