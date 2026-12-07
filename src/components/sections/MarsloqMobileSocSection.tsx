"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";

type MobileScreenMode = "soc" | "jarvis" | "devices" | "launcher";

const SCREEN_TABS: {
  id: MobileScreenMode;
  code: string;
  label: string;
  desc: string;
}[] = [
  {
    id: "soc",
    code: "01",
    label: "Mini SOC Overview",
    desc: "Live health score (80), JARVIS burst-login alert banner, and real-time CPU, RAM, Disk & EPS metrics.",
  },
  {
    id: "jarvis",
    code: "02",
    label: "JARVIS AI Alert Orb",
    desc: "Interactive anomaly orb and natural-language SOC command dispatch connected to on-premise LLM.",
  },
  {
    id: "devices",
    code: "03",
    label: "Live Device Telemetry",
    desc: "Sub-millisecond ping and resource monitoring across MARSLOQ Core, FortiGate FG-50E, and Sophos XGS.",
  },
  {
    id: "launcher",
    code: "04",
    label: "Android Native App",
    desc: "Purpose-built native Android client with instant push alerts and zero cloud data exposure.",
  },
];

const DEVICES = [
  {
    name: "MARSLOQ Core Appliance",
    meta: "127.0.0.1 · CPU 49% · RAM 45%",
    latency: "0.5 ms",
  },
  {
    name: "FG-50E",
    meta: "172.16.1.1 · CPU 0% · RAM 23%",
    latency: "2.7 ms",
  },
  {
    name: "SophosXGS",
    meta: "172.16.1.67 · CPU 0% · RAM 30%",
    latency: "2.5 ms",
  },
];

// Deterministic particle coordinates for JARVIS Alert Orb (matching uploaded Android app orb)
const ORB_PARTICLES = [
  { cx: 50, cy: 18, r: 2.3, o: 0.85 },
  { cx: 64, cy: 21, r: 1.8, o: 0.7 },
  { cx: 36, cy: 22, r: 2.6, o: 0.9 },
  { cx: 75, cy: 30, r: 2.2, o: 0.8 },
  { cx: 25, cy: 32, r: 2.0, o: 0.75 },
  { cx: 82, cy: 44, r: 2.8, o: 0.9 },
  { cx: 19, cy: 46, r: 2.4, o: 0.85 },
  { cx: 80, cy: 59, r: 2.1, o: 0.8 },
  { cx: 22, cy: 61, r: 2.5, o: 0.88 },
  { cx: 71, cy: 72, r: 2.4, o: 0.85 },
  { cx: 30, cy: 74, r: 1.9, o: 0.72 },
  { cx: 57, cy: 81, r: 2.6, o: 0.9 },
  { cx: 42, cy: 82, r: 2.1, o: 0.8 },
  { cx: 48, cy: 29, r: 1.9, o: 0.65 },
  { cx: 61, cy: 34, r: 2.5, o: 0.85 },
  { cx: 38, cy: 37, r: 2.2, o: 0.75 },
  { cx: 68, cy: 48, r: 1.8, o: 0.7 },
  { cx: 32, cy: 52, r: 2.3, o: 0.8 },
  { cx: 58, cy: 63, r: 2.7, o: 0.92 },
  { cx: 43, cy: 66, r: 2.0, o: 0.78 },
  { cx: 53, cy: 44, r: 1.6, o: 0.55 },
  { cx: 46, cy: 56, r: 1.7, o: 0.6 },
];

