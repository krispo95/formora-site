# formora-site

The landing page for [Formora](https://apps.apple.com/app/id6781046163) — the page
the Instagram bio points at, in English, Russian and Spanish — and, under
`/tools/` and `/guides/`, free browser tools and guides in English. A static
site built with Astro and served by GitHub Pages:
**https://krispo95.github.io/formora-site/**

Why a repository of its own rather than a folder in `krispo95.github.io`: the bio
link page is about Kristina and lists two apps; this one has a single job, a single
button, and its own analytics. `medistory-site` and `formora-legal` are already
split the same way, so the shape is familiar — and the personal page can be rebuilt
or retired without touching the app's landing.

## Files

| Path | What it is |
| --- | --- |
| `public/` | The landing page exactly as before: `index.html`, `styles.css`, `app.js`, `assets/`. Copied to the site root untouched. English is the source language and lives in the markup, so it reads correctly with JavaScript off. |
| `src/` | The free tools, guides and hubs, built with Astro into static HTML. See `docs/WEB_TOOLS.md`. |
| `tests/` | Unit tests (Vitest), end-to-end tests (Playwright), synthetic fixtures. |
| `scripts/build-assets.sh` | Rebuilds `public/assets/screen-*.webp` from the App Store screenshot cuts. |
| `scripts/serve-dist.mjs` | Serves `dist/` the way GitHub Pages does, for tests. |
| `deploy.sh` | Verify, commit and push `main`; GitHub Actions publishes. |
| `SHOTS.md` | What still needs photographing, and where each file goes. |

## Running it

Node 24 (`nvm use`), then:

```bash
npm ci
npm run dev        # http://localhost:4321/formora-site/
npm run verify     # lint, types, unit tests, build, end-to-end
```

The end-to-end tests need the browsers once: `npx playwright install chromium webkit`.

## Deploy

**Read "Switching Pages to the build" in `docs/WEB_TOOLS.md` first** — Pages
still serves the repository root, which no longer holds the page.

```bash
./deploy.sh "What changed"
```

Checks everything, pushes `main`, and the Deploy workflow builds `dist/` and
publishes it to GitHub Pages.

## Language

English, Russian and Spanish. The English strings also live in the markup, so
the page reads correctly with JavaScript off; `app.js` swaps in the other two
from `STRINGS`:

```js
const STRINGS = {
  en: { … },
  ru: { … },
  es: { … },
};
```

All three dictionaries carry the same keys — the `data-i18n` attributes in
`index.html`, plus `data-i18n-alt` for the screenshots' alt text (it gets read
aloud, so it is translated like anything else) and `doc.description` for the
meta description. Adding a fourth language is one more dictionary and nothing
else: `buildLangSwitch()` draws a button per language it finds, and the
screenshots follow through `data-shot` — `assets/screen-cycle.ru.webp` is
picked up on its own.

The legal links differ per language too (`url.privacy`, `url.terms`): the pages
live in `formora-legal` as `privacy.html` / `privacy.ru.html` / `privacy.es.html`.

`?lang=ru` in the address bar wins over everything — it is the author of the
link deciding which language a visitor lands in, which is how the two Instagram
accounts can point at the same page. After that comes the saved choice, then
the browser's language, then English. Clicking the switch rewrites the
parameter with `history.replaceState`, so a copied URL carries what is on
screen, and the other parameters are left alone.

## The App Store link

Every button on the page is the same link, built in `storeUrl()`:

```
https://apps.apple.com/app/id6781046163?pt=129030541&ct=…&mt=8
```

`pt` is the provider token of the App Store Connect account; `ct` is a campaign
token, built from where the visit came from — `site_ig_bio_en` for the Instagram
bio, `site_direct_en` for someone who typed the address. That is what separates this
page from the bio link page in App Analytics. Apple cuts `ct` at 40 characters, so
the token is sanitised and sliced.

The `utm_*` parameters and the click ids (`fbclid`, `igshid`, `gclid`, …) that
Instagram and the ad platforms add are carried through to the store link; anything
else in the query string is ignored rather than trusted, and values are capped at
120 characters so a mangled link cannot build a silly URL.

There is **no analytics script on the page** — no PostHog, no Google, no cookie
banner, because there is nothing to consent to. Everything we need is visible in App
Analytics through `ct`. If that stops being enough, PostHog is a decision to make on
purpose, not a tag to paste in.

## Motion

Three things move, all of them on `transform` and `opacity` only:

- sections arrive on scroll (`IntersectionObserver`, siblings staggered 70 ms apart);
- the phones lean a little as they pass, from one `requestAnimationFrame` loop shared
  by the whole page — the scroll listener is passive and only raises a flag;
- the waist measurement settles from 81.4 to 74.0 when the tape block comes into view.

The aurora behind everything is the app's own backdrop redrawn in CSS: wide radial
gradients with a transparent falloff rather than blurred boxes, because a large blur
filter is the one thing on this page that could cost a frame.

`prefers-reduced-motion: reduce` stops all of it: the ribbons freeze, the sections
are simply visible, the phones sit straight, and the measurement shows its final
value.
