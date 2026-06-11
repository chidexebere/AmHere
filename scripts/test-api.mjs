import { readFile } from "node:fs/promises";
import { basename } from "node:path";

const baseUrl = process.env.AMHERE_BASE_URL || "http://127.0.0.1:5174";
const gpsSamplePath = "public/samples/gps-test-lagos.jpg";

async function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function checkTools() {
  const response = await fetch(`${baseUrl}/api/tools`);
  await assert(response.ok, `/api/tools returned ${response.status}`);

  const payload = await response.json();
  const exiftool = payload.tools?.find((tool) => tool.name === "ExifTool");

  await assert(exiftool?.available, "ExifTool should be available for image extraction.");
  console.log("tools: ok");
}

async function checkGpsExtraction() {
  const bytes = await readFile(gpsSamplePath);
  const formData = new FormData();
  const file = new File([bytes], basename(gpsSamplePath), { type: "image/jpeg" });
  formData.append("file", file);

  const response = await fetch(`${baseUrl}/api/extract`, {
    method: "POST",
    body: formData,
  });

  await assert(response.ok, `/api/extract returned ${response.status}`);

  const payload = await response.json();
  await assert(payload.status === "gps_found", `Expected gps_found, got ${payload.status}`);
  await assert(payload.location?.latitude === 6.5244, `Expected latitude 6.5244, got ${payload.location?.latitude}`);
  await assert(payload.location?.longitude === 3.3792, `Expected longitude 3.3792, got ${payload.location?.longitude}`);
  await assert(payload.media?.width === 1200, `Expected width 1200, got ${payload.media?.width}`);
  await assert(payload.media?.height === 800, `Expected height 800, got ${payload.media?.height}`);

  console.log("gps extraction: ok");
}

try {
  await checkTools();
  await checkGpsExtraction();
  console.log("api tests: ok");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
