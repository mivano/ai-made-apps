# Vibe Apps NL

A catalog of small, free web apps built with AI (Claude, ChatGPT, ...) on public data, mostly Dutch: live public transport in 3D, skating Amsterdam's canals, cycling through your own street.

Every app is one JSON file in [`apps/`](apps). A zero-dependency script turns them into a static site (`dist/`) plus a combined `dist/apps.json`.

## Add an app

1. Copy any file in `apps/` to `apps/<slug>.json` and fill it in (see [`schema/app.schema.json`](schema/app.schema.json)).
2. `node scripts/screenshot.mjs <slug>` to capture a screenshot (needs `npm i && npx playwright install chromium`).
3. `node scripts/build.mjs` to validate and build; open `dist/index.html`.
4. Open a PR, or just open an issue using the "Suggest an app" template.

## Deploy (Cloudflare Pages)

Connect the repo in Cloudflare Pages: build command `node scripts/build.mjs`, output directory `dist`, no framework. Or deploy by hand: `node scripts/build.mjs && npx wrangler pages deploy dist --project-name vibe-apps-nl`.

## Notes

- `built_with_ai.verified: false` means the AI claim comes from the maker's public posts and has not been confirmed.
- Screenshots are small captures of the live apps, shown for discovery with a link to the maker. Makers can ask for removal via an issue.
