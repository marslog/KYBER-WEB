import { mkdir, readFile, writeFile } from "fs/promises";
import os from "os";
import path from "path";

export type StorageBackendMode = "upstash-kv" | "local-disk" | "vercel-ephemeral-tmp";

export interface StorageStatus {
  persistent: boolean;
  mode: StorageBackendMode;
}

export interface KvCredentials {
  url: string;
  token: string;
}

const CHUNK_CHAR_LIMIT = 250_000;

interface ChunkManifest {
  __kyberChunkedV1: true;
  parts: number;
  updatedAt: string;
}

const memoryFallbackMap = new Map<string, unknown>();

export function resolveKvCredentials(): KvCredentials | null {
  const candidates: Array<[string | undefined, string | undefined]> = [
    [process.env.KV_REST_API_URL, process.env.KV_REST_API_TOKEN],
    [process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN],
  ];

  for (const [rawUrl, rawToken] of candidates) {
    const url = rawUrl?.trim().replace(/\/+$/, "");
    const token = rawToken?.trim();
    if (url && token) {
      return { url, token };
    }
  }

  // Auto-detect custom prefixes created via Vercel Storage Marketplace (e.g. STORAGE_REST_API_URL)
  for (const envKey of Object.keys(process.env)) {
    if (envKey.endsWith("_REST_API_URL")) {
      const prefix = envKey.slice(0, -"_REST_API_URL".length);
      const url = process.env[envKey]?.trim().replace(/\/+$/, "");
      const token = process.env[`${prefix}_REST_API_TOKEN`]?.trim();
      if (url && token) return { url, token };
    }
    if (envKey.endsWith("_REDIS_REST_URL")) {
      const prefix = envKey.slice(0, -"_REDIS_REST_URL".length);
      const url = process.env[envKey]?.trim().replace(/\/+$/, "");
      const token = process.env[`${prefix}_REDIS_REST_TOKEN`]?.trim();
      if (url && token) return { url, token };
    }
  }

  return null;
}

export function getStorageStatus(): StorageStatus {
  if (resolveKvCredentials() !== null) {
    return { persistent: true, mode: "upstash-kv" };
  }
  if (process.env.VERCEL === "1") {
    return { persistent: false, mode: "vercel-ephemeral-tmp" };
  }
  return { persistent: true, mode: "local-disk" };
}

