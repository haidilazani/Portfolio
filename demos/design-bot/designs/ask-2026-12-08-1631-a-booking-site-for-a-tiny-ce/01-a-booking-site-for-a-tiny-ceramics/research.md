# Forno — Ceramics studio, Lisbon (invented client)

Client: **Barro & Fogo** (clay & fire), a four-person studio in a former tile warehouse in Marvila, Lisbon. Two kilns: **Mãe** (electric, 120 L, bisque and glaze to cone 6) and **Tio Zé** (small gas kiln, 60 L, reduction to cone 10). Sells: wheel intro evenings, 6-week courses, open-bench hours, and "fire-a-piece" kiln shares. Bookable sessions only; no shop.

## 1. Concept
A warm, newsprint-and-terracotta editorial booking site whose masthead is a huge serif word, **"Fogo"**, with a live kiln strip under it: two horizontal temperature curves (Mãe and Tio Zé) that show which kiln is firing right now, its temperature, stage and hours left. The firing schedule doubles as the booking calendar: you book a seat in the session that unloads after a given firing ("Open the kiln: Thu 18 Dec, 17:00").
Memorable thing: the page's biggest letters are lit by the kiln. The word "Fogo" in the hero is filled by a heat gradient driven by the live kiln temperature, and a one-line sentence in the hero says in plain Portuguese-flavoured English "Mãe is at 1,043 °C, climbing, 3 h 10 min to peak. Opens Thursday."

Differentiation from Daylight Ledger (7.5): that was cool paper, mono, data-chart, scroll-scrubbed time. This one is warm, serif, tactile, and the live element is a small real-time (not scroll-scrubbed) schedule model. No horizon charts, no time cursor on scroll, no mono-heavy ledger look. Reuse only the idea of a seeded deterministic data model and a "live sentence with tense", and the pitfall fixes below.

## 2. References
(Search-level research; I opened result summaries, not full pages. Treat as directional.)
- Framer "Pottery" template https://framer.com/templates/pottery — idea: booking info sits beside each class; serif headings over sans body. Do differently: booking is tied to the kiln schedule, not a class-page sidebar; no Playfair.
- Format "Kiln" theme article https://www.format.com/magazine/features/design/process-behind-kiln-website-theme-design — idea: heavy black type logos in a pottery context. Do differently: one oversized lit word plus lowercase italics, not a black logo block.
- UXPilot "Studio Ceramics" poster https://uxpilot.ai/labs/editorial-poster-generator/studio-ceramics — idea: enormous serif type, throwing-ridge wave lines. Take: horizontal ridge lines as texture, generated in SVG. Do differently: ridges are real data lines (kiln curves) as well as texture.
- Library: Daylight Ledger nav/footer ("top", "method"). Adapt: sticky 56px nav structure, underline-grow hover (background-size trick), `.live` pill with square marker, hairline footer "method" block → renamed "How we fire". Change: Fraunces/Newsreader type, terracotta palette, pill collapses to a short form.
- Techniques: `background-clip:text` for the heat-filled word (support: all modern browsers; fallback solid terracotta colour); CSS `@property` to animate a `--heat` number (Chrome/Safari 16.4+/Firefox 128+; fallback: JS sets `--heat` directly, no transition); `Intl.DateTimeFormat` with `timeZone:'Europe/Lisbon'` for studio time; `prefers-reduced-motion` honours.

## 3. Component plan
**Nav (adapt `nav--top`)**: sticky, 56px, bg paper. Left: wordmark "Barro & Fogo" (serif, 20px). Right: links Sessions · Kilns · Studio · Visit, then Book button. Live pill is NOT in the nav (past bug: nav overflow). The kiln state appears only in hero and a thin 28px ticker under the nav on scroll? No: skip the ticker. Under 860px: links hidden, only wordmark + "Book" + "Menu" button (total ≤ 340px: wordmark 130 + Book 64 + Menu 64 + gaps). Menu opens a full-screen sheet with the links as 40px serif. Test at 390, 860–970, 1100.

