import path from "path";
import { randomUUID } from "crypto";
import {
  readPersistentStore,
  writePersistentStore,
  type PersistentStoreSpec,
} from "@/lib/persistentJsonStore";
import {
  isRackPowerStatus,
  type RackChassisStyle,
  type RackDeviceInput,
  type RackDeviceRecord,
} from "@/lib/serverPlanTypes";

interface ServerPlanStoreFile {
  version: 1;
  rackTitle: string;
  totalUnits: number;
  items: RackDeviceRecord[];
}

const STORE_PATH = path.join(process.cwd(), "data", "server-plan-office.json");

function nowIso(): string {
  return new Date().toISOString();
}

function createSeedStore(): ServerPlanStoreFile {
  const ts = nowIso();
  return {
    version: 1,
    rackTitle: "KYBER Office — 36U Server Rack (Front View)",
    totalUnits: 36,
    items: [
      {
        id: "rack-01-router-ais",
        slotOrder: 1,
        uLabel: "U33–U34",
        name: "1. Router AIS",
        role: "ISP Fiber Gateway",
        ipAddress: "192.168.0.1",
        specs: "AIS Enterprise Fiber ONU / Gigabit Router · Dual Optical Uplinks",
        notes: "Primary internet gateway at top rack shelf",
        chassisStyle: "router-ais",
        calloutSide: "left",
        status: "on",
        updatedBy: "kyber",
        updatedAt: ts,
      },
      {
        id: "rack-02-fortigate-50e",
        slotOrder: 2,
        uLabel: "U29–U30",
        name: "2. Firewall Fortigate 50E",
        role: "Perimeter Firewall",
        ipAddress: "172.16.1.1/24",
        specs: "Fortinet FortiGate 50E · UTM / VPN / L3 Gateway",
        notes: "Core office subnet gateway (172.16.1.0/24)",
        chassisStyle: "firewall-fortigate",
        calloutSide: "right",
        status: "on",
        updatedBy: "kyber",
        updatedAt: ts,
      },
      {
        id: "rack-03-switch-alian",
        slotOrder: 3,
        uLabel: "U28",
        name: "3. Switch Alian",
        role: "Core Rack Switch",
        ipAddress: "—",
        specs: "24-Port Gigabit Ethernet + 2x SFP Uplink Rackmount Switch",
        notes: "LAN distribution for rack servers and office uplinks",
        chassisStyle: "switch-24p",
        calloutSide: "left",
        status: "on",
        updatedBy: "kyber",
        updatedAt: ts,
      },
      {
        id: "rack-04-dell-r420",
        slotOrder: 4,
        uLabel: "U24",
        name: "4. Server Dell PowerEdge R420",
        role: "Compute / Virtualization Host",
        ipAddress: "172.16.1.20",
        specs: "20 CPUs x Intel(R) Xeon(R) CPU E5-2470 v2 @ 2.40GHz | RAM 128GB",
        notes: "1U rack server · 4x 3.5-inch hot-swap SAS/SATA bays",
        chassisStyle: "dell-1u-lcd",
        calloutSide: "right",
        status: "on",
        updatedBy: "kyber",
        updatedAt: ts,
      },
      {
        id: "rack-05-cisco-ucs",
        slotOrder: 5,
        uLabel: "U19–U20",
        name: "5. Cisco Server UCS",
        role: "KYBER HCI",
        ipAddress: "172.16.1.75",
        specs: "Cisco UCS 2U Rack Server · 8x 2.5-inch Enterprise SAS/NVMe Bays",
        notes: "Running KYBER HCI Platform",
        chassisStyle: "cisco-ucs-2u",
        calloutSide: "left",
        status: "on",
        updatedBy: "kyber",
        updatedAt: ts,
      },
      {
        id: "rack-06-dell-r240",
        slotOrder: 6,
        uLabel: "U17",
        name: "6. Server Dell R240",
        role: "MARSLOQ SA (ตัวเก่า)",
        ipAddress: "172.16.1.205",
        specs: "Dell EMC PowerEdge R240 · 1U Standalone Log Appliance",
        notes: "MARSLOQ Standalone Appliance (ตัวเก่า)",
        chassisStyle: "dell-emc-1u",
        calloutSide: "right",
        status: "off",
        updatedBy: "kyber",
        updatedAt: ts,
      },
      {
        id: "rack-07-tower-left",
        slotOrder: 7,
        uLabel: "U07–U15 (L)",
        name: "7. Acer Veriton Node #1 (Left)",
        role: "Lab / Tower Workstation",
        ipAddress: "—",
        specs: "Acer Veriton SFF Mini-Tower (Left Bay on Lower Shelf)",
        notes: "Lower rack ventilated shelf — left unit",
        chassisStyle: "tower-pair-left",
        calloutSide: "left",
        status: "off",
        updatedBy: "kyber",
        updatedAt: ts,
      },
      {
        id: "rack-08-tower-right",
        slotOrder: 8,
        uLabel: "U07–U15 (R)",
        name: "8. Acer Veriton Node #2 (Right)",
        role: "Lab / Tower Workstation",
        ipAddress: "—",
        specs: "Acer Veriton SFF Mini-Tower (Right Bay on Lower Shelf)",
        notes: "Lower rack ventilated shelf — right unit",
        chassisStyle: "tower-pair-right",
        calloutSide: "right",
        status: "off",
        updatedBy: "kyber",
        updatedAt: ts,
      },
      {
        id: "rack-09-bottom-1u",
        slotOrder: 9,
        uLabel: "U01–U02",
        name: "9. Bottom 1U Rack Server",
        role: "Spare / Cold Standby",
        ipAddress: "—",
        specs: "1U Enterprise Rack Chassis (Bottom Bay)",
        notes: "Spare hardware mounted at base of 36U rack",
        chassisStyle: "bottom-server-1u",
        calloutSide: "left",
        status: "off",
        updatedBy: "kyber",
        updatedAt: ts,
      },
    ],
  };
}

