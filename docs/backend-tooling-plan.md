# AmHere Backend Tooling Plan

Plan 5 makes backend extraction observable and ready for real media testing.

## Goal

Confirm whether the machine running AmHere has the metadata tools needed for server-side extraction.

The backend extractor depends on:

- ExifTool for broad metadata extraction across images, HEIC/HEIF, MOV, MP4, and many camera formats.
- ffprobe for video stream/container metadata, especially MP4 and MOV duration, dimensions, and creation tags.

## Current Environment

This machine did not have system installs for:

- `exiftool`
- `ffprobe`
- `brew`

The app now uses vendored npm binaries first, so backend extraction can work even without system installs.

## Added In This Plan

- `package.json` scripts for starting and checking the app.
- `scripts/check-tools.mjs` to verify ExifTool and ffprobe availability.
- `.gitignore` entries for local system/temp files.
- Backend tool health endpoint: `GET /api/tools`.
- Frontend tool status display in the upload screen.
- Vendored npm packages for ExifTool and ffprobe, so local development does not require Homebrew.

## Local Commands

Start the app:

```bash
npm start
```

Check JavaScript syntax and tool script syntax:

```bash
npm run check
```

Check native extraction tools:

```bash
npm run tools:check
```

## Install Options

On macOS with Homebrew:

```bash
brew install exiftool ffmpeg
```

On Ubuntu/Debian:

```bash
sudo apt-get update
sudo apt-get install libimage-exiftool-perl ffmpeg
```

On production hosting, choose a runtime that allows native binaries or use a container image that includes ExifTool and ffmpeg.

## Acceptance Criteria

- The app exposes tool availability at `/api/tools`.
- The upload screen shows whether ExifTool and ffprobe are available.
- Missing tools do not break the app.
- The backend still deletes temporary files after each extraction attempt.
- Once tools are installed, HEIC/MP4/MOV uploads can return real metadata instead of the fallback state.
