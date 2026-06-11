import { spawn } from "node:child_process";
import { exiftoolPath } from "exiftool-vendored";
import ffprobeStatic from "ffprobe-static";

import type { NormalizedMetadata, ToolStatus } from "@/lib/types";

export const maxUploadBytes = 100 * 1024 * 1024;
export const supportedExtensions = new Set([".jpg", ".jpeg", ".heic", ".heif", ".png", ".mp4", ".mov"]);

async function getBackendTools() {
  return [
    {
      name: "ExifTool",
      command: await exiftoolPath(),
      args: ["-ver"],
      requiredFor: ["HEIC", "HEIF", "PNG metadata", "broad image/video metadata"],
    },
    {
      name: "ffprobe",
      command: ffprobeStatic.path,
      args: ["-version"],
      requiredFor: ["MP4", "MOV", "video stream metadata"],
    },
  ];
}

const fallbackBackendTools = [
  {
    name: "ExifTool",
    command: "exiftool",
    args: ["-ver"],
    requiredFor: ["HEIC", "HEIF", "PNG metadata", "broad image/video metadata"],
  },
  {
    name: "ffprobe",
    command: "ffprobe",
    args: ["-version"],
    requiredFor: ["MP4", "MOV", "video stream metadata"],
  },
];

type UploadedFile = {
  filename: string;
  mimeType: string;
  buffer: Buffer;
};

function runCommand(command: string, args: string[]) {
  return new Promise<{ ok: boolean; stdout: string; stderr: string }>((resolveCommand) => {
    let stdout = "";
    let stderr = "";
    let child;

    try {
      child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    } catch (error) {
      resolveCommand({ ok: false, stdout, stderr: error instanceof Error ? error.message : String(error) });
      return;
    }

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });

    child.on("error", (error) => {
      resolveCommand({ ok: false, stdout, stderr: error.message });
    });

    child.on("close", (code) => {
      resolveCommand({ ok: code === 0, stdout, stderr });
    });
  });
}

export async function getToolAvailability(): Promise<ToolStatus> {
  const backendTools = await getBackendTools().catch(() => fallbackBackendTools);
  const tools = await Promise.all(
    backendTools.map(async (tool) => {
      const result = await runCommand(tool.command, tool.args);

      return {
        name: tool.name,
        command: tool.command,
        available: result.ok,
        version: result.ok ? result.stdout.trim().split("\n")[0] : null,
        requiredFor: tool.requiredFor,
      };
    }),
  );

  return {
    tools,
    allAvailable: tools.every((tool) => tool.available),
  };
}

function numberOrNull(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function pickFirst(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    if (source[key] !== undefined && source[key] !== "") {
      return source[key];
    }
  }

  return null;
}

function normalizeExifTool(file: UploadedFile, extension: string, mimeType: string, exif: Record<string, unknown>): NormalizedMetadata {
  const latitude = numberOrNull(pickFirst(exif, ["GPSLatitude", "Composite:GPSLatitude"]));
  const longitude = numberOrNull(pickFirst(exif, ["GPSLongitude", "Composite:GPSLongitude"]));
  const altitude = numberOrNull(pickFirst(exif, ["GPSAltitude", "Composite:GPSAltitude"]));
  const hasGps = Number.isFinite(latitude) && Number.isFinite(longitude);
  const width = pickFirst(exif, ["ImageWidth", "SourceImageWidth", "ExifImageWidth"]);
  const height = pickFirst(exif, ["ImageHeight", "SourceImageHeight", "ExifImageHeight"]);
  const duration = pickFirst(exif, ["Duration", "MediaDuration", "TrackDuration"]);
  const capturedAt = pickFirst(exif, ["DateTimeOriginal", "CreateDate", "MediaCreateDate", "TrackCreateDate"]);
  const make = pickFirst(exif, ["Make", "AndroidMake"]);
  const model = pickFirst(exif, ["Model", "AndroidModel"]);
  const software = pickFirst(exif, ["Software", "HandlerDescription"]);

  return {
    file: {
      originalName: file.filename,
      mimeType,
      extension: extension.slice(1),
      sizeBytes: file.buffer.length,
      mediaType: [".mp4", ".mov"].includes(extension) ? "video" : "image",
    },
    status: hasGps ? "gps_found" : "no_gps_found",
    confidence: hasGps ? "exact_gps_found" : "partial_metadata",
    location: hasGps
      ? {
          latitude: latitude!,
          longitude: longitude!,
          altitudeMeters: altitude,
          capturedAt: capturedAt === null ? null : String(capturedAt),
          source: "embedded_gps",
        }
      : null,
    media: {
      width: numberOrNull(width),
      height: numberOrNull(height),
      durationSeconds: numberOrNull(duration),
      capturedAt: capturedAt === null ? null : String(capturedAt),
      createdAt: pickFirst(exif, ["CreateDate", "FileCreateDate"]) as string | null,
      modifiedAt: pickFirst(exif, ["ModifyDate", "FileModifyDate"]) as string | null,
    },
    device: {
      make: make === null ? null : String(make),
      model: model === null ? null : String(model),
      software: software === null ? null : String(software),
    },
    warnings: hasGps ? [] : ["This file does not contain GPS coordinates."],
    rawAvailable: false,
    extractor: {
      tool: "exiftool",
      toolAvailable: true,
    },
  };
}

