import { spawn } from "node:child_process";
import { exiftoolPath } from "exiftool-vendored";
import ffprobeStatic from "ffprobe-static";

const tools = [
  {
    name: "ExifTool",
    command: await exiftoolPath(),
    args: ["-ver"],
    requiredFor: "HEIC, HEIF, PNG metadata, broad image/video metadata",
  },
  {
    name: "ffprobe",
    command: ffprobeStatic.path,
    args: ["-version"],
    requiredFor: "MP4/MOV stream and container metadata",
  },
];

function checkTool(tool) {
  return new Promise((resolve) => {
    let stdout = "";
    let child;

    try {
      child = spawn(tool.command, tool.args, { stdio: ["ignore", "pipe", "pipe"] });
    } catch {
      resolve({
        ...tool,
        available: false,
        version: null,
      });
      return;
    }

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
    });

    child.on("error", () => {
      resolve({
        ...tool,
        available: false,
        version: null,
      });
    });

    child.on("close", (code) => {
      resolve({
        ...tool,
        available: code === 0,
        version: code === 0 ? stdout.trim().split("\n")[0] : null,
      });
    });
  });
}

const results = await Promise.all(tools.map(checkTool));
let missing = 0;

for (const result of results) {
  const status = result.available ? "available" : "missing";
  const version = result.version ? ` (${result.version})` : "";
  console.log(`${result.name}: ${status}${version}`);
  console.log(`  Required for: ${result.requiredFor}`);

  if (!result.available) {
    missing += 1;
  }
}

if (missing) {
  console.log("");
  console.log("Install missing tools before testing HEIC, MP4, or MOV extraction.");
  process.exitCode = 1;
}
