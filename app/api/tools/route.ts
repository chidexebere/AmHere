import { NextResponse } from "next/server";

import { getToolAvailability } from "@/lib/server-tools";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(await getToolAvailability(), {
    headers: {
      "cache-control": "no-store",
    },
  });
}
