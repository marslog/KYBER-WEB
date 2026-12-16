"use client";

import React, { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Eye,
  Loader2,
  Pencil as Edit3,
  Plus,
  Server,
  Trash2,
  X,
} from "lucide-react";
import type {
  RackDeviceInput,
  RackDeviceRecord,
  RackPowerStatus,
} from "@/lib/serverPlanTypes";

function PowerIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 2v10" />
      <path d="M18.4 6.6a9 9 0 1 1-12.77.04" />
    </svg>
  );
}

const EMPTY_DEVICE_FORM: RackDeviceInput = {
  uLabel: "U16",
  name: "",
  role: "Rack Server",
  ipAddress: "",
  specs: "",
  notes: "",
  calloutSide: "right",
  status: "on",
};

function PowerToggleButton({
  status,
  busy,
  onToggle,
  compact = false,
}: {
  status: RackPowerStatus;
  busy: boolean;
  onToggle: () => void;
  compact?: boolean;
}) {
  const isOn = status === "on";
  return (
    <button
      type="button"
      disabled={busy}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      title={isOn ? "Currently ON — Click to switch OFF" : "Currently OFF — Click to switch ON"}
      className={`inline-flex items-center gap-1.5 rounded-full font-mono font-bold transition-all cursor-pointer disabled:opacity-50 ${
        compact ? "px-2.5 py-0.5 text-[10px]" : "px-3.5 py-1.5 text-xs"
      } ${
        isOn
          ? "bg-emerald-600 text-white shadow-[0_0_12px_rgba(16,185,129,0.35)] hover:bg-emerald-700"
          : "bg-slate-200 text-slate-700 border border-slate-300 hover:bg-slate-300"
      }`}
    >
      {busy ? (
        <Loader2 className={compact ? "w-3 h-3 animate-spin" : "w-3.5 h-3.5 animate-spin"} />
      ) : (
        <PowerIcon className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
      )}
      <span>{isOn ? "ON" : "OFF"}</span>
    </button>
  );
}

