"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Server,
  HardDrive,
  ShieldCheck,
  Activity,
  RefreshCw,
  Layers,
  Lock,
  Cpu,
} from "lucide-react";
import { NAV_STRUCTURE } from "@/data/platformData";
import { staggerContainer, staggerItem, staggerItemReduced } from "@/lib/motion";

const CATEGORY_TABS = [
  { id: "all", label: "All Portfolio" },
  ...NAV_STRUCTURE.products.map((cat) => ({
    id: cat.category,
    label: cat.category,
  })),
];

const CATEGORY_ICONS: Record<string, typeof Server> = {
  Infrastructure: Server,
  "Data Protection": HardDrive,
  Security: ShieldCheck,
  Observability: Activity,
};

const CATEGORY_STYLES: Record<
  string,
  { iconBg: string; iconText: string; badgeBg: string; badgeText: string }
> = {
  Infrastructure: {
    iconBg: "bg-[#fde5cc] group-hover:bg-[#f6851b]",
    iconText: "text-[#c25e00] group-hover:text-white",
    badgeBg: "bg-[#fde5cc]/70 border-[#f6851b]/25",
    badgeText: "text-[#a85400]",
  },
  "Data Protection": {
    iconBg: "bg-[#e6f3fc] group-hover:bg-[#037dd6]",
    iconText: "text-[#0260a4] group-hover:text-white",
    badgeBg: "bg-[#e6f3fc]/80 border-[#037dd6]/25",
    badgeText: "text-[#0260a4]",
  },
  Security: {
    iconBg: "bg-[#f3e8ff] group-hover:bg-[#7c3aed]",
    iconText: "text-[#6d28d9] group-hover:text-white",
    badgeBg: "bg-[#f3e8ff]/80 border-[#7c3aed]/25",
    badgeText: "text-[#6d28d9]",
  },
  Observability: {
    iconBg: "bg-[#fef3c7] group-hover:bg-[#d97706]",
    iconText: "text-[#b45309] group-hover:text-white",
    badgeBg: "bg-[#fef3c7]/80 border-[#d97706]/25",
    badgeText: "text-[#b45309]",
  },
};

const SOLUTION_STYLES = [
  {
    cardBg: "bg-[#d2ff72] border-[#bceb59] text-[#0a0a0a]",
    iconBg: "bg-[#0a0a0a]/10 text-[#0a0a0a]",
    mutedText: "text-[#0a0a0a]/75",
    divider: "border-black/10",
  },
  {
    cardBg: "bg-[#80b3ff] border-[#66a2ff] text-[#0a0a0a]",
    iconBg: "bg-[#0a0a0a]/10 text-[#0a0a0a]",
    mutedText: "text-[#0a0a0a]/80",
    divider: "border-black/10",
  },
  {
    cardBg: "bg-[#ffc4a3] border-[#f9ae84] text-[#0a0a0a]",
    iconBg: "bg-[#0a0a0a]/10 text-[#0a0a0a]",
    mutedText: "text-[#0a0a0a]/80",
    divider: "border-black/10",
  },
  {
    cardBg: "bg-[#e9c1ff] border-[#d8a3f7] text-[#0a0a0a]",
    iconBg: "bg-[#0a0a0a]/10 text-[#0a0a0a]",
    mutedText: "text-[#0a0a0a]/80",
    divider: "border-black/10",
  },
  {
    cardBg: "bg-white border-[var(--border)] text-[#0a0a0a]",
    iconBg: "bg-[#f5f5f5] text-[#0a0a0a]",
    mutedText: "text-[#525252]",
    divider: "border-[var(--border)]",
  },
  {
    cardBg: "bg-[#0a0a0a] border-[#262626] text-white",
    iconBg: "bg-white/10 text-white",
    mutedText: "text-white/75",
    divider: "border-white/15",
  },
];

const SOLUTION_ICONS = [
  Layers,
  RefreshCw,
  Server,
  Lock,
  Activity,
  Cpu,
];

