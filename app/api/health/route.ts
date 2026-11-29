import { NextResponse } from "next/server";
import { WEBSITE_VERSION } from "@/version";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const headers = {
  "Cache-Control": "no-store, max-age=0",
};

export function GET() {
  return NextResponse.json({ status: "ok", version: WEBSITE_VERSION }, { status: 200, headers });
}

export function HEAD() {
  return new NextResponse(null, { status: 200, headers });
}
