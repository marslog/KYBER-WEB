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
      {/* ── H3C-Style Tabbed Product Portfolio Matrix ── */}
      <section
        id="portfolio"
        className="scroll-mt-24 section-shell bg-white border-b border-[var(--border)] py-16 lg:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-8">
            <div>
              <h2 className="section-title">Products &amp; Technology Portfolio</h2>
              <p className="section-subtitle mt-2.5 max-w-2xl">
                Modular, enterprise-grade software and turnkey appliances engineered for high-availability data centers and unified observability.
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

          {/* Horizontal Category Tabs (H3C-style) */}
          <div
            className="flex items-center gap-1 overflow-x-auto border-b border-[var(--border)] mb-8"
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
                  className={`relative px-4 py-3 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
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

          {/* Product Matrix Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {visibleProducts.map((item) => {
              const Icon = CATEGORY_ICONS[item.category] ?? Server;
              return (
                <motion.div
                  key={item.href}
                  initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <Link
                    href={item.href}
                    className="group relative flex flex-col justify-between h-full bg-white border border-[var(--border)] rounded p-5 hover:border-[var(--brand)] hover:shadow-[0_10px_28px_rgba(17,19,21,0.06)] transition-all duration-200"
                  >
                    <span
                      className="absolute inset-x-0 top-0 h-[2px] bg-[var(--brand)] opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <span className="flex h-8 w-8 items-center justify-center rounded bg-[var(--bg-subtle)] text-[var(--text)] border border-[var(--border)] group-hover:bg-[var(--brand)] group-hover:text-white group-hover:border-[var(--brand)] transition-colors">
                          <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        </span>
                        {item.code && (
                          <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--border)]">
                            {item.code}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                        {item.category}
                      </p>
                      <h3 className="text-base font-bold text-[var(--text)] group-hover:text-[var(--brand)] transition-colors">
                        {item.name}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-semibold text-[var(--brand)]">
                      <span>Learn More</span>
                      <ArrowRight className="kyber-arrow w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                  </Link>
                </motion.div>
              );
            })}

            {activeCategory === "all" && (
              <Link
                href="/resources/architecture"
                className="group relative sm:col-span-2 flex flex-col justify-between bg-[var(--bg-subtle)] border border-[var(--border)] rounded p-5 hover:border-[var(--brand)] hover:bg-white hover:shadow-[0_10px_28px_rgba(11,15,23,0.06)] transition-all duration-200"
              >
                <span
                  className="absolute inset-x-0 top-0 h-[2px] bg-[var(--brand)] opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-hidden="true"
                />
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--brand)]">
                      Reference Architecture
                    </span>
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-white text-[var(--text-muted)] border border-[var(--border)]">
                      ARCH-DOCS
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[var(--text)] group-hover:text-[var(--brand)] transition-colors">
                    Architecture Center &amp; Validated Designs
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed max-w-lg">
                    Explore validated cluster topologies, SCVM storage blueprints, and multi-site disaster recovery designs for enterprise deployments.
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-semibold text-[var(--brand)]">
                  <span>View Architecture Center</span>
                  <ArrowRight className="kyber-arrow w-3.5 h-3.5" aria-hidden="true" />
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ── H3C-Style Enterprise & Scenario Solutions Matrix ── */}
      <section
        id="solutions-matrix"
        className="scroll-mt-24 section-shell bg-[var(--bg-subtle)] border-b border-[var(--border)] py-16 lg:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
            <div>
              <h2 className="section-title">Enterprise &amp; Industry Solutions</h2>
              <p className="section-subtitle mt-2.5 max-w-2xl">
                Scenario-driven architectures designed to modernize legacy virtualization, harden ransomware resilience, and automate regulatory compliance.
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
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
          >
            {NAV_STRUCTURE.solutions.map((sol, idx) => {
              const Icon = SOLUTION_ICONS[idx % SOLUTION_ICONS.length];
              return (
                <motion.div
                  key={sol.href}
                  variants={reducedMotion ? staggerItemReduced : staggerItem}
                >
                  <Link
                    href={sol.href}
                    className="group relative flex flex-col justify-between h-full bg-white border border-[var(--border)] rounded p-6 hover:border-[var(--brand)] hover:shadow-[0_12px_30px_rgba(11,15,23,0.08)] hover:-translate-y-0.5 transition-all duration-200"
                  >
                    <span
                      className="absolute inset-x-0 top-0 h-[2px] bg-[var(--brand)] opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className="flex h-10 w-10 items-center justify-center rounded bg-[var(--brand-soft)] text-[var(--brand)] group-hover:bg-[var(--brand)] group-hover:text-white transition-colors">
                          <Icon className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                        </span>
                        <span className="font-mono text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[var(--text)] group-hover:text-[var(--brand)] transition-colors">
                        {sol.title}
                      </h3>
                      <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
                        {sol.desc}
                      </p>
                    </div>

                    <div className="mt-6 pt-3.5 border-t border-[var(--border)] flex items-center justify-between text-xs font-semibold text-[var(--brand)]">
                      <span>Explore Solution</span>
                      <ArrowRight className="kyber-arrow w-4 h-4" aria-hidden="true" />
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
