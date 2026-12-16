import { NextResponse } from "next/server";
import { isAllowedOrigin } from "@/lib/apiSecurity";
import { getStorageStatus } from "@/lib/persistentJsonStore";
import { isPortalAdmin } from "@/lib/portalSession";
import { getPortalSessionFromCookies } from "@/lib/portalSessionServer";
import {
  createRackDevice,
  deleteRackDevice,
  listRackDevices,
  updateRackDevice,
} from "@/lib/serverPlanStore";
import { isRackPowerStatus, type RackDeviceInput } from "@/lib/serverPlanTypes";

const NO_STORE = { "Cache-Control": "no-store" };

function unauthorized() {
  return NextResponse.json(
    { error: "Administrator access required." },
    { status: 403, headers: NO_STORE },
  );
}

export async function GET() {
  const session = await getPortalSessionFromCookies();
  if (!isPortalAdmin(session)) return unauthorized();

  const plan = await listRackDevices();
  return NextResponse.json(
    {
      ...plan,
      storage: getStorageStatus(),
    },
    { headers: NO_STORE },
  );
}

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403, headers: NO_STORE });
  }

  const session = await getPortalSessionFromCookies();
  if (!isPortalAdmin(session) || !session?.username) return unauthorized();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400, headers: NO_STORE });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400, headers: NO_STORE });
  }

  const raw = body as Record<string, unknown>;
  const input: RackDeviceInput = {
    slotOrder: typeof raw.slotOrder === "number" ? raw.slotOrder : undefined,
    uLabel: typeof raw.uLabel === "string" ? raw.uLabel : "",
    name: typeof raw.name === "string" ? raw.name : "",
    role: typeof raw.role === "string" ? raw.role : undefined,
    ipAddress: typeof raw.ipAddress === "string" ? raw.ipAddress : undefined,
    specs: typeof raw.specs === "string" ? raw.specs : undefined,
    notes: typeof raw.notes === "string" ? raw.notes : undefined,
    calloutSide: raw.calloutSide === "right" ? "right" : "left",
    status: isRackPowerStatus(raw.status) ? raw.status : "on",
  };

  try {
    const device = await createRackDevice(input, session.username);
    return NextResponse.json({ ok: true, device }, { status: 201, headers: NO_STORE });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to add rack device.";
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}

export async function PATCH(request: Request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403, headers: NO_STORE });
  }

  const session = await getPortalSessionFromCookies();
  if (!isPortalAdmin(session) || !session?.username) return unauthorized();

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Missing rack device id." }, { status: 400, headers: NO_STORE });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400, headers: NO_STORE });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400, headers: NO_STORE });
  }

  const raw = body as Record<string, unknown>;
  const updates: Partial<RackDeviceInput> = {};
  if (typeof raw.slotOrder === "number") updates.slotOrder = raw.slotOrder;
  if (typeof raw.uLabel === "string") updates.uLabel = raw.uLabel;
  if (typeof raw.name === "string") updates.name = raw.name;
  if (typeof raw.role === "string") updates.role = raw.role;
  if (typeof raw.ipAddress === "string") updates.ipAddress = raw.ipAddress;
  if (typeof raw.specs === "string") updates.specs = raw.specs;
  if (typeof raw.notes === "string") updates.notes = raw.notes;
  if (raw.calloutSide === "left" || raw.calloutSide === "right") {
    updates.calloutSide = raw.calloutSide;
  }
  if (isRackPowerStatus(raw.status)) updates.status = raw.status;

  try {
    const device = await updateRackDevice(id, updates, session.username);
    return NextResponse.json({ ok: true, device }, { headers: NO_STORE });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update rack device.";
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}

export async function DELETE(request: Request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403, headers: NO_STORE });
  }

  const session = await getPortalSessionFromCookies();
  if (!isPortalAdmin(session) || !session?.username) return unauthorized();

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Missing rack device id." }, { status: 400, headers: NO_STORE });
  }

  try {
    await deleteRackDevice(id);
    return NextResponse.json({ ok: true, deletedId: id }, { headers: NO_STORE });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to delete rack device.";
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}
