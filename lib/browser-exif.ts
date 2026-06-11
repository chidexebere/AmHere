type ParsedExif = {
  hasExif: boolean;
  hasGps: boolean;
  latitude: number | null;
  longitude: number | null;
  altitude: number | null;
  capturedAt: string | null;
  make: string | null;
  model: string | null;
  software: string | null;
  width: number | null;
  height: number | null;
  gpsDate: string | null;
  gpsTime: string | null;
};

function parseExifDate(value: string | null) {
  if (!value) return null;
  const match = value.match(/^(\d{4}):(\d{2}):(\d{2})\s+(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return value;
  const [, year, month, day, hour, minute, second = "00"] = match;
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}

function toDecimalDegrees(parts: number[] | null, ref: string | null) {
  if (!parts || parts.length < 3) return null;
  const decimal = parts[0] + parts[1] / 60 + parts[2] / 3600;
  return ref === "S" || ref === "W" ? -decimal : decimal;
}

function readAscii(view: DataView, offset: number, count: number) {
  let value = "";
  for (let index = 0; index < count; index += 1) {
    const code = view.getUint8(offset + index);
    if (code === 0) break;
    value += String.fromCharCode(code);
  }
  return value.trim();
}

function typeSize(type: number) {
  const sizes: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  return sizes[type] || 0;
}

function readValue(view: DataView, tiffStart: number, entryOffset: number, type: number, count: number, littleEndian: boolean) {
  const size = typeSize(type) * count;
  const valueOffset = size <= 4 ? entryOffset + 8 : tiffStart + view.getUint32(entryOffset + 8, littleEndian);

  if (!typeSize(type)) return null;
  if (type === 2) return readAscii(view, valueOffset, count);
  if (type === 3) {
    const values = Array.from({ length: count }, (_, index) => view.getUint16(valueOffset + index * 2, littleEndian));
    return count === 1 ? values[0] : values;
  }
  if (type === 4) {
    const values = Array.from({ length: count }, (_, index) => view.getUint32(valueOffset + index * 4, littleEndian));
    return count === 1 ? values[0] : values;
  }
  if (type === 5) {
    const values = Array.from({ length: count }, (_, index) => {
      const numerator = view.getUint32(valueOffset + index * 8, littleEndian);
      const denominator = view.getUint32(valueOffset + index * 8 + 4, littleEndian);
      return denominator ? numerator / denominator : 0;
    });
    return count === 1 ? values[0] : values;
  }
  if (type === 7) return Array.from({ length: count }, (_, index) => view.getUint8(valueOffset + index));
  if (type === 9) {
    const values = Array.from({ length: count }, (_, index) => view.getInt32(valueOffset + index * 4, littleEndian));
    return count === 1 ? values[0] : values;
  }
  if (type === 10) {
    const values = Array.from({ length: count }, (_, index) => {
      const numerator = view.getInt32(valueOffset + index * 8, littleEndian);
      const denominator = view.getInt32(valueOffset + index * 8 + 4, littleEndian);
      return denominator ? numerator / denominator : 0;
    });
    return count === 1 ? values[0] : values;
  }
  return null;
}

function parseIfd(view: DataView, tiffStart: number, ifdOffset: number, littleEndian: boolean) {
  const absoluteOffset = tiffStart + ifdOffset;
  const entries = view.getUint16(absoluteOffset, littleEndian);
  const tags: Record<number, unknown> = {};

  for (let index = 0; index < entries; index += 1) {
    const entryOffset = absoluteOffset + 2 + index * 12;
    const tag = view.getUint16(entryOffset, littleEndian);
    const type = view.getUint16(entryOffset + 2, littleEndian);
    const count = view.getUint32(entryOffset + 4, littleEndian);
    tags[tag] = readValue(view, tiffStart, entryOffset, type, count, littleEndian);
  }

  return tags;
}

function findExifSegment(view: DataView) {
  if (view.getUint16(0) !== 0xffd8) return null;
  let offset = 2;

  while (offset < view.byteLength) {
    if (view.getUint8(offset) !== 0xff) return null;
    const marker = view.getUint8(offset + 1);
    const size = view.getUint16(offset + 2);

    if (marker === 0xe1 && readAscii(view, offset + 4, 6) === "Exif") {
      return { offset: offset + 10 };
    }

    offset += 2 + size;
  }

  return null;
}

function stringTag(value: unknown) {
  return typeof value === "string" && value ? value : null;
}

function numberTag(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function numberArrayTag(value: unknown) {
  return Array.isArray(value) && value.every((item) => typeof item === "number") ? value : null;
}

export function parseJpegExif(buffer: ArrayBuffer): ParsedExif {
  const view = new DataView(buffer);
  const exifSegment = findExifSegment(view);

  if (!exifSegment) {
    return {
      hasExif: false,
      hasGps: false,
      latitude: null,
      longitude: null,
      altitude: null,
      capturedAt: null,
      make: null,
      model: null,
      software: null,
      width: null,
      height: null,
      gpsDate: null,
      gpsTime: null,
    };
  }

  const tiffStart = exifSegment.offset;
  const byteOrder = readAscii(view, tiffStart, 2);
  const littleEndian = byteOrder === "II";

  if (!littleEndian && byteOrder !== "MM") {
    throw new Error("Invalid EXIF byte order");
  }

  const firstIfdOffset = view.getUint32(tiffStart + 4, littleEndian);
  const ifd0 = parseIfd(view, tiffStart, firstIfdOffset, littleEndian);
  const exifIfd = numberTag(ifd0[0x8769]) ? parseIfd(view, tiffStart, numberTag(ifd0[0x8769])!, littleEndian) : {};
  const gpsIfd = numberTag(ifd0[0x8825]) ? parseIfd(view, tiffStart, numberTag(ifd0[0x8825])!, littleEndian) : {};
  const latitude = toDecimalDegrees(numberArrayTag(gpsIfd[0x0002]), stringTag(gpsIfd[0x0001]));
  const longitude = toDecimalDegrees(numberArrayTag(gpsIfd[0x0004]), stringTag(gpsIfd[0x0003]));
  const altitudeValue = numberTag(gpsIfd[0x0006]);
  const altitudeRef = numberTag(gpsIfd[0x0005]);

  return {
    hasExif: true,
    hasGps: Number.isFinite(latitude) && Number.isFinite(longitude),
    latitude,
    longitude,
    altitude: altitudeValue === null ? null : altitudeValue * (altitudeRef === 1 ? -1 : 1),
    capturedAt: parseExifDate(stringTag(exifIfd[0x9003]) || stringTag(ifd0[0x0132])),
    make: stringTag(ifd0[0x010f]),
    model: stringTag(ifd0[0x0110]),
    software: stringTag(ifd0[0x0131]),
    width: numberTag(exifIfd[0xa002]),
    height: numberTag(exifIfd[0xa003]),
    gpsDate: stringTag(gpsIfd[0x001d]),
    gpsTime: numberArrayTag(gpsIfd[0x0007])?.map((part) => Math.round(part)).join(":") || null,
  };
}
