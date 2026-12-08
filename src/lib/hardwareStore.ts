import path from "path";
import { randomUUID } from "crypto";
import type { HardwareInput, HardwareRecord } from "@/lib/hardwareTypes";
import {
  readPersistentStore,
  writePersistentStore,
  type PersistentStoreSpec,
} from "@/lib/persistentJsonStore";

interface HardwareStoreFile {
  version: 1;
  items: HardwareRecord[];
}

const STORE_PATH =
  process.env.PORTAL_HARDWARE_FILE?.trim() ||
  path.join(process.cwd(), "data", "hardware-inventory.json");

function nowIso(): string {
  return new Date().toISOString();
}

function createSeedStore(): HardwareStoreFile {
  return {
    version: 1,
    items: [],
  };
}

function isValidHardwareStore(candidate: unknown): candidate is HardwareStoreFile {
  if (!candidate || typeof candidate !== "object") return false;
  const obj = candidate as Partial<HardwareStoreFile>;
  return obj.version === 1 && Array.isArray(obj.items);
}

const HARDWARE_STORE_SPEC: PersistentStoreSpec<HardwareStoreFile> = {
  kvKey: "kyber:portal:hardware:v1",
  diskPath: STORE_PATH,
  tmpFileName: "kyber-hardware-inventory.json",
  validate: isValidHardwareStore,
  createSeed: createSeedStore,
};

async function persistStore(store: HardwareStoreFile): Promise<void> {
  await writePersistentStore(HARDWARE_STORE_SPEC, store);
}

async function loadStore(): Promise<HardwareStoreFile> {
  return readPersistentStore(HARDWARE_STORE_SPEC);
}

export async function listHardwareRecords(): Promise<HardwareRecord[]> {
  const store = await loadStore();
  return [...store.items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getHardwareRecordById(id: string): Promise<HardwareRecord | null> {
  const store = await loadStore();
  return store.items.find((item) => item.id === id) || null;
}

export async function createHardwareRecord(
  input: HardwareInput,
  createdBy: string,
): Promise<HardwareRecord> {
  const store = await loadStore();

  const name = input.name.trim();
  const model = input.model.trim();
  const serialNumber = input.serialNumber.trim();
  const specifications = input.specifications.trim();
  const startDate = input.startDate.trim();
  const expirationDate = input.expirationDate.trim();

  if (!name) throw new Error("Asset Name is required.");
  if (!model) throw new Error("Hardware Model is required.");
  if (!serialNumber) throw new Error("Serial Number is required.");
  if (!startDate) throw new Error("Start Date is required.");
  if (!expirationDate) throw new Error("Expiration Date is required.");

  if (store.items.some((item) => item.serialNumber.toLowerCase() === serialNumber.toLowerCase())) {
    throw new Error(`Serial Number "${serialNumber}" is already logged in hardware inventory.`);
  }

  const timestamp = nowIso();
  const record: HardwareRecord = {
    id: randomUUID(),
    name,
    model,
    serialNumber,
    specifications,
    startDate,
    expirationDate,
    status: input.status || "active",
    customer: input.customer?.trim() || "",
    customerContact: input.customerContact?.trim() || "",
    location: input.location?.trim() || "",
    notes: input.notes?.trim() || "",
    createdBy,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  store.items.push(record);
  await persistStore(store);
  return record;
}

export async function updateHardwareRecord(
  id: string,
  input: Partial<HardwareInput>,
  actorUsername: string,
): Promise<HardwareRecord> {
  const store = await loadStore();
  const index = store.items.findIndex((item) => item.id === id);
  if (index < 0) throw new Error("Hardware asset not found.");

  const current = store.items[index];

  const nextSerial = input.serialNumber !== undefined ? input.serialNumber.trim() : current.serialNumber;
  if (!nextSerial) throw new Error("Serial Number cannot be empty.");

  if (
    store.items.some(
      (item) => item.id !== id && item.serialNumber.toLowerCase() === nextSerial.toLowerCase(),
    )
  ) {
    throw new Error(`Serial Number "${nextSerial}" is already logged by another asset.`);
  }

  const updated: HardwareRecord = {
    ...current,
    name: input.name !== undefined ? input.name.trim() : current.name,
    model: input.model !== undefined ? input.model.trim() : current.model,
    serialNumber: nextSerial,
    specifications: input.specifications !== undefined ? input.specifications.trim() : current.specifications,
    startDate: input.startDate !== undefined ? input.startDate.trim() : current.startDate,
    expirationDate: input.expirationDate !== undefined ? input.expirationDate.trim() : current.expirationDate,
    status: input.status !== undefined ? input.status : current.status,
    customer: input.customer !== undefined ? input.customer.trim() : current.customer,
    customerContact: input.customerContact !== undefined ? input.customerContact.trim() : current.customerContact,
    location: input.location !== undefined ? input.location.trim() : current.location,
    notes: input.notes !== undefined ? input.notes.trim() : current.notes,
    updatedAt: nowIso(),
  };

  store.items[index] = updated;
  await persistStore(store);
  return updated;
}

export async function deleteHardwareRecord(id: string): Promise<void> {
  const store = await loadStore();
  const index = store.items.findIndex((item) => item.id === id);
  if (index < 0) throw new Error("Hardware asset not found.");

  store.items.splice(index, 1);
  await persistStore(store);
}
