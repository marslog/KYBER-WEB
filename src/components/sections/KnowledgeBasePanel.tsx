"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Search,
  Plus,
  Pencil as Edit3,
  Trash2,
  Calendar,
  Users as User,
  Clock,
  ArrowRight,
  Check,
  Copy,
  X,
  Loader2,
  AlertCircle,
  Shield,
  Eye,
  ChevronRight,
  FileText,
  UploadCloud,
} from "lucide-react";
import type { KbPost, KbPostInput } from "@/lib/kbStore";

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

/* ── Helpers for Markdown Image References & Client-Side Compression ── */
const REF_DEF_LINE_RE = /^\[(img-[a-zA-Z0-9_-]+)\]:\s*(data:image\/[^\s]+|https?:\/\/[^\s]+|\/[^\s]+)\s*$/;

function stripImageDefinitions(raw: string): string {
  return raw
    .split("\n")
    .filter((line) => !REF_DEF_LINE_RE.test(line.trim()))
    .join("\n")
    .trimEnd();
}

function parseContentAndImageRefs(raw: string): {
  bodyText: string;
  refs: Record<string, string>;
} {
  const refs: Record<string, string> = {};
  const bodyLines: string[] = [];

  for (const line of raw.split("\n")) {
    const m = line.trim().match(REF_DEF_LINE_RE);
    if (m) {
      refs[m[1].toLowerCase()] = m[2];
    } else {
      bodyLines.push(line);
    }
  }

  return {
    bodyText: bodyLines.join("\n").trimEnd(),
    refs,
  };
}

function combineContentAndImageRefs(
  bodyText: string,
  refs: Record<string, string>,
): string {
  const trimmedBody = bodyText.trim();
  const usedEntries = Object.entries(refs).filter(([id]) => {
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const usageRe = new RegExp(`!\\[[^\\]]*\\]\\[${escaped}\\]`, "i");
    return usageRe.test(trimmedBody);
  });

  if (usedEntries.length === 0) return trimmedBody;

  const refBlock = usedEntries.map(([id, url]) => `[${id}]: ${url}`).join("\n");
  return `${trimmedBody}\n\n${refBlock}`;
}

function isSafeImageSrc(src: string): boolean {
  const s = src.trim();
  return (
    s.startsWith("https://") ||
    s.startsWith("http://") ||
    s.startsWith("/") ||
    /^data:image\/(webp|png|jpeg|jpg|gif);base64,/i.test(s)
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

function countPostImages(content: string): number {
  const matches = content.match(/!\[[^\]]*\](?:\([^)]+\)|\[[^\]]+\])/g);
  return matches ? matches.length : 0;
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
  "General",
] as const;