**Hero (new)**: 100svh min 640, max content must fit 900px tall at 1440. Layout, top to bottom: small caps line "Marvila, Lisboa · ceramics studio · 4 benches" ; giant word **Fogo** at `clamp(7rem, 31vw, 30rem)`, Fraunces 9pt optical size light-italic mix, line-height .8, heat fill; right of it at ≥1000px a 280px column with the live sentence and two kiln cards. At 1440×900 the live kiln strip (below) must be visible without scroll: hero height = 100svh and the strip is docked at the bottom of it (grid rows: auto 1fr auto). Past bug: key content below fold.

**Live kiln strip (the one live element, see §4)**: two rows, one per kiln. Each row: name, status chip (FIRING / COOLING / LOADING / OPEN), SVG sparkline 100% wide × 56px of the programme curve with a filled "so far" part and a dot at now, °C reading, "peak in 3h10". Row hover: row highlights; click selects it and updates the sentence and the heat word.

**Section: "This week at the bench" (booking)**: 7 day columns on desktop, vertical list on mobile. Each session is a ruled row: date numeral in huge serif (96px), title, level, seats left as ●●●○○○ dots, price, "Book" button. A session is linked to a kiln: small tag "unloads from Mãe". Clicking Book opens an inline accordion (not modal) under the row with name, email, seats stepper, "Hold seats for 30 minutes" button. No backend: on submit show a confirmation card with a generated reference like BF-2412-0718 and mailto fallback.

**Section: "Four ways in"**: 4 large typographic rows (not cards): "Wheel night — €48 · 3 h", "Six weeks — €290 · Tue 19:00", "Open bench — €16/h", "Share a firing — €22 per shelf". Each row expands on hover to a sentence and a drawn SVG pot silhouette (inline path, 6 simple profiles). Pot silhouettes: hand-authored paths in `currentColor`.

**Section: Kilns**: two columns, big serif names Mãe and Tio Zé, a spec list (volume, cone, fuel), and a larger static firing curve of the typical programme with labelled stages (candle, climb, soak, cool) using the same data as the live strip. Different from the ledger chart: single line, terracotta, no bands.

**Section: Studio / visit**: pull quote in 56px italic, address, opening hours table, a hand-drawn SVG map (three streets, a dot, tram 28 line) built from paths. No stock images. Pot imagery: inline SVG silhouettes + glaze swatches as CSS gradients flat colour with speckle via SVG feTurbulence filter.

**Footer (adapt `footer--method`, renamed "How we fire")**: 4 columns: address, hours, "How the clock works" (explains that the kiln display is a model of our real programme and the studio confirms by message), mail/Instagram placeholders. Large "Obrigada." at the bottom in 18vw, low contrast.

