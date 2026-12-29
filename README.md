# AI Made Apps

A showcase of small web apps built with AI (Claude, ChatGPT, ...), many on public data. It shows how quickly something remarkable can be built. Each app has a `scope` (`netherlands` or `global`) and a category, which the site offers as filters.

Every app is one JSON file in [`apps/`](apps). A zero-dependency script turns them into a static site (`dist/`) plus a combined `dist/apps.json`.

## What belongs here

Apps that someone built with AI in hours or days and hosted publicly: a website, game, visualization or data app that **works straight in the browser**. No GitHub clone, no install, no sign-up wall. Portfolios, tutorials and tool directories are out.

## Add an app

1. Copy any file in `apps/` to `apps/<slug>.json` and fill it in (see [`schema/app.schema.json`](schema/app.schema.json)).
2. `node scripts/screenshot.mjs <slug>` to capture a screenshot (needs `npm i && npx playwright install chromium`).
3. `node scripts/build.mjs` to validate and build; open `dist/index.html`.
4. Open a PR, or just open an issue using the "Suggest an app" template.

## Deploy

Cloudflare, connected to this repo from the dashboard (Workers & Pages → Create → Connect to Git). Build command `node scripts/build.mjs`, deploy command `npx wrangler deploy`, root path `/`. `wrangler.jsonc` points Cloudflare at `dist/`. Every push to `main` redeploys.

## Notes

- `built_with_ai.verified: false` means the AI claim comes from the maker's public posts and has not been confirmed.
- Screenshots are small captures of the live apps, shown for discovery with a link to the maker. Makers can ask for removal via an issue.

## What the build produces

`node scripts/build.mjs` validates every entry and writes `dist/`:
- `index.html`: filterable, sortable grid. Filters, sort and search live in the URL (`/?scope=netherlands&cat=data&tag=3d&sort=az&lang=nl`), so any view can be linked.
- `apps/<slug>/`: one page per app with its own title, description and share image (Open Graph, Twitter card, JSON-LD).
- `apps.json` (all data), `feed.xml` (Atom feed of new apps), `sitemap.xml`, `robots.txt`.
- The UI follows the browser language (Dutch or English) and has an NL/EN switch. Each entry stores both languages (`tagline.nl`, `description.nl`).

`node scripts/og-image.mjs` regenerates the 1200x630 share image (`assets/og.jpg`) from the screenshots.
