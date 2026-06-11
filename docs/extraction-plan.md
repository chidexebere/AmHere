# AmHere Extraction Plan

Development Plan 4 starts the real metadata pipeline with browser-side JPEG EXIF extraction.

## Current Implementation

The prototype now reads JPEG files locally in the browser and attempts to extract:

- GPS latitude
- GPS longitude
- GPS altitude
- GPS date/time
- Capture date/time
- Device make
- Device model
- Software
- Image width
- Image height
- MIME type
- File size

The upload flow no longer returns mock GPS results for real uploaded JPEG files. It parses the selected file and renders the result using the same UI schema as the mock states.

A local Node backend has also been added for planned server-side extraction:

- Static app server
- `POST /api/extract` multipart upload endpoint
- Temporary file writes under `.tmp/uploads`
- Automatic cleanup after processing
- ExifTool integration when available
- ffprobe fallback for videos when available
- Normalized metadata response matching the app schema
- Graceful "tools needed" response when ExifTool/ffprobe are not installed

## Current Limits

- Browser extraction is only wired for JPEG/JPG.
- Backend extraction requires ExifTool and/or ffprobe to be installed locally.
- The map is still a visual placeholder, not a real map provider.
- The extractor reads common EXIF/TIFF/GPS fields, not every vendor-specific metadata field.
- Browser-only extraction cannot reliably inspect every video container or mobile format.

## Why JPEG First

JPEG EXIF is the fastest path to validate the core product behavior:

- Many camera photos store GPS in EXIF.
- The browser can read the file locally without uploading it.
- It lets AmHere prove the GPS/no-GPS result flow before backend work.

## Next Implementation Step

Install and verify the backend tools for formats that need stronger extraction:

- HEIC / HEIF
- MP4
- MOV
- Complex or malformed JPEGs

Recommended backend tools:

- ExifTool for broad metadata extraction.
- ffprobe for video stream and container metadata.
- A temporary upload directory with automatic cleanup.

## Acceptance Criteria For This Phase

- A JPEG with GPS EXIF renders coordinates.
- A JPEG with GPS EXIF enables the copy coordinates button.
- A JPEG without GPS EXIF shows the no-GPS state.
- Unsupported-but-planned formats explain that backend extraction is required.
- Unsupported file extensions are still rejected.
