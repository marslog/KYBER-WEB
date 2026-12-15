"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Check,
  Clock,
  Copy,
  Loader2,
  Pencil as Edit3,
  Trash2,
  Users as User,
} from "lucide-react";
import {
  getKbProductMeta,
  inferKbProduct,
  type KbPost,
} from "@/lib/kbProducts";
import KbMarkdownRenderer, {
  extractKbHeadings,
  getKbReadTime,
} from "@/components/sections/KbMarkdownRenderer";
import { PostEditorModal } from "@/components/sections/KnowledgeBasePanel";

function ArrowLeftIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </svg>
  );
}

function PrinterIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6" />
      <rect x="6" y="14" width="12" height="8" rx="1" />
    </svg>
  );
}

export default function KbArticleFullPage({
  initialPost,
  isAdmin,
}: {
  initialPost: KbPost;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [post, setPost] = useState<KbPost>(initialPost);
  const [editing, setEditing] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const productId = inferKbProduct(post);
  const productMeta = getKbProductMeta(productId);
  const headings = useMemo(() => extractKbHeadings(post.content), [post.content]);
  const readTime = useMemo(() => getKbReadTime(post.content), [post.content]);

  const handleCopyLink = () => {
    if (typeof window === "undefined") return;
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      const res = await fetch(`/api/kb?id=${encodeURIComponent(post.id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Unable to delete guide.");
      }
      router.push(`/resources/kb?product=${encodeURIComponent(productId)}`);
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete guide.");
      setDeleting(false);
    }
  };

  return (
    <>
      {/* ── Hero / Document Title Header ── */}
      <section className="pt-28 pb-10 md:pt-36 md:pb-12 bg-white border-b border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb & Back link */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 print:hidden">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Link
                href={`/resources/kb?product=${encodeURIComponent(productId)}`}
                className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[#ff5c00] transition-colors"
              >
                <ArrowLeftIcon className="w-3.5 h-3.5" />
                <span>Back to {productMeta.name} Guides</span>
              </Link>
              <span className="text-[var(--border-strong)]">/</span>
              <Link
                href="/resources/kb"
                className="text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
              >
                All Products
              </Link>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-white hover:border-[#0a0a0a] text-xs font-medium text-[var(--text)] transition cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-white hover:border-[#0a0a0a] text-xs font-medium text-[var(--text)] transition cursor-pointer"
              >
                <PrinterIcon className="w-3.5 h-3.5" />
                <span>Print / PDF</span>
              </button>

              {isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0a0a0a] text-white hover:bg-[#ff5c00] text-xs font-medium transition cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Guide</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-medium transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Product + Category + Read time */}
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <Link
              href={`/resources/kb?product=${encodeURIComponent(productId)}`}
              className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#0a0a0a] text-white hover:bg-[#ff5c00] transition-colors font-mono"
            >
              {productMeta.name}
            </Link>
            <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border)] text-[#ff5c00] font-mono">
              {post.category}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] font-mono">
              <Clock className="w-3.5 h-3.5" />
              {readTime}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[var(--text)] max-w-4xl leading-tight">
            {post.title}
          </h1>

          {/* Meta Row */}
          <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#ff5c00]" />
              Author: <strong className="text-[var(--text)]">{post.author}</strong>
            </span>
            <span className="text-[var(--border-strong)]">•</span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#ff5c00]" />
              Published:{" "}
              <strong className="text-[var(--text)]">
                {new Date(post.createdAt).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </strong>
            </span>
            <span className="text-[var(--border-strong)]">•</span>
            <span>
              Updated:{" "}
              {new Date(post.updatedAt).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </span>

            {post.tags && post.tags.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap ml-auto">
                {post.tags.map((t) => (
                  <span
                    key={t}
                    className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--text-secondary)]"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Main Documentation Body + Sticky Table of Contents ── */}
      <section className="py-10 sm:py-12 bg-[var(--bg-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Article Content */}
            <article
              className={`${
                headings.length > 0 ? "lg:col-span-9" : "lg:col-span-10 lg:col-start-2"
              } rounded-2xl border border-[var(--border)] bg-white p-6 sm:p-10 shadow-sm space-y-6`}
            >
              {post.summary && (
                <div className="p-5 rounded-xl border-l-4 border-l-[#ff5c00] bg-[var(--bg-subtle)] text-sm sm:text-[15px] text-[var(--text)] leading-relaxed">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#ff5c00] font-mono block mb-1">
                    Executive Summary
                  </span>
                  {post.summary}
                </div>
              )}

              <KbMarkdownRenderer content={post.content} fullPage />
            </article>

            {/* Sticky Table of Contents */}
            {headings.length > 0 && (
              <aside className="hidden lg:block lg:col-span-3 sticky top-28 print:hidden">
                <div className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] font-mono mb-3">
                    On This Page
                  </p>
                  <nav className="space-y-1.5">
                    {headings.map((h) => (
                      <a
                        key={h.id}
                        href={`#${h.id}`}
                        className={`block text-xs leading-snug transition-colors hover:text-[#ff5c00] ${
                          h.level === 3
                            ? "pl-3 text-[var(--text-muted)]"
                            : "font-medium text-[var(--text-secondary)]"
                        }`}
                      >
                        {h.text}
                      </a>
                    ))}
                  </nav>
                </div>
              </aside>
            )}
          </div>
        </div>
      </section>

      {/* Admin Edit Modal on Full Page */}
      {isAdmin && editing && (
        <PostEditorModal
          post={post}
          onClose={() => setEditing(false)}
          onSaved={(updated) => {
            setPost(updated);
            setEditing(false);
          }}
        />
      )}

      {/* Admin Delete Confirm Dialog */}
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
              Are you sure you want to permanently delete <strong>{post.title}</strong>?
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                disabled={deleting}
                className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text)] hover:bg-[var(--bg-subtle)] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 transition cursor-pointer"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
