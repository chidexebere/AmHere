# AmHere

AmHere is a web app for inspecting uploaded photos and videos for embedded location metadata. It shows GPS coordinates on a Leaflet map when they exist and explains clearly when GPS metadata is missing.

## Stack

- Next.js with TypeScript
- Tailwind CSS
- shadcn/ui-style local components
- Leaflet with OpenStreetMap tiles
- ExifTool via `exiftool-vendored`
- ffprobe via `ffprobe-static`, currently unavailable on this local ARM machine because the packaged binary is x86_64

## Run Locally

Install dependencies:

```bash
npm install
```

Start the app:

```bash
npm start
```

Open:

```text
http://127.0.0.1:5174
```

## Test Image

A GPS-enabled test image is available at:

```text
http://127.0.0.1:5174/samples/gps-test-lagos.jpg
```

Local path:

```text
public/samples/gps-test-lagos.jpg
```

Embedded coordinates:

- Latitude: `6.5244`
- Longitude: `3.3792`

## Commands

Typecheck and syntax check:

```bash
npm run check
```

Check extractor tool availability:

```bash
npm run tools:check
```

Run API smoke tests while the app is running:

```bash
npm run test:api
```

Production build:

```bash
npm run build
```

## Current Behavior

- JPEG/JPG files are first read locally in the browser for EXIF GPS data.
- HEIC, PNG, MP4, and MOV files use the backend extraction route.
- The backend uses ExifTool where available.
- Uploaded files are written to temporary local storage and deleted after extraction.
- The UI only shows a map when latitude and longitude are present.

## Known Limitations

- `ffprobe-static` currently provides an x86_64 binary in the ARM path on this machine, so ffprobe is reported as unavailable.
- ExifTool still extracts useful metadata from many video files, but ffprobe-specific video stream extraction is not reliable here yet.
- The app does not yet have authentication, saved reports, rate limiting, or production upload storage.
- Reverse geocoding is not implemented.
