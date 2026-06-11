# AmHere Research and Requirements

## Product Goal

AmHere helps a user inspect an uploaded photo or video to find embedded location metadata, show the approximate location on a map, and display other useful file details in a privacy-conscious way.

The app should be honest about a key limitation: many files do not contain GPS metadata, especially screenshots, social media downloads, compressed files, and media shared through messaging apps.

## MVP Outcome

The first web app version should allow a user to:

- Upload one photo or video.
- See whether GPS metadata exists.
- View latitude and longitude when available.
- See the approximate location on a map.
- View important metadata such as capture date, device model, file type, file size, dimensions, and video duration when available.
- See a clear empty state when no GPS metadata is found.
- Delete the uploaded file and extracted result from the current session.

## Primary Users

- People who want to check whether their own photos or videos expose location data.
- Journalists, investigators, creators, or researchers reviewing their own media files.
- Privacy-conscious users who want to understand or remove sensitive metadata before sharing files.

## Important Safety Boundary

The product should be framed as a privacy and self-inspection tool, not as a way to track other people. Location metadata can reveal sensitive places such as homes, schools, workplaces, and travel patterns.

The app should avoid language that encourages identifying, tracking, or targeting another person.

## Supported File Types

### MVP Support

- JPEG / JPG
- HEIC / HEIF
- PNG, with the expectation that GPS metadata is usually absent
- MP4
- MOV

### Later Support

- WebP
- TIFF
- RAW camera formats
- AVI / MKV
- Batch uploads

## Metadata To Extract

### Location Metadata

- Latitude
- Longitude
- Altitude
- GPS timestamp
- GPS direction or bearing, if available
- GPS speed, if available
- Coordinate reference fields, if available

### General Media Metadata

- Original capture date/time
- File creation/modification date
- Camera/device make
- Camera/device model
- Software/app used to create or edit the file
- Image width and height
- Video width and height
- Video duration
- File type
- MIME type
- File size

## Metadata Confidence Levels

The app should label results with confidence:

- `Exact GPS found`: File contains embedded latitude and longitude.
- `Partial metadata`: File has useful non-GPS metadata, such as date or device, but no coordinates.
- `No useful metadata`: File contains little or no extractable metadata.
- `Metadata may have been stripped`: File type or source suggests metadata may have been removed.

## Core User Flow

1. User opens the web app.
2. User uploads or drags in a photo/video.
3. App validates file type and size.
4. App extracts metadata.
5. App shows result:
   - If GPS exists: map + coordinates + metadata.
   - If GPS does not exist: explanation + available metadata.
6. User can clear/delete the result.

## MVP Screens

### Upload Screen

- Drag-and-drop upload area.
- File picker button.
- Supported file type note.
- Privacy note explaining temporary processing.

### Result Screen

- Media preview.
- Map panel when GPS exists.
- Metadata summary.
- Detailed metadata table.
- Delete/clear button.

### No GPS State

- Clear message that no GPS coordinates were found.
- Explain likely reasons:
  - Screenshot.
  - Social media or messaging app stripped metadata.
  - Location services were off when captured.
  - Camera/device did not save GPS data.

## Privacy Requirements

- Do not store uploaded files permanently by default.
- Delete server-side temporary files automatically after processing.
- Do not expose uploaded files through public URLs.
- Do not keep extracted coordinates unless the user explicitly creates an account or saves a report.
- Avoid unnecessary analytics on uploaded files or location results.
- Show users when processing is local, server-side, or hybrid.
- Log only operational data needed for reliability and abuse prevention.

## Security Requirements

- Limit maximum upload size.
- Validate MIME type and file extension.
- Reject unsupported formats.
- Use isolated temporary storage.
- Strip file names from logs where possible.
- Rate-limit upload endpoints.
- Set request timeouts for metadata extraction.
- Keep ExifTool and ffmpeg/ffprobe updated.

## Initial Technical Direction

Use a hybrid extraction approach:

- Try browser-side extraction for common image metadata.
- Use a backend extraction service for videos, HEIC, large files, and unsupported browser cases.

Recommended stack:

- Web frontend: Next.js, TypeScript, Tailwind CSS.
- Map: Mapbox GL JS or Leaflet with OpenStreetMap.
- Client image metadata: exifr.
- Backend: FastAPI or Node.js API.
- Server metadata tools: ExifTool and ffprobe.
- Temporary storage: local temp directory in development, object storage with expiration in production.

## MVP Acceptance Criteria

- A JPEG with GPS metadata displays coordinates and a map marker.
- A JPEG without GPS metadata shows a helpful no-location state.
- A MOV or MP4 returns video metadata when available.
- Unsupported files are rejected with a clear error.
- Large files are rejected before processing.
- Temporary files are deleted after metadata extraction.
- The UI does not claim a location when no GPS coordinates exist.

## Open Questions

- Should the first version be local-only in the browser, hybrid, or server-first?
- What should the upload size limit be for the MVP?
- Should coordinates be shown exactly, rounded, or both?
- Should the map show an approximate radius instead of a precise pin?
- Should users be able to export a report?
- Should the app include a metadata removal/redaction feature in the MVP or later?

## Recommended Next Step

Build a small proof of concept that extracts metadata from sample files and returns normalized JSON. This should happen before polishing the UI, because real media files vary widely and will shape the app behavior.
