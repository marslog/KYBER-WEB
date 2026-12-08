import { createHash } from "crypto";
import { readFile, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import {
  getStorageStatus,
  resolveKvCredentials,
  type KvCredentials,
  type StorageStatus,
} from "@/lib/persistentJsonStore";

export type AnalyticsRangeKey = "1d" | "7d" | "30d";
export type DeviceCategory = "desktop" | "mobile" | "tablet";

export interface AnalyticsSeriesPoint {
  key: string;
  label: string;
  fullLabel: string;
  uniqueVisitors: number;
  pageViews: number;
}

export interface AnalyticsTopPage {
  path: string;
  views: number;
  sharePct: number;
}

export interface AnalyticsDeviceStat {
  device: DeviceCategory;
  views: number;
  sharePct: number;
}

export interface AnalyticsSourceStat {
  source: string;
  count: number;
  sharePct: number;
}

export interface AnalyticsPeriodSummary {
  range: AnalyticsRangeKey;
  uniqueVisitors: number;
  pageViews: number;
  avgPagesPerVisitor: number;
  peakLabel: string;
  peakViews: number;
  seriesMode: "hourly" | "daily";
  series: AnalyticsSeriesPoint[];
  topPages: AnalyticsTopPage[];
  devices: AnalyticsDeviceStat[];
  sources: AnalyticsSourceStat[];
}

export interface VisitorAnalyticsReport {
  timezone: "Asia/Bangkok (UTC+7)";
  todayYmd: string;
  generatedAt: string;
  storage: StorageStatus;
  periods: Record<AnalyticsRangeKey, AnalyticsPeriodSummary>;
}

export interface TrackVisitInput {
  path: string;
  referrer?: string;
  userAgent: string;
  clientIp: string;
  anonVid?: string;
  isEntry?: boolean;
}

const RETENTION_TTL_SECONDS = "8208000"; // 95 days
const BKK_OFFSET_MS = 7 * 60 * 60 * 1000;
const TMP_ANALYTICS_PATH = path.join(os.tmpdir(), "kyber-visitor-analytics.json");

interface LocalFallbackDay {
  visitors: string[];
  fields: Record<string, number>;
}

interface LocalFallbackFile {
  version: 1;
  days: Record<string, LocalFallbackDay>;
}

let memoryAnalyticsFallback: LocalFallbackFile | null = null;

const BOT_UA_RE =
  /bot|crawl|spider|slurp|lighthouse|headless|vercel-screenshot|uptimerobot|pingdom|curl|wget|python-requests|go-http-client|facebookexternalhit|discordbot|telegrambot|preview|Apache-HttpClient|axios/i;

const EXCLUDED_PREFIXES = [
  "/api",
  "/_next",
  "/visitor-analytics",
  "/account-management",
  "/hardware-tracking",
  "/iso-downloads",
  "/register",
];

const STATIC_EXT_RE = /\.(?:png|jpe?g|webp|gif|svg|ico|css|js|map|json|xml|txt|woff2?|ttf|iso|zip)$/i;

function getBangkokDateParts(ts = Date.now()): { ymd: string; hour: string } {
  const shifted = new Date(ts + BKK_OFFSET_MS);
  const iso = shifted.toISOString();
  return {
    ymd: iso.slice(0, 10),
    hour: iso.slice(11, 13),
  };
}

function getLastNBangkokDates(count: number): string[] {
  const now = Date.now();
  const dates: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const ts = now - i * 24 * 60 * 60 * 1000;
    dates.push(getBangkokDateParts(ts).ymd);
  }
  return dates;
}

function formatShortDate(ymd: string): { short: string; full: string } {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return {
    short: dt.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      timeZone: "UTC",
    }),
    full: dt.toLocaleDateString("en-GB", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }),
  };
}

export function isBotUserAgent(ua: string): boolean {
  if (!ua || ua.trim().length < 8) return true;
  return BOT_UA_RE.test(ua);
}

export function sanitizeTrackedPath(rawPath: string): string | null {
  if (!rawPath || typeof rawPath !== "string") return null;
  let clean = rawPath.trim().split("?")[0]?.split("#")[0] || "";
  if (!clean.startsWith("/")) clean = `/${clean}`;
  if (clean.length > 1 && clean.endsWith("/")) {
    clean = clean.slice(0, -1);
  }
  if (clean.length > 96) {
    clean = clean.slice(0, 96);
  }
  if (STATIC_EXT_RE.test(clean)) return null;
  for (const prefix of EXCLUDED_PREFIXES) {
    if (clean === prefix || clean.startsWith(`${prefix}/`)) {
      return null;
    }
  }
  return clean;
}

