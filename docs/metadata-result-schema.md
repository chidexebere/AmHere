# Metadata Result Schema

This document defines the first normalized response shape for uploaded media metadata. The extractor can return more raw data internally, but the UI should consume a stable, privacy-aware object like this.

## Result Shape

```json
{
  "file": {
    "originalName": "IMG_1234.JPG",
    "mimeType": "image/jpeg",
    "extension": "jpg",
    "sizeBytes": 2480000,
    "mediaType": "image"
  },
  "status": "gps_found",
  "confidence": "exact_gps_found",
  "location": {
    "latitude": 6.5244,
    "longitude": 3.3792,
    "altitudeMeters": 41.2,
    "capturedAt": "2026-05-22T10:15:00Z",
    "source": "embedded_gps"
  },
  "media": {
    "width": 4032,
    "height": 3024,
    "durationSeconds": null,
    "capturedAt": "2026-05-22T10:15:00Z",
    "createdAt": null,
    "modifiedAt": null
  },
  "device": {
    "make": "Apple",
    "model": "iPhone 15 Pro",
    "software": "iOS 18"
  },
  "warnings": [],
  "rawAvailable": false
}
```

## Status Values

- `gps_found`: Latitude and longitude were found.
- `no_gps_found`: Metadata exists, but no coordinates were found.
- `no_metadata_found`: No useful metadata was found.
- `unsupported_file`: File type is not supported.
- `processing_failed`: The app could not process the file.

## Confidence Values

- `exact_gps_found`: Embedded GPS coordinates exist.
- `partial_metadata`: Useful metadata exists, but no coordinates.
- `metadata_stripped`: The file appears to have had metadata removed.
- `unknown`: The app cannot confidently describe the metadata state.

## Location Rules

- The UI should only render a map marker when `status` is `gps_found` and both `latitude` and `longitude` are present.
- If coordinates are rounded for display, the app should keep that behavior explicit in the UI.
- Reverse geocoding should be treated as an estimate and should never replace the original coordinates.

## Warning Examples

```json
[
  "This file does not contain GPS coordinates.",
  "Metadata may have been removed by a messaging or social media app.",
  "The file contains a capture date but no device information."
]
```

## Data We Should Avoid Returning By Default

- Full raw EXIF dumps in the normal UI response.
- Embedded thumbnails unless needed for preview.
- Serial numbers or unique device identifiers.
- Exact file system paths from server processing.
- Internal temporary storage paths.

Raw metadata can be useful for debugging, but it should be hidden behind an explicit developer mode or omitted from production responses.
