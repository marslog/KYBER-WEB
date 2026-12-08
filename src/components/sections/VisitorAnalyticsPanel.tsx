"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Check, Clock, Eye, Globe, Loader2, Users } from "lucide-react";
import type {
  AnalyticsRangeKey,
  VisitorAnalyticsReport,
} from "@/lib/visitorAnalyticsStore";

function RefreshIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </svg>
  );
}

const RANGE_OPTIONS: Array<{
  key: AnalyticsRangeKey;
  short: string;
  title: string;
  subtitle: string;
}> = [
  { key: "1d", short: "1D", title: "Today (1D)", subtitle: "Hourly traffic today (00:00 – 23:59 ICT)" },
  { key: "7d", short: "7D", title: "Last 7 Days (7D)", subtitle: "Daily unique visitors & page views over 7 days" },
  { key: "30d", short: "30D", title: "Last 30 Days (30D)", subtitle: "Daily unique visitors & page views over 30 days" },
];

const DEVICE_LABELS: Record<string, string> = {
  desktop: "Desktop / Laptop",
  mobile: "Mobile Phone",
  tablet: "Tablet",
};

function fmtNum(n: number): string {
  return n.toLocaleString("en-US");
}

export default function VisitorAnalyticsPanel() {
  const [range, setRange] = useState<AnalyticsRangeKey>("7d");
  const [report, setReport] = useState<VisitorAnalyticsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  const fetchReport = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/analytics", {
        credentials: "include",
        cache: "no-store",
      });
      const data = (await res.json()) as VisitorAnalyticsReport & { error?: string };
      if (!res.ok || !data.periods) {
        setError(data.error || "Unable to load visitor analytics.");
        return;
      }
      setReport(data);
    } catch {
      setError("Network error while loading visitor analytics.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchReport(false);
  }, [fetchReport]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-white py-20 flex items-center justify-center text-sm text-[var(--text-muted)]">
        <Loader2 className="w-5 h-5 animate-spin mr-2.5 text-[#ff5c00]" />
        Loading visitor analytics from database…
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error || "Analytics report unavailable."}</span>
        </div>
        <button
          type="button"
          onClick={() => void fetchReport(false)}
          className="px-4 py-2 rounded-full bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 transition cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const current = report.periods[range];
  const activeOption = RANGE_OPTIONS.find((o) => o.key === range)!;
  const maxBarValue = Math.max(
    1,
    ...current.series.map((pt) => Math.max(pt.pageViews, pt.uniqueVisitors)),
  );

  return (
    <div className="space-y-6">
      {!report.storage.persistent && (
        <div className="p-4 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <p className="font-semibold">
              Temporary Serverless Storage (/tmp) — Connect Upstash Redis (KV) to persist visitor analytics permanently
            </p>
            <p className="text-amber-800 mt-0.5">
              Connect Upstash Redis in <strong>Vercel Dashboard → Storage</strong> and redeploy once.
            </p>
          </div>
        </div>
      )}

      {/* ── Range Switcher (1D / 7D / 30D) & Status Bar ── */}
      <div className="rounded-2xl border border-[var(--border)] bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="inline-flex items-center rounded-full bg-[var(--bg-subtle)] border border-[var(--border)] p-1 self-start">
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.key;
            const periodUniques = report.periods[opt.key].uniqueVisitors;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setHoveredBarIdx(null);
                  setRange(opt.key);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? "bg-[#0a0a0a] text-white shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                }`}
              >
                <span>{opt.short}</span>
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.5 rounded-full ${
                    active
                      ? "bg-white/15 text-white"
                      : "bg-white border border-[var(--border)] text-[var(--text-muted)]"
                  }`}
                >
                  {fmtNum(periodUniques)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-xs text-[var(--text-muted)] font-mono">
            {report.timezone}
          </span>
          {report.storage.mode === "upstash-kv" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
              <Check className="w-3.5 h-3.5" />
              Cloud KV Synced
            </span>
          )}
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void fetchReport(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-white hover:border-[#0a0a0a] text-xs font-medium text-[var(--text)] transition cursor-pointer disabled:opacity-50"
          >
            <RefreshIcon className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>{refreshing ? "Refreshing…" : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* ── Quick Comparison Strip (1D vs 7D vs 30D at a glance) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {RANGE_OPTIONS.map((opt) => {
          const p = report.periods[opt.key];
          const selected = range === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setRange(opt.key)}
              className={`text-left rounded-2xl border p-5 transition-all cursor-pointer ${
                selected
                  ? "border-[#0a0a0a] bg-white shadow-md ring-1 ring-[#0a0a0a]"
                  : "border-[var(--border)] bg-white hover:border-[var(--border-strong)]"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] font-mono">
                  {opt.title}
                </span>
                {selected && (
                  <span className="w-2 h-2 rounded-full bg-[#ff5c00]" />
                )}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold tracking-tight text-[var(--text)] font-mono">
                  {fmtNum(p.uniqueVisitors)}
                </span>
                <span className="text-xs text-[var(--text-secondary)] font-medium">
                  unique visitors
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1.5 font-mono">
                {fmtNum(p.pageViews)} page views · {p.avgPagesPerVisitor} pages/visitor
              </p>
            </button>
          );
        })}
      </div>

      {/* ── Detailed KPI Row for Selected Range ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[var(--border)] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <span>Unique Visitors ({activeOption.short})</span>
            <Users className="w-4 h-4 text-[#ff5c00]" />
          </div>
          <p className="text-3xl font-bold font-mono mt-2 text-[var(--text)]">
            {fmtNum(current.uniqueVisitors)}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Deduplicated visitors (PDPA-safe)
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <span>Page Views ({activeOption.short})</span>
            <Eye className="w-4 h-4 text-[#0a0a0a]" />
          </div>
          <p className="text-3xl font-bold font-mono mt-2 text-[var(--text)]">
            {fmtNum(current.pageViews)}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Public pages (bots excluded)
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <span>Avg. Pages / Visitor</span>
            <Globe className="w-4 h-4 text-[var(--text-muted)]" />
          </div>
          <p className="text-3xl font-bold font-mono mt-2 text-[var(--text)]">
            {current.avgPagesPerVisitor}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Engagement depth per visitor
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <span>Peak Activity</span>
            <Clock className="w-4 h-4 text-[var(--text-muted)]" />
          </div>
          <p className="text-2xl font-bold font-mono mt-2 text-[var(--text)]">
            {fmtNum(current.peakViews)}{" "}
            <span className="text-xs font-normal text-[var(--text-secondary)]">views</span>
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1 truncate" title={current.peakLabel}>
            {current.peakLabel}
          </p>
        </div>
      </div>

      {/* ── Trend Bar Chart ── */}
      <section className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-lg font-bold text-[var(--text)]">{activeOption.title} Traffic Trend</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">{activeOption.subtitle}</p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            {current.seriesMode === "daily" && (
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#ff5c00]" />
                Unique Visitors
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0a0a0a]" />
              Page Views
            </span>
          </div>
        </div>

        {/* Hovered Point Readout */}
        <div className="h-6 mb-2 flex items-center text-xs font-mono text-[var(--text-secondary)]">
          {hoveredBarIdx !== null && current.series[hoveredBarIdx] ? (
            <span>
              <strong className="text-[var(--text)]">{current.series[hoveredBarIdx].fullLabel}</strong>
              {" — "}
              {current.seriesMode === "daily" && (
                <>
                  <span className="text-[#ff5c00] font-semibold">
                    {fmtNum(current.series[hoveredBarIdx].uniqueVisitors)} unique visitors
                  </span>
                  {" · "}
                </>
              )}
              <span className="text-[#0a0a0a] font-semibold">
                {fmtNum(current.series[hoveredBarIdx].pageViews)} page views
              </span>
            </span>
          ) : (
            <span className="text-[var(--text-muted)]">
              Hover over any bar to inspect exact daily/hourly numbers
            </span>
          )}
        </div>

        {/* Bars Container */}
        <div className="h-52 flex items-end gap-1.5 sm:gap-2 pt-4 pb-2 border-b border-[var(--border)]">
          {current.series.map((pt, idx) => {
            const pvHeightPct = Math.max(
              pt.pageViews > 0 ? 6 : 2,
              Math.round((pt.pageViews / maxBarValue) * 100),
            );
            const uvHeightPct =
              current.seriesMode === "daily"
                ? Math.max(
                    pt.uniqueVisitors > 0 ? 6 : 0,
                    Math.round((pt.uniqueVisitors / maxBarValue) * 100),
                  )
                : 0;
            const isHovered = hoveredBarIdx === idx;

            return (
              <div
                key={pt.key}
                onMouseEnter={() => setHoveredBarIdx(idx)}
                onMouseLeave={() => setHoveredBarIdx(null)}
                className="flex-1 h-full flex items-end justify-center gap-0.5 cursor-pointer group"
              >
                {current.seriesMode === "daily" && (
                  <div
                    style={{ height: `${uvHeightPct}%` }}
                    className={`w-1/2 max-w-[14px] rounded-t transition-all ${
                      pt.uniqueVisitors > 0
                        ? isHovered
                          ? "bg-[#e04f00]"
                          : "bg-[#ff5c00]"
                        : "bg-transparent"
                    }`}
                  />
                )}
                <div
                  style={{ height: `${pvHeightPct}%` }}
                  className={`${
                    current.seriesMode === "daily" ? "w-1/2 max-w-[14px]" : "w-full max-w-[20px]"
                  } rounded-t transition-all ${
                    pt.pageViews > 0
                      ? isHovered
                        ? "bg-[#ff5c00]"
                        : "bg-[#0a0a0a]"
                      : "bg-[var(--bg-subtle)]"
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* X-Axis Labels */}
        <div className="flex items-center justify-between gap-1 pt-2 text-[10px] font-mono text-[var(--text-muted)]">
          {current.series.map((pt, idx) => {
            const showLabel =
              range === "7d" ||
              (range === "1d" && idx % 3 === 0) ||
              (range === "30d" && (idx % 5 === 0 || idx === current.series.length - 1));
            return (
              <div key={pt.key} className="flex-1 text-center truncate">
                {showLabel ? pt.label : ""}
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Bottom Breakdown: Top Pages + Devices & Traffic Sources ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Visited Pages */}
        <section className="lg:col-span-7 rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[var(--text)]">
                Top Visited Pages ({activeOption.short})
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Most viewed public pages during this period
              </p>
            </div>
            <span className="text-xs font-mono text-[var(--text-muted)]">Views</span>
          </div>

          {current.topPages.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              No public page views recorded for this period yet. Visit the{" "}
              <Link href="/" className="text-[#ff5c00] underline">
                homepage
              </Link>{" "}
              and click Refresh to test live tracking.
            </div>
          ) : (
            <div className="space-y-2.5">
              {current.topPages.map((pg, i) => (
                <div key={pg.path} className="relative rounded-xl border border-[var(--border)] overflow-hidden">
                  <div
                    style={{ width: `${Math.max(4, pg.sharePct)}%` }}
                    className="absolute inset-y-0 left-0 bg-[#ff5c00]/10 pointer-events-none"
                  />
                  <div className="relative px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-[11px] text-[var(--text-muted)] w-4 shrink-0">
                        {i + 1}.
                      </span>
                      <Link
                        href={pg.path}
                        className="font-mono font-medium text-[var(--text)] hover:text-[#ff5c00] truncate inline-flex items-center gap-1"
                      >
                        <span>{pg.path}</span>
                        <ArrowRight className="w-3 h-3 opacity-50 shrink-0" />
                      </Link>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0 font-mono">
                      <span className="font-semibold text-[var(--text)]">{fmtNum(pg.views)}</span>
                      <span className="text-[11px] text-[var(--text-muted)] w-12 text-right">
                        {pg.sharePct}%
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Devices & Sources */}
        <div className="lg:col-span-5 space-y-6">
          {/* Device Breakdown */}
          <section className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-[var(--text)] mb-1">
              Devices ({activeOption.short})
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mb-4">
              Visitor breakdown by device form factor
            </p>
            <div className="space-y-3">
              {current.devices.map((d) => (
                <div key={d.device}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-[var(--text)]">
                      {DEVICE_LABELS[d.device] || d.device}
                    </span>
                    <span className="font-mono text-[var(--text-secondary)]">
                      {fmtNum(d.views)} ({d.sharePct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      style={{ width: `${d.sharePct}%` }}
                      className="h-full rounded-full bg-[#0a0a0a] transition-all"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Traffic Sources */}
          <section className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-[var(--text)] mb-1">
              Traffic Sources ({activeOption.short})
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mb-4">
              How visitors arrived at kyber-it.com
            </p>
            {current.sources.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-3">
                No session entry sources recorded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {current.sources.map((s) => (
                  <div key={s.source}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-[var(--text)]">{s.source}</span>
                      <span className="font-mono text-[var(--text-secondary)]">
                        {fmtNum(s.count)} ({s.sharePct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        style={{ width: `${s.sharePct}%` }}
                        className="h-full rounded-full bg-[#ff5c00] transition-all"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
