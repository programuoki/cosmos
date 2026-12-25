# Cosmos

A browser for NASA's Astronomy Picture of the Day — built twice.

- **`vanilla/`** — plain JavaScript. ES modules, no build step, no npm.
  The app as it is at the end of lesson 21.
- **`typescript/`** — the same app, moved to TypeScript (strict mode, Vite).
  The app as it is at the end of lesson 26.

The pictures come from NASA's public address
`https://science.nasa.gov/wp-json/wp/v2/apod-basic`. It needs **no API key**.

## Run it

`vanilla/` only needs a web server. For example:

```bash
cd vanilla
python -m http.server 8000     # http://localhost:8000
```

Or open the folder in VS Code and use the "Live Server" extension.

`typescript/` needs Node.js, see [its README](typescript/README.md).

## Why twice?

Because the migration *is* the lesson. The TypeScript compiler finds real
bugs in the vanilla code — code that runs fine, until the day the API returns
a video instead of an image, or a picture with no copyright field.

Reference app for the Client-Side Web course on [programuoki.lt](https://programuoki.lt).
