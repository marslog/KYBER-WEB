import { NextResponse } from "next/server";
import { isAllowedOrigin } from "@/lib/apiSecurity";
import {
  createIsoRecord,
  deleteIsoRecord,
  listIsoRecords,
  updateIsoRecord,
  type IsoInput,
} from "@/lib/isoStore";
import { isPortalAdmin } from "@/lib/portalSession";
import { getPortalSessionFromCookies } from "@/lib/portalSessionServer";
import { getStorageStatus } from "@/lib/persistentJsonStore";

const NO_STORE = { "Cache-Control": "no-store" };

function unauthorized() {
  return NextResponse.json(
    { error: "Login required to access ISO downloads." },
    { status: 401, headers: NO_STORE },
  );
}

function forbidden() {
  return NextResponse.json(
    { error: "Admin privileges required to manage ISO download links." },
    { status: 403, headers: NO_STORE },
  );
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export async function GET() {
  const session = await getPortalSessionFromCookies();
  if (!session) return unauthorized();

  const records = await listIsoRecords();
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
  if (!session?.username) return unauthorized();
  if (!isPortalAdmin(session)) return forbidden();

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
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const downloadUrl = typeof raw.downloadUrl === "string" ? raw.downloadUrl.trim() : "";

  if (!name) {
    return NextResponse.json({ error: "ISO name is required." }, { status: 400, headers: NO_STORE });
  }
  if (!downloadUrl || !isValidHttpUrl(downloadUrl)) {
    return NextResponse.json(
      { error: "Please enter a valid http:// or https:// download URL." },
      { status: 400, headers: NO_STORE },
    );
  }

  const input: IsoInput = {
    name,
    version: typeof raw.version === "string" ? raw.version : "",
    sha256: typeof raw.sha256 === "string" ? raw.sha256 : "",
    downloadUrl,
    fileName: typeof raw.fileName === "string" ? raw.fileName : undefined,
    fileSize: typeof raw.fileSize === "number" && Number.isFinite(raw.fileSize) ? raw.fileSize : undefined,
    uploadDate: typeof raw.uploadDate === "string" ? raw.uploadDate : "",
    notes: typeof raw.notes === "string" ? raw.notes : "",
  };

  try {
    const record = await createIsoRecord(input, session.username);
    return NextResponse.json({ ok: true, record }, { status: 201, headers: NO_STORE });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create ISO link.";
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}

export async function PATCH(request: Request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403, headers: NO_STORE });
  }

  const session = await getPortalSessionFromCookies();
  if (!session?.username) return unauthorized();
  if (!isPortalAdmin(session)) return forbidden();

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Missing ISO record id." }, { status: 400, headers: NO_STORE });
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
  const input: Partial<IsoInput> = {};
  if (typeof raw.name === "string") input.name = raw.name;
  if (typeof raw.version === "string") input.version = raw.version;
  if (typeof raw.sha256 === "string") input.sha256 = raw.sha256;
  if (typeof raw.downloadUrl === "string") {
    if (!raw.downloadUrl.trim() || !isValidHttpUrl(raw.downloadUrl)) {
      return NextResponse.json(
        { error: "Please enter a valid http:// or https:// download URL." },
        { status: 400, headers: NO_STORE },
      );
    }
    input.downloadUrl = raw.downloadUrl;
  }
  if (typeof raw.fileName === "string") input.fileName = raw.fileName;
  if (typeof raw.fileSize === "number") input.fileSize = raw.fileSize;
  if (typeof raw.uploadDate === "string") input.uploadDate = raw.uploadDate;
  if (typeof raw.notes === "string") input.notes = raw.notes;

  try {
    const record = await updateIsoRecord(id, input, session.username);
    return NextResponse.json({ ok: true, record }, { headers: NO_STORE });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update ISO record.";
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}

export async function DELETE(request: Request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403, headers: NO_STORE });
  }

  const session = await getPortalSessionFromCookies();
  if (!session?.username) return unauthorized();
  if (!isPortalAdmin(session)) return forbidden();

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Missing ISO record id." }, { status: 400, headers: NO_STORE });
  }

  try {
    await deleteIsoRecord(id);
    return NextResponse.json({ ok: true, deletedId: id }, { headers: NO_STORE });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to delete ISO record.";
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}