function SocAppBar({
  onOpenJarvis,
  onOpenDevices,
  activeMode,
}: {
  onOpenJarvis: () => void;
  onOpenDevices: () => void;
  activeMode: MobileScreenMode;
}) {
  return (
    <div className="flex items-center justify-between px-4 py-2.5 bg-white border-b border-slate-100">
      <div className="flex items-center gap-2.5">
        <Image
          src="/assets/logos/marsloq-clean.png"
          alt="MARSLOQ"
          width={32}
          height={28}
          unoptimized
          className="h-6 w-auto object-contain"
        />
        <span className="text-[17px] font-semibold tracking-tight text-slate-900">SOC</span>
      </div>
      <div className="flex items-center gap-3 text-slate-800">
        {/* Robot / JARVIS AI trigger */}
        <button
          type="button"
          onClick={onOpenJarvis}
          title="Open JARVIS AI Orb"
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            activeMode === "jarvis" ? "bg-blue-50 text-blue-600" : "hover:bg-slate-100"
          }`}
        >
          <svg className="w-[19px] h-[19px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="8" width="16" height="12" rx="3" />
            <path d="M12 4v4" />
            <circle cx="12" cy="3" r="1" />
            <circle cx="9" cy="13" r="1.2" fill="currentColor" />
            <circle cx="15" cy="13" r="1.2" fill="currentColor" />
            <path d="M9 17h6" />
            <path d="M2 12h2M20 12h2" />
          </svg>
        </button>
        {/* Target / Devices trigger */}
        <button
          type="button"
          onClick={onOpenDevices}
          title="View Monitored Devices"
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            activeMode === "devices" ? "bg-emerald-50 text-emerald-700" : "hover:bg-slate-100"
          }`}
        >
          <svg className="w-[19px] h-[19px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="5" />
            <circle cx="12" cy="12" r="1.5" fill="currentColor" />
          </svg>
        </button>
        {/* More menu */}
        <span className="p-1 text-slate-600" aria-hidden="true">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="5" r="1.8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="12" cy="19" r="1.8" />
          </svg>
        </span>
      </div>
    </div>
  );
}

