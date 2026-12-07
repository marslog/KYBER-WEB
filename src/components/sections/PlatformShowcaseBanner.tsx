"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Server,
  Activity,
  ShieldCheck,
  RefreshCw,
  Cpu,
} from "lucide-react";

const AUTOPLAY_INTERVAL_MS = 6500;

interface HeroSlide {
  id: string;
  tabNumber: string;
  tabLabel: string;
  category: string;
  headlineStart: string;
  headlineHighlight: string;
  headlineEnd: string;
  description: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  image: string;
  imageAlt: string;
  specBadge: string;
  accentVar: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "kyber-hci",
    tabNumber: "01",
    tabLabel: "KYBER HCI",
    category: "Enterprise Hyper-Converged Infrastructure",
    headlineStart: "The Future of ",
    headlineHighlight: "Hyper-Converged",
    headlineEnd: " Infrastructure.",
    description:
      "Unified compute, distributed storage, and software-defined networking on standard x86 servers — built for mission-critical enterprise workloads.",
    primaryCta: { label: "Explore KYBER HCI", href: "/products/hci" },
    secondaryCta: { label: "Architecture Center", href: "/resources/architecture" },
    image: "/assets/screenshots/kyber-hci-dashboard.png",
    imageAlt: "KYBER HCI unified management console",
    specBadge: "KSV + KSAN + SDN",
    accentVar: "var(--brand-light)",
  },
  {
    id: "marsloq",
    tabNumber: "02",
    tabLabel: "MARSLOQ",
    category: "AI-Powered Log Management & SIEM",
    headlineStart: "Unified ",
    headlineHighlight: "Observability",
    headlineEnd: " & Log Compliance.",
    description:
      "High-velocity syslog ingestion, automated grok parsing, and local AI operations — engineered for 24/7 SecOps and Computer Act compliance.",
    primaryCta: { label: "Explore MARSLOQ", href: "/products/marsloq" },
    secondaryCta: { label: "Log Compliance Guide", href: "/resources/computer-act-log-compliance" },
    image: "/assets/screenshots/marsloq-hero-showcase.jpg",
    imageAlt: "MARSLOQ observability and SIEM dashboard",
    specBadge: "SIEM + AIOps + 90D–2Y Retention",
    accentVar: "var(--marsloq-accent)",
  },
  {
    id: "krg-security",
    tabNumber: "03",
    tabLabel: "KRG Security",
    category: "Zero-Trust Ransomware Resilience",
    headlineStart: "Proactive ",
    headlineHighlight: "Ransomware",
    headlineEnd: " Defense & Recovery.",
    description:
      "Behavioral threat detection, automated workload isolation, and immutable snapshot recovery built directly into the KYBER hypervisor layer.",
    primaryCta: { label: "Explore KRG Guard", href: "/products/krg" },
    secondaryCta: { label: "Ransomware Resilience", href: "/solutions/ransomware-resilience" },
    image: "/assets/screenshots/kyber-vm-migration-wizard.png",
    imageAlt: "KYBER Ransomware Guard and workload protection",
    specBadge: "Zero-Trust + Immutable Snapshots",
    accentVar: "var(--brand-light)",
  },
  {
    id: "appliances",
    tabNumber: "04",
    tabLabel: "Appliances",
    category: "Turnkey Enterprise Hardware",
    headlineStart: "Certified ",
    headlineHighlight: "Rack & Edge",
    headlineEnd: " Hardware Nodes.",
    description:
      "Pre-validated 1U and 2U enterprise appliances for rapid cluster deployment, or deploy KYBER software-defined on your existing x86 fleet.",
    primaryCta: { label: "View Hardware", href: "/#why-kyber" },
    secondaryCta: { label: "Contact Architects", href: "/contact#contact-form" },
    image: "/assets/screenshots/kyber-hci-cluster-3d.png",
    imageAlt: "KYBER and MARSLOQ enterprise hardware appliances",
    specBadge: "1U / 2U Turnkey + Bring-Your-Own-x86",
    accentVar: "var(--marsloq-accent)",
  },
];

const QUICK_PORTFOLIO = [
  {
    label: "Hyper-Converged (HCI)",
    sub: "KSV + KSAN Cluster",
    href: "/products/hci",
    icon: Server,
    iconStyle: "bg-[#fde5cc] text-[#c25e00] group-hover:bg-[#f6851b] group-hover:text-white",
  },
  {
    label: "Log & SIEM (MARSLOQ)",
    sub: "Centralized Observability",
    href: "/products/marsloq",
    icon: Activity,
    iconStyle: "bg-[#e6f3fc] text-[#0260a4] group-hover:bg-[#037dd6] group-hover:text-white",
  },
  {
    label: "Ransomware Guard",
    sub: "Behavioral Protection",
    href: "/products/krg",
    icon: ShieldCheck,
    iconStyle: "bg-[#f3e8ff] text-[#6d28d9] group-hover:bg-[#7c3aed] group-hover:text-white",
  },
  {
    label: "VMware Migration",
    sub: "Direct OVA / VMDK Import",
    href: "/solutions/vmware-migration",
    icon: RefreshCw,
    iconStyle: "bg-[#d1fae5] text-[#047857] group-hover:bg-[#059669] group-hover:text-white",
  },
  {
    label: "Hardware Appliances",
    sub: "Turnkey 1U / 2U Nodes",
    href: "/#why-kyber",
    icon: Cpu,
    iconStyle: "bg-[#fef3c7] text-[#b45309] group-hover:bg-[#d97706] group-hover:text-white",
  },
];