export default function VendorPortfolioSection() {
  const reducedMotion = useReducedMotion();
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const visibleProducts = NAV_STRUCTURE.products
    .filter((cat) => activeCategory === "all" || cat.category === activeCategory)
    .flatMap((cat) =>
      cat.items.map((item) => ({
        ...item,
        category: cat.category,
      }))
    );

  return (
    <>
      {/* ── Compact Product Portfolio Matrix ── */}
      <section
        id="portfolio"
        className="scroll-mt-24 section-shell bg-white border-b border-[var(--border)] py-12 lg:py-14"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Products &amp; Technology Portfolio</h2>
              <p className="text-sm text-[var(--text-secondary)] mt-1.5 max-w-2xl">
                Modular enterprise software and turnkey appliances for high-availability data centers and unified observability.
              </p>
            </div>
            <Link
              href="/resources/datasheets"
              className="kyber-link shrink-0"
            >
              Product Datasheets
              <ArrowRight className="kyber-arrow w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Horizontal Category Tabs */}
          <div
            className="flex items-center gap-1 overflow-x-auto border-b border-[var(--border)] mb-6"
            role="tablist"
            aria-label="Product categories"
          >
            {CATEGORY_TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`relative px-3.5 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? "text-[var(--brand)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <motion.span
                      layoutId="portfolio-active-tab"
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--brand)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Compact Product Matrix Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {visibleProducts.map((item) => {
              const Icon = CATEGORY_ICONS[item.category] ?? Server;
              const style = CATEGORY_STYLES[item.category] ?? CATEGORY_STYLES.Infrastructure;
              return (
                <motion.div
                  key={item.href}
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                >
                  <Link
                    href={item.href}
                    className="group relative flex flex-col justify-between h-full bg-white border border-[var(--border)] rounded-xl p-3.5 hover:border-[var(--brand)] hover:shadow-[0_8px_20px_rgba(10,10,10,0.06)] transition-all duration-200"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${style.iconBg} ${style.iconText}`}
                        >
                          <Icon className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                        </span>
                        <h3 className="text-sm font-bold text-[var(--text)] group-hover:text-[var(--brand)] transition-colors truncate">
                          {item.name}
                        </h3>
                      </div>
                      {item.code && (
                        <span
                          className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${style.badgeBg} ${style.badgeText}`}
                        >
                          {item.code}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-1">
                        {item.desc}
                      </p>
                      <ArrowRight className="kyber-arrow w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--brand)] shrink-0" aria-hidden="true" />
                    </div>
                  </Link>
                </motion.div>
              );
            })}

            {activeCategory === "all" && (
              <Link
                href="/resources/architecture"
                className="group relative sm:col-span-2 flex items-center justify-between gap-4 bg-[#0a0a0a] text-white border border-[#262626] rounded-xl p-3.5 hover:border-[var(--brand)] hover:shadow-[0_10px_24px_rgba(10,10,10,0.16)] transition-all duration-200"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#e9c1ff]">
                      Reference Architecture
                    </span>
                    <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-white/80">
                      ARCH-DOCS
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white truncate">
                    Architecture Center &amp; Validated Designs
                  </h3>
                  <p className="text-xs text-white/70 line-clamp-1 mt-0.5">
                    Validated cluster topologies, SCVM storage blueprints, and multi-site DR designs.
                  </p>
                </div>
                <ArrowRight className="kyber-arrow w-4 h-4 text-[#ff5c00] shrink-0" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ── Compact Enterprise & Scenario Solutions Matrix ── */}
      <section
        id="solutions-matrix"
        className="scroll-mt-24 section-shell bg-[var(--bg-subtle)] border-b border-[var(--border)] py-12 lg:py-14"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Enterprise &amp; Industry Solutions</h2>
              <p className="text-sm text-[var(--text-secondary)] mt-1.5 max-w-2xl">
                Scenario-driven architectures for virtualization modernization, ransomware resilience, and log compliance.
              </p>
            </div>
            <Link
              href="/resources/architecture"
              className="kyber-link shrink-0"
            >
              Reference Architectures
              <ArrowRight className="kyber-arrow w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <motion.div
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
          >
            {NAV_STRUCTURE.solutions.map((sol, idx) => {
              const Icon = SOLUTION_ICONS[idx % SOLUTION_ICONS.length];
              const solStyle = SOLUTION_STYLES[idx % SOLUTION_STYLES.length];
              return (
                <motion.div
                  key={sol.href}
                  variants={reducedMotion ? staggerItemReduced : staggerItem}
                >
                  <Link
                    href={sol.href}
                    className={`group relative flex flex-col justify-between h-full border rounded-2xl p-4 hover:shadow-[0_10px_24px_rgba(10,10,10,0.1)] hover:-translate-y-0.5 transition-all duration-200 ${solStyle.cardBg}`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${solStyle.iconBg}`}
                        >
                          <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        </span>
                        <span className={`font-mono text-[10px] font-medium tabular-nums ${solStyle.mutedText}`}>
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold tracking-tight">
                        {sol.title}
                      </h3>
                      <p className={`text-xs mt-1.5 leading-relaxed line-clamp-2 ${solStyle.mutedText}`}>
                        {sol.desc}
                      </p>
                    </div>

                    <div className={`mt-3.5 pt-2.5 border-t flex items-center justify-between text-xs font-semibold ${solStyle.divider}`}>
                      <span>Explore</span>
                      <ArrowRight className="kyber-arrow w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>
    </>
  );
}
