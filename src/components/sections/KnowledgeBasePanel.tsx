"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  Plus,
  Pencil as Edit3,
  Trash2,
  Calendar,
  Users as User,
  Clock,
  ArrowRight,
  ExternalLink,
  Check,
  X,
  Loader2,
  AlertCircle,
  Shield,
  Eye,
  FileText,
  UploadCloud,
} from "lucide-react";
import {
  KB_PRODUCTS,
  getKbProductMeta,
  inferKbProduct,
  isValidKbProductId,
  type KbPost,
  type KbPostInput,
  type KbProductId,
} from "@/lib/kbProducts";
import KbMarkdownRenderer, {
  combineContentAndImageRefs,
  countPostImages,
  getKbReadTime,
  parseContentAndImageRefs,
  stripImageDefinitions,
} from "@/components/sections/KbMarkdownRenderer";

function BookOpen(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  );
}

function Tag(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z" />
      <path d="M7 7h.01" />
    </svg>
  );
}

function Filter(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  );
}

function ImageFrameIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
    </svg>
  );
}

function LinkChainIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function ArrowLeftIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </svg>
  );
}

async function compressImageFileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error(`"${file.name}" is not an image file.`);
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Unable to decode image "${file.name}".`));
      el.src = bitmapUrl;
    });

    const maxDim = 1280;
    let width = img.naturalWidth || img.width || 800;
    let height = img.naturalHeight || img.height || 600;

    if (width > maxDim || height > maxDim) {
      const scale = Math.min(maxDim / width, maxDim / height);
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser canvas is unavailable for image compression.");
    }

    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL("image/webp", 0.82);
    if (!dataUrl.startsWith("data:image/webp")) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.84);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

interface KnowledgeBasePanelProps {
  isAdmin: boolean;
  currentUser?: string;
}

const CATEGORIES = [
  "All",
  "Installation Guide",
  "Best Practices",
  "Security & Compliance",
  "Troubleshooting",
  "Performance Tuning",
  "General",
] as const;

export default function KnowledgeBasePanel({
  isAdmin,
}: KnowledgeBasePanelProps) {
  const [posts, setPosts] = useState<KbPost[]>([]);
  const [storage, setStorage] = useState<{ persistent: boolean; mode: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recentSavedPost, setRecentSavedPost] = useState<KbPost | null>(null);

  // Level 1 (null = Product Hub) vs Level 2 (selected KbProductId)
  const [selectedProduct, setSelectedProduct] = useState<KbProductId | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  // Editor modal (Admin only)
  const [editingPost, setEditingPost] = useState<KbPost | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Delete modal (Admin only)
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Sync ?product= query parameter from URL on initial mount & browser back/forward
  useEffect(() => {
    if (typeof window === "undefined") return;
    const applyUrlProduct = () => {
      const params = new URLSearchParams(window.location.search);
      const rawProd = params.get("product");
      if (isValidKbProductId(rawProd)) {
        setSelectedProduct(rawProd);
      } else {
        setSelectedProduct(null);
      }
    };
    applyUrlProduct();
    window.addEventListener("popstate", applyUrlProduct);
    return () => window.removeEventListener("popstate", applyUrlProduct);
  }, []);

  const selectProductView = (prod: KbProductId | null) => {
    setSelectedProduct(prod);
    setSelectedCategory("All");
    setSearch("");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (prod) {
        url.searchParams.set("product", prod);
      } else {
        url.searchParams.delete("product");
      }
      window.history.pushState({}, "", url.toString());
    }
  };

  const fetchPosts = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/kb", { credentials: "include", cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Failed to load knowledge base posts (${res.status})`);
      }
      const data = await res.json();
      const normalized: KbPost[] = (data.posts || []).map((p: KbPost) => ({
        ...p,
        product: inferKbProduct(p),
      }));
      setPosts(normalized);
      if (data.storage) setStorage(data.storage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading posts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchPosts();
  }, []);

  // Group counts & latest article per product for Level 1 Hub cards
  const productStats = useMemo(() => {
    const map: Record<
      KbProductId,
      { count: number; categories: Record<string, number>; latest: KbPost | null }
    > = {
      "kyber-hci": { count: 0, categories: {}, latest: null },
      marsloq: { count: 0, categories: {}, latest: null },
      "krg-security": { count: 0, categories: {}, latest: null },
      general: { count: 0, categories: {}, latest: null },
    };

    for (const p of posts) {
      const pid = inferKbProduct(p);
      const entry = map[pid];
      entry.count += 1;
      entry.categories[p.category] = (entry.categories[p.category] || 0) + 1;
      if (!entry.latest) {
        entry.latest = p;
      }
    }
    return map;
  }, [posts]);

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      const pid = inferKbProduct(p);
      const matchProd = selectedProduct === null || pid === selectedProduct;
      if (!matchProd) return false;

      const matchCat =
        selectedCategory === "All" ||
        p.category.toLowerCase() === selectedCategory.toLowerCase();
      if (!matchCat) return false;

      const q = search.trim().toLowerCase();
      if (!q) return true;

      const prodMeta = getKbProductMeta(pid);
      const searchableContent = stripImageDefinitions(p.content).toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        prodMeta.name.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        searchableContent.includes(q)
      );
    });
  }, [posts, selectedProduct, selectedCategory, search]);

  const confirmDelete = async () => {
    if (!deletingId || !isAdmin) return;
    try {
      setActionLoading(true);
      const res = await fetch(`/api/kb?id=${encodeURIComponent(deletingId)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to delete post");
      }
      setPosts((prev) => prev.filter((p) => p.id !== deletingId));
      if (recentSavedPost?.id === deletingId) setRecentSavedPost(null);
      setDeleteConfirmOpen(false);
      setDeletingId(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete");
    } finally {
      setActionLoading(false);
    }
  };

  const activeProductMeta = selectedProduct ? getKbProductMeta(selectedProduct) : null;
  const isSearchingFromHub = selectedProduct === null && search.trim().length > 0;

  const renderPostCards = (list: KbPost[], showProductBadge: boolean) => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {list.map((post) => {
        const isInstallGuide =
          post.category.toLowerCase().includes("install") ||
          post.category.toLowerCase().includes("setup");
        const imgCount = countPostImages(post.content);
        const articleHref = `/resources/kb/${encodeURIComponent(post.id)}`;
        const prodMeta = getKbProductMeta(post.product);

        return (
          <div
            key={post.id}
            className="group relative flex flex-col justify-between p-5 rounded-xl border border-[var(--border)] bg-white hover:border-[#0a0a0a] hover:shadow-md transition-all duration-200"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {showProductBadge && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#0a0a0a] text-white font-mono">
                      {prodMeta.name}
                    </span>
                  )}
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-md ${
                      isInstallGuide
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : post.category === "Security & Compliance"
                          ? "bg-purple-50 text-purple-700 border border-purple-200"
                          : post.category === "Troubleshooting"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-slate-100 text-slate-700 border border-slate-200"
                    }`}
                  >
                    {post.category}
                  </span>
                  {imgCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <ImageFrameIcon className="w-2.5 h-2.5" />
                      {imgCount}
                    </span>
                  )}
                </div>
                <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                  <Clock className="w-3 h-3" />
                  {getKbReadTime(post.content)}
                </span>
              </div>

              <h3 className="text-base font-semibold text-[var(--text)] leading-snug mb-2">
                <Link
                  href={articleHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group-hover:text-[#ff5c00] transition-colors line-clamp-2 inline-flex items-start gap-1.5"
                >
                  <span>{post.title}</span>
                </Link>
              </h3>

              <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-3 mb-4">
                {post.summary}
              </p>

              {post.tags && post.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {post.tags.slice(0, 4).map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 text-[10px] text-[var(--text-secondary)] bg-[var(--bg-subtle)] px-2 py-0.5 rounded border border-[var(--border)] font-mono"
                    >
                      <Tag className="w-2.5 h-2.5 text-[var(--text-muted)]" />
                      {t}
                    </span>
                  ))}
                  {post.tags.length > 4 && (
                    <span className="text-[10px] text-[var(--text-muted)] self-center">
                      +{post.tags.length - 4} more
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2 mt-auto">
              <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <User className="w-3 h-3" />
                  {post.author}
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(post.createdAt).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPost(post);
                        setIsCreating(false);
                      }}
                      className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                      title="Edit guide"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeletingId(post.id);
                        setDeleteConfirmOpen(true);
                      }}
                      className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Delete guide"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}

                <Link
                  href={articleHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text)] hover:text-[#ff5c00] transition-colors ml-1"
                >
                  <span>Read guide</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-6">
      {isAdmin && storage && !storage.persistent && (
        <div className="p-4 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <p className="font-semibold">
              Temporary Serverless Storage (/tmp) — Connect Upstash Redis (KV) to persist permanently
            </p>
            <p className="text-amber-800 mt-0.5">
              Open <strong>Vercel Dashboard → Project (kyber-web) → Storage → Create Database → Upstash (Serverless Redis - Free)</strong>, connect it to this project, and click <strong>Redeploy</strong> once.
            </p>
          </div>
        </div>
      )}

      {recentSavedPost && (
        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs sm:text-sm flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Saved <strong>{getKbProductMeta(recentSavedPost.product).name}</strong> guide{" "}
              <strong>&ldquo;{recentSavedPost.title}&rdquo;</strong> to database.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href={`/resources/kb/${encodeURIComponent(recentSavedPost.id)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0a0a0a] text-white text-xs font-medium hover:bg-[#ff5c00] transition"
            >
              <span>Open Full Page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setRecentSavedPost(null)}
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ── Top Role Banner & Info ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl border border-[var(--border)] bg-white shadow-sm">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              isAdmin
                ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                : "bg-amber-50 text-amber-700 border border-amber-200"
            }`}
          >
            {isAdmin ? <Shield className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-[var(--text)]">
                {isAdmin ? "Administrator Privileges" : "Standard User Access"}
              </span>
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                  isAdmin
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-slate-100 text-slate-700 border border-slate-200"
                }`}
              >
                {isAdmin ? "Full Authoring & Admin" : "Read-Only Mode"}
              </span>
              {isAdmin && storage?.mode === "upstash-kv" && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Check className="w-3 h-3" />
                  Cloud KV Synced
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Select a product below to browse installation guides, best practices, and troubleshooting articles.
            </p>
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingPost(null);
              setIsCreating(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0a0a0a] text-white text-sm font-medium shadow-sm hover:bg-[#ff5c00] transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {activeProductMeta ? `New ${activeProductMeta.name} Guide` : "Create New Post"}
            </span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)]">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--brand)] mb-3" />
          <p className="text-sm font-medium">Loading Knowledge Base…</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-center">
          <AlertCircle className="w-6 h-6 mx-auto mb-2 text-rose-600" />
          <p className="font-semibold text-sm">{error}</p>
          <button
            type="button"
            onClick={fetchPosts}
            className="mt-3 px-4 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 transition"
          >
            Retry Loading
          </button>
        </div>
      ) : selectedProduct === null ? (
        /* ══════════════════════════════════════════════════════════════════
           LEVEL 1: PRODUCT SELECTION HUB (KYBER HCI · MARSLOQ · KRG · GEN)
           ══════════════════════════════════════════════════════════════════ */
        <div className="space-y-6">
          {/* Global Search Bar */}
          <div className="p-4 rounded-xl border border-[var(--border)] bg-white shadow-sm">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search across all products (KYBER HCI, MARSLOQ, commands, or tags)…"
                className="w-full pl-10 pr-9 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)] transition"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {isSearchingFromHub ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] font-mono">
                  Search Results Across All Products ({filteredPosts.length})
                </p>
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="text-xs font-medium text-[#ff5c00] hover:underline cursor-pointer"
                >
                  Clear search &amp; return to Product Hub
                </button>
              </div>
              {filteredPosts.length === 0 ? (
                <div className="text-center py-14 px-4 rounded-xl border border-dashed border-[var(--border)] bg-white">
                  <p className="text-sm font-medium text-[var(--text)]">
                    No guides matched &ldquo;{search}&rdquo;
                  </p>
                </div>
              ) : (
                renderPostCards(filteredPosts, true)
              )}
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] font-mono">
                    Select Product Documentation
                  </p>
                  <span className="text-xs text-[var(--text-muted)] font-mono">
                    {posts.length} total guide{posts.length !== 1 ? "s" : ""}
                  </span>
                </div>

                {/* Flagship Products: KYBER HCI & MARSLOQ */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {KB_PRODUCTS.filter((p) => p.featured).map((prod) => {
                    const stat = productStats[prod.id];
                    const catEntries = Object.entries(stat.categories).slice(0, 3);

                    return (
                      <div
                        key={prod.id}
                        onClick={() => selectProductView(prod.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            selectProductView(prod.id);
                          }
                        }}
                        className="group relative flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-white p-6 sm:p-7 shadow-sm hover:border-[#0a0a0a] hover:shadow-[0_14px_32px_rgba(10,10,10,0.08)] transition-all duration-200 cursor-pointer"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-4 mb-5">
                            <div className="flex items-center gap-3.5">
                              {prod.logo ? (
                                <Image
                                  src={prod.logo}
                                  alt={prod.name}
                                  width={112}
                                  height={64}
                                  unoptimized
                                  className="h-12 w-auto object-contain"
                                />
                              ) : (
                                <span className="px-3 py-1.5 rounded-lg bg-[#0a0a0a] text-white font-mono text-xs font-bold">
                                  {prod.code}
                                </span>
                              )}
                            </div>

                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border)] font-mono text-xs font-semibold text-[var(--text)]">
                              {stat.count} {stat.count === 1 ? "Guide" : "Guides"}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 mb-1.5">
                            <h2 className="text-2xl font-bold tracking-tight text-[var(--text)] group-hover:text-[#ff5c00] transition-colors">
                              {prod.name}
                            </h2>
                            <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--text-muted)]">
                              {prod.code}
                            </span>
                          </div>

                          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed mb-4">
                            {prod.tagline}
                          </p>

                          {/* Module Pills */}
                          <div className="flex flex-wrap gap-1.5 mb-5">
                            {prod.modules.map((mod) => (
                              <span
                                key={mod}
                                className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border)]"
                              >
                                {mod}
                              </span>
                            ))}
                          </div>

                          {/* Category breakdown or Latest Guide snippet */}
                          {stat.latest ? (
                            <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] text-xs mb-5">
                              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] mb-1">
                                <span>Latest Guide</span>
                                <span>{stat.latest.category}</span>
                              </div>
                              <p className="font-semibold text-[var(--text)] truncate">
                                {stat.latest.title}
                              </p>
                            </div>
                          ) : catEntries.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 mb-5">
                              {catEntries.map(([cat, c]) => (
                                <span
                                  key={cat}
                                  className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200"
                                >
                                  {cat}: {c}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <div className="p-3 rounded-xl border border-dashed border-[var(--border)] text-xs text-[var(--text-muted)] mb-5">
                              No guides published under {prod.name} yet.
                            </div>
                          )}
                        </div>

                        <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs font-semibold text-[var(--text)] group-hover:text-[#ff5c00] transition-colors">
                          <span>Explore {prod.name} Knowledge Base</span>
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Secondary Product Groups: KRG & Security + General & Hardware */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  {KB_PRODUCTS.filter((p) => !p.featured).map((prod) => {
                    const stat = productStats[prod.id];
                    return (
                      <div
                        key={prod.id}
                        onClick={() => selectProductView(prod.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            selectProductView(prod.id);
                          }
                        }}
                        className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-white p-5 hover:border-[#0a0a0a] hover:shadow-md transition-all cursor-pointer"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-3 mb-2">
                            <div className="flex items-center gap-2.5">
                              <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#0a0a0a] text-white">
                                {prod.code}
                              </span>
                              <h3 className="text-lg font-bold text-[var(--text)] group-hover:text-[#ff5c00] transition-colors">
                                {prod.name}
                              </h3>
                            </div>
                            <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--text)]">
                              {stat.count} {stat.count === 1 ? "Guide" : "Guides"}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-3">
                            {prod.tagline}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-semibold text-[var(--text)] group-hover:text-[#ff5c00] transition-colors">
                          <span>Open {prod.name} Guides</span>
                          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        /* ══════════════════════════════════════════════════════════════════
           LEVEL 2: INSIDE SELECTED PRODUCT (Articles & Category Filtering)
           ══════════════════════════════════════════════════════════════════ */
        <div className="space-y-5">
          {/* Breadcrumb + Quick Product Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => selectProductView(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-white hover:border-[#0a0a0a] text-xs font-semibold text-[var(--text)] transition cursor-pointer"
            >
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              <span>All Products</span>
            </button>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {KB_PRODUCTS.map((prod) => {
                const active = selectedProduct === prod.id;
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => selectProductView(prod.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                      active
                        ? "bg-[#0a0a0a] text-white"
                        : "bg-white border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]"
                    }`}
                  >
                    <span>{prod.name}</span>
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                        active ? "bg-white/20 text-white" : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                      }`}
                    >
                      {productStats[prod.id].count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Product Banner */}
          {activeProductMeta && (
            <div className="rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-4">
                {activeProductMeta.logo ? (
                  <Image
                    src={activeProductMeta.logo}
                    alt={activeProductMeta.name}
                    width={96}
                    height={56}
                    unoptimized
                    className="h-11 w-auto object-contain shrink-0"
                  />
                ) : (
                  <span className="px-3 py-2 rounded-xl bg-[#0a0a0a] text-white font-mono text-xs font-bold shrink-0">
                    {activeProductMeta.code}
                  </span>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl sm:text-2xl font-bold text-[var(--text)]">
                      {activeProductMeta.name}
                    </h2>
                    <span className="font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--text-secondary)]">
                      {productStats[activeProductMeta.id].count}{" "}
                      {productStats[activeProductMeta.id].count === 1 ? "Guide" : "Guides"}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                    {activeProductMeta.tagline}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Product-Scoped Search & Category Pills */}
          <div className="p-4 rounded-xl border border-[var(--border)] bg-white shadow-sm space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search within ${activeProductMeta?.name ?? "this product"} guides…`}
                className="w-full pl-10 pr-9 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)] transition"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 scrollbar-none text-xs">
              <Filter className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 mr-1" />
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-full font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? "bg-[#0a0a0a] text-white shadow-sm"
                        : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--border)] hover:text-[var(--text)]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Product Articles List */}
          {filteredPosts.length === 0 ? (
            <div className="text-center py-16 px-4 rounded-xl border border-dashed border-[var(--border)] bg-white">
              <BookOpen className="w-10 h-10 mx-auto text-[var(--text-muted)] mb-3 opacity-60" />
              <h3 className="text-base font-semibold text-[var(--text)]">
                No {activeProductMeta?.name} guides found
              </h3>
              <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-sm mx-auto">
                {search
                  ? `No guides in ${activeProductMeta?.name} matched "${search}".`
                  : `There are no guides published under ${activeProductMeta?.name}${
                      selectedCategory !== "All" ? ` (${selectedCategory})` : ""
                    } yet.`}
              </p>
              {isAdmin && !search && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingPost(null);
                    setIsCreating(true);
                  }}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0a0a0a] text-white text-xs font-medium hover:bg-[#ff5c00] transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create First {activeProductMeta?.name} Guide</span>
                </button>
              )}
            </div>
          ) : (
            renderPostCards(filteredPosts, false)
          )}
        </div>
      )}

      {/* ── Admin Create / Edit Modal ── */}
      {isAdmin && (isCreating || editingPost) && (
        <PostEditorModal
          post={editingPost}
          defaultProduct={selectedProduct ?? "kyber-hci"}
          onClose={() => {
            setIsCreating(false);
            setEditingPost(null);
          }}
          onSaved={(saved) => {
            const normalizedSaved: KbPost = {
              ...saved,
              product: inferKbProduct(saved),
            };
            setPosts((prev) => {
              const idx = prev.findIndex((p) => p.id === normalizedSaved.id);
              if (idx >= 0) {
                const next = [...prev];
                next[idx] = normalizedSaved;
                return next;
              }
              return [normalizedSaved, ...prev];
            });
            setIsCreating(false);
            setEditingPost(null);
            setRecentSavedPost(normalizedSaved);
            selectProductView(normalizedSaved.product);
          }}
        />
      )}

      {/* ── Admin Delete Confirm Dialog ── */}
      {isAdmin && deleteConfirmOpen && (
        <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-xl shadow-xl border border-[var(--border)] p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[var(--text)]">Delete Guide</h3>
                <p className="text-xs text-[var(--text-muted)]">This action cannot be undone.</p>
              </div>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              Are you sure you want to permanently delete this Knowledge Base post?
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmOpen(false);
                  setDeletingId(null);
                }}
                disabled={actionLoading}
                className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text)] hover:bg-[var(--bg-subtle)] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 transition cursor-pointer"
              >
                {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Admin Post Editor Modal (exported for reuse on Full-Page Guide tab) ── */
export function PostEditorModal({
  post,
  defaultProduct = "kyber-hci",
  onClose,
  onSaved,
}: {
  post: KbPost | null;
  defaultProduct?: KbProductId;
  onClose: () => void;
  onSaved: (saved: KbPost) => void;
}) {
  const isEditing = !!post;
  const initialParsed = useMemo(
    () => parseContentAndImageRefs(post?.content || ""),
    [post?.content],
  );

  const [form, setForm] = useState<KbPostInput>({
    product: post ? inferKbProduct(post) : defaultProduct,
    title: post?.title || "",
    category: post?.category || "Installation Guide",
    tags: post?.tags || [],
    summary: post?.summary || "",
    content: initialParsed.bodyText,
  });
  const [imageRefs, setImageRefs] = useState<Record<string, string>>(initialParsed.refs);
  const [tagInput, setTagInput] = useState(post?.tags?.join(", ") || "");
  const [activeTab, setActiveTab] = useState<"write" | "preview">("write");

  const [compressingImg, setCompressingImg] = useState(false);
  const [showUrlPopover, setShowUrlPopover] = useState(false);
  const [extImgUrl, setExtImgUrl] = useState("");
  const [extImgCaption, setExtImgCaption] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageFileInputRef = useRef<HTMLInputElement>(null);

  const insertSnippetAtCursor = (snippet: string) => {
    const ta = textareaRef.current;
    setForm((prev) => {
      const current = prev.content;
      if (!ta) {
        const prefix = current.trim().length > 0 ? `${current.trimEnd()}\n\n` : "";
        return { ...prev, content: `${prefix}${snippet}\n` };
      }
      const start = ta.selectionStart ?? current.length;
      const end = ta.selectionEnd ?? current.length;
      const before = current.slice(0, start);
      const after = current.slice(end);
      const needsLeadingNewline = before.length > 0 && !before.endsWith("\n");
      const leading =
        needsLeadingNewline ? "\n\n" : before.endsWith("\n\n") || before.length === 0 ? "" : "\n";
      const trailing = after.startsWith("\n") ? "\n" : "\n\n";
      const updated = `${before}${leading}${snippet}${trailing}${after}`;

      requestAnimationFrame(() => {
        ta.focus();
        const cursor = (before + leading + snippet + trailing).length;
        ta.setSelectionRange(cursor, cursor);
      });

      return { ...prev, content: updated };
    });
  };

  const handleImageFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (list.length === 0) return;

    setCompressingImg(true);
    setError(null);
    try {
      const snippets: string[] = [];
      const newRefs: Record<string, string> = {};

      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        const dataUrl = await compressImageFileToDataUrl(file);
        const shortId = `img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
        const defaultCaption =
          file.name && !file.name.startsWith("image.")
            ? file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ")
            : "Step screenshot";
        newRefs[shortId] = dataUrl;
        snippets.push(`![${defaultCaption}][${shortId}]`);
      }

      setImageRefs((prev) => ({ ...prev, ...newRefs }));
      insertSnippetAtCursor(snippets.join("\n\n"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process image.");
    } finally {
      setCompressingImg(false);
      if (imageFileInputRef.current) imageFileInputRef.current.value = "";
    }
  };

  const handlePasteInEditor = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imageFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith("image/")) {
        const f = item.getAsFile();
        if (f) imageFiles.push(f);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      void handleImageFiles(imageFiles);
    }
  };

  const handleDropInEditor = (e: React.DragEvent<HTMLTextAreaElement>) => {
    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) return;
    const hasImg = Array.from(files).some((f) => f.type.startsWith("image/"));
    if (hasImg) {
      e.preventDefault();
      void handleImageFiles(files);
    }
  };

  const handleInsertExternalUrl = () => {
    const url = extImgUrl.trim();
    if (!url || (!url.startsWith("https://") && !url.startsWith("http://") && !url.startsWith("/"))) {
      setError("Please enter a valid https:// image URL.");
      return;
    }
    const caption = extImgCaption.trim() || "Installation step";
    insertSnippetAtCursor(`![${caption}](${url})`);
    setExtImgUrl("");
    setExtImgCaption("");
    setShowUrlPopover(false);
    setError(null);
  };

  const handleRemoveImageRef = (refId: string) => {
    setImageRefs((prev) => {
      const next = { ...prev };
      delete next[refId];
      return next;
    });
    const escaped = refId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const tagRegex = new RegExp(`\\n*!\\[[^\\]]*\\]\\[${escaped}\\]\\n*`, "gi");
    setForm((prev) => ({
      ...prev,
      content: prev.content.replace(tagRegex, "\n\n").trim(),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Please provide a title for the post.");
      return;
    }
    if (!form.content.trim()) {
      setError("Content cannot be empty.");
      return;
    }

    const fullContent = combineContentAndImageRefs(form.content, imageRefs);
    const approxBytes = new Blob([fullContent]).size;
    if (approxBytes > 3.8 * 1024 * 1024) {
      setError(
        "Total post size with embedded images exceeds 3.8 MB (Vercel Free limit). Remove a few images or use external image URLs.",
      );
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const parsedTags = tagInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        ...form,
        product: form.product || defaultProduct,
        content: fullContent,
        tags: parsedTags,
      };

      const url = isEditing ? `/api/kb?id=${encodeURIComponent(post.id)}` : "/api/kb";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to save post.");
      }

      onSaved(data.post);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save post.");
    } finally {
      setSaving(false);
    }
  };

  const attachedRefEntries = Object.entries(imageRefs);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-[var(--border)] overflow-hidden my-8 max-h-[92vh] flex flex-col">
        <div className="sticky top-0 z-10 bg-white border-b border-[var(--border)] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#ff5c00]" />
            <h2 className="text-lg font-bold text-[var(--text)]">
              {isEditing ? "Edit Knowledge Base Guide" : "Create New Knowledge Base Guide"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          {error && (
            <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[var(--text)] mb-1">
              Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. KYBER HCI Node Deployment & OS Installation Guide"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-white text-sm text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)] transition"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                Product <span className="text-rose-500">*</span>
              </label>
              <select
                value={form.product || "kyber-hci"}
                onChange={(e) =>
                  setForm((f) => ({ ...f, product: e.target.value as KbProductId }))
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-white text-sm font-semibold text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)] transition"
              >
                {KB_PRODUCTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-white text-sm text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)] transition"
              >
                <option value="Installation Guide">Installation Guide</option>
                <option value="Best Practices">Best Practices</option>
                <option value="Security & Compliance">Security & Compliance</option>
                <option value="Troubleshooting">Troubleshooting</option>
                <option value="Performance Tuning">Performance Tuning</option>
                <option value="General">General</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="e.g. HCI, Baremetal, UEFI"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-white text-sm text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)] transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text)] mb-1">
              Summary / Excerpt
            </label>
            <textarea
              rows={2}
              value={form.summary}
              onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
              placeholder="Brief summary explaining what this guide covers and its objectives…"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-white text-sm text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)] transition resize-none"
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-[var(--text)]">
                  Guide Content &amp; Screenshots <span className="text-rose-500">*</span>
                </label>

                <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveTab("write")}
                    className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                      activeTab === "write"
                        ? "bg-white text-[var(--text)] shadow-sm"
                        : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                    }`}
                  >
                    Write
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("preview")}
                    className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                      activeTab === "preview"
                        ? "bg-white text-[var(--text)] shadow-sm"
                        : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                    }`}
                  >
                    Preview
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <input
                  ref={imageFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      void handleImageFiles(e.target.files);
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={compressingImg}
                  onClick={() => {
                    setActiveTab("write");
                    imageFileInputRef.current?.click();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] hover:bg-white hover:border-[#ff5c00] text-xs font-medium text-[var(--text)] transition cursor-pointer disabled:opacity-50"
                >
                  {compressingImg ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#ff5c00]" />
                  ) : (
                    <UploadCloud className="w-3.5 h-3.5 text-[#ff5c00]" />
                  )}
                  <span>{compressingImg ? "Optimizing image…" : "Upload Image"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("write");
                    setShowUrlPopover((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] hover:bg-white hover:border-[#ff5c00] text-xs font-medium text-[var(--text)] transition cursor-pointer"
                >
                  <LinkChainIcon className="w-3.5 h-3.5 text-[#ff5c00]" />
                  <span>Image URL</span>
                </button>
              </div>
            </div>

            {showUrlPopover && activeTab === "write" && (
              <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="url"
                  value={extImgUrl}
                  onChange={(e) => setExtImgUrl(e.target.value)}
                  placeholder="https://... (Direct image URL .png / .jpg / .webp)"
                  className="sm:col-span-6 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-white text-xs font-mono text-[var(--text)] focus:outline-none focus:border-[var(--brand)]"
                />
                <input
                  type="text"
                  value={extImgCaption}
                  onChange={(e) => setExtImgCaption(e.target.value)}
                  placeholder="Step caption (e.g. Step 2: Select UEFI Boot)"
                  className="sm:col-span-4 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-white text-xs text-[var(--text)] focus:outline-none focus:border-[var(--brand)]"
                />
                <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={handleInsertExternalUrl}
                    className="px-3 py-1.5 rounded-lg bg-[#0a0a0a] text-white text-xs font-medium hover:bg-[#ff5c00] transition cursor-pointer"
                  >
                    Insert
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowUrlPopover(false)}
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {activeTab === "write" ? (
              <>
                <textarea
                  ref={textareaRef}
                  rows={13}
                  value={form.content}
                  onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                  onPaste={handlePasteInEditor}
                  onDrop={handleDropInEditor}
                  placeholder={`## 1. Prerequisites\n- Minimum hardware requirements...\n\n## 2. Step-by-Step Installation\n1. Boot from the KYBER ISO image.\n![Step 1: Boot Menu](https://...)\n\n\`\`\`bash\nsudo kyber-setup --init\n\`\`\``}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-white text-sm font-mono text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)] transition leading-relaxed"
                  required
                />
                <p className="text-[11px] text-[var(--text-muted)]">
                  Tip: Press <strong className="text-[var(--text-secondary)]">Ctrl + V</strong> to paste screenshots directly from Snipping Tool, drag &amp; drop images, click <strong className="text-[var(--text-secondary)]">Upload Image</strong> (auto-compressed WebP), or use <code className="font-mono">## Heading</code>, <code className="font-mono">1. Step</code>, and <code className="font-mono">```bash</code> code blocks.
                </p>
              </>
            ) : (
              <div className="min-h-[280px] max-h-[440px] overflow-y-auto p-5 rounded-xl border border-[var(--border)] bg-white">
                {form.content.trim() ? (
                  <KbMarkdownRenderer content={form.content} extraRefs={imageRefs} />
                ) : (
                  <p className="text-xs text-[var(--text-muted)] italic">
                    Nothing to preview yet. Switch to Write to add content and installation screenshots.
                  </p>
                )}
              </div>
            )}

            {attachedRefEntries.length > 0 && (
              <div className="pt-2">
                <p className="text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Attached Screenshots ({attachedRefEntries.length}) — click thumbnail to insert at cursor
                </p>
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                  {attachedRefEntries.map(([refId, src]) => (
                    <div
                      key={refId}
                      className="relative group shrink-0 w-24 h-16 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] overflow-hidden"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt={refId}
                        onClick={() => {
                          setActiveTab("write");
                          insertSnippetAtCursor(`![Step screenshot][${refId}]`);
                        }}
                        title={`Click to insert [${refId}]`}
                        className="w-full h-full object-cover cursor-pointer"
                      />
                      <span className="absolute bottom-0 inset-x-0 bg-black/60 text-[9px] text-white font-mono px-1 py-0.5 truncate pointer-events-none">
                        {refId}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveImageRef(refId)}
                        title="Remove screenshot"
                        className="absolute top-1 right-1 p-0.5 rounded-full bg-black/70 text-white hover:bg-rose-600 transition cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[var(--border)] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-full border border-[var(--border)] text-sm font-medium text-[var(--text)] hover:bg-[var(--bg-subtle)] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || compressingImg}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#0a0a0a] text-white text-sm font-semibold hover:bg-[#ff5c00] shadow-sm transition disabled:opacity-50 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>{isEditing ? "Save Changes" : "Publish Guide"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
