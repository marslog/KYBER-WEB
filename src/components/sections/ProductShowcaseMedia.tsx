"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Layers, Monitor, Play, X } from "lucide-react";
import {
  PLATFORM_SHOWCASE_VIEWS,
  SHOWCASE_AUTOPLAY_MS,
  type PresentationProduct,
  type ShowcaseViewId,
} from "@/data/presentationContent";
import PlatformArchitectureDiagram from "@/components/sections/PlatformArchitectureDiagram";
import ShowcaseVideo from "@/components/media/ShowcaseVideo";

const VIEW_ICONS = {
  architecture: Layers,
  ui: Monitor,
  video: Play,
} as const;

function availableViews(product: PresentationProduct): ShowcaseViewId[] {
  const views: ShowcaseViewId[] = ["architecture"];
  if (product.showcaseUiSlides?.length) views.push("ui");
  if (product.video) views.push("video");
  return views;
}

function nextView(views: ShowcaseViewId[], current: ShowcaseViewId): ShowcaseViewId {
  const index = views.indexOf(current);
  if (index === -1) return views[0] ?? "architecture";
  return views[(index + 1) % views.length] ?? "architecture";
}

function autoplayDuration(view: ShowcaseViewId): number {
  if (view === "architecture") return SHOWCASE_AUTOPLAY_MS.architecture;
  if (view === "ui") return SHOWCASE_AUTOPLAY_MS.uiSlide;
  return SHOWCASE_AUTOPLAY_MS.video;
}