function isValidServerPlanStore(candidate: unknown): candidate is ServerPlanStoreFile {
  if (!candidate || typeof candidate !== "object") return false;
  const obj = candidate as Partial<ServerPlanStoreFile>;
  return obj.version === 1 && Array.isArray(obj.items);
}

const SERVER_PLAN_SPEC: PersistentStoreSpec<ServerPlanStoreFile> = {
  kvKey: "kyber:portal:server-plan:v1",
  diskPath: STORE_PATH,
  tmpFileName: "kyber-server-plan-office.json",
  validate: isValidServerPlanStore,
  createSeed: createSeedStore,
};

async function loadStore(): Promise<ServerPlanStoreFile> {
  const store = await readPersistentStore(SERVER_PLAN_SPEC);
  if (store.items.length === 0) {
    const seeded = createSeedStore();
    await writePersistentStore(SERVER_PLAN_SPEC, seeded);
    return seeded;
  }
  return store;
}

async function persistStore(store: ServerPlanStoreFile): Promise<void> {
  await writePersistentStore(SERVER_PLAN_SPEC, store);
}

export async function listRackDevices(): Promise<{
  rackTitle: string;
  totalUnits: number;
  devices: RackDeviceRecord[];
}> {
  const store = await loadStore();
  const sorted = [...store.items].sort((a, b) => a.slotOrder - b.slotOrder);
  return {
    rackTitle: store.rackTitle,
    totalUnits: store.totalUnits,
    devices: sorted,
  };
}

export async function createRackDevice(
  input: RackDeviceInput,
  actorUsername: string,
): Promise<RackDeviceRecord> {
  const name = input.name?.trim();
  const uLabel = input.uLabel?.trim();
  if (!name) throw new Error("Device name is required.");
  if (!uLabel) throw new Error("Rack U-position is required (e.g. U22).");

  const store = await loadStore();
  const maxOrder = store.items.reduce((m, it) => Math.max(m, it.slotOrder), 0);

  const record: RackDeviceRecord = {
    id: `rack-${randomUUID().slice(0, 8)}`,
    slotOrder:
      typeof input.slotOrder === "number" && Number.isFinite(input.slotOrder)
        ? input.slotOrder
        : maxOrder + 1,
    uLabel,
    name,
    role: input.role?.trim() || "Rack Server",
    ipAddress: input.ipAddress?.trim() || "—",
    specs: input.specs?.trim() || "",
    notes: input.notes?.trim() || "",
    chassisStyle: (input.chassisStyle as RackChassisStyle) || "generic-1u",
    calloutSide: input.calloutSide === "right" ? "right" : "left",
    status: isRackPowerStatus(input.status) ? input.status : "on",
    updatedBy: actorUsername,
    updatedAt: nowIso(),
  };

  store.items.push(record);
  await persistStore(store);
  return record;
}

export async function updateRackDevice(
  id: string,
  input: Partial<RackDeviceInput>,
  actorUsername: string,
): Promise<RackDeviceRecord> {
  const store = await loadStore();
  const idx = store.items.findIndex((it) => it.id === id);
  if (idx < 0) throw new Error("Rack device not found.");

  const current = store.items[idx]!;
  const updated: RackDeviceRecord = {
    ...current,
    ...(typeof input.slotOrder === "number" &&
      Number.isFinite(input.slotOrder) && { slotOrder: input.slotOrder }),
    ...(typeof input.uLabel === "string" &&
      input.uLabel.trim() && { uLabel: input.uLabel.trim() }),
    ...(typeof input.name === "string" &&
      input.name.trim() && { name: input.name.trim() }),
    ...(typeof input.role === "string" && { role: input.role.trim() }),
    ...(typeof input.ipAddress === "string" && {
      ipAddress: input.ipAddress.trim() || "—",
    }),
    ...(typeof input.specs === "string" && { specs: input.specs.trim() }),
    ...(typeof input.notes === "string" && { notes: input.notes.trim() }),
    ...(typeof input.chassisStyle === "string" && {
      chassisStyle: input.chassisStyle as RackChassisStyle,
    }),
    ...(input.calloutSide === "left" || input.calloutSide === "right"
      ? { calloutSide: input.calloutSide }
      : {}),
    ...(isRackPowerStatus(input.status) && { status: input.status }),
    updatedBy: actorUsername,
    updatedAt: nowIso(),
  };

  store.items[idx] = updated;
  await persistStore(store);
  return updated;
}

export async function deleteRackDevice(id: string): Promise<void> {
  const store = await loadStore();
  const idx = store.items.findIndex((it) => it.id === id);
  if (idx < 0) throw new Error("Rack device not found.");

  store.items.splice(idx, 1);
  await persistStore(store);
}
