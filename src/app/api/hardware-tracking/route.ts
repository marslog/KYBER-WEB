import { NextResponse } from "next/server";
import { isAllowedOrigin } from "@/lib/apiSecurity";
import {
  createHardwareRecord,
  deleteHardwareRecord,
  listHardwareRecords,
  updateHardwareRecord,
} from "@/lib/hardwareStore";
import { isHardwareStatus, type HardwareInput } from "@/lib/hardwareTypes";
import { isPortalAdmin } from "@/lib/portalSession";
import { getPortalSessionFromCookies } from "@/lib/portalSessionServer";
import { getStorageStatus } from "@/lib/persistentJsonStore";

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

  const records = await listHardwareRecords();
  return NextResponse.json(
    { records, storage: getStorageStatus() },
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
  const input: HardwareInput = {
    name: typeof raw.name === "string" ? raw.name : "",
    model: typeof raw.model === "string" ? raw.model : "",
    serialNumber: typeof raw.serialNumber === "string" ? raw.serialNumber : "",
    specifications: typeof raw.specifications === "string" ? raw.specifications : "",
    startDate: typeof raw.startDate === "string" ? raw.startDate : "",
    expirationDate: typeof raw.expirationDate === "string" ? raw.expirationDate : "",
    status: isHardwareStatus(raw.status) ? raw.status : "active",
    customer:
      typeof raw.customer === "string"
        ? raw.customer
        : typeof raw.channelCustomer === "string"
          ? raw.channelCustomer
          : "",
    customerContact:
      typeof raw.customerContact === "string"
        ? raw.customerContact
        : typeof raw.channelContact === "string"
          ? raw.channelContact
          : "",
    location: typeof raw.location === "string" ? raw.location : "",
    notes: typeof raw.notes === "string" ? raw.notes : "",
  };

  try {
    const record = await createHardwareRecord(input, session.username);
    return NextResponse.json({ ok: true, record }, { status: 201, headers: NO_STORE });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create hardware asset.";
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
    return NextResponse.json({ error: "Missing hardware asset id." }, { status: 400, headers: NO_STORE });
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
  const input: Partial<HardwareInput> = {};
  if (typeof raw.name === "string") input.name = raw.name;
  if (typeof raw.model === "string") input.model = raw.model;
  if (typeof raw.serialNumber === "string") input.serialNumber = raw.serialNumber;
  if (typeof raw.specifications === "string") input.specifications = raw.specifications;
  if (typeof raw.startDate === "string") input.startDate = raw.startDate;
  if (typeof raw.expirationDate === "string") input.expirationDate = raw.expirationDate;
  if (isHardwareStatus(raw.status)) input.status = raw.status;
  if (typeof raw.customer === "string") input.customer = raw.customer;
  else if (typeof raw.channelCustomer === "string") input.customer = raw.channelCustomer;
  if (typeof raw.customerContact === "string") input.customerContact = raw.customerContact;
  else if (typeof raw.channelContact === "string") input.customerContact = raw.channelContact;
  if (typeof raw.location === "string") input.location = raw.location;
  if (typeof raw.notes === "string") input.notes = raw.notes;

  try {
    const record = await updateHardwareRecord(id, input, session.username);
    return NextResponse.json({ ok: true, record }, { headers: NO_STORE });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update hardware asset.";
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
    return NextResponse.json({ error: "Missing hardware asset id." }, { status: 400, headers: NO_STORE });
  }

  try {
    await deleteHardwareRecord(id);
    return NextResponse.json({ ok: true, deletedId: id }, { headers: NO_STORE });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to delete hardware asset.";
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}