## 4. Signature interaction: the heat word
Data model (deterministic, no network):
1. A programme per kiln: array of `{t_min, temp}` points. Mãe: 0→20°C, 30→20(candle skip), 60→250, 360→1000, 540→1222 (cone 6), 570 soak→1222, then cool curve to 80°C at 1,440 min. Tio Zé: 0→20, 120→600, 420→1280, 450→1280, cool to 100 at 1,200 min.
2. Weekly schedule array, stored with `data-kiln="mae"` / `"tio"` (use ONE attribute name `data-kiln` everywhere; read via `el.dataset.kiln`; test with a console assertion at startup that every `[data-kiln]` maps to a kiln key — past critic bug on mismatched data-src/dataset.src). Example: Mãe lit Tue 22:00 (loads Mon), Tio Zé lit Sat 07:00. A function `state(kiln, now)` finds the last start ≤ now within the programme's total duration and returns `{status, tempC, stage, minutesToPeak, minutesToOpen}`; if none, returns LOADING or OPEN with the next start.
3. `now` is the Lisbon time via `Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Lisbon',hourCycle:'h23', ...})`; recomputed every 15 s with `setInterval`, and on `visibilitychange`.
4. Heat mapping: `--heat` = clamp(temp/1300). The hero word uses `background: linear-gradient(to top, var(--ember) 0, var(--ember) calc(var(--heat)*100%), var(--clay-ink) calc(var(--heat)*100% + 1px))` with `background-clip:text` — it fills from the bottom like a kiln filling with heat, plus a subtle SVG feTurbulence displacement (≤ 2px, static) on the fill edge. Colour steps by temperature: <300 `#8C7B6B`, 300–800 `#B5532F`, 800–1100 `#E0782B`, >1100 `#F2A33A`.
5. Selecting a kiln row switches which kiln drives the word. Default: whichever is firing; if both, the hotter; if neither, the one that opens next, with the word showing at 0 heat and a sentence "Both kilns are cool. Tio Zé opens Saturday at 17:00."
6. Live sentence is rewritten via text node swap with tense: "Mãe is firing: 1,043 °C, climbing, peak in 3 h 10." / "Mãe has peaked and is cooling: 412 °C." / "Mãe opens in 5 h." Add `aria-live="polite"` only on the sentence and update only when its text changes (not every tick).
7. Fallbacks: no JS → server-rendered static sentence "Mãe fires Tuesdays, Tio Zé Saturdays" and word in terracotta. No `background-clip:text` → plain colour. Reduced motion → no transition on `--heat`. Add a "Preview a firing" toggle button (also gives Critic a way to see non-idle states): a scrubber `<input type=range>` 0–100% that overrides `now` for demo, labelled "Preview: drag through a firing". Pre-seed so that on load at least one kiln is firing (if real schedule produces none, auto-use preview mode with a label "Sample firing" — never show a dead page).

## 5. Design tokens
Colours: paper `#F3EBDD` (bg), paper-deep `#E9DDC8`, ink `#241A14` (text), ink-2 `#6B5B4E` (secondary, 5.4:1 on paper), rule `#D3C4AB`, terracotta `#B5532F` (accent/CTA; white text on it 4.9:1), ember `#E0782B`, glow `#F2A33A`, glaze-blue `#3E5C6B` (Tio Zé tag), celadon `#8FA58A` (open/available), night `#1E1511` (footer bg), cream-on-night `#F3EBDD`.
Type: **Fraunces** (variable, opsz/SOFT/WONK axes; Google Fonts) for display, weights 300–700; **Instrument Sans** (Google Fonts) 400/500/600 for UI and body; **JetBrains Mono** NOT used; use `font-variant-numeric: tabular-nums` on Instrument Sans for temperatures. Load with `display=swap`, preconnect.
Sizes: hero word `clamp(7rem, 31vw, 30rem)` weight 300, tracking -0.04em; h2 `clamp(2.75rem, 7vw, 6.5rem)` weight 400 tracking -0.025em; date numeral `clamp(3.5rem, 8vw, 6rem)`; h3 `clamp(1.5rem, 2.4vw, 2.25rem)` italic 400; body `clamp(1rem, .95rem + .25vw, 1.1875rem)` / 1.55; caps label `0.75rem` 600 tracking .14em uppercase.
Spacing: 4, 8, 12, 16, 24, 40, 64, 104, 168. Page margin `clamp(16px,4vw,56px)`. Max width 1440 content.
Radii: 0 for rows and buttons rectangular, 999px for status chips and seat dots; pot silhouettes organic. Borders: 1px rule lines; 2px ink under section titles.
Easing: `--ease-out: cubic-bezier(.22,1,.36,1)`; hover 160ms; accordion 360ms; heat fill 1200ms ease-out; reveal 700ms. Grain: SVG feTurbulence noise overlay at 5% opacity on paper (static, pointer-events none).

