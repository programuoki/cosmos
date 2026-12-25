# Cosmos — TypeScript

The same NASA APOD app, in TypeScript: the app as it is at the end of
lesson 26.

## Why the tooling appeared

The vanilla version had **no build step**: `<script type="module">` and a
web server, nothing else.

TypeScript changes that. Browsers cannot run `.ts` files — types have to be
stripped out first. That requires a compiler, which requires Node and npm.

So the tooling isn't ceremony. It's the price of the types, and you only pay
it once you've decided the types are worth it.

## Setup

You need Node.js 20 or newer.

```bash
npm install
cp .env.example .env     # NASA's address is already in it
npm run dev              # http://localhost:5173
```

NASA's address needs **no API key**.

## What is TypeScript and what isn't

The files that use the state or the API are `.ts`. The small helpers around
them (`router`, `theme`, `toast`, `validation` …) are still `.js`: they work
side by side because `tsconfig.json` has `"allowJs": true`. Renaming the rest
is a good exercise.

## Scripts

| command             | what it does                                  |
|---------------------|-----------------------------------------------|
| `npm run dev`       | dev server, hot reload                        |
| `npm run typecheck` | `tsc --noEmit` — types only, no output        |
| `npm run build`     | typecheck, then bundle to `dist/`             |
| `npm run preview`   | serve the production build locally            |

## What the types actually caught

These are real bugs in the working vanilla code. They ran fine — until they
didn't.

```ts
const src = pic.hdurl;
// error TS2551: Property 'hdurl' does not exist on type 'Apod'.
//   Property 'hdurl' does not exist on type 'ApodVideo'.
```

APOD returns a **video** on some days. Videos have no `hdurl`. The vanilla
code wrote `pic.hdurl || pic.url` and got away with it — but only because
someone remembered. Nothing enforced it.

```ts
const credit = `© ${pic.copyright.trim()}`;
// error TS18048: 'pic.copyright' is possibly 'undefined'.
```

Most APOD images are public domain and have no `copyright` field. Forget the
guard and you print `© undefined`.

## The four ideas worth stealing

**Discriminated unions.** `Apod = ApodImage | ApodVideo`, keyed on
`media_type`. Check the discriminant and the compiler narrows the type —
so reaching for `hdurl` on a video won't compile.

**Make illegal states unrepresentable.** The vanilla app had `isLoading` and
`error` as separate variables, so `isLoading = true` *and* `error = '...'`
could both be true at once. As a union (`LoadStatus`), that state cannot be
constructed.

**Literal unions over primitives.** `Rating = 0|1|2|3|4|5`, not `number`.
`rating = 47` is now a compile error.

**Exhaustiveness.** `assertNever()` in a switch's `default`. Add a member to
a union and every switch that doesn't handle it becomes a compile error,
pointing straight at the code you forgot to update.

## Strict mode

`tsconfig.json` turns on more than `strict`:

- `noUncheckedIndexedAccess` — `array[0]` is `T | undefined`. You cannot
  pretend an index always exists.
- `exactOptionalPropertyTypes` — `{ hdurl?: string }` does not accept
  `hdurl: undefined`. Absent and "present but undefined" are different.
- `noUnusedLocals` / `noUnusedParameters` — dead code is an error.

Without these, TypeScript is mostly JavaScript with extra syntax.

## Where the address goes

`VITE_API_URL` ends up **in the browser bundle**. Anyone can read it.

That is fine here: NASA's address is public and needs no key. But it's the
lesson — *a secret key must never live in front-end code.* If a key must stay
secret, it belongs on a server that proxies the request.
