import { unlink } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import {
  readPersistentStore,
  writePersistentStore,
  type PersistentStoreSpec,
} from "@/lib/persistentJsonStore";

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

function isValidIsoStore(candidate: unknown): candidate is IsoStoreFile {
  if (!candidate || typeof candidate !== "object") return false;
  const obj = candidate as Partial<IsoStoreFile>;
  return obj.version === 1 && Array.isArray(obj.items);
}

const ISO_STORE_SPEC: PersistentStoreSpec<IsoStoreFile> = {
  kvKey: "kyber:portal:iso-downloads:v1",
  diskPath: STORE_PATH,
  tmpFileName: "kyber-iso-downloads.json",
  validate: isValidIsoStore,
  createSeed: createSeedStore,
};

async function persistStore(store: IsoStoreFile): Promise<void> {
  await writePersistentStore(ISO_STORE_SPEC, store);
}

async function loadStore(): Promise<IsoStoreFile> {
  return readPersistentStore(ISO_STORE_SPEC);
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