function classifyDevice(ua: string): DeviceCategory {
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    return "tablet";
  }
  if (/mobi|android|iphone|ipod|blackberry|iemobile|opera mini/i.test(ua)) {
    return "mobile";
  }
  return "desktop";
}

function classifyTrafficSource(referrer: string | undefined, isEntry: boolean): string | null {
  const trimmed = referrer?.trim() || "";
  if (!trimmed) {
    return isEntry ? "Direct" : null;
  }

  try {
    const host = new URL(trimmed).hostname.toLowerCase();
    if (
      host.includes("kyber-it.com") ||
      host.endsWith(".vercel.app") ||
      host === "localhost" ||
      host === "127.0.0.1"
    ) {
      return isEntry ? "Direct" : null;
    }
    if (/google\.|bing\.com|yahoo\.com|duckduckgo\.com|baidu\.com/.test(host)) {
      return "Google / Search";
    }
    if (/facebook\.com|fb\.com|linkedin\.com|t\.co|twitter\.com|x\.com|line\.me|youtube\.com|instagram\.com/.test(host)) {
      return "Social";
    }
    return "Referral";
  } catch {
    return isEntry ? "Direct" : null;
  }
}

function computeVisitorToken(anonVid: string | undefined, clientIp: string, ua: string): string {
  const cleanVid = anonVid?.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "";
  const salt = process.env.PORTAL_SESSION_SECRET?.slice(0, 16) || "kyber-v1-analytics";
  const rawIdentity = cleanVid ? `vid:${cleanVid}` : `ip:${clientIp}|ua:${ua.slice(0, 120)}`;
  return createHash("sha256")
    .update(`${salt}:${rawIdentity}`)
    .digest("hex")
    .slice(0, 20);
}

async function kvPipeline(
  creds: KvCredentials,
  commands: Array<string[]>,
): Promise<Array<{ result?: unknown; error?: string }>> {
  const res = await fetch(`${creds.url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${creds.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Upstash pipeline HTTP ${res.status}: ${text.slice(0, 180)}`);
  }

  const parsed = (await res.json()) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error("Unexpected Upstash pipeline response.");
  }
  return parsed as Array<{ result?: unknown; error?: string }>;
}

function parseHgetallResult(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw) return out;

  if (Array.isArray(raw)) {
    for (let i = 0; i + 1 < raw.length; i += 2) {
      const k = String(raw[i]);
      const v = Number(raw[i + 1]);
      if (k && Number.isFinite(v)) out[k] = v;
    }
    return out;
  }

  if (typeof raw === "object") {
    for (const [k, val] of Object.entries(raw as Record<string, unknown>)) {
      const v = Number(val);
      if (Number.isFinite(v)) out[k] = v;
    }
  }
  return out;
}

async function loadLocalFallback(): Promise<LocalFallbackFile> {
  if (memoryAnalyticsFallback) return memoryAnalyticsFallback;
  try {
    const raw = await readFile(/*turbopackIgnore: true*/ TMP_ANALYTICS_PATH, "utf8");
    const parsed = JSON.parse(raw) as LocalFallbackFile;
    if (parsed?.version === 1 && parsed.days && typeof parsed.days === "object") {
      memoryAnalyticsFallback = parsed;
      return parsed;
    }
  } catch {
    // Initialize fresh fallback
  }
  const fresh: LocalFallbackFile = { version: 1, days: {} };
  memoryAnalyticsFallback = fresh;
  return fresh;
}

async function saveLocalFallback(store: LocalFallbackFile): Promise<void> {
  memoryAnalyticsFallback = store;
  try {
    await writeFile(/*turbopackIgnore: true*/ TMP_ANALYTICS_PATH, JSON.stringify(store), "utf8");
  } catch {
    // Keep in memory
  }
}

