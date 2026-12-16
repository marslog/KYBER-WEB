"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const VID_STORAGE_KEY = "kyber_anon_vid";
const SESSION_ACTIVE_KEY = "kyber_session_entered";

const SKIP_PREFIXES = [
  "/visitor-analytics",
  "/server-plan",
  "/account-management",
  "/hardware-tracking",
  "/iso-downloads",
  "/register",
];

function getOrCreateAnonVid(): string {
  try {
    const existing = window.localStorage.getItem(VID_STORAGE_KEY);
    if (existing && existing.length >= 12) return existing;

    const next =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(VID_STORAGE_KEY, next);
    return next;
  } catch {
    return "";
  }
}

function consumeIsEntry(): boolean {
  try {
    const entered = window.sessionStorage.getItem(SESSION_ACTIVE_KEY);
    if (!entered) {
      window.sessionStorage.setItem(SESSION_ACTIVE_KEY, "1");
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

export default function VisitorTracker() {
  const pathname = usePathname();
  const lastTrackedRef = useRef<{ path: string; ts: number } | null>(null);

  useEffect(() => {
    if (!pathname) return;
    for (const prefix of SKIP_PREFIXES) {
      if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
        return;
      }
    }

    const now = Date.now();
    if (
      lastTrackedRef.current &&
      lastTrackedRef.current.path === pathname &&
      now - lastTrackedRef.current.ts < 2500
    ) {
      return;
    }
    lastTrackedRef.current = { path: pathname, ts: now };

    const vid = getOrCreateAnonVid();
    const isEntry = consumeIsEntry();

    void fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: pathname,
        referrer: typeof document !== "undefined" ? document.referrer || "" : "",
        vid,
        isEntry,
      }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);

  return null;
}