export default function ProductShowcaseMedia({ product }: { product: PresentationProduct }) {
  const reducedMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const views = useMemo(() => availableViews(product), [product]);
  const viewOptions = useMemo(
    () => PLATFORM_SHOWCASE_VIEWS.filter((view) => views.includes(view.id)),
    [views],
  );

  const [activeView, setActiveView] = useState<ShowcaseViewId>("architecture");
  const [uiIndex, setUiIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [inView, setInView] = useState(false);
  const [autoplayPaused, setAutoplayPaused] = useState(false);
  const [autoplayEpoch, setAutoplayEpoch] = useState(0);

  const uiSlides = product.showcaseUiSlides ?? [];
  const activeUiSlide = uiSlides[uiIndex] ?? uiSlides[0];
  const [videoWidth, videoHeight] = (product.videoAspect ?? "1920/956")
    .split("/")
    .map((value) => Number.parseInt(value.trim(), 10));

  const autoplayEnabled =
    !reducedMotion && viewOptions.length > 1 && inView && !autoplayPaused && !lightboxOpen;

  const pauseAutoplay = useCallback((resumeAfterMs = SHOWCASE_AUTOPLAY_MS.resumeAfterInteraction) => {
    setAutoplayPaused(true);
    setAutoplayEpoch((value) => value + 1);

    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      setAutoplayPaused(false);
      setAutoplayEpoch((value) => value + 1);
    }, resumeAfterMs);
  }, []);

  function selectView(view: ShowcaseViewId, fromUser = true) {
    setActiveView(view);
    if (view === "ui") setUiIndex(0);
    if (fromUser) pauseAutoplay();
    else setAutoplayEpoch((value) => value + 1);
  }

  function selectUiSlide(index: number) {
    setUiIndex(index);
    pauseAutoplay();
  }

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.35 },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!autoplayEnabled) return;

    const duration = autoplayDuration(activeView);
    const timer = window.setTimeout(() => {
      if (activeView === "ui" && uiIndex < uiSlides.length - 1) {
        setUiIndex((value) => value + 1);
        setAutoplayEpoch((value) => value + 1);
        return;
      }

      const upcoming = nextView(views, activeView);
      setActiveView(upcoming);
      if (upcoming === "ui") setUiIndex(0);
      setAutoplayEpoch((value) => value + 1);
    }, duration);

    return () => window.clearTimeout(timer);
  }, [activeView, autoplayEnabled, autoplayEpoch, uiIndex, uiSlides.length, views]);

  const activeDurationMs = autoplayDuration(activeView);

  return (
    <div
      ref={rootRef}
      className={`product-showcase-media${
        activeView === "video" ? " product-showcase-media--video" : ""
      }${autoplayEnabled ? " product-showcase-media--autoplay" : ""}`}
      onMouseEnter={() => setAutoplayPaused(true)}
      onMouseLeave={() => {
        setAutoplayPaused(false);
        setAutoplayEpoch((value) => value + 1);
      }}
      onFocusCapture={() => pauseAutoplay()}
    >
      <div
        className={`product-showcase-media__stage${
          activeView === "video" ? " product-showcase-media__stage--video" : ""
        }`}
      >
        <div
          id={`${product.id}-showcase-panel`}
          role="tabpanel"
          aria-labelledby={`${product.id}-showcase-tab-${activeView}`}
          className={`product-showcase-media__panel product-showcase-media__panel--${activeView}`}
        >
          <AnimatePresence mode="wait" initial={false}>
            {activeView === "architecture" && (
              <motion.div
                key="architecture"
                className="product-showcase-media__architecture"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <PlatformArchitectureDiagram product={product} />
              </motion.div>
            )}

            {activeView === "ui" && activeUiSlide && (
              <motion.div
                key={`ui-${activeUiSlide.id}`}
                className="product-showcase-media__ui"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <div
                  onClick={() => {
                    pauseAutoplay();
                    setLightboxOpen(true);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      pauseAutoplay();
                      setLightboxOpen(true);
                    }
                  }}
                  title={`Click to enlarge ${activeUiSlide.title}`}
                  className="product-showcase-media__frame product-showcase-media__frame--ui relative group cursor-zoom-in"
                >
                  <Image
                    src={activeUiSlide.image}
                    alt={activeUiSlide.imageAlt}
                    width={activeUiSlide.width}
                    height={activeUiSlide.height}
                    unoptimized
                    sizes="(max-width: 1024px) 100vw, 36rem"
                    className="product-showcase-media__image"
                    priority={uiIndex === 0}
                  />
                  <span className="pointer-events-none absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-[#0a0a0a]/80 text-white text-[10px] font-mono font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                    Click to expand
                  </span>
                </div>
              </motion.div>
            )}

            {activeView === "video" && product.video && (
              <motion.div
                key="video"
                className="product-showcase-media__video"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <div className="product-showcase-media__frame product-showcase-media__frame--video">
                  <ShowcaseVideo
                    src={product.video}
                    poster={product.videoPoster}
                    variant="responsive"
                    width={videoWidth}
                    height={videoHeight}
                    objectPosition="center top"
                    className="product-showcase-media__video-el"
                    priority
                    ariaLabel={`${product.name} product demo`}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {viewOptions.length > 1 && (
          <div className="product-showcase-media__dock">
            <div
              className="product-showcase-media__tabs"
              role="tablist"
              aria-label={`${product.name} showcase views`}
            >
              {viewOptions.map((view) => {
                const Icon = VIEW_ICONS[view.id];
                const selected = activeView === view.id;
                const showProgress = selected && autoplayEnabled;

                return (
                  <button
                    key={view.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`${product.id}-showcase-panel`}
                    id={`${product.id}-showcase-tab-${view.id}`}
                    onClick={() => selectView(view.id)}
                    className={`product-showcase-media__tab ${selected ? "is-active" : ""}${
                      showProgress ? " is-autoplaying" : ""
                    }`}
                    style={
                      showProgress
                        ? ({
                            ["--showcase-autoplay-duration" as string]: `${activeDurationMs}ms`,
                          } as CSSProperties)
                        : undefined
                    }
                  >
                    <Icon className="product-showcase-media__tab-icon" strokeWidth={1.75} aria-hidden />
                    {view.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {activeView === "ui" && uiSlides.length > 1 && (
        <div className="product-showcase-media__ui-nav" aria-label="UI examples">
          {uiSlides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => selectUiSlide(index)}
              aria-pressed={uiIndex === index}
              className={`product-showcase-media__ui-thumb ${uiIndex === index ? "is-active" : ""}${
                uiIndex === index && autoplayEnabled ? " is-autoplaying" : ""
              }`}
              style={
                uiIndex === index && autoplayEnabled
                  ? ({
                      ["--showcase-autoplay-duration" as string]: `${activeDurationMs}ms`,
                    } as CSSProperties)
                  : undefined
              }
              title={slide.title}
            >
              <span className="product-showcase-media__ui-thumb-image">
                <Image
                  src={slide.image}
                  alt=""
                  width={slide.width}
                  height={slide.height}
                  unoptimized
                  className="product-showcase-media__thumb-image"
                  sizes="96px"
                />
              </span>
              <span className="product-showcase-media__ui-thumb-label">{slide.title}</span>
            </button>
          ))}
        </div>
      )}

      {activeUiSlide && activeView === "ui" && (
        <p className="product-showcase-media__caption">{activeUiSlide.title}</p>
      )}

      {lightboxOpen && activeUiSlide && (
        <div
          className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-6"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="w-full max-w-6xl flex items-center justify-between gap-4 mb-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#ff9f43]">
                {product.name} Interface · {uiIndex + 1} / {uiSlides.length}
              </p>
              <h3 className="text-base sm:text-lg font-semibold">{activeUiSlide.title}</h3>
            </div>
            <div className="flex items-center gap-2">
              {uiSlides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setUiIndex((i) => (i - 1 + uiSlides.length) % uiSlides.length)}
                    className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                    aria-label="Previous screenshot"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setUiIndex((i) => (i + 1) % uiSlides.length)}
                    className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                    aria-label="Next screenshot"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="p-2 rounded-full bg-white/15 hover:bg-[#ff5c00] text-white transition cursor-pointer"
                aria-label="Close expanded screenshot"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            className="relative max-w-6xl w-full max-h-[82vh] rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-white flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeUiSlide.image}
              alt={activeUiSlide.imageAlt}
              className="max-h-[82vh] w-auto max-w-full object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
