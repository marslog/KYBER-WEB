"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, ExternalLink, X } from "lucide-react";

type ConsoleTabId = "admin" | "device";
type AdminWindowKey = "5M" | "15M" | "1H" | "24H";
type MonitoredNodeId = "fortigate" | "sophos" | "switch" | "vmware";

const ADMIN_WINDOWS: Record<
  AdminWindowKey,
  {
    totalEvents: string;
    capacityNote: string;
    eps: string;
    cpu: number;
    ram: number;
    netTotal: string;
    netUp: string;
    netDown: string;
    fortinetCount: string;
    paloCount: string;
  }
> = {
  "5M": {
    totalEvents: "64,381",
    capacityNote: "Last 5 Minutes • 0.2% capacity",
    eps: "218.85",
    cpu: 58.4,
    ram: 52.5,
    netTotal: "14.10 Kbps",
    netUp: "5.97 Kbps",
    netDown: "8.13 Kbps",
    fortinetCount: "46,132",
    paloCount: "19,252",
  },
  "15M": {
    totalEvents: "194,820",
    capacityNote: "Last 15 Minutes • 0.6% capacity",
    eps: "216.47",
    cpu: 54.2,
    ram: 53.1,
    netTotal: "16.45 Kbps",
    netUp: "6.80 Kbps",
    netDown: "9.65 Kbps",
    fortinetCount: "139,410",
    paloCount: "55,104",
  },
  "1H": {
    totalEvents: "782,140",
    capacityNote: "Last 1 Hour • 2.4% capacity",
    eps: "217.26",
    cpu: 51.8,
    ram: 54.0,
    netTotal: "18.92 Kbps",
    netUp: "7.42 Kbps",
    netDown: "11.50 Kbps",
    fortinetCount: "558,920",
    paloCount: "221,890",
  },
  "24H": {
    totalEvents: "18,490,612",
    capacityNote: "Last 24 Hours • 11.4% capacity",
    eps: "214.01",
    cpu: 49.6,
    ram: 55.2,
    netTotal: "24.60 Kbps",
    netUp: "10.15 Kbps",
    netDown: "14.45 Kbps",
    fortinetCount: "13,128,400",
    paloCount: "5,342,110",
  },
};

const MONITORED_NODES: Record<
  MonitoredNodeId,
  {
    id: MonitoredNodeId;
    name: string;
    shortLabel: string;
    loadPct: number;
    hexColor: string;
    hexText: string;
    cpu: number;
    ram: number;
    disk: number;
    sessions: string;
    temp: string;
    interfaces: Array<{
      name: string;
      note?: string;
      up: boolean;
      inRate: string;
      outRate: string;
    }>;
  }