export default function PlatformShowcaseBanner() {
  const reducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const nextSlide = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const timer = setInterval(nextSlide, AUTOPLAY_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [paused, reducedMotion, nextSlide]);

  const current = HERO_SLIDES[activeIndex];

  return (
    <>
      <section
        id="platform-showcase"
        className="relative overflow-hidden bg-[#f5f5f5] text-[#0a0a0a] border-b border-[var(--border)] pt-24 lg:pt-36"
        aria-label="KYBER platform showcase"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {/* Subtle MetaMask-style faceted violet-to-orange polygon accent on right */}
        <div
          className="pointer-events-none absolute top-0 right-0 w-[62%] h-[88%] hidden lg:block"
          aria-hidden="true"
          style={{
            background: "linear-gradient(135deg, #c084fc 0%, #a855f7 42%, #ff5c00 100%)",
            clipPath: "polygon(12% 0%, 100% 0%, 100% 82%, 44% 100%, 0% 38%)",
            opacity: 0.92,
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center min-h-[400px] lg:min-h-[460px]">
            {/* Left column: MetaMask-style condensed bold display headline */}
            <div className="lg:col-span-6 relative z-10">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="mb-4">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[var(--border)] font-mono text-[10px] sm:text-xs font-semibold uppercase tracking-[0.1em] text-[#0a0a0a] shadow-xs">
                      {current.category}
                    </span>
                  </div>

                  <h1 className="text-[2.6rem] sm:text-[3.5rem] lg:text-[4.4rem] font-bold tracking-[-0.02em] leading-[0.95] text-[#0a0a0a] text-balance">
                    {current.headlineStart}
                    {current.headlineHighlight}
                    {current.headlineEnd}
                  </h1>

                  <p className="mt-5 text-base sm:text-lg font-medium text-[#525252] leading-relaxed max-w-xl text-pretty">
                    {current.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-3.5 mt-7">
                    <Link href={current.primaryCta.href} className="kyber-btn-primary gap-2">
                      {current.primaryCta.label}
                      <ArrowRight className="kyber-arrow w-4 h-4" aria-hidden="true" />
                    </Link>
                    <Link href={current.secondaryCta.href} className="kyber-btn-secondary bg-white">
                      {current.secondaryCta.label}
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Right column: Crisp product console framed over MetaMask polygon */}
            <div className="lg:col-span-6 relative">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.985, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.985, y: -6 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="relative rounded-2xl border border-black/15 bg-[#0a0a0a] shadow-[0_28px_64px_rgba(10,10,10,0.28)] overflow-hidden"
                >
                  {/* Top architectural spec bar */}
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 bg-[#0a0a0a]">
                    <span className="font-mono text-[11px] font-medium tracking-wider uppercase text-white/90">
                      {current.tabLabel}
                    </span>
                    <span className="font-mono text-[11px] text-[#e9c1ff]">
                      {current.specBadge}
                    </span>
                  </div>

                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#141414]">
                    <Image
                      src={current.image}
                      alt={current.imageAlt}
                      fill
                      unoptimized
                      priority
                      className="showcase-media-sharpen object-cover object-center"
                      sizes="(max-width: 1024px) 100vw, 580px"
                    />
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Slide Navigation Tabs */}
          <div className="mt-10 pt-5 border-t border-black/10 flex items-center justify-between gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 flex-1" role="tablist" aria-label="Hero slides">
              {HERO_SLIDES.map((slide, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveIndex(idx)}
                    className={`group relative text-left py-2.5 px-3.5 rounded-xl transition-colors cursor-pointer ${
                      isActive ? "bg-white shadow-xs" : "hover:bg-white/60"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono text-[11px] font-semibold ${
                          isActive ? "text-[#ff5c00]" : "text-[#737373] group-hover:text-[#0a0a0a]"
                        }`}
                      >
                        {slide.tabNumber}
                      </span>
                      <span
                        className={`text-xs sm:text-sm font-semibold truncate ${
                          isActive ? "text-[#0a0a0a]" : "text-[#525252] group-hover:text-[#0a0a0a]"
                        }`}
                      >
                        {slide.tabLabel}
                      </span>
                    </div>
                    <div className="relative mt-2 h-[2px] w-full bg-black/10 overflow-hidden rounded-full">
                      {isActive && !paused && !reducedMotion ? (
                        <motion.span
                          key={`progress-${slide.id}-${activeIndex}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: AUTOPLAY_INTERVAL_MS / 1000, ease: "linear" }}
                          className="block h-full w-full origin-left bg-[#0a0a0a]"
                        />
                      ) : (
                        <span
                          className={`block h-full w-full transition-colors duration-300 ${
                            isActive ? "bg-[#0a0a0a]" : "bg-transparent group-hover:bg-black/20"
                          }`}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="hidden md:flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous slide"
                className="p-2 rounded-full border border-black/15 bg-white text-[#0a0a0a] hover:bg-[#0a0a0a] hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next slide"
                className="p-2 rounded-full border border-black/15 bg-white text-[#0a0a0a] hover:bg-[#0a0a0a] hover:text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* H3C-Style Quick Access Portfolio Strip */}
      <div className="bg-white border-b border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]">
            {QUICK_PORTFOLIO.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center gap-3.5 py-4 px-3 lg:px-5 hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${item.iconStyle}`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[var(--text)] group-hover:text-[var(--brand)] transition-colors truncate">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {item.sub}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
