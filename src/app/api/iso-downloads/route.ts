import { NextResponse } from "next/server";
import { isAllowedOrigin } from "@/lib/apiSecurity";
import { createIsoRecord, listIsoRecords } from "@/lib/isoStore";
import type { IsoInput } from "@/lib/isoStore";
import { getPortalSessionFromCookies } from "@/lib/portalSessionServer";
import { mkdir, rename, stat, unlink } from "fs/promises";
import { createReadStream, createWriteStream } from "fs";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
import path from "path";
import { createHash, randomUUID } from "crypto";

const NO_STORE = { "Cache-Control": "no-store" };

function unauthorized() {
  return NextResponse.json(
    { error: "Login required to access ISO downloads." },
    { status: 403, headers: NO_STORE },
  );
}

function sanitizeUploadId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
}

async function computeDiskFileSha256(targetPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    const stream = createReadStream(targetPath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("end", () => resolve(hash.digest("hex")));
    stream.on("error", reject);
  });
}

export async function GET() {
  const session = await getPortalSessionFromCookies();
  if (!session) return unauthorized();

  const records = await listIsoRecords();
  return NextResponse.json({ records }, { headers: NO_STORE });
}

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403, headers: NO_STORE });
  }

  const session = await getPortalSessionFromCookies();
  if (!session?.username) return unauthorized();

  const uploadPhase = request.headers.get("x-upload-phase");
  const contentType = request.headers.get("content-type") || "";
  const uploadsDir = path.join(process.cwd(), "data", "uploads", "isos");

  /* ── 1. Chunked Upload Protocol (avoids HTTP 413 across Nginx / Cloudflare / proxies) ── */
  if (uploadPhase === "chunk") {
    if (process.env.VERCEL === "1") {
      return NextResponse.json(
        {
          code: "SERVERLESS_READONLY_STORAGE",
          error:
            "Vercel Serverless does not have persistent local disk for large ISO binaries. Paste an External Download URL (Cloudflare R2, S3, Google Drive, or NAS) below — keep the ISO file selected to auto-fill its SHA-256 checksum & size.",
        },
        { status: 422, headers: NO_STORE },
      );
    }

    const uploadId = sanitizeUploadId(request.headers.get("x-upload-id") || "");
    const chunkIndex = parseInt(request.headers.get("x-chunk-index") || "0", 10);
    if (!uploadId || Number.isNaN(chunkIndex) || chunkIndex < 0) {
      return NextResponse.json({ error: "Invalid chunk upload headers." }, { status: 400, headers: NO_STORE });
    }
    if (!request.body) {
      return NextResponse.json({ error: "Empty chunk payload." }, { status: 400, headers: NO_STORE });
    }

    try {
      await mkdir(uploadsDir, { recursive: true });
      const partPath = path.join(uploadsDir, `.part-${uploadId}`);
      const writeStream = createWriteStream(partPath, { flags: chunkIndex === 0 ? "w" : "a" });
      const nodeStream = Readable.fromWeb(request.body as any);
      await pipeline(nodeStream, writeStream);
      return NextResponse.json({ ok: true, chunkIndex }, { status: 200, headers: NO_STORE });
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === "EROFS" || code === "EACCES") {
        return NextResponse.json(
          {
            code: "SERVERLESS_READONLY_STORAGE",
            error:
              "Server filesystem is read-only. Please paste an External Download URL (S3 / R2 / Google Drive / NAS) — keep the ISO file selected to auto-fill its SHA-256 & size.",
          },
          { status: 422, headers: NO_STORE },
        );
      }
      console.error("[POST /api/iso-downloads chunk error]:", err);
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to write chunk." },
        { status: 500, headers: NO_STORE },
      );
    }
  }

  if (uploadPhase === "abort") {
    const uploadId = sanitizeUploadId(request.headers.get("x-upload-id") || "");
    if (uploadId) {
      const partPath = path.join(uploadsDir, `.part-${uploadId}`);
      await unlink(partPath).catch(() => {});
    }
    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  }

  if (uploadPhase === "complete") {
    try {
      const body = (await request.json()) as Record<string, unknown>;
      const uploadId = sanitizeUploadId(typeof body.uploadId === "string" ? body.uploadId : "");
      const rawFileName = typeof body.fileName === "string" ? body.fileName : "uploaded.iso";
      if (!uploadId) {
        return NextResponse.json({ error: "Missing uploadId." }, { status: 400, headers: NO_STORE });
      }

      const partPath = path.join(uploadsDir, `.part-${uploadId}`);
      const fileStats = await stat(partPath);
      const safeId = randomUUID();
      const sanitized = rawFileName.replace(/[^a-zA-Z0-9._-]/g, "_");
      const finalPath = path.join(uploadsDir, `${safeId}-${sanitized}`);
      await rename(partPath, finalPath);

      const clientSha = typeof body.sha256 === "string" ? body.sha256.trim().toLowerCase() : "";
      const computedSha = clientSha || (await computeDiskFileSha256(finalPath));

      const record = await createIsoRecord(
        {
          name:
            (typeof body.name === "string" ? body.name.trim() : "") ||
            rawFileName.replace(/\.[^/.]+$/, ""),
          version: typeof body.version === "string" ? body.version : "",
          sha256: computedSha,
          downloadUrl: typeof body.downloadUrl === "string" ? body.downloadUrl : "",
          fileName: rawFileName,
          fileSize: fileStats.size,
          filePath: finalPath,
          uploadDate:
            (typeof body.uploadDate === "string" && body.uploadDate) ||
            new Date().toISOString().slice(0, 10),
          notes: typeof body.notes === "string" ? body.notes : "",
        },
        session.username,
      );

      return NextResponse.json({ ok: true, record }, { status: 201, headers: NO_STORE });
    } catch (err) {
      console.error("[POST /api/iso-downloads complete error]:", err);
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to finalize chunked ISO upload." },
        { status: 400, headers: NO_STORE },
      );
    }
  }

  /* ── 2. Legacy Single-Stream / Multipart / JSON Metadata Paths ── */
  let name = "";
  let version = "";
  let sha256 = "";
  let downloadUrl = "";
  let uploadDate = "";
  let notes = "";
  let fileName: string | undefined;
  let fileSize: number | undefined;
  let filePath: string | undefined;

  if (contentType.includes("application/octet-stream") || request.headers.get("x-iso-filename")) {
    try {
      fileName = decodeURIComponent(request.headers.get("x-iso-filename") || "uploaded.iso");
      name = decodeURIComponent(request.headers.get("x-iso-name") || "").trim() || fileName.replace(/\.[^/.]+$/, "");
      version = decodeURIComponent(request.headers.get("x-iso-version") || "").trim();
      uploadDate = request.headers.get("x-iso-date") || new Date().toISOString().slice(0, 10);
      notes = decodeURIComponent(request.headers.get("x-iso-notes") || "").trim();
      const dlHeader = request.headers.get("x-iso-downloadurl");
      if (dlHeader) downloadUrl = decodeURIComponent(dlHeader).trim();
      const sizeHeader = request.headers.get("x-iso-filesize") || request.headers.get("content-length");
      fileSize = sizeHeader ? parseInt(sizeHeader, 10) : undefined;

      if (!request.body) {
        return NextResponse.json({ error: "No file content received." }, { status: 400, headers: NO_STORE });
      }

      await mkdir(uploadsDir, { recursive: true });

      const safeId = randomUUID();
      const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
      const diskTarget = path.join(uploadsDir, `${safeId}-${sanitized}`);

      const writeStream = createWriteStream(diskTarget);
      const nodeStream = Readable.fromWeb(request.body as any);
      const hasher = createHash("sha256");

      nodeStream.on("data", (chunk) => {
        hasher.update(chunk);
      });

      await pipeline(nodeStream, writeStream);

      filePath = diskTarget;
      sha256 = hasher.digest("hex");
    } catch (err) {
      console.error("[POST /api/iso-downloads raw stream error]:", err);
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to process streamed file." },
        { status: 400, headers: NO_STORE },
      );
    }
  } else if (contentType.includes("multipart/form-data")) {
    try {
      const formData = await request.formData();
      name = (formData.get("name") as string) || "";
      version = (formData.get("version") as string) || "";
      uploadDate = (formData.get("uploadDate") as string) || "";
      notes = (formData.get("notes") as string) || "";
      sha256 = (formData.get("sha256") as string) || "";
      downloadUrl = (formData.get("downloadUrl") as string) || "";

      const file = formData.get("file") as File | null;
      if (file && typeof file === "object" && file.size > 0) {
        fileName = file.name;
        fileSize = file.size;

        if (!name.trim()) {
          name = (file.name ? file.name.replace(/\.[^/.]+$/, "") : "KYBER-ISO").trim() || "KYBER-ISO";
        }

        await mkdir(uploadsDir, { recursive: true });

        const safeId = randomUUID();
        const sanitized = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const diskTarget = path.join(uploadsDir, `${safeId}-${sanitized}`);

        const writeStream = createWriteStream(diskTarget);
        let nodeStream: Readable;
        if (typeof file.stream === "function") {
          nodeStream = Readable.fromWeb(file.stream() as any);
        } else {
          const ab = await file.arrayBuffer();
          nodeStream = Readable.from(Buffer.from(ab));
        }

        const hasher = createHash("sha256");
        nodeStream.on("data", (chunk) => {
          hasher.update(chunk);
        });

        await pipeline(nodeStream, writeStream);

        filePath = diskTarget;
        if (!sha256) {
          sha256 = hasher.digest("hex");
        }
      }
    } catch (err) {
      console.error("[POST /api/iso-downloads upload error]:", err);
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to process uploaded file." },
        { status: 400, headers: NO_STORE },
      );
    }
  } else {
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
    name = typeof raw.name === "string" ? raw.name : "";
    version = typeof raw.version === "string" ? raw.version : "";
    sha256 = typeof raw.sha256 === "string" ? raw.sha256 : "";
    downloadUrl = typeof raw.downloadUrl === "string" ? raw.downloadUrl : "";
    uploadDate = typeof raw.uploadDate === "string" ? raw.uploadDate : "";
    notes = typeof raw.notes === "string" ? raw.notes : "";
    fileName = typeof raw.fileName === "string" ? raw.fileName : undefined;
    fileSize = typeof raw.fileSize === "number" ? raw.fileSize : undefined;
  }

  const input: IsoInput = {
    name,
    version,
    sha256,
    downloadUrl,
    fileName,
    fileSize,
    filePath,
    uploadDate,
    notes,
  };

  try {
    const record = await createIsoRecord(input, session.username);
    return NextResponse.json({ ok: true, record }, { status: 201, headers: NO_STORE });
  } catch (error) {
    console.error("[POST /api/iso-downloads creation error]:", error);
    const message = error instanceof Error ? error.message : "Unable to create ISO record.";
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}
