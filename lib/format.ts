export function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function formatUnknown(value: unknown, fallback = "Not found") {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  return String(value);
}
