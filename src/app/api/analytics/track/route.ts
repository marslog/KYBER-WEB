import { NextResponse } from "next/server";
import { getClientIp, isAllowedOrigin } from "@/lib/apiSecurity";
import { recordPageVisit } from "@/lib/visitorAnalyticsStore";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ ok: false }, { status: 403, headers: NO_STORE });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400, headers: NO_STORE });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false }, { status: 400, headers: NO_STORE });
  }

  const raw = body as Record<string, unknown>;
  const path = typeof raw.path === "string" ? raw.path : "";
  const referrer = typeof raw.referrer === "string" ? raw.referrer : "";
  const anonVid = typeof raw.vid === "string" ? raw.vid : undefined;
  const isEntry = typeof raw.isEntry === "boolean" ? raw.isEntry : true;

  const userAgent = request.headers.get("user-agent") || "";
  const clientIp = getClientIp(request);

  try {
    const tracked = await recordPageVisit({
      path,
      referrer,
      userAgent,
      clientIp,
      anonVid,
      isEntry,
    });
    return NextResponse.json({ ok: true, tracked }, { status: 200, headers: NO_STORE });
  } catch (err) {
    console.error("[POST /api/analytics/track error]:", err);
    return NextResponse.json({ ok: false }, { status: 200, headers: NO_STORE });
  }
}
