# AmHere Prototype Plan

This prototype implements Development Plan 3 as a static clickable web experience. It is intentionally built without package dependencies so the first product flow can be reviewed immediately.

## Prototype Scope

Included states:

- Upload screen
- Processing screen
- GPS found result
- No GPS found result
- Unsupported file error

Included interactions:

- Drag-and-drop upload target
- File picker button
- Mock processing transition
- Demo state buttons
- Copy coordinates button
- Clear result button
- Basic unsupported file handling

## What Is Mocked

- Metadata extraction
- Map provider integration
- Backend upload and cleanup
- Reverse geocoding
- Exact file parsing

## What This Validates

- Product language
- Upload flow
- Result hierarchy
- GPS vs no-GPS states
- Metadata table layout
- Map/no-map behavior
- Mobile responsive structure

## Next Development Step

After reviewing this prototype, the next step is to wire real image metadata extraction in the browser for JPEG files using a client-side EXIF parser. The backend extractor should come after that for videos, HEIC, and more complex files.
