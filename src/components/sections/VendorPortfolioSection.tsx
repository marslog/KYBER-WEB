"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { NAV_STRUCTURE } from "@/data/platformData";
import { staggerContainer, staggerItem, staggerItemReduced } from "@/lib/motion";

const CATEGORY_TABS = [
  { id: "all", label: "All Portfolio" },
  ...NAV_STRUCTURE.products.map((cat) => ({
    id: cat.category,
    label: cat.category,
  })),
];

const CATEGORY_BADGE_STYLES: Record<string, string> = {
  Infrastructure: "bg-[#fde5cc]/75 border-[#f6851b]/25 text-[#a85400]",
  "Data Protection": "bg-[#e6f3fc]/85 border-[#037dd6]/25 text-[#0260a4]",
  Security: "bg-[#f3e8ff]/85 border-[#7c3aed]/25 text-[#6d28d9]",
  Observability: "bg-[#fef3c7]/85 border-[#d97706]/25 text-[#b45309]",
};

const SOLUTION_STYLES = [
  {
    cardBg: "bg-white border-[var(--border)] text-[#0a0a0a] hover:border-[#0a0a0a]",
    tagText: "text-[#ff5c00]",
    mutedText: "text-[#525252]",
    divider: "border-[var(--border)]",
  },
  {
    cardBg: "bg-white border-[var(--border)] text-[#0a0a0a] hover:border-[#0a0a0a]",
    tagText: "text-[#ff5c00]",
    mutedText: "text-[#525252]",
    divider: "border-[var(--border)]",
  },
  {
    cardBg: "bg-[#0a0a0a] border-[#262626] text-white hover:border-[#ff5c00]",
    tagText: "text-[#ff9f43]",
    mutedText: "text-white/75",
    divider: "border-white/15",
  },
  {
    cardBg: "bg-white border-[var(--border)] text-[#0a0a0a] hover:border-[#0a0a0a]",
    tagText: "text-[#ff5c00]",
    mutedText: "text-[#525252]",
    divider: "border-[var(--border)]",
  },
  {
    cardBg: "bg-[#faf8f5] border-[#e7e2da] text-[#0a0a0a] hover:border-[#0a0a0a]",
    tagText: "text-[#ff5c00]",
    mutedText: "text-[#525252]",
    divider: "border-[#e7e2da]",
  },
  {
    cardBg: "bg-white border-[var(--border)] text-[#0a0a0a] hover:border-[#0a0a0a]",
    tagText: "text-[#ff5c00]",
    mutedText: "text-[#525252]",
    divider: "border-[var(--border)]",
  },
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
      {/* ── Compact Product Portfolio Matrix (Typography-first, zero AI icon boxes) ── */}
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
              const badgeClass =
                CATEGORY_BADGE_STYLES[item.category] ?? CATEGORY_BADGE_STYLES.Infrastructure;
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
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <h3 className="text-sm font-bold text-[var(--text)] group-hover:text-[#ff5c00] transition-colors truncate">
                        {item.name}
                      </h3>
                      {item.code && (
                        <span
                          className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${badgeClass}`}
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

      {/* ── Compact Enterprise & Scenario Solutions Matrix (Typography-first color blocks) ── */}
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
                      <span className={`block font-mono text-[10px] font-semibold tracking-wider tabular-nums mb-2 ${solStyle.tagText}`}>
                        SOLUTION {String(idx + 1).padStart(2, "0")}
                      </span>
                      <h3 className="text-base sm:text-lg font-semibold tracking-tight">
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