## 6. Copy deck
Wordmark: Barro & Fogo. Nav: Sessions, Kilns, Studio, Visit, Book. Menu / Close.
Eyebrow: "Marvila, Lisboa · Ceramics studio · Four benches, two kilns".
Hero word: Fogo. Sub: "A studio the size of a tram, with two kilns that decide our calendar. Book a seat, throw something, and come back when the kiln opens."
Live label: "Right now in the kilns". Rows: "Mãe — electric, 120 L, cone 6" / "Tio Zé — gas, 60 L, cone 10". Status chips: Firing, Cooling, Loading, Open.
CTA: "See sessions" (primary), "How the kilns work" (text link).
Sessions title: "This week at the bench". Intro: "Eight seats a night. Clay, aprons and tea included. Pieces are fired in the next free kiln and ready in about two weeks." Row examples: "Thu 11 · Wheel night · Beginners · 19:00–22:00 · €48 · 3 seats left · Unloads from Mãe"; "Sat 13 · Open bench · All levels · 10:00–14:00 · €16/h · 5 seats left"; "Sun 14 · Open the kiln: Tio Zé · Come and see the pots · 17:00 · Free". Buttons: "Book", "Join waitlist", "Hold seats for 30 min", confirmation: "Held. Reference BF-1214-0719. We'll message you to confirm within a day."
Ways in: title "Four ways in". "Wheel night. Three hours, one lump of clay, an honest chance of a wobbly bowl." "Six weeks. Same bench, same people, Tuesdays at 19:00. You leave with six pieces and opinions about glaze." "Open bench. For people who've done it before. €16 an hour, wheel or hand-building." "Share a firing. Bring finished greenware; we put it on a shelf in the next load. €22 a shelf."
Kilns title: "Two kilns, two moods". Mãe: "Electric, patient, forgiving. Bisque on Mondays, glaze firing Tuesday night. She takes 24 hours to cool and we don't peek." Tio Zé: "Gas, loud, moody. Reduction firing once a fortnight, Saturday dawn. Iron turns green, copper goes red, some things go wrong." Stages: Candle, Climb, Soak, Cool.
Studio: quote "We started with one wheel and a borrowed kiln. We kept the borrowing." Visit: "Rua do Açúcar 48, Marvila, 1950-005 Lisboa. Tram 28 won't take you here. Bus 759 will." Hours: Tue–Fri 16–22, Sat 10–18, Sun open-the-kiln days only. Footer: "Obrigada." / "How we fire: the kiln display is a model of our real programmes, checked against the controller by whoever opens up. Times are Lisbon time." © "Barro & Fogo, Lisboa. Clay is slow."

## 7. Page structure
1440 / 390:
1. Nav 56 / 56 (wordmark + Book + Menu).
2. Hero 900 (100svh) / ~780: eyebrow, word, sentence, kiln strip docked at bottom. At 390: word 31vw is too small, use `clamp(7rem, 38vw...)` capped to avoid overflow, stack sentence and strip under it; strip rows 2-line (name+chip / sparkline).
3. Sessions ~1100 / ~1500 (list, accordion booking inline).
4. Ways in ~760 / ~900 (type rows, pot silhouette appears beside the row at desktop; on mobile always shown small).
5. Kilns ~800 / ~1200 (two columns → stacked).
6. Studio and visit ~700 / ~900.
7. Footer ~640 / ~900.
Mobile hard rules: `html,body{overflow-x:clip}`, all grids `minmax(0,1fr)`, test no element wider than 390 (`document.documentElement.scrollWidth<=innerWidth`), long copy in chips uses short labels at ≤600px.

## 8. Watch list
- Generic "pottery template" look (beige, Playfair, round photo blobs): avoid with oversized heat word, ruled rows, tabular times, no images.
- Live element feeling fake or dead: always at least one kiln in a state; sample mode label; temperature changes visibly via 15 s tick and preview scrubber.
- Nav overflow at 390 and 860–970: no pill in nav; verify at 390, 600, 860, 920, 1000.
- Hero fold: strip must be visible at 1440×900 and 390×844 with the first row.
- Attribute mismatches: single `data-kiln` name, startup assertion, CSS `[data-kiln="mae"]` colours tested by switching selection.
- Heat word legibility: gradient low end ink on paper keeps ≥ 4.5:1; the lit part terracotta/ember large text ≥ 3:1.
- Cards inside cards: sessions are ruled rows, accordion is a plain panel without border box.
- Terracotta overuse: accent only for CTA, status and heat; everything else ink on paper.
- No stock images: pots are SVG paths; grain is feTurbulence.
- Booking form is client-only: say so honestly in the confirmation copy ("We'll message you to confirm").