export default function KnowledgeBasePanel({
  isAdmin,
}: KnowledgeBasePanelProps) {
  const [posts, setPosts] = useState<KbPost[]>([]);
  const [storage, setStorage] = useState<{ persistent: boolean; mode: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  // Detail reader
  const [readingPost, setReadingPost] = useState<KbPost | null>(null);

  // Editor modal (Admin only)
  const [editingPost, setEditingPost] = useState<KbPost | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Delete modal (Admin only)
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Copied code feedback
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // Load posts
  const fetchPosts = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/kb", { credentials: "include", cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Failed to load knowledge base posts (${res.status})`);
      }
      const data = await res.json();
      setPosts(data.posts || []);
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

  // Filtered posts (excluding base64 image payloads from keyword search)
  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      const matchCat =
        selectedCategory === "All" ||
        p.category.toLowerCase() === selectedCategory.toLowerCase();

      const q = search.trim().toLowerCase();
      if (!q) return matchCat;

      const searchableContent = stripImageDefinitions(p.content).toLowerCase();
      const matchSearch =
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        searchableContent.includes(q);

      return matchCat && matchSearch;
    });
  }, [posts, selectedCategory, search]);

  // Handle Delete (Admin) via single /api/kb?id=... container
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
      if (readingPost?.id === deletingId) setReadingPost(null);
      setDeleteConfirmOpen(false);
      setDeletingId(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCopyCode = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  // Helper for reading time (ignores base64 image data lines)
  const getReadTime = (content: string) => {
    const cleanText = stripImageDefinitions(content);
    const words = cleanText.trim().split(/\s+/).filter(Boolean).length;
    const mins = Math.max(1, Math.ceil(words / 180));
    return `${mins} min read`;
  };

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
              {isAdmin
                ? "Publish and edit step-by-step installation guides with screenshots, CLI commands, and diagrams."
                : "You have read-only access. You can explore, search, and view technical guides, screenshots, and commands."}
            </p>
          </div>
        </div>

        {/* Admin Action Button */}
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
            <span>Create New Post</span>
          </button>
        )}
      </div>

      {/* ── Search & Filter Controls ── */}
      <div className="p-4 rounded-xl border border-[var(--border)] bg-white shadow-sm space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guides by title, keywords, configuration commands, or tags…"
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)] transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Category Pills */}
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

      {/* ── Content Grid / List ── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)]">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--brand)] mb-3" />
          <p className="text-sm font-medium">Loading Knowledge Base articles…</p>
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
      ) : filteredPosts.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-xl border border-dashed border-[var(--border)] bg-white">
          <BookOpen className="w-10 h-10 mx-auto text-[var(--text-muted)] mb-3 opacity-60" />
          <h3 className="text-base font-semibold text-[var(--text)]">No guides found</h3>
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-sm mx-auto">
            {search
              ? `No articles matched your search query "${search}". Try different keywords.`
              : "No articles are available in this category yet."}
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
              <span>Create First Guide</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPosts.map((post) => {
            const isInstallGuide =
              post.category.toLowerCase().includes("install") ||
              post.category.toLowerCase().includes("setup");
            const imgCount = countPostImages(post.content);

            return (
              <div
                key={post.id}
                className="group relative flex flex-col justify-between p-5 rounded-xl border border-[var(--border)] bg-white hover:border-[var(--border-strong)] hover:shadow-md transition-all duration-200"
              >
                <div>
                  {/* Category & Read Time */}
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-1.5">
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
                      {getReadTime(post.content)}
                    </span>
                  </div>

                  {/* Title */}
                  <h3
                    onClick={() => setReadingPost(post)}
                    className="text-base font-semibold text-[var(--text)] group-hover:text-[#ff5c00] transition-colors cursor-pointer line-clamp-2 leading-snug mb-2"
                  >
                    {post.title}
                  </h3>

                  {/* Summary */}
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-3 mb-4">
                    {post.summary}
                  </p>

                  {/* Tags */}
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

                {/* Footer with meta & actions */}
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
                          onClick={(e) => {
                            e.stopPropagation();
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
                          onClick={(e) => {
                            e.stopPropagation();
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

                    <button
                      type="button"
                      onClick={() => setReadingPost(post)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text)] hover:text-[#ff5c00] transition-colors ml-1 cursor-pointer"
                    >
                      Read guide <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Reading Modal / Drawer ── */}
      {readingPost && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-[var(--border)] overflow-hidden my-8 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-[var(--border)] px-6 py-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--brand)] bg-[var(--brand-soft)] px-2.5 py-0.5 rounded-md">
                    {readingPost.category}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    • {getReadTime(readingPost.content)}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-[var(--text)] truncate">
                  {readingPost.title}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const post = readingPost;
                        setReadingPost(null);
                        setEditingPost(post);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeletingId(readingPost.id);
                        setDeleteConfirmOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-medium text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setReadingPost(null)}
                  className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body Content */}
            <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
              {/* Meta information bar */}
              <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[var(--brand)]" />
                    Author: <span className="font-medium text-[var(--text)]">{readingPost.author}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[var(--brand)]" />
                    Published:{" "}
                    <span className="font-medium text-[var(--text)]">
                      {new Date(readingPost.createdAt).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </span>
                </div>

                {readingPost.tags && readingPost.tags.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {readingPost.tags.map((t) => (
                      <span
                        key={t}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-[var(--border)] text-[var(--text)]"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Summary callout */}
              {readingPost.summary && (
                <div className="p-4 rounded-xl border-l-4 border-l-[#ff5c00] bg-[var(--bg-subtle)] text-sm text-[var(--text)] leading-relaxed">
                  <span className="font-semibold block mb-1 text-[var(--text)]">
                    Guide Summary
                  </span>
                  {readingPost.summary}
                </div>
              )}

              {/* Rendered content */}
              <div className="prose max-w-none text-sm text-[var(--text)] leading-relaxed space-y-4">
                <SimpleMarkdownRenderer
                  content={readingPost.content}
                  onCopyCode={handleCopyCode}
                  copiedId={copiedCodeId}
                />
              </div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-[var(--bg-subtle)] border-t border-[var(--border)] px-6 py-3 flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Last updated: {new Date(readingPost.updatedAt).toLocaleDateString("en-GB")}</span>
              <button
                type="button"
                onClick={() => setReadingPost(null)}
                className="px-4 py-1.5 rounded-full bg-[#0a0a0a] text-white font-medium hover:bg-[#ff5c00] transition cursor-pointer"
              >
                Close Reader
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Admin Create / Edit Modal ── */}
      {isAdmin && (isCreating || editingPost) && (
        <PostEditorModal
          post={editingPost}
          onClose={() => {
            setIsCreating(false);
            setEditingPost(null);
          }}
          onSaved={(saved) => {
            setPosts((prev) => {
              const idx = prev.findIndex((p) => p.id === saved.id);
              if (idx >= 0) {
                const next = [...prev];
                next[idx] = saved;
                return next;
              }
              return [saved, ...prev];
            });
            setIsCreating(false);
            setEditingPost(null);
            setReadingPost(saved);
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

/* ── Inline Markdown Formatter (**bold**, `code`, [link](url)) ── */
function renderInlineTokens(text: string): React.ReactNode {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--text)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)] font-mono text-[12px] text-[#0a0a0a]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#ff5c00] underline hover:no-underline font-medium"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/* ── Markdown, Step Lists, Images & Code Block Renderer ─────────── */
function SimpleMarkdownRenderer({
  content,
  onCopyCode,
  copiedId,
  extraRefs,
}: {
  content: string;
  onCopyCode: (text: string, id: string) => void;
  copiedId: string | null;
  extraRefs?: Record<string, string>;
}) {
  const [zoomImage, setZoomImage] = useState<{ src: string; alt: string } | null>(null);

  const sections = useMemo(() => {
    const { bodyText, refs } = parseContentAndImageRefs(content);
    const mergedRefs: Record<string, string> = { ...refs };
    if (extraRefs) {
      for (const [k, v] of Object.entries(extraRefs)) {
        mergedRefs[k.toLowerCase()] = v;
      }
    }

    const lines = bodyText.split("\n");
    const elements: Array<
      | { type: "h2"; content: string }
      | { type: "h3"; content: string }
      | { type: "p"; content: string }
      | { type: "code"; content: string; codeLang: string }
      | { type: "ulist"; items: string[] }
      | { type: "olist"; items: string[] }
      | { type: "image"; alt: string; src: string }
    > = [];

    let inCode = false;
    let codeBuffer: string[] = [];
    let codeLang = "";
    let ulistBuffer: string[] = [];
    let olistBuffer: string[] = [];

    const flushLists = () => {
      if (ulistBuffer.length > 0) {
        elements.push({ type: "ulist", items: [...ulistBuffer] });
        ulistBuffer = [];
      }
      if (olistBuffer.length > 0) {
        elements.push({ type: "olist", items: [...olistBuffer] });
        olistBuffer = [];
      }
    };

    const resolveImageLine = (trimmed: string): { alt: string; src: string } | null => {
      // 1. Reference syntax: ![alt][img-1]
      const refMatch = trimmed.match(/^!\[([^\]]*)\]\[([^\]]+)\]$/);
      if (refMatch) {
        const alt = refMatch[1].trim();
        const refId = refMatch[2].trim().toLowerCase();
        const resolved = mergedRefs[refId];
        if (resolved && isSafeImageSrc(resolved)) {
          return { alt, src: resolved };
        }
      }
      // 2. Inline syntax: ![alt](https://... or data:image/...)
      const inlineMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (inlineMatch) {
        const alt = inlineMatch[1].trim();
        const rawSrc = inlineMatch[2].trim();
        if (isSafeImageSrc(rawSrc)) {
          return { alt, src: rawSrc };
        }
      }
      return null;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      if (line.startsWith("```")) {
        if (!inCode) {
          flushLists();
          inCode = true;
          codeLang = line.replace("```", "").trim();
          codeBuffer = [];
        } else {
          inCode = false;
          elements.push({
            type: "code",
            content: codeBuffer.join("\n"),
            codeLang,
          });
          codeBuffer = [];
        }
        continue;
      }

      if (inCode) {
        codeBuffer.push(line);
        continue;
      }

      const img = resolveImageLine(trimmed);
      if (img) {
        flushLists();
        elements.push({ type: "image", alt: img.alt, src: img.src });
        continue;
      }

      if (line.startsWith("## ")) {
        flushLists();
        elements.push({ type: "h2", content: line.replace("## ", "").trim() });
      } else if (line.startsWith("### ")) {
        flushLists();
        elements.push({ type: "h3", content: line.replace("### ", "").trim() });
      } else if (/^\s*[-*]\s+/.test(line)) {
        if (olistBuffer.length > 0) {
          elements.push({ type: "olist", items: [...olistBuffer] });
          olistBuffer = [];
        }
        ulistBuffer.push(line.replace(/^\s*[-*]\s+/, ""));
      } else if (/^\s*\d+\.\s+/.test(line)) {
        if (ulistBuffer.length > 0) {
          elements.push({ type: "ulist", items: [...ulistBuffer] });
          ulistBuffer = [];
        }
        olistBuffer.push(line.replace(/^\s*\d+\.\s+/, ""));
      } else if (trimmed.length > 0) {
        flushLists();
        elements.push({ type: "p", content: line });
      } else {
        flushLists();
      }
    }

    flushLists();
    if (inCode && codeBuffer.length > 0) {
      elements.push({ type: "code", content: codeBuffer.join("\n"), codeLang });
    }

    return elements;
  }, [content, extraRefs]);

  return (
    <>
      <div className="space-y-4">
        {sections.map((el, idx) => {
          if (el.type === "h2") {
            return (
              <h3
                key={idx}
                className="text-lg font-bold text-[var(--text)] pt-4 pb-1 border-b border-[var(--border)] flex items-center gap-2"
              >
                <ChevronRight className="w-4 h-4 text-[#ff5c00] shrink-0" />
                {el.content}
              </h3>
            );
          }
          if (el.type === "h3") {
            return (
              <h4 key={idx} className="text-base font-semibold text-[var(--text)] pt-2">
                {el.content}
              </h4>
            );
          }
          if (el.type === "ulist") {
            return (
              <ul key={idx} className="list-disc list-inside space-y-1.5 pl-2 text-sm text-[var(--text)]">
                {el.items.map((it, i) => (
                  <li key={i} className="leading-relaxed">
                    {renderInlineTokens(it)}
                  </li>
                ))}
              </ul>
            );
          }
          if (el.type === "olist") {
            return (
              <ol key={idx} className="list-decimal list-inside space-y-1.5 pl-2 text-sm text-[var(--text)]">
                {el.items.map((it, i) => (
                  <li key={i} className="leading-relaxed">
                    {renderInlineTokens(it)}
                  </li>
                ))}
              </ol>
            );
          }
          if (el.type === "image") {
            return (
              <figure
                key={idx}
                className="my-4 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] overflow-hidden shadow-sm"
              >
                <div
                  onClick={() => setZoomImage({ src: el.src, alt: el.alt })}
                  className="relative flex items-center justify-center bg-slate-950/5 p-2 sm:p-3 cursor-zoom-in group"
                  title="Click to enlarge image"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={el.src}
                    alt={el.alt || "Installation step screenshot"}
                    loading="lazy"
                    className="max-h-[480px] w-auto max-w-full rounded-lg border border-[var(--border)] bg-white object-contain transition-transform duration-200 group-hover:scale-[1.01]"
                  />
                </div>
                {el.alt && (
                  <figcaption className="px-4 py-2 text-xs text-[var(--text-secondary)] border-t border-[var(--border)] bg-white flex items-center justify-between gap-2">
                    <span>{el.alt}</span>
                    <span className="text-[10px] text-[var(--text-muted)] shrink-0">Click image to zoom</span>
                  </figcaption>
                )}
              </figure>
            );
          }
          if (el.type === "code") {
            const codeId = `code-block-${idx}`;
            const isCopied = copiedId === codeId;
            return (
              <div
                key={idx}
                className="relative my-3 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 overflow-hidden text-xs font-mono shadow-inner"
              >
                <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800 text-[11px] text-slate-400">
                  <span>{el.codeLang || "bash / config"}</span>
                  <button
                    type="button"
                    onClick={() => onCopyCode(el.content, codeId)}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 overflow-x-auto leading-relaxed">
                  <code>{el.content}</code>
                </pre>
              </div>
            );
          }
          return (
            <p key={idx} className="text-sm text-[var(--text)] leading-relaxed">
              {renderInlineTokens(el.content)}
            </p>
          );
        })}
      </div>

      {/* ── Click-to-Zoom Lightbox ── */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setZoomImage(null)}
        >
          <button
            type="button"
            onClick={() => setZoomImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/25 transition cursor-pointer"
            aria-label="Close enlarged image"
          >
            <X className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={zoomImage.src}
            alt={zoomImage.alt || "Enlarged screenshot"}
            className="max-w-[95vw] max-h-[85vh] rounded-xl object-contain shadow-2xl bg-white"
            onClick={(e) => e.stopPropagation()}
          />
          {zoomImage.alt && (
            <p className="mt-3 text-xs sm:text-sm text-white/90 font-medium text-center max-w-2xl">
              {zoomImage.alt}
            </p>
          )}
        </div>
      )}
    </>
  );
}

/* ── Admin Post Editor Modal (with Upload / Paste / URL Images + Live Preview) ── */
function PostEditorModal({
  post,
  onClose,
  onSaved,
}: {
  post: KbPost | null;
  onClose: () => void;
  onSaved: (saved: KbPost) => void;
}) {
  const isEditing = !!post;
  const initialParsed = useMemo(
    () => parseContentAndImageRefs(post?.content || ""),
    [post?.content],
  );

  const [form, setForm] = useState<KbPostInput>({
    title: post?.title || "",
    category: post?.category || "Installation Guide",
    tags: post?.tags || [],
    summary: post?.summary || "",
    content: initialParsed.bodyText,
  });
  const [imageRefs, setImageRefs] = useState<Record<string, string>>(initialParsed.refs);
  const [tagInput, setTagInput] = useState(post?.tags?.join(", ") || "");
  const [activeTab, setActiveTab] = useState<"write" | "preview">("write");

  // Image insertion states
  const [compressingImg, setCompressingImg] = useState(false);
  const [showUrlPopover, setShowUrlPopover] = useState(false);
  const [extImgUrl, setExtImgUrl] = useState("");
  const [extImgCaption, setExtImgCaption] = useState("");
  const [copiedPreviewCodeId, setCopiedPreviewCodeId] = useState<string | null>(null);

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
      const leading = needsLeadingNewline ? "\n\n" : before.endsWith("\n\n") || before.length === 0 ? "" : "\n";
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
            : `Step screenshot`;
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
    // Guard against Vercel Free 4.5 MB body cap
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
        content: fullContent,
        tags: parsedTags,
      };

      const url = isEditing
        ? `/api/kb?id=${encodeURIComponent(post.id)}`
        : "/api/kb";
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
        {/* Header */}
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

        {/* Form Body */}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                placeholder="e.g. HCI, Baremetal, UEFI, ISO, Cluster"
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

          {/* ── Content Authoring + Image Insertion Toolbar ── */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-[var(--text)]">
                  Guide Content &amp; Screenshots <span className="text-rose-500">*</span>
                </label>

                {/* Write / Preview Tabs */}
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

              {/* Image Insertion Buttons */}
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

            {/* External Image URL Input Bar */}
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
                  Tip: You can press <strong className="text-[var(--text-secondary)]">Ctrl + V</strong> to paste screenshots directly from Snipping Tool, drag &amp; drop images, click <strong className="text-[var(--text-secondary)]">Upload Image</strong> (auto-compressed WebP), or use <code className="font-mono">## Heading</code>, <code className="font-mono">1. Step</code>, and <code className="font-mono">```bash</code> code blocks.
                </p>
              </>
            ) : (
              <div className="min-h-[280px] max-h-[440px] overflow-y-auto p-5 rounded-xl border border-[var(--border)] bg-white">
                {form.content.trim() ? (
                  <SimpleMarkdownRenderer
                    content={form.content}
                    extraRefs={imageRefs}
                    onCopyCode={(txt, id) => {
                      navigator.clipboard.writeText(txt);
                      setCopiedPreviewCodeId(id);
                      setTimeout(() => setCopiedPreviewCodeId(null), 2000);
                    }}
                    copiedId={copiedPreviewCodeId}
                  />
                ) : (
                  <p className="text-xs text-[var(--text-muted)] italic">
                    Nothing to preview yet. Switch to Write to add content and installation screenshots.
                  </p>
                )}
              </div>
            )}

            {/* Attached Screenshots Thumbnail Strip */}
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

          {/* Footer actions */}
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