async function kvCommand(
  creds: KvCredentials,
  command: [string, ...string[]],
): Promise<string | null> {
  const res = await fetch(creds.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${creds.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Upstash KV HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as { result?: string | null; error?: string };
  if (data.error) {
    throw new Error(`Upstash KV error: ${data.error}`);
  }
  return typeof data.result === "string" ? data.result : null;
}

async function kvReadRaw(creds: KvCredentials, key: string): Promise<string | null> {
  const head = await kvCommand(creds, ["GET", key]);
  if (head === null) return null;

  if (head.startsWith('{"__kyberChunkedV1":true')) {
    const manifest = JSON.parse(head) as ChunkManifest;
    if (manifest.__kyberChunkedV1 && typeof manifest.parts === "number" && manifest.parts > 0) {
      const partPromises = Array.from({ length: manifest.parts }, (_, idx) =>
        kvCommand(creds, ["GET", `${key}:part:${idx}`]),
      );
      const parts = await Promise.all(partPromises);
      if (parts.some((p) => p === null)) {
        throw new Error(`Corrupted chunked KV record for key "${key}".`);
      }
      return parts.join("");
    }
  }

  return head;
}

async function kvWriteRaw(creds: KvCredentials, key: string, serialized: string): Promise<void> {
  if (serialized.length <= CHUNK_CHAR_LIMIT) {
    await kvCommand(creds, ["SET", key, serialized]);
    return;
  }

  const totalParts = Math.ceil(serialized.length / CHUNK_CHAR_LIMIT);
  for (let idx = 0; idx < totalParts; idx++) {
    const slice = serialized.slice(idx * CHUNK_CHAR_LIMIT, (idx + 1) * CHUNK_CHAR_LIMIT);
    await kvCommand(creds, ["SET", `${key}:part:${idx}`, slice]);
  }

  const manifest: ChunkManifest = {
    __kyberChunkedV1: true,
    parts: totalParts,
    updatedAt: new Date().toISOString(),
  };
  await kvCommand(creds, ["SET", key, JSON.stringify(manifest)]);
}

export interface PersistentStoreSpec<T> {
  kvKey: string;
  diskPath: string;
  tmpFileName: string;
  validate: (candidate: unknown) => candidate is T;
  createSeed: () => T;
}

export async function writePersistentStore<T>(
  spec: Pick<PersistentStoreSpec<T>, "kvKey" | "diskPath" | "tmpFileName">,
  store: T,
): Promise<void> {
  memoryFallbackMap.set(spec.kvKey, store);
  const creds = resolveKvCredentials();

  if (creds) {
    await kvWriteRaw(creds, spec.kvKey, JSON.stringify(store));
    if (process.env.VERCEL !== "1") {
      try {
        await mkdir(path.dirname(spec.diskPath), { recursive: true });
        await writeFile(/*turbopackIgnore: true*/ spec.diskPath, JSON.stringify(store, null, 2), "utf8");
      } catch {
        // Ignore local sync write failure when KV succeeded
      }
    }
    return;
  }

  const pretty = JSON.stringify(store, null, 2);
  try {
    await mkdir(path.dirname(spec.diskPath), { recursive: true });
    await writeFile(/*turbopackIgnore: true*/ spec.diskPath, pretty, "utf8");
    return;
  } catch {
    // Serverless read-only filesystem without KV: fall back to /tmp
  }

  try {
    const tmpPath = path.join(os.tmpdir(), spec.tmpFileName);
    await writeFile(/*turbopackIgnore: true*/ tmpPath, pretty, "utf8");
  } catch {
    // In-memory fallback only
  }
}

export async function readPersistentStore<T>(spec: PersistentStoreSpec<T>): Promise<T> {
  const creds = resolveKvCredentials();

  // 1. Primary Cloud Persistent Backend: Upstash Redis / Vercel KV
  if (creds) {
    try {
      const raw = await kvReadRaw(creds, spec.kvKey);
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (spec.validate(parsed)) {
          memoryFallbackMap.set(spec.kvKey, parsed);
          return parsed;
        }
      }
    } catch (err) {
      console.error(`[persistentJsonStore] KV read error for ${spec.kvKey}:`, err);
    }

    // Initialize empty KV key once from committed disk JSON (if valid) or seed
    let initial: T | null = null;
    try {
      const diskRaw = await readFile(/*turbopackIgnore: true*/ spec.diskPath, "utf8");
      const diskParsed: unknown = JSON.parse(diskRaw);
      if (spec.validate(diskParsed)) {
        initial = diskParsed;
      }
    } catch {
      // Ignore missing disk seed
    }

    if (!initial) {
      initial = spec.createSeed();
    }

    try {
      await kvWriteRaw(creds, spec.kvKey, JSON.stringify(initial));
    } catch (err) {
      console.error(`[persistentJsonStore] Initial KV seed write failed for ${spec.kvKey}:`, err);
    }
    memoryFallbackMap.set(spec.kvKey, initial);
    return initial;
  }

  // 2. Ephemeral /tmp check (when on Vercel before KV is connected)
  const tmpPath = path.join(os.tmpdir(), spec.tmpFileName);
  try {
    const tmpRaw = await readFile(/*turbopackIgnore: true*/ tmpPath, "utf8");
    const tmpParsed: unknown = JSON.parse(tmpRaw);
    if (spec.validate(tmpParsed)) {
      memoryFallbackMap.set(spec.kvKey, tmpParsed);
      return tmpParsed;
    }
  } catch {
    // No /tmp override
  }

  // 3. Local Disk JSON file
  try {
    const diskRaw = await readFile(/*turbopackIgnore: true*/ spec.diskPath, "utf8");
    const diskParsed: unknown = JSON.parse(diskRaw);
    if (spec.validate(diskParsed)) {
      memoryFallbackMap.set(spec.kvKey, diskParsed);
      return diskParsed;
    }
  } catch {
    // Missing local file
  }

  // 4. In-memory or fresh seed
  const cached = memoryFallbackMap.get(spec.kvKey);
  if (cached && spec.validate(cached)) {
    return cached;
  }

  const seeded = spec.createSeed();
  await writePersistentStore(spec, seeded);
  return seeded;
}