export async function recordPageVisit(input: TrackVisitInput): Promise<boolean> {
  if (isBotUserAgent(input.userAgent)) return false;

  const cleanPath = sanitizeTrackedPath(input.path);
  if (!cleanPath) return false;

  const { ymd, hour } = getBangkokDateParts();
  const visitorToken = computeVisitorToken(input.anonVid, input.clientIp, input.userAgent);
  const device = classifyDevice(input.userAgent);
  const source = classifyTrafficSource(input.referrer, input.isEntry !== false);

  const creds = resolveKvCredentials();
  if (creds) {
    const hllKey = `kyber:analytics:hll:${ymd}`;
    const dayKey = `kyber:analytics:day:${ymd}`;

    const commands: Array<string[]> = [
      ["PFADD", hllKey, visitorToken],
      ["EXPIRE", hllKey, RETENTION_TTL_SECONDS],
      ["HINCRBY", dayKey, "pv", "1"],
      ["HINCRBY", dayKey, `dev:${device}`, "1"],
      ["HINCRBY", dayKey, `hr:${hour}`, "1"],
      ["HINCRBY", dayKey, `path:${cleanPath}`, "1"],
    ];
    if (source) {
      commands.push(["HINCRBY", dayKey, `ref:${source}`, "1"]);
    }
    commands.push(["EXPIRE", dayKey, RETENTION_TTL_SECONDS]);

    await kvPipeline(creds, commands);
    return true;
  }

  // Local /tmp fallback for local development
  const local = await loadLocalFallback();
  const bucket = local.days[ymd] ?? { visitors: [], fields: {} };
  if (!bucket.visitors.includes(visitorToken)) {
    bucket.visitors.push(visitorToken);
  }
  const inc = (field: string) => {
    bucket.fields[field] = (bucket.fields[field] || 0) + 1;
  };
  inc("pv");
  inc(`dev:${device}`);
  inc(`hr:${hour}`);
  inc(`path:${cleanPath}`);
  if (source) inc(`ref:${source}`);

  local.days[ymd] = bucket;
  await saveLocalFallback(local);
  return true;
}

function buildPeriodSummary(
  range: AnalyticsRangeKey,
  dayRecords: Array<{ ymd: string; uniques: number; fields: Record<string, number> }>,
  dedupedUniques: number,
): AnalyticsPeriodSummary {
  let pageViews = 0;
  const pageTotals: Record<string, number> = {};
  const deviceTotals: Record<DeviceCategory, number> = {
    desktop: 0,
    mobile: 0,
    tablet: 0,
  };
  const sourceTotals: Record<string, number> = {};

  for (const day of dayRecords) {
    pageViews += day.fields.pv || 0;
    for (const [field, count] of Object.entries(day.fields)) {
      if (count <= 0) continue;
      if (field.startsWith("path:")) {
        const p = field.slice(5);
        pageTotals[p] = (pageTotals[p] || 0) + count;
      } else if (field === "dev:desktop") {
        deviceTotals.desktop += count;
      } else if (field === "dev:mobile") {
        deviceTotals.mobile += count;
      } else if (field === "dev:tablet") {
        deviceTotals.tablet += count;
      } else if (field.startsWith("ref:")) {
        const s = field.slice(4);
        sourceTotals[s] = (sourceTotals[s] || 0) + count;
      }
    }
  }

  let seriesMode: "hourly" | "daily" = "daily";
  const series: AnalyticsSeriesPoint[] = [];

  if (range === "1d") {
    seriesMode = "hourly";
    const today = dayRecords[dayRecords.length - 1];
    const fields = today?.fields || {};
    for (let h = 0; h < 24; h++) {
      const hh = String(h).padStart(2, "0");
      const pv = fields[`hr:${hh}`] || 0;
      series.push({
        key: `${hh}:00`,
        label: `${hh}:00`,
        fullLabel: `Today ${hh}:00 – ${hh}:59 (ICT)`,
        uniqueVisitors: 0,
        pageViews: pv,
      });
    }
  } else {
    for (const day of dayRecords) {
      const { short, full } = formatShortDate(day.ymd);
      series.push({
        key: day.ymd,
        label: short,
        fullLabel: full,
        uniqueVisitors: day.uniques,
        pageViews: day.fields.pv || 0,
      });
    }
  }

  let peakLabel = "—";
  let peakViews = 0;
  for (const pt of series) {
    if (pt.pageViews > peakViews) {
      peakViews = pt.pageViews;
      peakLabel = pt.fullLabel;
    }
  }

  const topPages: AnalyticsTopPage[] = Object.entries(pageTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([p, views]) => ({
      path: p,
      views,
      sharePct: pageViews > 0 ? Math.round((views / pageViews) * 1000) / 10 : 0,
    }));

  const totalDeviceViews = deviceTotals.desktop + deviceTotals.mobile + deviceTotals.tablet;
  const devices: AnalyticsDeviceStat[] = (["desktop", "mobile", "tablet"] as const).map((dev) => ({
    device: dev,
    views: deviceTotals[dev],
    sharePct:
      totalDeviceViews > 0
        ? Math.round((deviceTotals[dev] / totalDeviceViews) * 1000) / 10
        : 0,
  }));

  const totalSources = Object.values(sourceTotals).reduce((acc, n) => acc + n, 0);
  const sources: AnalyticsSourceStat[] = Object.entries(sourceTotals)
    .sort((a, b) => b[1] - a[1])
    .map(([source, count]) => ({
      source,
      count,
      sharePct: totalSources > 0 ? Math.round((count / totalSources) * 1000) / 10 : 0,
    }));

  const avgPagesPerVisitor =
    dedupedUniques > 0 ? Math.round((pageViews / dedupedUniques) * 10) / 10 : 0;

  return {
    range,
    uniqueVisitors: dedupedUniques,
    pageViews,
    avgPagesPerVisitor,
    peakLabel,
    peakViews,
    seriesMode,
    series,
    topPages,
    devices,
    sources,
  };
}

