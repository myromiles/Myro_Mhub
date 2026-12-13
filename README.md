# Filmpalast mHub Addon – modular starter

This is the first implementation scaffold for an mHub Addon Protocol v2 service. Filmpalast is the first adapter. The provider registry is deliberately modular so future adapters (for example Serienstream and AniWorld) can be added independently.

## Important status

- Protocol routes implemented: `/mhub-addon.json`, `/catalog/{type}/{catalogId}.json`, `/item/{type}/{id}.json`, `/source/{type}/{id}.json`.
- Filmpalast selectors are ported from the uploaded `FilmPalastProvider.kt`.
- Hoster links are returned as `kind: "website"`; this starter does **not** resolve hosters or claim that a link is directly playable.
- TMDB enrichment, episode sub-catalog routing, robust pagination/cursors, hoster playback resolvers and VYPN device testing remain to be implemented.
- Third-party site markup, availability and access restrictions can change. Live scraping has not been verified from this build environment.

## Run locally

Requires Node.js 20+.

```sh
npm install
cp .env.example .env
npm test
npm start
```

Then check `http://localhost:8787/health` and add `http://YOUR-HOST:8787/mhub-addon.json` only if your mHub client can reach that host. For TV testing, the server must be reachable over your LAN or deployed over HTTPS; localhost on the TV is not the PC.

## Adding another source

1. Implement `SourceProvider` in `src/providers/<source>.js`.
2. Register it in `src/config.js` and `src/server.js`.
3. Add source-specific catalogs and ID routing without changing the mHub-facing item format.

## Source basis

The adapter follows the uploaded Streamflix Reborn source structure and selectors in `FilmPalastProvider.kt`, and the mHub Protocol v2 resource shapes. It does not copy Android/Kotlin classes into the browser runtime.
