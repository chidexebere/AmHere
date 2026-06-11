# AmHere Design Plan

## Design Goal

The first version of AmHere should feel like a careful inspection tool: clear, calm, and trustworthy. The user should understand what the app is doing, what was found, what was not found, and why location data may be missing.

The design should avoid dramatic spy-like language or visuals. This is a privacy and self-inspection product.

## Product Personality

- Precise
- Calm
- Practical
- Privacy-aware
- Honest about uncertainty

## Primary Screen Structure

The MVP can start as a single-page web app with three main states:

- Upload state
- Processing state
- Result state

Later, this can expand into separate pages for saved reports, batch processing, account settings, and metadata removal.

## Upload State

### Purpose

Let the user upload a photo or video and understand what the app can and cannot detect.

### Main Elements

- App name: `AmHere`
- Short product line: `Check whether a photo or video contains location metadata.`
- Drag-and-drop upload zone
- File picker button
- Supported types note: `JPG, HEIC, PNG, MP4, MOV`
- Privacy note: `Files are processed temporarily and are not stored by default.`
- Optional link or small disclosure: `Why location data may be missing`

### Layout

Desktop:

- Left side: upload zone and privacy note
- Right side: small preview/info panel explaining possible outcomes

Mobile:

- Upload zone first
- Privacy note below
- Outcome preview below the note

### Upload Zone Behavior

- Accept drag-and-drop.
- Accept click-to-browse.
- Highlight drop zone when a file is dragged over it.
- Show selected file name, type, and size before processing.
- Reject unsupported files immediately.
- Reject oversized files immediately.

## Processing State

### Purpose

Make the upload and extraction process feel controlled.

### Main Elements

- File preview or file icon
- Progress indicator or spinner
- Status copy:
  - `Reading metadata...`
  - `Checking for GPS coordinates...`
  - `Preparing result...`

### Behavior

- Disable duplicate uploads while processing.
- Allow cancel if backend processing takes longer than expected.
- Show a retry option if processing fails.

## Result State

### Purpose

Show the user a clear answer first, then supporting details.

### Result Priority

1. Location result
2. Map
3. Important metadata summary
4. Detailed metadata table
5. Clear/delete controls

### Layout

Desktop:

- Top row: result summary and action buttons
- Main area:
  - Left: map or no-location explanation
  - Right: metadata summary
- Bottom: detailed metadata table

Mobile:

- Result summary
- Map or no-location explanation
- Metadata summary
- Detailed table
- Actions

## Result Summary States

### GPS Found

Primary message:

`Location metadata found`

Supporting details:

- Latitude and longitude
- Capture date/time if available
- Confidence label: `Exact GPS found`

Primary visual:

- Map with marker or approximate circle

Actions:

- Copy coordinates
- Clear result
- Later: export report

### No GPS Found

Primary message:

`No GPS coordinates found`

Supporting details:

- Explain that the file may still contain other metadata.
- Show available date, device, or media information.

Likely reasons:

- Location services were off.
- The file is a screenshot.
- A social or messaging app stripped metadata.
- The device or camera did not save GPS metadata.

Actions:

- Try another file
- Clear result

### Unsupported File

Primary message:

`This file type is not supported yet`

Supporting details:

- Show detected file extension and MIME type if available.
- List supported MVP formats.

Actions:

- Choose another file

### Processing Failed

Primary message:

`We could not read this file`

Supporting details:

- Avoid technical error dumps in the UI.
- Offer a retry when appropriate.

Actions:

- Retry
- Choose another file

## Map Design

### MVP Behavior

- Show a marker when exact coordinates exist.
- Use a restrained map style.
- Center the map on the coordinates.
- Start with a moderate zoom level so the location is useful but not over-exposed.
- Let the user zoom and pan.

### Privacy-Oriented Option

The UI should support an approximate mode:

- Round coordinates for display.
- Show a circle instead of a precise pin.
- Label it clearly as approximate.

This can be included in the MVP if implementation time allows. Otherwise, design the UI so it can be added later without major layout changes.

## Metadata Summary Design

Show the most useful metadata in a compact summary:

- Location status
- Captured date/time
- Device make/model
- Media type
- Dimensions
- Duration for videos
- File size

Use plain labels. Avoid exposing overly technical fields in the main summary.