export async function getVisitorAnalyticsReport(): Promise<VisitorAnalyticsReport> {
  const dates30 = getLastNBangkokDates(30);
  const todayYmd = dates30[dates30.length - 1]!;
  const creds = resolveKvCredentials();

  let dayRecords: Array<{ ymd: string; uniques: number; fields: Record<string, number> }> = [];
  let uniques1d = 0;
  let uniques7d = 0;
  let uniques30d = 0;

  if (creds) {
    const hgetCommands = dates30.map((ymd) => ["HGETALL", `kyber:analytics:day:${ymd}`]);
    const pfSingleCommands = dates30.map((ymd) => ["PFCOUNT", `kyber:analytics:hll:${ymd}`]);
    const last7HllKeys = dates30.slice(-7).map((ymd) => `kyber:analytics:hll:${ymd}`);
    const all30HllKeys = dates30.map((ymd) => `kyber:analytics:hll:${ymd}`);

    const pipelineCommands: Array<string[]> = [
      ...hgetCommands,
      ...pfSingleCommands,
      ["PFCOUNT", ...last7HllKeys],
      ["PFCOUNT", ...all30HllKeys],
    ];

    const results = await kvPipeline(creds, pipelineCommands);

    dayRecords = dates30.map((ymd, idx) => {
      const fields = parseHgetallResult(results[idx]?.result);
      const uniques = Number(results[30 + idx]?.result) || 0;
      return { ymd, uniques, fields };
    });

    uniques1d = dayRecords[29]?.uniques || 0;
    uniques7d = Number(results[60]?.result) || 0;
    uniques30d = Number(results[61]?.result) || 0;
  } else {
    const local = await loadLocalFallback();
    dayRecords = dates30.map((ymd) => {
      const bucket = local.days[ymd];
      return {
        ymd,
        uniques: bucket ? bucket.visitors.length : 0,
        fields: bucket ? bucket.fields : {},
      };
    });

    const set1d = new Set(local.days[todayYmd]?.visitors || []);
    const set7d = new Set<string>();
    for (const ymd of dates30.slice(-7)) {
      for (const v of local.days[ymd]?.visitors || []) set7d.add(v);
    }
    const set30d = new Set<string>();
    for (const ymd of dates30) {
      for (const v of local.days[ymd]?.visitors || []) set30d.add(v);
    }

    uniques1d = set1d.size;
    uniques7d = set7d.size;
    uniques30d = set30d.size;
  }

  return {
    timezone: "Asia/Bangkok (UTC+7)",
    todayYmd,
    generatedAt: new Date().toISOString(),
    storage: getStorageStatus(),
    periods: {
      "1d": buildPeriodSummary("1d", dayRecords.slice(-1), uniques1d),
      "7d": buildPeriodSummary("7d", dayRecords.slice(-7), uniques7d),
      "30d": buildPeriodSummary("30d", dayRecords, uniques30d),
    },
  };
}
