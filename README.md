# Studio Name: freelance web design site

Business site for a one-person web design studio: a homepage that sells,
a portfolio, and a contact page. Plain HTML, CSS and JavaScript. No framework,
no build step. Deployed on GitHub Pages at
<https://haidilazani.github.io/Portfolio/>.

The previous student portfolio (ASCII theme, about, blog, photography) is
kept on the `archive/student-portfolio` branch.

## Run it locally

```sh
python3 -m http.server 8899
```

Then open <http://localhost:8899/>.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Home: hero, recent work, services, process, pricing, about, FAQ, call to action |
| `portfolio.html` | All projects, with filters (client websites, design studies, web apps) |
| `contact.html` | Project enquiry form, contact details, what happens next |
| `404.html` | Not-found page (uses `/Portfolio/` absolute paths for GitHub Pages) |
| `work.html`, `about.html`, `blog.html`, `photography.html` | Redirects from the old site's URLs |
| `css/site.css` | Every style. Tokens at the top; light and dark follow the visitor's system setting |
| `js/site.js` | Header state, mobile menu, scroll reveal, portfolio filters, contact form |
| `images/work/` | Project screenshots, 800 and 1600 px wide |

## Before going live

1. **Studio name.** Find and replace `Studio Name` in every `.html` file and
   `site.webmanifest`. Update the `S` in `.brand-mark` and `favicon.svg` to
   match.
2. **Prices.** The packages in `index.html` (`#pricing`) and the package
   options in `contact.html` are placeholders. Change both together.
3. **FAQ and process.** Check the timings, the "30 days of free fixes" and the
   payment terms match how you actually work.
4. **Contact form.** Create a free form at formspree.io and replace
   `YOUR_FORM_ID` in `contact.html`. Until then, submitting opens the visitor's
   email app with the enquiry filled in.
5. **Client projects.** `portfolio.html` has two placeholder entries marked in
   a comment. Fill them in or delete them.

## Adding a project

Copy an `<article class="project">` in `portfolio.html`. Set `data-category`
to `client`, `study` or `app` (space-separated for more than one). Add
`project--wide` to make it span the full width with text alongside.

Screenshots: capture at 1440 x 900, save a 1600 px wide copy and an 800 px
copy to `images/work/`, and reference both in `srcset`. On macOS:

```sh
sips --resampleWidth 1600 shot.png -s format jpeg --out images/work/name-1600.jpg
sips --resampleWidth 800  shot.png -s format jpeg --out images/work/name-800.jpg
```

To feature it on the homepage, update the cards in the `.bento` grid in
`index.html`.

## Design rules

- One accent colour (`--accent`, taken from the portrait backdrop), used the
  same way on every page.
- Corners: images and panels 16px, form fields 10px, buttons and chips fully
  rounded.
- One label per action: "Start a project" always goes to the contact page,
  "See the work" always goes to the portfolio.
- Animations only fade and lift content in, and switch off when the visitor
  has reduced motion turned on.