/* ── Realistic Hardware Chassis Faceplate inside the 36U Rack ── */
function RackChassisSlot({
  device,
  selected,
  toggling,
  onSelect,
  onToggle,
}: {
  device: RackDeviceRecord;
  selected: boolean;
  toggling: boolean;
  onSelect: () => void;
  onToggle: () => void;
}) {
  const isOn = device.status === "on";
  const ringClass = selected
    ? "ring-2 ring-[#ff5c00] shadow-[0_0_18px_rgba(255,92,0,0.35)]"
    : "hover:ring-1 hover:ring-white/40";

  if (device.chassisStyle === "router-ais") {
    return (
      <div
        onClick={onSelect}
        className={`relative rounded-md bg-[#1e242b] border border-slate-700 px-3 py-2.5 cursor-pointer transition-all ${ringClass} ${
          !isOn ? "opacity-55 grayscale" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isOn ? "bg-lime-400 shadow-[0_0_8px_#a3e635]" : "bg-slate-600"
              }`}
            />
            <span className="font-mono text-[10px] font-bold text-lime-400 tracking-wider">
              AIS
            </span>
            <span className="text-[11px] font-semibold text-white truncate">{device.name}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="hidden sm:flex items-center gap-1">
              {[0, 1, 2, 3, 4].map((p) => (
                <span
                  key={p}
                  className={`w-2.5 h-2 rounded-[1px] border border-slate-600 ${
                    isOn ? "bg-amber-400/80" : "bg-slate-800"
                  }`}
                />
              ))}
            </div>
            <PowerToggleButton status={device.status} busy={toggling} onToggle={onToggle} compact />
          </div>
        </div>
        <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-slate-400">
          <span>{device.uLabel}</span>
          <span>{device.ipAddress}</span>
        </div>
      </div>
    );
  }

  if (device.chassisStyle === "firewall-fortigate") {
    return (
      <div
        onClick={onSelect}
        className={`relative rounded-md bg-[#f1f5f9] border border-slate-300 px-3 py-2.5 text-slate-900 cursor-pointer transition-all ${ringClass} ${
          !isOn ? "opacity-55 grayscale" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isOn ? "bg-emerald-500 shadow-[0_0_6px_#10b981]" : "bg-slate-400"
              }`}
            />
            <span className="font-mono text-[9.5px] font-extrabold tracking-wider text-rose-600">
              FORTINET
            </span>
            <span className="text-[11px] font-bold text-slate-900 truncate">FortiGate 50E</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="hidden sm:flex items-center gap-0.5">
              {[0, 1, 2, 3, 4, 5].map((p) => (
                <span
                  key={p}
                  className={`w-2 h-2 rounded-[1px] ${
                    isOn ? "bg-slate-800 border-t-2 border-emerald-400" : "bg-slate-400"
                  }`}
                />
              ))}
            </div>
            <PowerToggleButton status={device.status} busy={toggling} onToggle={onToggle} compact />
          </div>
        </div>
        <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-slate-600">
          <span>{device.uLabel}</span>
          <span>{device.ipAddress}</span>
        </div>
      </div>
    );
  }

  if (device.chassisStyle === "switch-24p") {
    return (
      <div
        onClick={onSelect}
        className={`relative rounded-md bg-[#181c22] border border-slate-700 px-3 py-2 cursor-pointer transition-all ${ringClass} ${
          !isOn ? "opacity-55 grayscale" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  isOn ? "bg-emerald-400 shadow-[0_0_6px_#34d399]" : "bg-slate-600"
                }`}
              />
              <span className="text-[11px] font-semibold text-white truncate">{device.name}</span>
            </div>
            <span className="text-[9.5px] font-mono text-sky-400">{device.uLabel} · 24x GbE</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:grid grid-cols-12 gap-[2px] bg-black/50 p-1 rounded border border-slate-700">
              {Array.from({ length: 24 }, (_, idx) => (
                <span
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-[0.5px] ${
                    isOn && idx < 16
                      ? idx < 6
                        ? "bg-sky-400"
                        : "bg-emerald-400"
                      : "bg-slate-700"
                  }`}
                />
              ))}
            </div>
            <PowerToggleButton status={device.status} busy={toggling} onToggle={onToggle} compact />
          </div>
        </div>
      </div>
    );
  }

  if (device.chassisStyle === "cisco-ucs-2u") {
    return (
      <div
        onClick={onSelect}
        className={`relative rounded-md bg-gradient-to-b from-[#d8dde4] to-[#bac2cc] border border-slate-400 px-3 py-3.5 text-slate-900 cursor-pointer transition-all ${ringClass} ${
          !isOn ? "opacity-55 grayscale" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                isOn ? "bg-emerald-500 shadow-[0_0_8px_#10b981]" : "bg-slate-500"
              }`}
            />
            <span className="text-[11.5px] font-extrabold text-slate-900 truncate">
              {device.name}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#ff5c00] text-white font-mono text-[9px] font-bold shrink-0">
              {device.role || "KYBER HCI"}
            </span>
          </div>
          <PowerToggleButton status={device.status} busy={toggling} onToggle={onToggle} compact />
        </div>
        {/* 2U Mesh + 8x 2.5" Drive Caddies */}
        <div className="grid grid-cols-12 gap-1.5 items-center">
          <div className="col-span-6 h-6 rounded bg-slate-700/80 border border-slate-500 px-2 flex items-center justify-between font-mono text-[9.5px] text-slate-200">
            <span>{device.uLabel}</span>
            <span>{device.ipAddress}</span>
          </div>
          <div className="col-span-6 grid grid-cols-4 gap-1">
            {Array.from({ length: 8 }, (_, idx) => (
              <span
                key={idx}
                className="h-2.5 rounded-[1px] bg-slate-300 border border-slate-500 flex items-center justify-end pr-0.5"
              >
                <span
                  className={`w-1 h-1 rounded-full ${
                    isOn ? "bg-emerald-500" : "bg-slate-500"
                  }`}
                />
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Dell 1U R420 / Dell R240 / Bottom 1U / Generic 1U
  const isMetallic = device.chassisStyle === "bottom-server-1u";
  const hasBlueLcd = device.chassisStyle === "dell-1u-lcd";

  return (
    <div
      onClick={onSelect}
      className={`relative rounded-md border px-3 py-2.5 cursor-pointer transition-all ${ringClass} ${
        isMetallic
          ? "bg-gradient-to-r from-[#cfd5dc] to-[#b5bec8] border-slate-400 text-slate-900"
          : "bg-[#191d24] border-slate-700 text-white"
      } ${!isOn ? "opacity-55 grayscale" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isOn
                ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                : isMetallic
                  ? "bg-slate-500"
                  : "bg-slate-600"
            }`}
          />
          {hasBlueLcd && (
            <span
              className={`px-1.5 py-0.5 rounded-[2px] font-mono text-[8.5px] font-bold shrink-0 ${
                isOn ? "bg-sky-500 text-white shadow-[0_0_8px_#0ea5e9]" : "bg-slate-800 text-slate-500"
              }`}
            >
              LCD
            </span>
          )}
          <span className="text-[11px] font-semibold truncate">{device.name}</span>
        </div>
        <PowerToggleButton status={device.status} busy={toggling} onToggle={onToggle} compact />
      </div>
      <div
        className={`mt-1.5 flex items-center justify-between text-[10px] font-mono ${
          isMetallic ? "text-slate-700" : "text-slate-400"
        }`}
      >
        <span>
          {device.uLabel}
          {device.role ? ` · ${device.role}` : ""}
        </span>
        <span>{device.ipAddress}</span>
      </div>
    </div>
  );
}

export default function ServerPlanPanel() {
  const [rackTitle, setRackTitle] = useState("KYBER Office — 36U Server Rack (Front View)");
  const [devices, setDevices] = useState<RackDeviceRecord[]>([]);
  const [storage, setStorage] = useState<{ persistent: boolean; mode: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "on" | "off">("all");
  const [togglingIds, setTogglingIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Reference 3D photo modal
  const [showRefPhoto, setShowRefPhoto] = useState(false);

  // Add / Edit modal
  const [isCreating, setIsCreating] = useState(false);
  const [editingDevice, setEditingDevice] = useState<RackDeviceRecord | null>(null);
  const [form, setForm] = useState<RackDeviceInput>(EMPTY_DEVICE_FORM);
  const [modalError, setModalError] = useState("");
  const [savingForm, setSavingForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadPlan = useCallback(async () => {
    setError("");
    try {
      const res = await fetch("/api/server-plan", {
        credentials: "include",
        cache: "no-store",
      });
      const data = (await res.json()) as {
        rackTitle?: string;
        devices?: RackDeviceRecord[];
        storage?: { persistent: boolean; mode: string };
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Unable to load KYBER Office Server Plan.");
        return;
      }
      if (data.rackTitle) setRackTitle(data.rackTitle);
      setDevices(data.devices || []);
      if (data.storage) setStorage(data.storage);
    } catch {
      setError("Network error while loading KYBER Office Server Plan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlan();
  }, [loadPlan]);

  const counts = useMemo(() => {
    let on = 0;
    let off = 0;
    for (const d of devices) {
      if (d.status === "on") on++;
      else off++;
    }
    return { total: devices.length, on, off };
  }, [devices]);

  const filteredDevices = useMemo(() => {
    if (statusFilter === "all") return devices;
    return devices.filter((d) => d.status === statusFilter);
  }, [devices, statusFilter]);

  const handleTogglePower = async (device: RackDeviceRecord) => {
    const nextStatus: RackPowerStatus = device.status === "on" ? "off" : "on";
    setTogglingIds((prev) => ({ ...prev, [device.id]: true }));
    setError("");

    // Optimistic UI update
    setDevices((prev) =>
      prev.map((d) => (d.id === device.id ? { ...d, status: nextStatus } : d)),
    );

    try {
      const res = await fetch(`/api/server-plan?id=${encodeURIComponent(device.id)}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        device?: RackDeviceRecord;
        error?: string;
      };
      if (!res.ok || !data.device) {
        throw new Error(data.error || "Failed to update power status.");
      }
      setDevices((prev) => prev.map((d) => (d.id === device.id ? data.device! : d)));
      setMessage(
        `${data.device.name} switched ${data.device.status.toUpperCase()} (saved to database).`,
      );
    } catch (err) {
      // Revert optimistic update
      setDevices((prev) =>
        prev.map((d) => (d.id === device.id ? { ...d, status: device.status } : d)),
      );
      setError(err instanceof Error ? err.message : "Failed to toggle power status.");
    } finally {
      setTogglingIds((prev) => ({ ...prev, [device.id]: false }));
    }
  };

  const openCreateModal = () => {
    setEditingDevice(null);
    setForm({
      ...EMPTY_DEVICE_FORM,
      slotOrder: devices.length + 1,
    });
    setModalError("");
    setIsCreating(true);
  };

  const openEditModal = (device: RackDeviceRecord) => {
    setIsCreating(false);
    setEditingDevice(device);
    setForm({
      slotOrder: device.slotOrder,
      uLabel: device.uLabel,
      name: device.name,
      role: device.role,
      ipAddress: device.ipAddress === "—" ? "" : device.ipAddress,
      specs: device.specs,
      notes: device.notes,
      calloutSide: device.calloutSide,
      status: device.status,
    });
    setModalError("");
  };

  const handleSaveForm = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingForm(true);
    setModalError("");
    setMessage("");

    try {
      const isEdit = Boolean(editingDevice);
      const url = isEdit
        ? `/api/server-plan?id=${encodeURIComponent(editingDevice!.id)}`
        : "/api/server-plan";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        device?: RackDeviceRecord;
        error?: string;
      };
      if (!res.ok || !data.device) {
        setModalError(data.error || "Unable to save rack device.");
        return;
      }

      setIsCreating(false);
      setEditingDevice(null);
      setMessage(`Saved "${data.device.name}" to database.`);
      await loadPlan();
    } catch {
      setModalError("Network error while saving rack device.");
    } finally {
      setSavingForm(false);
    }
  };

  const handleDeleteDevice = async (device: RackDeviceRecord) => {
    if (confirmDeleteId !== device.id) {
      setConfirmDeleteId(device.id);
      return;
    }

    setTogglingIds((prev) => ({ ...prev, [device.id]: true }));
    setError("");
    try {
      const res = await fetch(`/api/server-plan?id=${encodeURIComponent(device.id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Unable to delete equipment.");
      }
      setConfirmDeleteId(null);
      if (selectedId === device.id) setSelectedId(null);
      setMessage(`Removed "${device.name}" from rack plan.`);
      await loadPlan();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete equipment.");
    } finally {
      setTogglingIds((prev) => ({ ...prev, [device.id]: false }));
    }
  };

  const copyIp = (ip: string, id: string) => {
    const cleanIp = ip.split("/")[0]?.trim() || ip;
    navigator.clipboard.writeText(cleanIp);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Separate tower shelf pair so they sit side-by-side in the visual 36U rack, just like the real office rack!
  const towerLeft = devices.find((d) => d.chassisStyle === "tower-pair-left");
  const towerRight = devices.find((d) => d.chassisStyle === "tower-pair-right");
  const bottomDevices = devices.filter((d) => d.chassisStyle === "bottom-server-1u");
  const upperRackDevices = devices.filter(
    (d) =>
      d.chassisStyle !== "tower-pair-left" &&
      d.chassisStyle !== "tower-pair-right" &&
      d.chassisStyle !== "bottom-server-1u",
  );

  if (loading) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-white py-20 flex items-center justify-center text-sm text-[var(--text-muted)]">
        <Loader2 className="w-5 h-5 animate-spin mr-2.5 text-[#ff5c00]" />
        Loading KYBER Office 36U Server Rack Plan…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {storage && !storage.persistent && (
        <div className="p-4 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <p className="font-semibold">
              Temporary Serverless Storage (/tmp) — Connect Upstash Redis (KV) to persist rack ON/OFF state permanently
            </p>
            <p className="text-amber-800 mt-0.5">
              Connect Upstash Redis in <strong>Vercel Dashboard → Storage</strong> and redeploy once.
            </p>
          </div>
        </div>
      )}

      {/* ── KPI Summary Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] font-mono">
            <span>36U Rack Inventory</span>
            <Server className="w-4 h-4 text-[#0a0a0a]" />
          </div>
          <p className="text-3xl font-bold font-mono mt-2 text-[var(--text)]">{counts.total}</p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            KYBER Office Server Room · 36U Cabinet
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-emerald-800 font-mono">
            <span>Powered ON</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              ONLINE
            </span>
          </div>
          <p className="text-3xl font-bold font-mono mt-2 text-emerald-950">{counts.on}</p>
          <p className="text-xs text-emerald-700 mt-1">Active &amp; energized equipment</p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] font-mono">
            <span>Powered OFF</span>
            <PowerIcon className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-3xl font-bold font-mono mt-2 text-slate-700">{counts.off}</p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Standby / powered-down units
          </p>
        </div>
      </div>

      {/* ── Control Toolbar ── */}
      <div className="rounded-2xl border border-[var(--border)] bg-white p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="inline-flex items-center rounded-full bg-[var(--bg-subtle)] border border-[var(--border)] p-1">
          {(
            [
              { id: "all", label: `All (${counts.total})` },
              { id: "on", label: `ON (${counts.on})` },
              { id: "off", label: `OFF (${counts.off})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-[#0a0a0a] text-white shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {storage?.mode === "upstash-kv" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
              <Check className="w-3.5 h-3.5" />
              Cloud KV Synced
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowRefPhoto(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--border)] bg-white hover:border-[#0a0a0a] text-xs font-semibold text-[var(--text)] transition cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#ff5c00]" />
            <span>3D Rack Photo</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0a0a0a] hover:bg-[#ff5c00] text-white text-xs font-semibold transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Equipment</span>
          </button>
        </div>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs sm:text-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError("")} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {message && (
        <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs sm:text-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{message}</span>
          </div>
          <button type="button" onClick={() => setMessage("")} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Main Split View: 36U Interactive Rack Elevation + Equipment Power Control List ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive 36U Server Rack Elevation */}
        <div className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#ff5c00]">
                Front Elevation · 36U
              </p>
              <h2 className="text-base font-bold text-[var(--text)]">{rackTitle}</h2>
            </div>
            <span className="text-[11px] font-mono text-[var(--text-muted)]">Click unit</span>
          </div>

          {/* Top-of-Rack HP LaserJet MFP Peripheral */}
          <div className="mx-auto w-48 mb-1">
            <div className="h-3 mx-5 rounded-t-md bg-slate-200 border border-b-0 border-slate-300" />
            <div className="h-11 rounded-t-lg bg-gradient-to-b from-white to-slate-100 border border-slate-300 px-3 flex items-center justify-between shadow-xs">
              <span className="w-4 h-4 rounded-full bg-slate-300 text-[8px] font-bold text-slate-600 flex items-center justify-center font-mono">
                hp
              </span>
              <div className="w-20 h-4 rounded-xs bg-slate-700/85" />
              <span className="text-[8.5px] font-mono text-slate-400">MFP</span>
            </div>
          </div>

          {/* 36U Dark Anodized Steel Rack Cabinet */}
          <div className="mx-auto max-w-md rounded-t-xl rounded-b-lg bg-[#0f1216] border-4 border-[#1f242d] shadow-2xl overflow-hidden">
            {/* Cabinet Top Roof & Dual Cooling Fans */}
            <div className="bg-[#181c23] border-b border-slate-800 px-4 py-2 flex items-center justify-between">
              <span className="font-mono text-[9.5px] text-slate-400 tracking-wider">36U</span>
              <div className="flex items-center gap-4">
                <span className="w-10 h-1.5 rounded-full bg-slate-700" />
                <span className="w-10 h-1.5 rounded-full bg-slate-700" />
              </div>
              <span className="font-mono text-[9.5px] text-slate-400 tracking-wider">KYBER</span>
            </div>

            {/* Rack Interior Rails + Mounted Hardware */}
            <div className="grid grid-cols-12 bg-[#0b0d11]">
              {/* Left EIA U-Rail */}
              <div className="col-span-1 border-r border-slate-800 py-3 flex flex-col justify-between items-center font-mono text-[8px] text-slate-500 select-none">
                <span>34U</span>
                <span>30U</span>
                <span>28U</span>
                <span>24U</span>
                <span>20U</span>
                <span>17U</span>
                <span>12U</span>
                <span>07U</span>
                <span>02U</span>
              </div>

              {/* Center 19-Inch Equipment Bay */}
              <div className="col-span-10 p-2.5 space-y-2.5">
                {upperRackDevices.map((dev) => (
                  <RackChassisSlot
                    key={dev.id}
                    device={dev}
                    selected={selectedId === dev.id}
                    toggling={Boolean(togglingIds[dev.id])}
                    onSelect={() => setSelectedId(dev.id)}
                    onToggle={() => void handleTogglePower(dev)}
                  />
                ))}

                {/* Ventilated Lower Shelf with Dual Vertical Acer Mini-Towers (U07–U15) */}
                {(towerLeft || towerRight) && (
                  <div className="pt-2 pb-1 px-2 rounded-md bg-slate-900/80 border border-slate-800">
                    <div className="grid grid-cols-2 gap-3 items-end px-2">
                      {[towerLeft, towerRight].map((tower, idx) =>
                        tower ? (
                          <div
                            key={tower.id}
                            onClick={() => setSelectedId(tower.id)}
                            className={`rounded-t-md bg-[#1a1e25] border border-slate-700 p-2.5 h-32 flex flex-col justify-between cursor-pointer transition-all ${
                              selectedId === tower.id
                                ? "ring-2 ring-[#ff5c00]"
                                : "hover:border-slate-500"
                            } ${tower.status === "off" ? "opacity-55 grayscale" : ""}`}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={`w-1.5 h-5 rounded-full ${
                                  tower.status === "on"
                                    ? "bg-sky-400 shadow-[0_0_8px_#38bdf8]"
                                    : "bg-slate-600"
                                }`}
                              />
                              <PowerToggleButton
                                status={tower.status}
                                busy={Boolean(togglingIds[tower.id])}
                                onToggle={() => void handleTogglePower(tower)}
                                compact
                              />
                            </div>
                            <div>
                              <p className="text-[10px] font-semibold text-white truncate">
                                Acer Tower #{idx + 1}
                              </p>
                              <p className="text-[9px] font-mono text-slate-400">{tower.uLabel}</p>
                            </div>
                          </div>
                        ) : (
                          <div key={idx} />
                        ),
                      )}
                    </div>
                    <div className="mt-1.5 h-2 rounded-xs bg-slate-800 border-t border-slate-600" />
                  </div>
                )}

                {/* Bottom U01–U02 Chassis */}
                {bottomDevices.map((dev) => (
                  <RackChassisSlot
                    key={dev.id}
                    device={dev}
                    selected={selectedId === dev.id}
                    toggling={Boolean(togglingIds[dev.id])}
                    onSelect={() => setSelectedId(dev.id)}
                    onToggle={() => void handleTogglePower(dev)}
                  />
                ))}
              </div>

              {/* Right EIA U-Rail */}
              <div className="col-span-1 border-l border-slate-800 py-3 flex flex-col justify-between items-center font-mono text-[8px] text-slate-500 select-none">
                <span>34</span>
                <span>30</span>
                <span>28</span>
                <span>24</span>
                <span>20</span>
                <span>17</span>
                <span>12</span>
                <span>07</span>
                <span>02</span>
              </div>
            </div>

            {/* Cabinet Plinth Base */}
            <div className="h-3 bg-[#181c23] border-t border-slate-800" />
          </div>

          {/* Caster Wheels & Leveling Feet */}
          <div className="mx-auto max-w-md px-6 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-3 bg-slate-500 rounded-b-xs" />
              <div className="w-4 h-3.5 bg-slate-800 rounded-b-md" />
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-3.5 bg-slate-800 rounded-b-md" />
              <div className="w-2.5 h-3 bg-slate-500 rounded-b-xs" />
            </div>
          </div>
        </div>

        {/* Right: Detailed Equipment Callout Cards & ON/OFF Power Controls */}
        <div className="lg:col-span-7 space-y-3">
          {filteredDevices.map((dev) => {
            const isOn = dev.status === "on";
            const isSelected = selectedId === dev.id;
            const hasIp = dev.ipAddress && dev.ipAddress !== "—";
            const isConfirmingDelete = confirmDeleteId === dev.id;

            const isKyberHci = dev.role.toLowerCase().includes("kyber hci");
            const isMarsloq = dev.role.toLowerCase().includes("marsloq");

            return (
              <div
                key={dev.id}
                onClick={() => setSelectedId(dev.id)}
                className={`rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer ${
                  isSelected
                    ? "border-[#0a0a0a] bg-white shadow-md ring-1 ring-[#0a0a0a]"
                    : isOn
                      ? "border-[var(--border)] bg-white hover:border-[var(--border-strong)] shadow-xs"
                      : "border-[var(--border)] bg-white/75 opacity-80 hover:opacity-100"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {/* Top badges: U-Position + Status Dot + Workload Badge */}
                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                      <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-[#0a0a0a] text-white">
                        {dev.uLabel}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                          isOn
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-600 border-slate-300"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isOn ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                          }`}
                        />
                        {isOn ? "STATUS: ON" : "STATUS: OFF"}
                      </span>

                      {dev.role && (
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                            isKyberHci
                              ? "bg-[#fff1e8] text-[#ff5c00] border-[#ff5c00]/30"
                              : isMarsloq
                                ? "bg-purple-50 text-purple-700 border-purple-200"
                                : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border)]"
                          }`}
                        >
                          {dev.role}
                        </span>
                      )}
                    </div>

                    {/* Device Title & IP */}
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="text-base font-bold text-[var(--text)]">{dev.name}</h3>
                      {hasIp && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyIp(dev.ipAddress, dev.id);
                          }}
                          title="Copy IP address"
                          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border)] hover:border-[#0a0a0a] font-mono text-xs text-[var(--text)] transition cursor-pointer"
                        >
                          <span>IP: {dev.ipAddress}</span>
                          {copiedId === dev.id ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3 text-[var(--text-muted)]" />
                          )}
                        </button>
                      )}
                    </div>

                    {dev.specs && (
                      <p className="text-xs text-[var(--text-secondary)] font-mono mt-1.5 leading-relaxed">
                        {dev.specs}
                      </p>
                    )}

                    {dev.notes && (
                      <p className="text-xs text-[var(--text-muted)] mt-1">{dev.notes}</p>
                    )}
                  </div>

                  {/* Right Controls: ON/OFF Power Switch + Edit + Delete */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
                    <PowerToggleButton
                      status={dev.status}
                      busy={Boolean(togglingIds[dev.id])}
                      onToggle={() => void handleTogglePower(dev)}
                    />

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditModal(dev);
                      }}
                      title="Edit equipment details"
                      className="p-2 rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:border-[#0a0a0a] hover:text-[var(--text)] transition cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {isConfirmingDelete && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-1.5 rounded-lg border border-[var(--border)] text-xs text-[var(--text-secondary)] cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDeleteDevice(dev);
                      }}
                      title="Remove equipment"
                      className={`p-2 rounded-lg border text-xs font-medium transition cursor-pointer ${
                        isConfirmingDelete
                          ? "border-rose-600 bg-rose-600 text-white px-2.5"
                          : "border-rose-200 text-rose-600 hover:bg-rose-50"
                      }`}
                    >
                      {isConfirmingDelete ? "Confirm" : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Reference 3D Hardware Model Lightbox ── */}
      {showRefPhoto && (
        <div
          className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setShowRefPhoto(false)}
        >
          <div
            className="w-full max-w-3xl flex items-center justify-between text-white mb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#ff9f43]">
                Physical Rack Reference
              </p>
              <h3 className="text-base font-semibold">
                KYBER Office — 36U Server Rack (3D Hardware Model)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowRefPhoto(false)}
              className="p-2 rounded-full bg-white/15 hover:bg-[#ff5c00] text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/office/kyber-office-36u-rack.jpg"
            alt="KYBER Office 36U Server Rack Reference"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[84vh] w-auto max-w-full rounded-2xl object-contain bg-white shadow-2xl"
          />
        </div>
      )}

      {/* ── Add / Edit Rack Equipment Modal ── */}
      {(isCreating || editingDevice) && (
        <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-white rounded-2xl border border-[var(--border)] shadow-2xl p-6 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="text-lg font-bold text-[var(--text)]">
                {editingDevice ? "Edit Rack Equipment" : "Add Equipment to 36U Rack"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setEditingDevice(null);
                }}
                className="p-1 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="space-y-4">
              {modalError && (
                <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs">
                  {modalError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                    Device Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. 7. KYBER HCI Node-02"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                    Rack U-Position <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.uLabel}
                    onChange={(e) => setForm((f) => ({ ...f, uLabel: e.target.value }))}
                    placeholder="e.g. U18"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] font-mono text-sm focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                    Workload / Role
                  </label>
                  <input
                    type="text"
                    value={form.role || ""}
                    onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                    placeholder="e.g. KYBER HCI / MARSLOQ"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                    IP Address
                  </label>
                  <input
                    type="text"
                    value={form.ipAddress || ""}
                    onChange={(e) => setForm((f) => ({ ...f, ipAddress: e.target.value }))}
                    placeholder="e.g. 172.16.1.80"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] font-mono text-sm focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                    Power Status
                  </label>
                  <select
                    value={form.status || "on"}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, status: e.target.value as RackPowerStatus }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-white text-sm font-semibold focus:outline-none focus:border-[var(--brand)]"
                  >
                    <option value="on">ON (Running)</option>
                    <option value="off">OFF (Powered Down)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                    Hardware Specifications
                  </label>
                  <input
                    type="text"
                    value={form.specs || ""}
                    onChange={(e) => setForm((f) => ({ ...f, specs: e.target.value }))}
                    placeholder="CPU, RAM, Disk Bays, or Ports…"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                    Order (Top → Bottom)
                  </label>
                  <input
                    type="number"
                    value={form.slotOrder ?? 1}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, slotOrder: Number(e.target.value) || 1 }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] font-mono text-sm focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  value={form.notes || ""}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Optional operational remarks…"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:border-[var(--brand)]"
                />
              </div>

              <div className="pt-3 border-t border-[var(--border)] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setEditingDevice(null);
                  }}
                  className="px-4 py-2 rounded-full border border-[var(--border)] text-sm font-medium hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#0a0a0a] hover:bg-[#ff5c00] text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
                >
                  {savingForm ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>{editingDevice ? "Save Changes" : "Add to Rack"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
