# Portfolio

The personal portfolio of Aidil Azani, published at <https://haidilazani.github.io/Portfolio/>.

**Kain** (Dec 2026): plain HTML, CSS and JavaScript, no build step. A cream-paper site printed in
halftone: an original batik drawn in code and printed in four inks on the home hero, a moving
gritty halftone cloudscape in the footer, and every project in a mini browser you can scroll.

| Path | What |
| --- | --- |
| `index.html`, `work/`, `about/`, `contact/`, `404.html` | The four pages and the not-found page |
| `about.html`, `work.html`, `portfolio.html`, `blog.html`, `photography.html`, `contact.html` | Redirects from old URLs |
| `css/site.css` | All styles: tokens at the top, then components |
| `js/site.js` | Navigation, reveals, mini viewers, lightbox, filters, contact form, and the wiring for the prints |
| `js/halftone.js` | The WebGL halftone press: up to four grayscale plates, each through its own dot screen and ink |
| `js/batik.js` | The original batik composition, drawn as four separations (indigo, leaf, red, gold) |
| `js/scene.js` | The footer's drifting cloud banks, drawn each frame as two plates |
| `js/projects.js` | Every project, its copy and its viewer screens. **Edit this to add or change work** |
| `assets/shots/` | Anonymised full-page captures shown in the viewers |
| `assets/projects/`, `assets/images/` | Earlier processed screenshots and the portrait |
| `DESIGN.md` | The design record: every version so far and what was learned |

## Live demos

Pages under `demos/` run entirely in the browser; a project gets a "Try it live" button when it has a
`demo` entry in `js/projects.js`. `design-bot/` is the real dashboard with a stand-in for its local
server (`mock.js`) that replays real output, `florist/` is the real app, `studio/` is the real castle
scene, and `relay/`, `attendance/` and `dispatch/` are small rebuilds with made-up data. Client
websites have no demo, so no client code or branding is published.

## Contact form

The form posts to [Web3Forms](https://web3forms.com), which emails each message to the address the
access key was made with. The key is in the `access_key` field in `contact/index.html` (it is meant
to be public). If the field is emptied, the form opens the visitor's mail app instead.

## Run it

Any static server from the repo root, for example `python3 -m http.server 4173`, then open
<http://localhost:4173/>. (The 404 page uses `/Portfolio/` paths, as on GitHub Pages.)

## Adding a project

Add an entry to `js/projects.js`. `view.kind` is `desktop` (a scrolling browser window), `phone`
(a scrolling phone) or `still` (one image that fits). Give several `pages` to get tabs. Client work
stays anonymous: describe the client by sector, use a placeholder domain in `view.url`, and make
sure no name, logo, sign or address shows in the screenshot.

Earlier versions are in git: `archive/student-portfolio`, `main` (`6cf7703`, the Nocturne studio site)
and `backup/arcade-editorial` (the Next.js arcade site with the keris and batik hero; local branch).