## Detailed Metadata Table

The detailed table should be collapsible or visually secondary.

Suggested columns:

- Field
- Value
- Source

Examples:

- `Latitude`
- `Longitude`
- `Altitude`
- `Captured at`
- `Device make`
- `Device model`
- `Software`
- `Width`
- `Height`
- `Duration`
- `MIME type`
- `File size`

## Visual Direction

### Style

- Clean utility interface
- Dense enough for repeated use
- No oversized marketing hero
- No decorative background blobs
- No spy, surveillance, or hacking aesthetic

### Color Direction

Use a neutral base with restrained accent colors:

- Background: near-white or very light gray
- Text: dark neutral
- Borders: soft gray
- Success/location found: green accent
- Warning/no GPS: amber accent
- Error: red accent
- Action color: blue or teal

Avoid making the whole app one dominant color.

### Typography

- Use a modern sans-serif.
- Keep headings clear but not huge.
- Use tabular numbers for coordinates if available.
- Prioritize readability of metadata values.

## Components Needed

- File upload drop zone
- File preview
- Processing indicator
- Result status banner
- Map panel
- Metadata summary panel
- Metadata table
- Warning/info callout
- Error callout
- Copy button
- Clear/delete button
- Retry button

## Interaction Details

### Copy Coordinates

- Button appears only when GPS exists.
- Copies `latitude, longitude`.
- Shows short confirmation state: `Copied`.

### Clear Result

- Removes current file preview and metadata from the UI.
- If backend storage is used, calls delete/cleanup endpoint when relevant.

### Retry

- Re-runs extraction for the same selected file when possible.

### Privacy Disclosure

Use short, direct copy:

`Location metadata can reveal sensitive places. Only inspect files you have the right to review.`

## Accessibility Requirements

- Upload control must work with keyboard.
- Buttons must have visible focus states.
- Map should not be the only way to read coordinates.
- Result status should be readable by screen readers.
- Error messages should be text, not color only.
- Metadata table should use semantic table markup.

## Responsive Requirements

- Mobile layout should avoid horizontal scrolling.
- Coordinates must wrap or shrink cleanly.
- Map should keep a stable aspect ratio.
- Metadata values should wrap inside their containers.
- Action buttons should stack on narrow screens.

## Empty States

### No File Selected

`Upload a photo or video to inspect its metadata.`

### No GPS Found

`This file does not contain GPS coordinates. It may still contain other metadata.`

### No Metadata Found

`No useful metadata was found in this file. It may have been stripped before upload.`

## Design Acceptance Criteria

- The user can understand the app purpose within a few seconds.
- The upload state clearly communicates supported file types.
- GPS found and no GPS found states are visually distinct.
- The UI never implies that a location exists when only weak metadata is available.
- The map is only shown when latitude and longitude are present.
- The metadata table remains readable on mobile.
- Privacy and safety language is present without overwhelming the workflow.

## Recommended First Wireframe

```text
+------------------------------------------------------+
| AmHere                                      Privacy   |
+------------------------------------------------------+
|                                                      |
|  Check whether a photo or video contains             |
|  location metadata.                                  |
|                                                      |
|  +-----------------------------+  +----------------+ |
|  |                             |  | Possible       | |
|  |   Drop photo/video here     |  | results        | |
|  |   or choose a file          |  |                | |
|  |                             |  | GPS found      | |
|  +-----------------------------+  | No GPS found   | |
|                                   | Metadata only  | |
|  Files are processed temporarily. +----------------+ |
|                                                      |
+------------------------------------------------------+
```

## Recommended Result Wireframe

```text
+------------------------------------------------------+
| AmHere                                      Clear     |
+------------------------------------------------------+
| Location metadata found           Copy coordinates   |
| 6.5244, 3.3792                                      |
+-------------------------------+----------------------+
|                               | Summary              |
|            Map                | Captured at          |
|                               | Device               |
|                               | File type            |
+-------------------------------+----------------------+
| Detailed metadata                                    |
| Field              Value                 Source      |
+------------------------------------------------------+
```

## Next Step

Create a clickable frontend prototype with static mock metadata states:

- Upload state
- GPS found result
- No GPS found result
- Processing failed result

This should happen before wiring real extraction logic, so the product behavior is clear before backend development begins.
