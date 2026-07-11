# Cosmos

A browser for NASA's Astronomy Picture of the Day — built twice.

- **`vanilla/`** — plain JavaScript. ES modules, no build step, no npm.
  Serve the folder and it runs.
- **`typescript/`** — the same app, migrated to TypeScript (strict mode, Vite).

## Why twice?

Because the migration *is* the lesson. The TypeScript compiler finds real
bugs in the vanilla code — code that runs fine, until the day the API returns
a video instead of an image, or a picture with no copyright field.

Reference app for the Client-Side Web track on [programuoki.lt](https://programuoki.lt).