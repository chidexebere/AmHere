export type MetadataStatus =
  | "gps_found"
  | "no_gps_found"
  | "no_metadata_found"
  | "unsupported_file"
  | "processing_failed";

export type MetadataConfidence = "exact_gps_found" | "partial_metadata" | "metadata_stripped" | "unknown";

export type NormalizedMetadata = {
  file: {
    originalName: string;
    mimeType: string;
    extension: string;
    sizeBytes: number;
    mediaType: "image" | "video";
  };
  status: MetadataStatus;
  confidence: MetadataConfidence;
  location: {
    latitude: number;
    longitude: number;
    altitudeMeters: number | null;
    capturedAt: string | null;
    source: "embedded_gps";
  } | null;
  media: {
    width: number | null;
    height: number | null;
    durationSeconds: number | null;
    capturedAt: string | null;
    createdAt: string | null;
    modifiedAt: string | null;
  };
  device: {
    make: string | null;
    model: string | null;
    software: string | null;
  };
  warnings: string[];
  rawAvailable: boolean;
  extractor?: {
    tool: string;
    toolAvailable: boolean;
  };
};

export type DisplayResult = {
  kicker: string;
  title: string;
  description: string;
  coordinates: string;
  mapNote: string;
  showMap: boolean;
  showCopy: boolean;
  location: {
    latitude: number;
    longitude: number;
  } | null;
  summary: Array<[string, string]>;
  details: Array<[string, string, string]>;
};

export type ToolStatus = {
  tools: Array<{
    name: string;
    command: string;
    available: boolean;
    version: string | null;
    requiredFor: string[];
  }>;
  allAvailable: boolean;
};