function normalizeFfprobe(file: UploadedFile, extension: string, mimeType: string, ffprobe: any): NormalizedMetadata {
  const videoStream = ffprobe.streams?.find((stream: any) => stream.codec_type === "video") || {};

  return {
    file: {
      originalName: file.filename,
      mimeType,
      extension: extension.slice(1),
      sizeBytes: file.buffer.length,
      mediaType: "video",
    },
    status: "no_gps_found",
    confidence: "partial_metadata",
    location: null,
    media: {
      width: numberOrNull(videoStream.width),
      height: numberOrNull(videoStream.height),
      durationSeconds: numberOrNull(ffprobe.format?.duration || videoStream.duration),
      capturedAt: null,
      createdAt: ffprobe.format?.tags?.creation_time || videoStream.tags?.creation_time || null,
      modifiedAt: null,
    },
    device: {
      make: null,
      model: null,
      software: ffprobe.format?.tags?.encoder || null,
    },
    warnings: ["ffprobe found video metadata, but no GPS coordinates were detected."],
    rawAvailable: false,
    extractor: {
      tool: "ffprobe",
      toolAvailable: true,
    },
  };
}

function toolsMissingResult(file: UploadedFile, extension: string, mimeType: string): NormalizedMetadata {
  const video = [".mp4", ".mov"].includes(extension);

  return {
    file: {
      originalName: file.filename,
      mimeType,
      extension: extension.slice(1),
      sizeBytes: file.buffer.length,
      mediaType: video ? "video" : "image",
    },
    status: "processing_failed",
    confidence: "unknown",
    location: null,
    media: {
      width: null,
      height: null,
      durationSeconds: null,
      capturedAt: null,
      createdAt: null,
      modifiedAt: null,
    },
    device: {
      make: null,
      model: null,
      software: null,
    },
    warnings: [video ? "Backend video extraction needs ExifTool or ffprobe installed." : "Backend image extraction needs ExifTool installed."],
    rawAvailable: false,
    extractor: {
      tool: video ? "exiftool_or_ffprobe" : "exiftool",
      toolAvailable: false,
    },
  };
}

export async function extractWithTools(file: UploadedFile, savedPath: string, extension: string, mimeType: string) {
  const tools = await getBackendTools().catch(() => fallbackBackendTools);
  const exiftoolCommand = tools.find((tool) => tool.name === "ExifTool")?.command || "exiftool";
  const ffprobeCommand = tools.find((tool) => tool.name === "ffprobe")?.command || "ffprobe";
  const exiftoolResult = await runCommand(exiftoolCommand, ["-json", "-n", savedPath]);

  if (exiftoolResult.ok) {
    const parsed = JSON.parse(exiftoolResult.stdout) as Array<Record<string, unknown>>;
    return normalizeExifTool(file, extension, mimeType, parsed[0] || {});
  }

  if ([".mp4", ".mov"].includes(extension)) {
    const ffprobeResult = await runCommand(ffprobeCommand, [
      "-v",
      "error",
      "-show_format",
      "-show_streams",
      "-print_format",
      "json",
      savedPath,
    ]);

    if (ffprobeResult.ok) {
      return normalizeFfprobe(file, extension, mimeType, JSON.parse(ffprobeResult.stdout));
    }
  }

  return toolsMissingResult(file, extension, mimeType);
}
