import { mkdir, readFile, writeFile, unlink } from "fs/promises";
import os from "os";
import path from "path";
import { randomUUID } from "crypto";

export interface IsoRecord {
  id: string;
  name: string;
  version: string;
  sha256: string;
  downloadUrl: string;
  fileName?: string;
  fileSize?: number;
  filePath?: string;
  uploadDate: string; // YYYY-MM-DD
  notes: string;
  createdBy: string;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface IsoInput {
  name: string;
  version: string;
  sha256?: string;
  downloadUrl?: string;
  fileName?: string;
  fileSize?: number;
  filePath?: string;
  uploadDate: string;
  notes: string;
}

interface IsoStoreFile {
  version: 1;
  items: IsoRecord[];
}

const STORE_PATH = path.join(process.cwd(), "data", "iso-downloads.json");
const TMP_STORE_PATH = path.join(os.tmpdir(), "kyber-iso-downloads.json");

let memoryStore: IsoStoreFile | null = null;

function nowIso(): string {
  return new Date().toISOString();
}

function todayYmd(): string {
  return new Date().toISOString().slice(0, 10);
}

function createSeedStore(): IsoStoreFile {
  return {
    version: 1,
    items: [],
  };
}

async function persistStore(store: IsoStoreFile): Promise<void> {
  memoryStore = store;
  const serialized = JSON.stringify(store, null, 2);
  try {
    await mkdir(path.dirname(STORE_PATH), { recursive: true });
    await writeFile(/*turbopackIgnore: true*/ STORE_PATH, serialized, "utf8");
    return;
  } catch {
    // Serverless read-only filesystem (/var/task): fall back to /tmp so SSR & API routes share state
  }
  try {
    await writeFile(/*turbopackIgnore: true*/ TMP_STORE_PATH, serialized, "utf8");
  } catch {
    // Fallback to in-memory store
  }
}

async function loadStore(): Promise<IsoStoreFile> {
  // On serverless (Vercel), check /tmp first if an admin updated records during this warm instance
  try {
    const tmpRaw = await readFile(/*turbopackIgnore: true*/ TMP_STORE_PATH, "utf8");
    const tmpParsed = JSON.parse(tmpRaw) as IsoStoreFile;
    if (tmpParsed?.version === 1 && Array.isArray(tmpParsed.items)) {
      memoryStore = tmpParsed;
      return tmpParsed;
    }
  } catch {
    // No /tmp override yet; read committed data/iso-downloads.json
  }

  try {
    const raw = await readFile(/*turbopackIgnore: true*/ STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as IsoStoreFile;
    if (parsed?.version === 1 && Array.isArray(parsed.items)) {
      memoryStore = parsed;
      return parsed;
    }
  } catch {
    // fallback to memoryStore or seed
  }

  if (memoryStore) return memoryStore;

  const seeded = createSeedStore();
  await persistStore(seeded);
  return seeded;
}

export async function listIsoRecords(): Promise<IsoRecord[]> {
  const store = await loadStore();
  return [...store.items].sort((a, b) => b.uploadDate.localeCompare(a.uploadDate));
}

export async function getIsoRecordById(id: string): Promise<IsoRecord | null> {
  const store = await loadStore();
  return store.items.find((item) => item.id === id) || null;
}

export async function createIsoRecord(
  input: IsoInput,
  createdBy: string,
): Promise<IsoRecord> {
  if (!input.name.trim()) throw new Error("ISO name is required.");
  if (!input.downloadUrl || !input.downloadUrl.trim()) {
    throw new Error("Download link URL is required.");
  }

  const store = await loadStore();
  const timestamp = nowIso();
  const recordId = randomUUID();
  const record: IsoRecord = {
    id: recordId,
    name: input.name.trim(),
    version: input.version.trim(),
    sha256: input.sha256 ? input.sha256.trim().toLowerCase() : "",
    downloadUrl: input.downloadUrl.trim(),
    fileName: input.fileName?.trim() || undefined,
    fileSize: typeof input.fileSize === "number" && input.fileSize > 0 ? input.fileSize : undefined,
    filePath: undefined,
    uploadDate: input.uploadDate || todayYmd(),
    notes: input.notes.trim(),
    createdBy,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  store.items.push(record);
  await persistStore(store);
  return record;
}

export async function updateIsoRecord(
  id: string,
  input: Partial<IsoInput>,
  updatedBy: string,
): Promise<IsoRecord> {
  const store = await loadStore();
  const idx = store.items.findIndex((item) => item.id === id);
  if (idx === -1) throw new Error("ISO record not found.");

  const existing = store.items[idx]!;
  const updated: IsoRecord = {
    ...existing,
    ...(input.name !== undefined && { name: input.name.trim() }),
    ...(input.version !== undefined && { version: input.version.trim() }),
    ...(input.sha256 !== undefined && { sha256: input.sha256.trim().toLowerCase() }),
    ...(input.downloadUrl !== undefined && { downloadUrl: input.downloadUrl.trim() }),
    ...(input.fileName !== undefined && { fileName: input.fileName }),
    ...(input.fileSize !== undefined && { fileSize: input.fileSize }),
    ...(input.filePath !== undefined && { filePath: input.filePath }),
    ...(input.uploadDate !== undefined && { uploadDate: input.uploadDate }),
    ...(input.notes !== undefined && { notes: input.notes }),
    updatedAt: new Date().toISOString(),
  };

  void updatedBy; // audit trail placeholder
  store.items[idx] = updated;
  await persistStore(store);
  return updated;
}

export async function deleteIsoRecord(id: string): Promise<void> {
  const store = await loadStore();
  const idx = store.items.findIndex((item) => item.id === id);
  if (idx === -1) throw new Error("ISO record not found.");
  const [removed] = store.items.splice(idx, 1);
  if (removed?.filePath) {
    try {
      await unlink(removed.filePath);
    } catch {
      // ignore if file doesn't exist on disk
    }
  }
  await persistStore(store);
}