export default function MarsloqMobileSocSection() {
  const reducedMotion = useReducedMotion();
  const [mode, setMode] = useState<MobileScreenMode>("soc");
  const [commandInput, setCommandInput] = useState("");
  const [jarvisReply, setJarvisReply] = useState<string | null>(null);

  const isLauncher = mode === "launcher";

  const handleJarvisInspect = (customCmd?: string) => {
    const q = (customCmd ?? commandInput).trim();
    if (q) {
      setJarvisReply(
        `JARVIS AI: Analyzed "${q}" — 42 failed login attempts from 10.10.14.88 targeting KYBER node-01. Source rate-limited & flagged HIGH (78/100).`
      );
      setCommandInput("");
    } else {
      setJarvisReply(
        "JARVIS AI: Failed Login Burst detected on KYBER (Risk 78/100). All 3 core appliances remain ONLINE (avg 1.1 ms)."
      );
    }
  };

  return (
    <section
      id="marsloq-mobile-soc"
      className="scroll-mt-24 section-shell bg-[#f5f5f5] border-b border-[var(--border)] py-16 lg:py-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Editorial New Feature Story & Interactive Controls */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[var(--border)] mb-4">
              <span className="h-2 w-2 rounded-full bg-[#ff5c00]" aria-hidden="true" />
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0a0a0a]">
                New Feature · Native Android App
              </span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-[2.85rem] font-bold tracking-[-0.02em] leading-[1.02] text-[#0a0a0a]">
              Mini SOC by JARVIS AI.{" "}
              <span className="text-[#ff5c00]">Native on Android.</span>
            </h2>

            <p className="mt-4 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl">
              Extend your on-premise MARSLOQ Security Operations Center directly to Android smartphones. Triage high-risk anomalies with{" "}
              <strong className="font-semibold text-[#0a0a0a]">JARVIS AI</strong>, dispatch natural-language incident commands, and monitor firewall and cluster latency from anywhere.
            </p>

            {/* Spec Strip */}
            <ul
              className="mt-6 grid grid-cols-3 border-y border-[var(--border)] divide-x divide-[var(--border)]"
              aria-label="MARSLOQ Mobile highlights"
            >
              <li className="py-3 pr-3">
                <span className="block font-display text-lg font-bold text-[#0a0a0a] tabular-nums">
                  Android
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mt-0.5">
                  Native Mobile App
                </span>
              </li>
              <li className="py-3 px-3">
                <span className="block font-display text-lg font-bold text-[#0a0a0a] tabular-nums">
                  JARVIS AI
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mt-0.5">
                  Mini SOC Alert Orb
                </span>
              </li>
              <li className="py-3 pl-3">
                <span className="block font-display text-lg font-bold text-[#0a0a0a] tabular-nums">
                  &lt; 3 ms
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mt-0.5">
                  Live Device Ping
                </span>
              </li>
            </ul>

            {/* Interactive Mode Switcher Cards */}
            <div className="mt-6 grid sm:grid-cols-2 gap-2.5" role="tablist" aria-label="MARSLOQ Mobile views">
              {SCREEN_TABS.map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(tab.id)}
                    className={`text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                      active
                        ? "bg-[#0a0a0a] border-[#0a0a0a] text-white shadow-md"
                        : "bg-white border-[var(--border)] text-[#0a0a0a] hover:border-[#0a0a0a]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs sm:text-sm font-semibold tracking-tight">
                        {tab.label}
                      </span>
                      <span
                        className={`font-mono text-[10px] font-semibold ${
                          active ? "text-[#ff9f43]" : "text-[#ff5c00]"
                        }`}
                      >
                        {tab.code}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] leading-relaxed line-clamp-2 ${
                        active ? "text-white/75" : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {tab.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/products/marsloq" className="kyber-btn-primary gap-2">
                Explore MARSLOQ
                <ArrowRight className="kyber-arrow w-4 h-4" aria-hidden="true" />
              </Link>
              <Link href="/contact#contact-form" className="kyber-btn-secondary bg-white">
                Request Mobile Demo
              </Link>
            </div>
          </div>

          {/* Right Column: Complete Studio Android Flagship Device Stage (inspired by Ref #5) */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl bg-[#16161a] border border-black/15 p-5 sm:p-7 shadow-[0_28px_70px_rgba(10,10,10,0.22)] overflow-hidden">
              {/* Studio Device Top Bar */}
              <div className="flex items-center justify-between text-[11px] font-mono text-white/60 pb-4 mb-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-white/85 font-medium">MARSLOQ Android Native</span>
                  <span className="hidden sm:inline text-white/35">·</span>
                  <span className="hidden sm:inline">Android 14 ARM64</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white/10 text-[#e9c1ff] text-[10px]">
                  Mini SOC · JARVIS AI
                </span>
              </div>

              {/* Realistic Android Flagship Hardware Bezel */}
              <div className="relative mx-auto w-[286px] sm:w-[308px]">
                {/* Right-side hardware power & volume buttons */}
                <span
                  className="pointer-events-none absolute -right-[3px] top-28 w-[3px] h-10 rounded-r bg-zinc-500"
                  aria-hidden="true"
                />
                <span
                  className="pointer-events-none absolute -right-[3px] top-44 w-[3px] h-16 rounded-r bg-zinc-500"
                  aria-hidden="true"
                />

                {/* Metallic Titanium Outer Frame */}
                <div className="p-[3px] rounded-[2.6rem] bg-gradient-to-b from-zinc-300 via-zinc-500 to-zinc-700 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
                  {/* Slim Black Inner Bezel */}
                  <div className="rounded-[2.45rem] bg-[#09090b] p-[7px]">
                    {/* Active 9:18.5 Android Display */}
                    <div
                      className={`relative rounded-[2.05rem] overflow-hidden h-[548px] flex flex-col select-none transition-colors ${
                        isLauncher ? "bg-[#3b1254]" : "bg-[#f8fafc]"
                      }`}
                    >
                      {/* Android Status Bar + Punch-hole Camera */}
                      <div
                        className={`relative z-20 flex items-center justify-between px-5 pt-2.5 pb-1.5 text-[11px] font-semibold transition-colors ${
                          isLauncher ? "bg-transparent text-white" : "bg-white text-slate-900"
                        }`}
                      >
                        <span className="tabular-nums">{isLauncher ? "2:24" : "2:08"}</span>
                        {/* Center punch-hole camera */}
                        <span
                          className="absolute left-1/2 -translate-x-1/2 top-2.5 w-3 h-3 rounded-full bg-[#09090b] ring-1 ring-white/15"
                          aria-hidden="true"
                        />
                        <div className="flex items-center gap-1.5">
                          {/* Signal bars */}
                          <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor">
                            <rect x="1" y="10" width="2.2" height="4" rx="0.5" />
                            <rect x="4.8" y="7.5" width="2.2" height="6.5" rx="0.5" />
                            <rect x="8.6" y="5" width="2.2" height="9" rx="0.5" />
                            <rect x="12.4" y="2.5" width="2.2" height="11.5" rx="0.5" />
                          </svg>
                          {/* Wi-Fi */}
                          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                            <path d="M5 12.55a11 11 0 0 1 14.08 0" />
                            <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                            <circle cx="12" cy="19.5" r="1.2" fill="currentColor" />
                          </svg>
                          {/* Battery */}
                          <span className="inline-flex items-center">
                            <span
                              className={`inline-block w-4 h-2.5 rounded-[3px] border p-[1px] ${
                                isLauncher ? "border-white/80" : "border-slate-800"
                              }`}
                            >
                              <span
                                className={`block h-full w-3/4 rounded-[1px] ${
                                  isLauncher ? "bg-white" : "bg-slate-900"
                                }`}
                              />
                            </span>
                          </span>
                        </div>
                      </div>

                      {/* Screen Body */}
                      <div className="relative flex-1 overflow-hidden flex flex-col">
                        <AnimatePresence mode="wait">
                          {/* ── VIEW 4: ANDROID HOME LAUNCHER (Ref #5 style) ── */}
                          {isLauncher ? (
                            <motion.div
                              key="launcher"
                              initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                              transition={{ duration: 0.22 }}
                              className="absolute inset-0 pt-3 px-5 pb-4 flex flex-col justify-between text-white"
                              style={{
                                background:
                                  "linear-gradient(160deg, #3b1254 0%, #7c1d5f 45%, #c82d61 80%, #4a1036 100%)",
                              }}
                            >
                              {/* Geometric facet overlay matching Ref #5 */}
                              <div
                                className="pointer-events-none absolute inset-x-0 bottom-0 h-52 opacity-40"
                                style={{
                                  background:
                                    "linear-gradient(135deg, #ff7eb3 0%, #7c1d5f 60%, #1f0826 100%)",
                                  clipPath: "polygon(0 55%, 52% 18%, 100% 62%, 100% 100%, 0 100%)",
                                }}
                                aria-hidden="true"
                              />

                              {/* Android Clock Widget */}
                              <div className="relative z-10 text-center mt-5">
                                <div className="text-[3.4rem] font-light tracking-tight leading-none tabular-nums">
                                  2:24
                                </div>
                                <div className="text-[10px] uppercase tracking-[0.18em] text-white/80 mt-1.5">
                                  Mon, Dec 7 · Mini SOC Active
                                </div>
                              </div>

                              {/* Live JARVIS Lock/Home Notification Pill */}
                              <button
                                type="button"
                                onClick={() => setMode("soc")}
                                className="relative z-10 w-full text-left rounded-2xl bg-black/45 backdrop-blur-md border border-white/20 p-3 hover:bg-black/60 transition-colors cursor-pointer"
                              >
                                <div className="flex items-center justify-between text-[10px] text-[#ff9f43] font-semibold">
                                  <span>MARSLOQ · JARVIS ALERT</span>
                                  <span>now</span>
                                </div>
                                <div className="text-xs font-semibold text-white mt-0.5">
                                  Failed Login Burst on KYBER (Risk 78/100)
                                </div>
                                <div className="text-[10px] text-white/70 mt-0.5">
                                  Tap to open Mini SOC Dashboard →
                                </div>
                              </button>

                              {/* Native Android App Icon Grid */}
                              <div className="relative z-10 space-y-5 mb-1">
                                <div className="grid grid-cols-4 gap-3 text-center">
                                  {/* Featured MARSLOQ SOC Native App Icon */}
                                  <button
                                    type="button"
                                    onClick={() => setMode("soc")}
                                    className="group flex flex-col items-center gap-1.5 cursor-pointer"
                                  >
                                    <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-lg ring-2 ring-[#ff9f43] group-hover:scale-105 transition-transform">
                                      <Image
                                        src="/assets/logos/marsloq-clean.png"
                                        alt="MARSLOQ App"
                                        width={34}
                                        height={30}
                                        unoptimized
                                        className="h-7 w-auto object-contain"
                                      />
                                      <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-[9px] font-bold text-white flex items-center justify-center">
                                        1
                                      </span>
                                    </span>
                                    <span className="text-[10px] font-semibold text-white drop-shadow">
                                      MARSLOQ
                                    </span>
                                  </button>

                                  {/* JARVIS Direct Shortcut */}
                                  <button
                                    type="button"
                                    onClick={() => setMode("jarvis")}
                                    className="group flex flex-col items-center gap-1.5 cursor-pointer"
                                  >
                                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#14141f] text-[#ff7b7b] border border-white/15 shadow-md group-hover:scale-105 transition-transform font-mono text-[10px] font-bold">
                                      AI
                                    </span>
                                    <span className="text-[10px] text-white/90">JARVIS</span>
                                  </button>

                                  {/* KYBER Console Shortcut */}
                                  <button
                                    type="button"
                                    onClick={() => setMode("devices")}
                                    className="group flex flex-col items-center gap-1.5 cursor-pointer"
                                  >
                                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/95 shadow-md group-hover:scale-105 transition-transform">
                                      <Image
                                        src="/assets/logos/kyber-hci-clean.png"
                                        alt="KYBER"
                                        width={32}
                                        height={32}
                                        unoptimized
                                        className="h-7 w-auto object-contain"
                                      />
                                    </span>
                                    <span className="text-[10px] text-white/90">Devices</span>
                                  </button>

                                  {/* Play Store */}
                                  <div className="flex flex-col items-center gap-1.5 opacity-90">
                                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-md">
                                      <svg className="w-6 h-6" viewBox="0 0 24 24">
                                        <path fill="#4285F4" d="M4 3.5v17l9.5-8.5z" />
                                        <path fill="#34A853" d="M4 3.5l12.5 6.2-3 2.3z" />
                                        <path fill="#FBBC05" d="M13.5 12l3 2.3L20 12.5c.7-.3.7-.7 0-1l-3.5-1.8z" />
                                        <path fill="#EA4335" d="M4 20.5l9.5-8.5 3 2.3z" />
                                      </svg>
                                    </span>
                                    <span className="text-[10px] text-white/90">Play Store</span>
                                  </div>
                                </div>

                                {/* Android Navigation Bar (Ref #5 style) */}
                                <div className="pt-2 flex items-center justify-around text-white/80">
                                  <span className="w-2.5 h-2.5 border-l-2 border-b-2 border-white/80 rotate-45" />
                                  <span className="w-3 h-3 rounded-full bg-white/90" />
                                  <span className="w-2.5 h-2.5 rounded-[2px] bg-white/80" />
                                </div>
                              </div>
                            </motion.div>
                          ) : (
                            /* ── VIEWS 1, 2, 3: NATIVE MARSLOQ SOC ANDROID APP ── */
                            <motion.div
                              key="app-shell"
                              initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="relative flex-1 flex flex-col bg-[#f8fafc] text-slate-900 overflow-hidden"
                            >
                              <SocAppBar
                                activeMode={mode}
                                onOpenJarvis={() => setMode(mode === "jarvis" ? "soc" : "jarvis")}
                                onOpenDevices={() => setMode(mode === "devices" ? "soc" : "devices")}
                              />

                              {/* Main App Scroll Content */}
                              <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5">
                                {mode !== "devices" ? (
                                  <>
                                    {/* JARVIS ALERT Card (exact match to Ref #2) */}
                                    <button
                                      type="button"
                                      onClick={() => setMode("jarvis")}
                                      className="w-full text-left rounded-2xl border border-blue-300/80 bg-gradient-to-br from-[#dbeafe] via-[#eff6ff] to-[#f8fafc] p-3 shadow-xs hover:border-blue-400 transition-colors cursor-pointer"
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                                          JARVIS ALERT
                                        </span>
                                        <span className="text-slate-400 text-xs leading-none">×</span>
                                      </div>
                                      <div className="text-[13px] font-bold text-slate-900 mt-1">
                                        Failed Login Burst on KYBER
                                      </div>
                                      <div className="text-[11px] font-semibold text-red-600 mt-0.5">
                                        HIGH · Risk 78/100
                                      </div>
                                    </button>

                                    {/* Health Score 80 DEGRADED Card (exact match to Ref #2) */}
                                    <div className="rounded-2xl border border-amber-200/70 bg-gradient-to-br from-[#fffbeb] to-white p-3.5 flex items-center gap-3.5 shadow-xs">
                                      <div className="relative h-14 w-14 shrink-0 flex items-center justify-center">
                                        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                                          <circle
                                            cx="28"
                                            cy="28"
                                            r="22"
                                            fill="none"
                                            stroke="#1e293b"
                                            strokeWidth="6"
                                          />
                                          <circle
                                            cx="28"
                                            cy="28"
                                            r="22"
                                            fill="none"
                                            stroke="#d97706"
                                            strokeWidth="6"
                                            strokeDasharray="138.2"
                                            strokeDashoffset="27.6"
                                            strokeLinecap="round"
                                          />
                                        </svg>
                                        <span className="absolute text-base font-extrabold text-slate-900 tabular-nums">
                                          80
                                        </span>
                                      </div>
                                      <div className="min-w-0">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
                                          DEGRADED
                                        </div>
                                        <div className="text-[13px] font-bold text-slate-900">
                                          Attention required
                                        </div>
                                        <p className="text-[10.5px] text-slate-500 leading-snug mt-0.5">
                                          15 active issue(s) · Offline 0 · Latency 0 · Port down 0 · Online 3/3
                                        </p>
                                        <p className="text-[10.5px] text-slate-500 mt-1 tabular-nums">
                                          Online 3/3 · 1.1 ms
                                        </p>
                                      </div>
                                    </div>

                                    {/* Uncut 2x2 Telemetry Grid (CPU, RAM, DISK USED, EPS) */}
                                    <div className="grid grid-cols-2 gap-2.5">
                                      <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
                                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                          CPU
                                        </span>
                                        <span className="block text-xl font-extrabold text-slate-900 mt-1.5 tabular-nums">
                                          14%
                                        </span>
                                      </div>
                                      <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
                                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                          RAM
                                        </span>
                                        <span className="block text-xl font-extrabold text-slate-900 mt-1.5 tabular-nums">
                                          22%
                                        </span>
                                      </div>
                                      <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
                                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                          DISK USED
                                        </span>
                                        <span className="block text-xl font-extrabold text-slate-900 mt-1.5 tabular-nums">
                                          6%
                                        </span>
                                      </div>
                                      <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
                                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                          EPS
                                        </span>
                                        <span className="block text-xl font-extrabold text-slate-900 mt-1.5 tabular-nums">
                                          41.06
                                        </span>
                                        <span className="block text-[9.5px] text-slate-500 mt-0.5 tabular-nums">
                                          168,487 events / 1h
                                        </span>
                                      </div>
                                    </div>
                                  </>
                                ) : (
                                  /* ── VIEW 3: DEVICES TELEMETRY (exact match to Ref #1) ── */
                                  <>
                                    <div className="grid grid-cols-2 gap-2.5">
                                      <div className="rounded-2xl border border-slate-200/90 bg-white p-3">
                                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                          DISK USED
                                        </span>
                                        <span className="block text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                                          6%
                                        </span>
                                      </div>
                                      <div className="rounded-2xl border border-slate-200/90 bg-white p-3">
                                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                          EPS
                                        </span>
                                        <span className="block text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                                          41.06
                                        </span>
                                        <span className="block text-[9.5px] text-slate-500 mt-0.5 tabular-nums">
                                          168,487 events / 1h
                                        </span>
                                      </div>
                                    </div>

                                    <div className="pt-1">
                                      <div className="text-sm font-bold text-slate-900 mb-2">
                                        Devices
                                      </div>
                                      <div className="space-y-2">
                                        {DEVICES.map((dev) => (
                                          <div
                                            key={dev.name}
                                            className="rounded-2xl border border-slate-200/90 bg-white p-3 flex items-center justify-between gap-2.5 shadow-2xs"
                                          >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                                                  <rect x="4" y="5" width="16" height="6" rx="1.5" />
                                                  <rect x="4" y="13" width="16" height="6" rx="1.5" />
                                                  <circle cx="7.5" cy="8" r="1" fill="#ecfdf5" />
                                                  <circle cx="7.5" cy="16" r="1" fill="#ecfdf5" />
                                                </svg>
                                              </span>
                                              <div className="min-w-0">
                                                <div className="text-xs font-bold text-slate-900 truncate">
                                                  {dev.name}
                                                </div>
                                                <div className="text-[10px] text-slate-500 tabular-nums truncate mt-0.5">
                                                  {dev.meta}
                                                </div>
                                              </div>
                                            </div>
                                            <div className="text-right shrink-0">
                                              <div className="text-[10px] font-bold text-emerald-600">
                                                ONLINE
                                              </div>
                                              <div className="text-[10px] text-slate-500 tabular-nums">
                                                {dev.latency}
                                              </div>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </>
                                )}
                              </div>

                              {/* ── VIEW 2 OVERLAY: JARVIS AI ALERT ORB BOTTOM SHEET (exact match to Ref #4) ── */}
                              <AnimatePresence>
                                {mode === "jarvis" && (
                                  <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="absolute inset-0 z-30 bg-slate-900/45 flex flex-col justify-end"
                                  >
                                    <motion.div
                                      initial={reducedMotion ? { y: 0 } : { y: 40 }}
                                      animate={{ y: 0 }}
                                      exit={reducedMotion ? { y: 0 } : { y: 40 }}
                                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                                      className="rounded-t-3xl bg-white p-3.5 pt-4 shadow-2xl space-y-2.5"
                                    >
                                      {/* Interactive Particle ALERT Orb Card */}
                                      <button
                                        type="button"
                                        onClick={() => handleJarvisInspect()}
                                        className="w-full rounded-2xl border border-slate-200 bg-[#f8fafc] py-3 px-3 flex flex-col items-center justify-center hover:border-red-300 transition-colors cursor-pointer"
                                      >
                                        <div className="relative w-28 h-28 flex items-center justify-center">
                                          <svg className="w-28 h-28" viewBox="0 0 100 100">
                                            {/* Orbital rings */}
                                            <ellipse
                                              cx="50"
                                              cy="50"
                                              rx="42"
                                              ry="17"
                                              fill="none"
                                              stroke="#f5d0a9"
                                              strokeWidth="0.9"
                                              transform="rotate(-18 50 50)"
                                            />
                                            <ellipse
                                              cx="50"
                                              cy="50"
                                              rx="38"
                                              ry="15"
                                              fill="none"
                                              stroke="#fecaca"
                                              strokeWidth="0.9"
                                              transform="rotate(24 50 50)"
                                            />
                                            {ORB_PARTICLES.map((p, idx) => (
                                              <circle
                                                key={idx}
                                                cx={p.cx}
                                                cy={p.cy}
                                                r={p.r}
                                                fill="#ef4444"
                                                opacity={p.o}
                                              />
                                            ))}
                                          </svg>
                                          <span className="absolute text-[11px] font-extrabold tracking-wider text-slate-900">
                                            ALERT
                                          </span>
                                        </div>
                                        <span className="text-[10.5px] text-slate-500 mt-0.5">
                                          Alert mode · tap orb to check
                                        </span>
                                      </button>

                                      {jarvisReply && (
                                        <div className="rounded-xl bg-blue-50 border border-blue-200 px-3 py-2 text-[10.5px] text-slate-800 leading-snug">
                                          {jarvisReply}
                                        </div>
                                      )}

                                      {/* Command Input */}
                                      <div>
                                        <input
                                          type="text"
                                          maxLength={256}
                                          value={commandInput}
                                          onChange={(e) => setCommandInput(e.target.value)}
                                          onKeyDown={(e) => {
                                            if (e.key === "Enter") handleJarvisInspect();
                                          }}
                                          placeholder="Command"
                                          aria-label="JARVIS AI Command"
                                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                                        />
                                        <div className="flex items-center justify-between mt-1 px-0.5">
                                          <button
                                            type="button"
                                            onClick={() => handleJarvisInspect("block 10.10.14.88")}
                                            className="text-[10px] font-medium text-blue-600 hover:underline cursor-pointer"
                                          >
                                            Try: &ldquo;block 10.10.14.88&rdquo;
                                          </button>
                                          <span className="text-[10px] text-slate-500 tabular-nums">
                                            {commandInput.length}/256
                                          </span>
                                        </div>
                                      </div>

                                      {/* Send Button */}
                                      <button
                                        type="button"
                                        onClick={() => handleJarvisInspect()}
                                        className="w-full rounded-xl bg-[#1d5bf6] hover:bg-[#1649cc] text-white font-semibold text-xs py-2.5 shadow-sm transition-colors cursor-pointer"
                                      >
                                        Send
                                      </button>
                                    </motion.div>
                                  </motion.div>
                                )}
                              </AnimatePresence>

                              {/* Android Gesture Handle */}
                              <div className="bg-white py-1.5 flex justify-center border-t border-slate-100">
                                <span className="w-24 h-1 rounded-full bg-slate-900/80" />
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Studio Bottom Control Dock (inspired by Ref #5 floating dock) */}
              <div className="mt-5 flex justify-center">
                <div className="inline-flex items-center gap-1 rounded-full bg-[#232329] border border-white/10 p-1">
                  {SCREEN_TABS.map((t) => {
                    const isAct = mode === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setMode(t.id)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                          isAct
                            ? "bg-white text-[#0a0a0a] font-semibold"
                            : "text-white/70 hover:text-white"
                        }`}
                      >
                        {t.id === "soc"
                          ? "Mini SOC"
                          : t.id === "jarvis"
                            ? "JARVIS AI"
                            : t.id === "devices"
                              ? "Devices"
                              : "Android"}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