> = {
  fortigate: {
    id: "fortigate",
    name: "Fortigate",
    shortLabel: "Fortigate",
    loadPct: 25,
    hexColor: "#4ade80",
    hexText: "#064e3b",
    cpu: 0,
    ram: 25,
    disk: 0,
    sessions: "17,212",
    temp: "38°C",
    interfaces: [
      { name: "lan", up: true, inRate: "0.25 Mbps", outRate: "1.32 Mbps" },
      { name: "wan1", up: true, inRate: "0.65 Mbps", outRate: "0.26 Mbps" },
      { name: "ssl.root", note: "SSL VPN", up: true, inRate: "0.05 Mbps", outRate: "0.13 Mbps" },
      { name: "fortilink", up: true, inRate: "0 bps", outRate: "0 bps" },
      { name: "wan2", up: false, inRate: "0 bps", outRate: "0 bps" },
    ],
  },
  sophos: {
    id: "sophos",
    name: "Sophos XGS",
    shortLabel: "sophos",
    loadPct: 28,
    hexColor: "#4ade80",
    hexText: "#064e3b",
    cpu: 3,
    ram: 28,
    disk: 12,
    sessions: "9,840",
    temp: "41°C",
    interfaces: [
      { name: "Port1 (LAN)", up: true, inRate: "1.42 Mbps", outRate: "2.18 Mbps" },
      { name: "Port2 (WAN)", up: true, inRate: "2.15 Mbps", outRate: "1.38 Mbps" },
      { name: "Port3 (DMZ)", up: true, inRate: "0.18 Mbps", outRate: "0.44 Mbps" },
      { name: "HA-Sync", up: true, inRate: "0.04 Mbps", outRate: "0.04 Mbps" },
    ],
  },
  switch: {
    id: "switch",
    name: "Core Switch",
    shortLabel: "Switch",
    loadPct: 0,
    hexColor: "#4ade80",
    hexText: "#064e3b",
    cpu: 0,
    ram: 14,
    disk: 0,
    sessions: "—",
    temp: "35°C",
    interfaces: [
      { name: "Te1/0/1 (Uplink-A)", up: true, inRate: "4.33 Mbps", outRate: "4.01 Mbps" },
      { name: "Te1/0/2 (Uplink-B)", up: true, inRate: "2.65 Mbps", outRate: "2.10 Mbps" },
      { name: "Gi1/0/12 (KYBER-HCI)", up: true, inRate: "8.40 Mbps", outRate: "7.95 Mbps" },
      { name: "Gi1/0/24 (Mgmt)", up: true, inRate: "0.12 Mbps", outRate: "0.09 Mbps" },
    ],
  },
  vmware: {
    id: "vmware",
    name: "VMware Host",
    shortLabel: "VMware",
    loadPct: 93,
    hexColor: "#f87171",
    hexText: "#7f1d1d",
    cpu: 11,
    ram: 93,
    disk: 46,
    sessions: "48 VMs",
    temp: "52°C",
    interfaces: [
      { name: "vmnic0 (Mgmt)", up: true, inRate: "0.42 Mbps", outRate: "0.38 Mbps" },
      { name: "vmnic1 (vMotion)", up: true, inRate: "12.80 Mbps", outRate: "11.94 Mbps" },
      { name: "vmnic2 (VM-Trunk)", up: true, inRate: "18.45 Mbps", outRate: "22.10 Mbps" },
      { name: "vmnic3 (Standby)", up: false, inRate: "0 bps", outRate: "0 bps" },
    ],
  },
};

