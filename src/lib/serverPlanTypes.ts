export type RackPowerStatus = "on" | "off";

export type RackChassisStyle =
  | "router-ais"
  | "firewall-fortigate"
  | "switch-24p"
  | "dell-1u-lcd"
  | "cisco-ucs-2u"
  | "dell-emc-1u"
  | "tower-pair-left"
  | "tower-pair-right"
  | "bottom-server-1u"
  | "generic-1u";

export interface RackDeviceRecord {
  id: string;
  slotOrder: number;
  uLabel: string;
  name: string;
  role: string;
  ipAddress: string;
  specs: string;
  notes: string;
  chassisStyle: RackChassisStyle;
  calloutSide: "left" | "right";
  status: RackPowerStatus;
  updatedBy: string;
  updatedAt: string;
}

export interface RackDeviceInput {
  slotOrder?: number;
  uLabel: string;
  name: string;
  role?: string;
  ipAddress?: string;
  specs?: string;
  notes?: string;
  chassisStyle?: RackChassisStyle;
  calloutSide?: "left" | "right";
  status?: RackPowerStatus;
}

export function isRackPowerStatus(val: unknown): val is RackPowerStatus {
  return val === "on" || val === "off";
}
