# AmHere Vendored Extraction Plan

This step makes backend extraction portable by using npm-packaged native tools instead of relying on Homebrew or system installs.

## Added Packages

- `exiftool-vendored`
- `ffprobe-static`

## Backend Behavior

The backend now prefers:

- Vendored ExifTool from `exiftool-vendored`
- Vendored ffprobe from `ffprobe-static`

If those cannot be resolved, the code can still fall back to system command names:

- `exiftool`
- `ffprobe`

## Why This Matters

This makes the project easier to run on a new machine and closer to a deployable backend shape. HEIC, MOV, and MP4 metadata extraction can now be tested without asking every developer to install Homebrew packages first.

## Current Validation

Run:

```bash
npm run tools:check
```

Expected result:

- ExifTool available
- ffprobe available

## Next Step

Test real sample files:

- JPEG with GPS metadata
- JPEG without GPS metadata
- HEIC from iPhone
- MOV from iPhone
- MP4 from Android or camera

The goal is to compare actual extracted fields against the normalized metadata schema.
