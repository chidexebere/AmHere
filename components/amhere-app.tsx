"use client";

import { ChangeEvent, DragEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Copy, FileImage, FileUp, Loader2, RotateCcw, ShieldCheck, XCircle } from "lucide-react";

import { LocationMap } from "@/components/location-map";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { parseJpegExif } from "@/lib/browser-exif";
import { formatBytes, formatUnknown } from "@/lib/format";
import type { DisplayResult, NormalizedMetadata, ToolStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const acceptedExtensions = ["jpg", "jpeg", "heic", "heif", "png", "mp4", "mov"];
const maxBytes = 100 * 1024 * 1024;

type Screen = "upload" | "processing" | "result" | "error";

function getExtension(fileName: string) {
  return fileName.split(".").pop()?.toLowerCase() || "";
}

function buildResultFromExif(file: File): Promise<DisplayResult> {
  return file.arrayBuffer().then((buffer) => {
    const exif = parseJpegExif(buffer);
    const hasGps = exif.hasGps && exif.latitude !== null && exif.longitude !== null;
    const coordinates = hasGps ? `${exif.latitude!.toFixed(6)}, ${exif.longitude!.toFixed(6)}` : "No coordinates available";
    const device = [exif.make, exif.model].filter(Boolean).join(" ");
    const dimensions = exif.width && exif.height ? `${exif.width} x ${exif.height}` : "Not found";
    const summary: Array<[string, string]> = [
      ["Location status", hasGps ? "GPS found" : "No GPS found"],
      ["Captured at", formatUnknown(exif.capturedAt)],
      ["Device", formatUnknown(device)],
      ["Media type", "Image"],
      ["Dimensions", dimensions],
      ["File size", formatBytes(file.size)],
    ];
    const details: Array<[string, string, string]> = [
      ["Latitude", hasGps ? exif.latitude!.toFixed(6) : "Not found", hasGps ? "Embedded GPS" : "Metadata scan"],
      ["Longitude", hasGps ? exif.longitude!.toFixed(6) : "Not found", hasGps ? "Embedded GPS" : "Metadata scan"],
      ["Altitude", exif.altitude === null ? "Not found" : `${exif.altitude.toFixed(2)} m`, "Embedded GPS"],
      ["Captured at", formatUnknown(exif.capturedAt), "EXIF"],
      ["GPS date", formatUnknown(exif.gpsDate), "Embedded GPS"],
      ["GPS time", formatUnknown(exif.gpsTime), "Embedded GPS"],
      ["Device make", formatUnknown(exif.make), "EXIF"],
      ["Device model", formatUnknown(exif.model), "EXIF"],
      ["Software", formatUnknown(exif.software), "EXIF"],
      ["Width", formatUnknown(exif.width), "EXIF"],
      ["Height", formatUnknown(exif.height), "EXIF"],
      ["MIME type", formatUnknown(file.type, "image/jpeg"), "File"],
      ["File size", formatBytes(file.size), "File"],
    ];

    if (!hasGps) {
      details.push(["Possible reason", "Location services may have been off or metadata may have been stripped", "AmHere"]);
    }

    return {
      kicker: hasGps ? "Exact GPS found" : exif.hasExif ? "Partial metadata" : "No useful metadata",
      title: hasGps ? "Location metadata found" : "No GPS coordinates found",
      description: hasGps
        ? "This JPEG contains embedded GPS coordinates read locally in your browser."
        : "This JPEG was read locally, but no embedded latitude or longitude was found.",
      coordinates,
      mapNote: hasGps ? "Leaflet map centered on embedded GPS coordinates." : "A map is not shown unless latitude and longitude are present.",
      showMap: hasGps,
      showCopy: hasGps,
      location: hasGps ? { latitude: exif.latitude!, longitude: exif.longitude! } : null,
      summary,
      details,
    };
  });
}

function buildResultFromBackend(payload: NormalizedMetadata): DisplayResult {
  const location = payload.status === "gps_found" ? payload.location : null;
  const hasGps = location !== null;
  const coordinates = hasGps
    ? `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`
    : "No coordinates available";
  const device = [payload.device?.make, payload.device?.model].filter(Boolean).join(" ");
  const dimensions =
    payload.media?.width && payload.media?.height ? `${payload.media.width} x ${payload.media.height}` : "Not found";
  const duration = payload.media?.durationSeconds ? `${Number(payload.media.durationSeconds).toFixed(2)} seconds` : null;
  const warnings = payload.warnings?.length ? payload.warnings.join(" ") : null;
  const summary: Array<[string, string]> = [
    ["Location status", hasGps ? "GPS found" : payload.status === "processing_failed" ? "Backend tools needed" : "No GPS found"],
    ["Captured at", formatUnknown(payload.media?.capturedAt || payload.location?.capturedAt)],
    ["Device", formatUnknown(device)],
    ["Media type", formatUnknown(payload.file?.mediaType)],
    ["Dimensions", dimensions],
    ["File size", formatBytes(payload.file?.sizeBytes || 0)],
  ];

  if (duration) {
    summary.splice(5, 0, ["Duration", duration]);
  }

  const details: Array<[string, string, string]> = [
    ["Latitude", hasGps ? location.latitude.toFixed(6) : "Not found", hasGps ? "Embedded GPS" : "Metadata scan"],
    ["Longitude", hasGps ? location.longitude.toFixed(6) : "Not found", hasGps ? "Embedded GPS" : "Metadata scan"],
    ["Altitude", Number.isFinite(location?.altitudeMeters) ? `${location!.altitudeMeters!.toFixed(2)} m` : "Not found", "Embedded GPS"],
    ["Captured at", formatUnknown(payload.media?.capturedAt || payload.location?.capturedAt), "Metadata"],
    ["Created at", formatUnknown(payload.media?.createdAt), "Metadata"],
    ["Modified at", formatUnknown(payload.media?.modifiedAt), "Metadata"],
    ["Device make", formatUnknown(payload.device?.make), "Metadata"],
    ["Device model", formatUnknown(payload.device?.model), "Metadata"],
    ["Software", formatUnknown(payload.device?.software), "Metadata"],
    ["Width", formatUnknown(payload.media?.width), "Metadata"],
    ["Height", formatUnknown(payload.media?.height), "Metadata"],
    ["Duration", formatUnknown(duration), "Metadata"],
    ["MIME type", formatUnknown(payload.file?.mimeType), "File"],
    ["File size", formatBytes(payload.file?.sizeBytes || 0), "File"],
    ["Extractor", payload.extractor?.toolAvailable ? payload.extractor.tool : "Tool missing", "Backend"],
  ];

  if (warnings) details.push(["Warning", warnings, "AmHere"]);

  return {
    kicker: hasGps ? "Exact GPS found" : payload.status === "processing_failed" ? "Backend tools needed" : "Partial metadata",
    title: hasGps
      ? "Location metadata found"
      : payload.status === "processing_failed"
        ? "Backend extraction is not fully available yet"
        : "No GPS coordinates found",
    description: hasGps
      ? "The backend extractor found embedded GPS coordinates."
      : payload.status === "processing_failed"
        ? "The upload endpoint is working, but this machine needs ExifTool or ffprobe installed for this format."
        : "The backend found media metadata, but no embedded latitude or longitude.",
    coordinates,
    mapNote: hasGps ? "Leaflet map centered on embedded GPS coordinates." : "A map is not shown unless latitude and longitude are present.",
    showMap: Boolean(hasGps),
    showCopy: Boolean(hasGps),
    location: hasGps ? { latitude: location.latitude, longitude: location.longitude } : null,
    summary,
    details,
  };
}

async function extractWithBackend(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/extract", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const errorPayload = await response.json().catch(() => ({}));
    throw new Error(errorPayload.error || "Backend extraction failed.");
  }

  return buildResultFromBackend(await response.json());
}