function SemiGauge({
  percent,
  color = "#10b981",
  size = "md",
}: {
  percent: number;
  color?: string;
  size?: "sm" | "md";
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  if (size === "sm") {
    const arcLen = 119.4;
    const offset = arcLen - (clamped / 100) * arcLen;
    return (
      <svg width="88" height="50" viewBox="0 0 100 58" className="mx-auto">
        <path
          d="M 12 50 A 38 38 0 0 1 88 50"
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="8.5"
          strokeLinecap="round"
        />
        {clamped > 0 && (
          <path
            d="M 12 50 A 38 38 0 0 1 88 50"
            fill="none"
            stroke={color}
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeDasharray={arcLen}
            strokeDashoffset={offset}
          />
        )}
        <text
          x="50"
          y="46"
          textAnchor="middle"
          className="fill-slate-900 font-mono text-[13px] font-bold"
        >
          {clamped}%
        </text>
      </svg>
    );
  }

  const arcLen = 176;
  const offset = arcLen - (clamped / 100) * arcLen;
  return (
    <svg width="136" height="74" viewBox="0 0 144 78" className="mx-auto">
      <path
        d="M 16 68 A 56 56 0 0 1 128 68"
        fill="none"
        stroke="#e2e8f0"
        strokeWidth="11"
        strokeLinecap="round"
      />
      {clamped > 0 && (
        <path
          d="M 16 68 A 56 56 0 0 1 128 68"
          fill="none"
          stroke={color}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={arcLen}
          strokeDashoffset={offset}
        />
      )}
      <text
        x="72"
        y="62"
        textAnchor="middle"
        className="fill-slate-900 font-mono text-[17px] font-bold"
      >
        {clamped}%
      </text>
    </svg>
  );
}

function LedMeter({ pct, warnHigh = false }: { pct: number; warnHigh?: boolean }) {
  const total = 20;
  const lit = Math.round((pct / 100) * total);
  return (
    <div className="flex items-center gap-[2px]">
      {Array.from({ length: total }, (_, idx) => {
        let bg = "bg-slate-200";
        if (idx < lit) {
          if (warnHigh && idx >= 15) bg = "bg-rose-500";
          else if (warnHigh && idx >= 11) bg = "bg-amber-500";
          else bg = "bg-emerald-500";
        }
        return <span key={idx} className={`inline-block w-[4px] h-[10px] rounded-[1.5px] ${bg}`} />;
      })}
    </div>
  );
}

export default function MarsloqConsoleShowcaseSection() {
  const reducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<ConsoleTabId>("admin");
  const [timeWindow, setTimeWindow] = useState<AdminWindowKey>("5M");
  const [selectedNode, setSelectedNode] = useState<MonitoredNodeId>("fortigate");
  const [lightboxSrc, setLightboxSrc] = useState<{ src: string; title: string } | null>(null);

  const winData = ADMIN_WINDOWS[timeWindow];
  const nodeData = MONITORED_NODES[selectedNode];

  return (
    <section
      id="marsloq-console-showcase"
      className="py-16 md:py-22 bg-[var(--bg-subtle)] border-b border-[var(--border)]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="enterprise-section-kicker mb-2.5">MARSLOQ v2.1.3 Web Console</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text)]">
              Unified Admin Dashboard &amp; Device Monitoring
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-2.5 leading-relaxed">
              Correlate high-velocity syslog streams, EPS license governance, SNMP/ICMP network device health, and 24-hour interface bandwidth from one on-premise console.
            </p>
          </div>

          {/* Interactive Mode Switcher */}
          <div className="inline-flex items-center rounded-full bg-white border border-[var(--border)] p-1 shadow-sm self-start">
            <button
              type="button"
              onClick={() => setActiveTab("admin")}
              className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === "admin"
                  ? "bg-[#0a0a0a] text-white shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text)]"
              }`}
            >
              01 · Admin Dashboard
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("device")}
              className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === "device"
                  ? "bg-[#0a0a0a] text-white shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text)]"
              }`}
            >
              02 · Device Monitoring
            </button>
          </div>
        </div>

        {/* Studio Browser Frame */}
        <div className="rounded-2xl border border-[var(--border)] bg-white shadow-[0_20px_50px_rgba(10,10,10,0.08)] overflow-hidden">
          {/* Browser Chrome Header */}
          <div className="px-4 sm:px-6 py-3 bg-[#0a0a0a] text-white flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
              <span className="ml-2 font-mono text-[11px] text-white/75 truncate">
                https://marsloq.corp.internal/dashboards/{activeTab === "admin" ? "admin" : "infrastructure"}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                MARSLOQ v2.1.3 · On-Premise
              </span>
              <button
                type="button"
                onClick={() =>
                  setLightboxSrc(
                    activeTab === "admin"
                      ? {
                          src: "/assets/screenshots/marsloq-admin-dashboard.png",
                          title: "MARSLOQ v2.1.3 — Admin Dashboard (Full Console)",
                        }
                      : {
                          src: "/assets/screenshots/marsloq-device-monitoring.png",
                          title: "MARSLOQ v2.1.3 — Infrastructure & Device Monitoring (Full Console)",
                        },
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-[#ff5c00] text-white text-[11px] font-medium transition cursor-pointer"
              >
                <span>Full Screenshot</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Interactive Console Workspace */}
          <div className="bg-[#f4f6f9] p-4 sm:p-6">
            <AnimatePresence mode="wait">
              {activeTab === "admin" ? (
                <motion.div
                  key="console-admin"
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-3.5"
                >
                  {/* Console Top Bar & Interactive Time Window */}
                  <div className="rounded-xl bg-white border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-xs text-slate-500">
                        » Dashboards / <strong className="text-slate-900">Admin Dashboard</strong>
                      </span>
                      <div className="inline-flex items-center gap-1">
                        {(["5M", "15M", "1H", "24H"] as const).map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => setTimeWindow(w)}
                            className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold transition cursor-pointer ${
                              timeWindow === w
                                ? "bg-[#1d63dc] text-white"
                                : "bg-slate-50 text-slate-600 border border-slate-200 hover:border-slate-300"
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-md bg-[#1d63dc] text-white text-[11px] font-semibold">
                        Analytics Dashboard
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab("device")}
                        className="px-3 py-1 rounded-md border border-[#1d63dc] text-[#1d63dc] hover:bg-blue-50 text-[11px] font-semibold transition cursor-pointer"
                      >
                        Monitor Dashboard →
                      </button>
                    </div>
                  </div>

                  {/* 6-Card Telemetry Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col justify-between min-h-[132px]">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                        <span>Total Events</span>
                        <span className="font-mono text-[10px] text-slate-400">{timeWindow}</span>
                      </div>
                      <p className="text-3xl font-extrabold font-mono text-slate-900 text-center my-2">
                        {winData.totalEvents}
                      </p>
                      <p className="text-[11px] text-slate-500 text-center">{winData.capacityNote}</p>
                    </div>

                    <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col justify-between min-h-[132px]">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                        <span>CPU Load</span>
                        <span className="text-[11px] text-teal-600 font-semibold">Detail</span>
                      </div>
                      <SemiGauge percent={winData.cpu} color="#10b981" />
                      <p className="text-[11px] text-slate-500 text-center font-mono">
                        Core: 16 / vCore: 16
                      </p>
                    </div>

                    <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col justify-between min-h-[132px]">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                        <span>Memory</span>
                        <span className="text-[11px] text-teal-600 font-semibold">Detail</span>
                      </div>
                      <SemiGauge percent={winData.ram} color="#10b981" />
                      <p className="text-[11px] text-slate-500 text-center font-mono">
                        42.3 GB / 80.6 GB
                      </p>
                    </div>

                    <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col justify-between min-h-[132px]">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                        <span>EPS Throughput</span>
                        <span className="font-mono text-[10px] text-slate-400">{timeWindow}</span>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-900">
                          {winData.eps}
                        </p>
                        <p className="text-[11px] text-slate-500">Events / Sec</p>
                      </div>
                      <div className="flex items-center justify-center gap-3 pt-1">
                        <svg width="88" height="28" viewBox="0 0 92 32">
                          <polyline
                            points="4,19 22,19 32,4 44,28 54,16 66,16 86,16"
                            fill="none"
                            stroke="#1d63dc"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span className="text-[11px] font-semibold text-[#1d63dc]">EPS Detail</span>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col justify-between min-h-[132px]">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                        <span>Network Traffic</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-500">
                          1 device
                        </span>
                      </div>
                      <p className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-900 text-center my-1">
                        {winData.netTotal}
                      </p>
                      <p className="text-[11px] text-center font-mono">
                        <span className="text-emerald-600 font-semibold">▲ {winData.netUp}</span>
                        {"  "}
                        <span className="text-sky-600 font-semibold">▼ {winData.netDown}</span>
                      </p>
                    </div>

                    <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col justify-between min-h-[132px]">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                        <span>Log Data Tier</span>
                        <span className="text-[11px] text-teal-600 font-semibold">View Prediction</span>
                      </div>
                      <SemiGauge percent={1.2} color="#f59e0b" />
                      <p className="text-[11px] text-slate-500 text-center font-mono">
                        23.7 GB / 2,014.8 GB
                      </p>
                    </div>
                  </div>

                  {/* License Governance Bar */}
                  <div className="rounded-xl bg-white border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="font-bold text-slate-900 text-sm">KYBER-20k</span>
                      <span className="ml-3 text-slate-500">
                        License: <strong className="text-emerald-600">ACTIVE</strong> • Status:{" "}
                        <strong className="text-emerald-600">Active</strong> • 172 days remaining
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-slate-600">
                      <span>
                        EPS Limit: <strong className="text-slate-900">20,000</strong>
                      </span>
                      <span>
                        Max Devices: <strong className="text-slate-900">25</strong>
                      </span>
                      <span>
                        Expires: <strong className="text-slate-900">29/05/2027</strong>
                      </span>
                      <span>
                        Uptime: <strong className="text-slate-900">9h 52m</strong>
                      </span>
                    </div>
                  </div>

                  {/* Donuts + Horizontal Host/Category Volume Bars */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                    <div className="rounded-xl bg-white border border-slate-200 p-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-3">
                        <span>Severity &amp; Vendor Distribution</span>
                        <span className="text-[11px] font-mono text-slate-400">NOTICE 94% · INFO 6%</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                        <div className="flex items-center gap-3">
                          <svg width="88" height="88" viewBox="0 0 100 100" className="shrink-0">
                            <circle cx="50" cy="50" r="35" fill="none" stroke="#0d9488" strokeWidth="15" />
                            <circle
                              cx="50"
                              cy="50"
                              r="35"
                              fill="none"
                              stroke="#3b82f6"
                              strokeWidth="15"
                              strokeDasharray="14 220"
                              transform="rotate(-95 50 50)"
                            />
                          </svg>
                          <div className="text-[11px] font-mono space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-xs bg-teal-600" />
                              <span>NOTICE: 94%</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-xs bg-blue-500" />
                              <span>INFO: 6%</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-slate-400">
                              <span className="w-2 h-2 rounded-xs bg-rose-500" />
                              <span>CRIT / ERR: 0%</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <svg width="88" height="88" viewBox="0 0 100 100" className="shrink-0">
                            <circle cx="50" cy="50" r="35" fill="none" stroke="#0d9488" strokeWidth="15" />
                            <circle
                              cx="50"
                              cy="50"
                              r="35"
                              fill="none"
                              stroke="#10b981"
                              strokeWidth="15"
                              strokeDasharray="64 220"
                              transform="rotate(140 50 50)"
                            />
                          </svg>
                          <div className="text-[11px] font-mono space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-xs bg-teal-600" />
                              <span>fortinet (70%)</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-xs bg-emerald-500" />
                              <span>palo_net (29%)</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-slate-400">
                              <span className="w-2 h-2 rounded-xs bg-amber-500" />
                              <span>others (&lt;1%)</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white border border-slate-200 p-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-3">
                        <span>Top Reporting Hosts &amp; Event Categories</span>
                        <span className="text-[11px] font-mono text-slate-400">4 active hosts</span>
                      </div>
                      <div className="space-y-2.5 text-xs">
                        {[
                          { label: "Fortigate · traffic", count: winData.fortinetCount, pct: 100, color: "bg-indigo-600" },
                          { label: "Palo Alto · palo_new", count: winData.paloCount, pct: 42, color: "bg-[#ff5c00]" },
                          { label: "VMware · virtualization", count: "106", pct: 6, color: "bg-indigo-300" },
                          { label: "Sophos · sophos_new", count: "24", pct: 3, color: "bg-orange-200" },
                        ].map((row) => (
                          <div key={row.label} className="grid grid-cols-12 items-center gap-2">
                            <span className="col-span-4 truncate font-medium text-slate-700">{row.label}</span>
                            <div className="col-span-6 h-3 rounded bg-slate-100 overflow-hidden">
                              <div style={{ width: `${row.pct}%` }} className={`h-full rounded ${row.color}`} />
                            </div>
                            <span className="col-span-2 text-right font-mono text-[11px] text-slate-700">
                              {row.count}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="console-device"
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-3.5"
                >
                  {/* Top Bar */}
                  <div className="rounded-xl bg-white border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                      » Dashboards /{" "}
                      <strong className="text-slate-900">Infrastructure &amp; Device Monitoring</strong>
                    </span>
                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <span className="px-2.5 py-1 rounded bg-slate-50 border border-slate-200 text-slate-700">
                        SNMP / ICMP Poll: 5m <span className="text-emerald-500">●</span>
                      </span>
                      <span className="px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
                        4/4 Monitored
                      </span>
                    </div>
                  </div>

                  {/* Row 1: Interactive Hexagon Resource Map + Selected Device Load Detail */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
                    <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-4">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
                        <div className="flex items-center gap-4 text-xs font-semibold">
                          <span className="text-[#1d63dc] border-b-2 border-[#1d63dc] pb-2 -mb-2.5">
                            Resource Map
                          </span>
                          <span className="text-slate-400">Network Topology</span>
                          <span className="text-slate-400">APM</span>
                        </div>
                        <span className="text-[11px] text-slate-500">
                          Click any device hexagon to inspect
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 sm:gap-5 pt-1">
                        {(Object.values(MONITORED_NODES) as Array<(typeof MONITORED_NODES)[MonitoredNodeId]>).map(
                          (n) => {
                            const selected = selectedNode === n.id;
                            return (
                              <button
                                key={n.id}
                                type="button"
                                onClick={() => setSelectedNode(n.id)}
                                className={`group relative transition-transform cursor-pointer ${
                                  selected ? "scale-105" : "opacity-85 hover:opacity-100 hover:scale-103"
                                }`}
                              >
                                <svg width="96" height="106" viewBox="0 0 100 112">
                                  <polygon
                                    points="50,4 95,29 95,83 50,108 5,83 5,29"
                                    fill={n.hexColor}
                                    stroke={selected ? "#0a0a0a" : "#ffffff"}
                                    strokeWidth={selected ? "3.5" : "2"}
                                  />
                                  <text
                                    x="50"
                                    y="48"
                                    textAnchor="middle"
                                    fontSize="11"
                                    fontWeight="700"
                                    fill={n.hexText}
                                  >
                                    {n.shortLabel}
                                  </text>
                                  <text
                                    x="50"
                                    y="70"
                                    textAnchor="middle"
                                    fontSize="17"
                                    fontWeight="800"
                                    fill="#0f172a"
                                  >
                                    {n.loadPct}%
                                  </text>
                                </svg>
                              </button>
                            );
                          },
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">
                          {nodeData.name} Load Detail
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            nodeData.loadPct >= 85
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {nodeData.loadPct >= 85 ? "Attention (93% RAM)" : "Healthy"}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center my-2">
                        <div>
                          <SemiGauge percent={nodeData.cpu} color="#10b981" size="sm" />
                          <span className="text-[10px] font-semibold text-slate-600">CPU</span>
                        </div>
                        <div>
                          <SemiGauge
                            percent={nodeData.ram}
                            color={nodeData.ram >= 85 ? "#ef4444" : "#8b5cf6"}
                            size="sm"
                          />
                          <span className="text-[10px] font-semibold text-slate-600">RAM</span>
                        </div>
                        <div>
                          <SemiGauge percent={nodeData.disk} color="#0284c7" size="sm" />
                          <span className="text-[10px] font-semibold text-slate-600">Disk</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-around border-t border-slate-100 pt-2 text-xs font-mono">
                        <div className="text-center">
                          <span className="block text-[9px] text-slate-400">SESSIONS / WORKLOAD</span>
                          <strong className="text-slate-900">{nodeData.sessions}</strong>
                        </div>
                        <div className="text-center">
                          <span className="block text-[9px] text-slate-400">CHASSIS TEMP</span>
                          <strong className="text-slate-900">{nodeData.temp}</strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Selected Device Interfaces + Top Hosts LED Meters */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
                    <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-4">
                      <div className="flex items-center gap-2.5 mb-3 text-xs">
                        <strong className="text-slate-900">{nodeData.name}</strong>
                        <span className="px-2.5 py-0.5 rounded bg-blue-50 text-[#1d63dc] font-semibold">
                          Interfaces
                        </span>
                        <span className="text-slate-400">Storage</span>
                        <span className="text-slate-400">Processes</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-slate-200">
                              <th className="text-left py-1.5">Interface</th>
                              <th className="text-left py-1.5">Status</th>
                              <th className="text-right py-1.5">In Rate</th>
                              <th className="text-right py-1.5">Out Rate</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-mono text-[11.5px]">
                            {nodeData.interfaces.map((intf) => (
                              <tr key={intf.name}>
                                <td className="py-2 font-sans font-semibold text-slate-800">
                                  {intf.name}{" "}
                                  {intf.note && (
                                    <span className="text-[10px] font-normal text-slate-400">
                                      ({intf.note})
                                    </span>
                                  )}
                                </td>
                                <td
                                  className={`py-2 font-sans font-bold ${
                                    intf.up ? "text-emerald-600" : "text-rose-500"
                                  }`}
                                >
                                  ● {intf.up ? "UP" : "DOWN"}
                                </td>
                                <td className="py-2 text-right text-slate-700">{intf.inRate}</td>
                                <td className="py-2 text-right text-slate-700">{intf.outRate}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-4">
                      <div className="flex items-center justify-between mb-3 text-xs">
                        <strong className="text-slate-900">Top Hosts Resource Utilization</strong>
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-500">
                          Live LED
                        </span>
                      </div>
                      <div className="space-y-3 text-xs">
                        {[
                          { host: "VMware", cpu: 11, ram: 93, warn: true },
                          { host: "sophos", cpu: 3, ram: 28, warn: false },
                          { host: "Fortigate", cpu: 0, ram: 25, warn: false },
                          { host: "Switch", cpu: 0, ram: 0, warn: false },
                        ].map((h) => (
                          <div
                            key={h.host}
                            className="grid grid-cols-12 items-center gap-2 border-b border-slate-50 pb-2 last:border-none last:pb-0"
                          >
                            <span className="col-span-3 font-semibold text-slate-800 truncate">
                              {h.host}
                            </span>
                            <div className="col-span-4">
                              <LedMeter pct={h.cpu} />
                              <span className="text-[10px] font-mono text-slate-500">
                                CPU {h.cpu}%
                              </span>
                            </div>
                            <div className="col-span-5">
                              <LedMeter pct={h.ram} warnHigh={h.warn} />
                              <span
                                className={`text-[10px] font-mono ${
                                  h.warn ? "text-rose-600 font-bold" : "text-slate-500"
                                }`}
                              >
                                RAM {h.ram}%
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Row 3: 24h Bandwidth Analytics + Interface Distribution */}
                  <div className="rounded-xl bg-white border border-slate-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <strong className="text-xs text-slate-900">
                        Bandwidth Analytics (Last 24 Hours)
                      </strong>
                      <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono">
                        <span>
                          Peak: <strong className="text-slate-900">187.35 Mbps</strong>
                        </span>
                        <span>
                          Avg: <strong className="text-slate-900">1.21 Mbps</strong>
                        </span>
                        <span>
                          Transfer: <strong className="text-slate-900">5.42 GB</strong>
                        </span>
                        <span className="text-[#1d63dc] font-semibold">
                          Total Active: 10.99 Mbps
                        </span>
                      </div>
                    </div>
                    <svg width="100%" height="84" viewBox="0 0 640 84" className="w-full">
                      <line x1="20" y1="14" x2="625" y2="14" stroke="#f1f5f9" strokeWidth="1" />
                      <line x1="20" y1="42" x2="625" y2="42" stroke="#f1f5f9" strokeWidth="1" />
                      <line x1="20" y1="70" x2="625" y2="70" stroke="#e2e8f0" strokeWidth="1" />
                      <path
                        d="M 25,69 L 70,69 C 82,69 88,8 102,8 C 116,8 122,69 135,69 L 295,69 C 310,69 318,11 330,11 C 342,11 350,69 365,69 L 620,69"
                        fill="none"
                        stroke="#d97706"
                        strokeWidth="1.6"
                        strokeDasharray="3 3"
                      />
                      <path
                        d="M 25,69 L 70,69 C 82,69 88,24 102,24 C 116,24 122,69 135,69 L 295,69 C 310,69 318,26 330,26 C 342,26 350,69 365,69 L 620,69"
                        fill="none"
                        stroke="#4f46e5"
                        strokeWidth="2.2"
                      />
                      <path
                        d="M 25,69 L 70,69 C 82,69 88,40 102,40 C 116,40 122,69 135,69 L 295,69 C 310,69 318,42 330,42 C 342,42 350,69 365,69 L 620,69"
                        fill="none"
                        stroke="#0d9488"
                        strokeWidth="2.2"
                      />
                    </svg>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Bottom Highlight Bullets */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          {[
            {
              title: "20,000+ EPS Governance",
              desc: "Real-time EPS waveform telemetry, license capacity tracking, and OpenSearch tiered storage predictions.",
            },
            {
              title: "120+ SNMP & Firewall Templates",
              desc: "Turnkey Resource Map hexagons and interface throughput monitoring for FortiGate, Sophos, Palo Alto, Switches, and VMware.",
            },
            {
              title: "Proactive Alert Correlation",
              desc: "Instant threshold warnings, one-click alert acknowledgement, and CSV compliance export for NOC & SOC teams.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-[var(--border)] bg-white p-4 flex items-start gap-3"
            >
              <span className="mt-0.5 w-5 h-5 rounded-full bg-[#0a0a0a] text-white flex items-center justify-center shrink-0">
                <Check className="w-3 h-3" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[var(--text)]">{item.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Full-Resolution Screenshot Lightbox */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-6 cursor-zoom-out"
          onClick={() => setLightboxSrc(null)}
        >
          <div
            className="w-full max-w-6xl flex items-center justify-between gap-4 mb-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm sm:text-base font-semibold">{lightboxSrc.title}</h3>
            <button
              type="button"
              onClick={() => setLightboxSrc(null)}
              className="p-2 rounded-full bg-white/15 hover:bg-[#ff5c00] text-white transition cursor-pointer"
              aria-label="Close expanded screenshot"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxSrc.src}
            alt={lightboxSrc.title}
            onClick={(e) => e.stopPropagation()}
            className="max-w-6xl w-full max-h-[84vh] rounded-2xl object-contain bg-white shadow-2xl"
          />
        </div>
      )}
    </section>
  );
}
