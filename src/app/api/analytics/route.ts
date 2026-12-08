import { NextResponse } from "next/server";
import { isPortalAdmin } from "@/lib/portalSession";
import { getPortalSessionFromCookies } from "@/lib/portalSessionServer";
import { getVisitorAnalyticsReport } from "@/lib/visitorAnalyticsStore";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  const session = await getPortalSessionFromCookies();
  if (!isPortalAdmin(session)) {
    return NextResponse.json(
      { error: "Administrator access required." },
      { status: 403, headers: NO_STORE },
    );
  }

  try {
    const report = await getVisitorAnalyticsReport();
    return NextResponse.json(report, { headers: NO_STORE });
  } catch (err) {
    console.error("[GET /api/analytics error]:", err);
    const message = err instanceof Error ? err.message : "Unable to load visitor analytics.";
    return NextResponse.json({ error: message }, { status: 500, headers: NO_STORE });
  }
}