export function AmHereApp() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [screen, setScreen] = useState<Screen>("upload");
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<DisplayResult | null>(null);
  const [error, setError] = useState("This file type is not supported yet");
  const [copied, setCopied] = useState(false);
  const [toolStatus, setToolStatus] = useState<ToolStatus | null>(null);

  const toolStatusText = useMemo(() => {
    if (!toolStatus) return "Checking extraction tools...";
    const available = toolStatus.tools.filter((tool) => tool.available);
    const missing = toolStatus.tools.filter((tool) => !tool.available);
    if (!missing.length) return "HEIC and video extraction are ready.";
    return `${available.length} available, ${missing.length} missing. Missing: ${missing.map((tool) => tool.name).join(", ")}.`;
  }, [toolStatus]);

  useEffect(() => {
    fetch("/api/tools")
      .then((response) => response.json())
      .then(setToolStatus)
      .catch(() => setToolStatus(null));
  }, []);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedFile]);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const extension = getExtension(file.name);
    setSelectedFile(file);

    if (!acceptedExtensions.includes(extension)) {
      setError("This file type is not supported yet");
      setScreen("error");
      return;
    }

    if (file.size > maxBytes) {
      setError("This file is larger than the 100 MB prototype limit.");
      setScreen("error");
      return;
    }

    setScreen("processing");

    try {
      const nextResult =
        extension === "jpg" || extension === "jpeg" ? await buildResultFromExif(file) : await extractWithBackend(file);
      setResult(nextResult);
      setScreen("result");
    } catch (caught) {
      setResult({
        kicker: "Processing failed",
        title: "We could not read this file",
        description: "The file may be damaged, encrypted, or use metadata this prototype does not support yet.",
        coordinates: "No coordinates available",
        mapNote: "A map is not shown unless latitude and longitude are present.",
        showMap: false,
        showCopy: false,
        location: null,
        summary: [
          ["Location status", "Unknown"],
          ["File type", extension.toUpperCase()],
          ["MIME type", formatUnknown(file.type)],
          ["File size", formatBytes(file.size)],
          ["Error", caught instanceof Error ? caught.message : "Unknown error"],
        ],
        details: [
          ["File name", file.name, "File"],
          ["Error", caught instanceof Error ? caught.message : "Unknown error", "Extractor"],
        ],
      });
      setScreen("result");
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files[0]);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      inputRef.current?.click();
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    void handleFile(event.target.files?.[0]);
  }

  async function copyCoordinates() {
    if (!result) return;

    await navigator.clipboard.writeText(result.coordinates);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  function clearResult() {
    setSelectedFile(null);
    setPreviewUrl(null);
    setCopied(false);
    setScreen("upload");
  }

  return (
    <div className="mx-auto min-h-screen w-[min(1180px,calc(100%-32px))] py-6 pb-14">
      <header className="mb-11 flex items-center justify-between gap-5 max-md:flex-col max-md:items-start">
        <button className="inline-flex items-center gap-2.5 font-bold text-slate-950" onClick={clearResult} type="button">
          <span className="grid size-9 place-items-center rounded-lg bg-slate-950 text-white">A</span>
          <span>AmHere</span>
        </button>
      </header>

      <main>
        <section className="mb-7 grid grid-cols-[minmax(0,1fr)_340px] items-end gap-7 max-lg:grid-cols-1">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-normal text-blue-600">Photo and video metadata inspection</p>
            <h1 className="mb-4 max-w-3xl text-5xl font-bold leading-none tracking-normal text-slate-950 max-md:text-4xl">
              Check whether a file contains location metadata.
            </h1>
            <p className="max-w-2xl text-lg leading-7 text-slate-500">
              Upload a photo or video to inspect embedded GPS data, media details, and the clues that may explain why
              location data is missing.
            </p>
          </div>
          <Card className="p-4">
            <div className="flex gap-3">
              <ShieldCheck className="mt-0.5 size-5 text-emerald-700" />
              <div className="grid gap-1 text-sm leading-6 text-slate-500">
                <strong className="text-slate-950">Privacy first.</strong>
                <span>Files are processed temporarily and are not stored by default.</span>
              </div>
            </div>
          </Card>
        </section>

        {screen === "upload" && (
          <section className="grid grid-cols-[minmax(0,1.25fr)_minmax(320px,0.75fr)] gap-5 max-lg:grid-cols-1">
            <Card className="p-4">
              <div
                className={cn(
                  "grid min-h-[360px] place-items-center content-center gap-3 rounded-lg border border-dashed border-slate-300 bg-white px-7 py-8 text-center transition-colors",
                  dragging && "border-blue-600 bg-blue-50",
                )}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onKeyDown={handleKeyDown}
                role="button"
                tabIndex={0}
              >
                <input ref={inputRef} className="sr-only" type="file" accept=".jpg,.jpeg,.heic,.heif,.png,.mp4,.mov" onChange={handleChange} />
                <FileUp className="size-14 text-slate-400" />
                <h2 className="text-xl font-semibold text-slate-950">Drop a photo or video here</h2>
                <p className="text-slate-500">or choose a file from your device</p>
                <Button onClick={() => inputRef.current?.click()} type="button">
                  Choose file
                </Button>
              </div>
              {selectedFile && (
                <div className="mt-3 flex justify-between gap-4 rounded-lg border border-slate-200 bg-slate-100 p-3 text-sm text-slate-500 max-md:flex-col">
                  <strong className="break-anywhere text-slate-950">{selectedFile.name}</strong>
                  <span>{selectedFile.type || "Unknown MIME type"} · {formatBytes(selectedFile.size)}</span>
                </div>
              )}
              <div className="mt-3 flex justify-between gap-4 text-sm text-slate-500 max-md:flex-col">
                <span>Supported: JPG, HEIC, PNG, MP4, MOV</span>
                <span>Maximum prototype size: 100 MB</span>
              </div>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Possible results</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3">
                <Outcome icon={<Check className="size-4" />} title="GPS found" text="Coordinates can be shown on a real Leaflet map." tone="success" />
                <Outcome icon={<AlertTriangle className="size-4" />} title="No GPS found" text="The file may still contain date, device, or media details." tone="warning" />
                <Outcome icon={<ShieldCheck className="size-4" />} title="Metadata stripped" text="Messaging and social apps often remove sensitive metadata." tone="neutral" />
                <div
                  className={cn(
                    "mt-1 grid gap-2 rounded-lg border p-3 text-sm leading-6",
                    toolStatus?.allAvailable
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-amber-200 bg-amber-50 text-amber-700",
                  )}
                >
                  <strong className="text-slate-950">Backend tools</strong>
                  <span>{toolStatusText}</span>
                </div>
              </CardContent>
            </Card>
          </section>
        )}

        {screen === "processing" && (
          <Card className="grid min-h-[360px] grid-cols-[minmax(0,0.9fr)_minmax(320px,1.1fr)] overflow-hidden max-lg:grid-cols-1">
            <MediaPreview file={selectedFile} previewUrl={previewUrl} compact />
            <div className="grid place-items-center content-center p-8 text-center">
              <Loader2 className="mb-5 size-12 animate-spin text-blue-600" />
              <p className="mb-2 text-xs font-bold uppercase tracking-normal text-blue-600">Processing</p>
              <h2 className="mb-2 text-xl font-semibold text-slate-950">Reading metadata...</h2>
              <p className="max-w-lg text-slate-500">Checking for GPS coordinates and media details.</p>
            </div>
          </Card>
        )}

        {screen === "error" && (
          <Card className="grid min-h-[360px] place-items-center content-center bg-red-50 p-8 text-center">
            <XCircle className="mb-4 size-10 text-red-600" />
            <p className="mb-2 text-xs font-bold uppercase tracking-normal text-red-600">Unsupported file</p>
            <h2 className="mb-2 text-xl font-semibold text-slate-950">{error}</h2>
            <p className="mb-5 max-w-lg text-slate-500">Choose a JPG, HEIC, PNG, MP4, or MOV file for this version.</p>
            <Button onClick={clearResult}>Choose another file</Button>
          </Card>
        )}

        {screen === "result" && result && (
          <section>
            <Card className="mb-5 flex items-center justify-between gap-5 p-6 max-md:flex-col max-md:items-start">
              <div>
                <Badge variant={result.showMap ? "success" : result.kicker.includes("needed") ? "warning" : "default"} className="mb-3">
                  {result.kicker}
                </Badge>
                <h2 className="mb-2 text-2xl font-semibold text-slate-950">{result.title}</h2>
                <p className="text-slate-500">{result.description}</p>
              </div>
              <div className="flex flex-wrap gap-2 max-md:w-full">
                {result.showCopy && (
                  <Button className="max-md:flex-1" variant="secondary" onClick={copyCoordinates}>
                    <Copy className="size-4" />
                    {copied ? "Copied" : "Copy coordinates"}
                  </Button>
                )}
                <Button className="max-md:flex-1" variant="ghost" onClick={clearResult}>
                  <RotateCcw className="size-4" />
                  Clear
                </Button>
              </div>
            </Card>

            <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(320px,0.75fr)] gap-5 max-lg:grid-cols-1">
              <div className="grid gap-5">
                <Card className="overflow-hidden">
                  <MediaPreview file={selectedFile} previewUrl={previewUrl} size="small" />
                </Card>

                <Card className="overflow-hidden">
                  {result.showMap && result.location ? (
                    <LocationMap latitude={result.location.latitude} longitude={result.location.longitude} />
                  ) : (
                    <div className="grid min-h-[320px] place-items-center bg-amber-50 p-6 text-center font-semibold leading-6 text-amber-700">
                      No map preview because this file does not contain coordinates.
                    </div>
                  )}
                  <div className="grid gap-1 border-t border-slate-200 p-4 text-sm text-slate-500">
                    <strong className="break-words font-mono text-slate-950">{result.coordinates}</strong>
                    <span>{result.mapNote}</span>
                  </div>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <dl className="grid gap-3">
                    {result.summary.map(([label, value]) => (
                      <div className="grid gap-1 border-b border-slate-200 pb-3 last:border-0 last:pb-0" key={label}>
                        <dt className="text-xs text-slate-500">{label}</dt>
                        <dd className="break-words font-semibold text-slate-950">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </CardContent>
              </Card>
            </div>

            <Card className="mt-5 p-6">
              <div className="mb-3 flex items-center justify-between gap-4">
                <h3 className="text-base font-semibold text-slate-950">Detailed metadata</h3>
                <span className="text-sm text-slate-500">{result.details.length} fields</span>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Field</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead>Source</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.details.map(([field, value, source]) => (
                      <TableRow key={`${field}-${source}`}>
                        <TableCell>{field}</TableCell>
                        <TableCell>{value}</TableCell>
                        <TableCell>{source}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </section>
        )}
      </main>
    </div>
  );
}

function MediaPreview({
  file,
  previewUrl,
  compact = false,
  size = "default",
}: {
  file: File | null;
  previewUrl: string | null;
  compact?: boolean;
  size?: "default" | "small";
}) {
  const isImage = file?.type.startsWith("image/");
  const isVideo = file?.type.startsWith("video/");
  const wrapperHeight = compact ? "min-h-[240px]" : size === "small" ? "min-h-[180px]" : "min-h-[320px]";
  const mediaHeight = compact ? "max-h-[320px]" : size === "small" ? "max-h-[220px]" : "max-h-[520px]";

  return (
    <div className={cn("bg-slate-950", wrapperHeight)}>
      {previewUrl && file && isImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img alt={file.name} className={cn("mx-auto h-full w-full object-contain", mediaHeight)} src={previewUrl} />
      )}

      {previewUrl && file && isVideo && (
        <video className={cn("mx-auto h-full w-full object-contain", mediaHeight)} controls src={previewUrl}>
          <track kind="captions" />
        </video>
      )}

      {(!previewUrl || (!isImage && !isVideo)) && (
        <div className={cn("grid place-items-center p-6 text-center text-white", wrapperHeight)}>
          <div className="grid gap-3 justify-items-center">
            <FileImage className="size-12 text-slate-300" />
            <div>
              <strong>{file?.name || "Selected file"}</strong>
              <p className="mt-1 text-sm text-slate-300">
                {file ? `${file.type || "Unknown MIME type"} · ${formatBytes(file.size)}` : "Preview unavailable"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Outcome({
  icon,
  title,
  text,
  tone,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  tone: "success" | "warning" | "neutral";
}) {
  const toneClasses = {
    success: "text-emerald-700",
    warning: "text-amber-700",
    neutral: "text-slate-500",
  };

  return (
    <div className="grid grid-cols-[auto_1fr] gap-3 rounded-lg border border-slate-200 p-3">
      <span className={cn("mt-1", toneClasses[tone])}>{icon}</span>
      <div>
        <strong className="text-slate-950">{title}</strong>
        <p className="mt-1 text-sm leading-6 text-slate-500">{text}</p>
      </div>
    </div>
  );
}
