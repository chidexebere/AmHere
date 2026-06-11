# AmHere Frontend Migration Plan

Plan 6 migrates the static prototype into the intended production web stack.

## Chosen Frontend Stack

- Framework: Next.js with TypeScript
- Styling: Tailwind CSS
- UI components: shadcn/ui-style local components
- Map: Leaflet with OpenStreetMap tiles
- API: Next.js route handlers

## What Changed

- The app now runs as a Next.js app from `app/page.tsx`.
- The main UI lives in `components/amhere-app.tsx`.
- The real map preview uses Leaflet in `components/location-map.tsx`.
- UI primitives live under `components/ui`.
- Browser-side JPEG EXIF parsing moved to `lib/browser-exif.ts`.
- Shared types live in `lib/types.ts`.
- Backend extraction moved into Next API routes:
  - `GET /api/tools`
  - `POST /api/extract`

## Why The Static Prototype Still Exists

The old `index.html`, `src/app.js`, `src/styles.css`, and `server.mjs` files remain as prototype reference material for now. They can be removed once the Next version has been reviewed and accepted.

## Run Commands

```bash
npm start
```

Runs the Next.js development server at:

```text
http://127.0.0.1:5174
```

```bash
npm run check
```

Runs TypeScript validation and syntax checks.

```bash
npm run build
```

Creates a production build.

## Current Limits

- ExifTool and ffprobe are still missing in the local environment.
- HEIC, MP4, and MOV extraction will show backend-tool-needed states until those tools are installed.
- Browser visual testing was not run because Playwright is not installed locally.

## Next Step

Review the Next.js app in the browser, then decide whether to remove the old static prototype files or keep them until the backend extractor tools are installed.
