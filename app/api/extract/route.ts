import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import { extname, join } from "node:path";

import { NextRequest, NextResponse } from "next/server";

import { extractWithTools, maxUploadBytes, supportedExtensions } from "@/lib/server-tools";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let savedPath: string | null = null;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing file field." }, { status: 400 });
    }

    if (file.size > maxUploadBytes) {
      return NextResponse.json({ error: "File is larger than the 100 MB limit." }, { status: 413 });
    }

    const extension = extname(file.name).toLowerCase();

    if (!supportedExtensions.has(extension)) {
      return NextResponse.json({ error: "Unsupported file type." }, { status: 415 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploadDir = join(process.cwd(), ".tmp", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });

    savedPath = join(uploadDir, `${randomUUID()}${extension}`);
    await fs.writeFile(savedPath, buffer, { mode: 0o600 });

    const result = await extractWithTools(
      {
        filename: file.name,
        mimeType: file.type || "application/octet-stream",
        buffer,
      },
      savedPath,
      extension,
      file.type || "application/octet-stream",
    );

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Extraction failed." }, { status: 400 });
  } finally {
    if (savedPath) {
      await fs.rm(savedPath, { force: true }).catch(() => {});
    }
  }
}
