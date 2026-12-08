"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Download,
  Trash2,
  Plus,
  Check,
  Copy,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
  HardDrive,
  CalendarDays,
  FileText,
  X,
} from "lucide-react";
import type { IsoRecord } from "@/lib/isoStore";
import { computeFileSha256 } from "@/lib/sha256Browser";

function LinkChainIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

/* ─── helpers ─────────────────────────────────────────── */
function fmtDate(ymd: string) {
  if (!ymd) return "—";
  const d = new Date(ymd + "T00:00:00");
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function fmtFileSize(bytes?: number) {
  if (typeof bytes !== "number" || bytes <= 0) return null;
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  let size = bytes;
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024;
    i++;
  }
  return `${size.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function parseHumanSizeToBytes(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(B|KB|MB|GB|TB)?$/i);
  if (!match) return undefined;
  const num = parseFloat(match[1]);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  const unit = (match[2] || "GB").toUpperCase();
  const multipliers: Record<string, number> = {
    B: 1,
    KB: 1024,
    MB: 1024 ** 2,
    GB: 1024 ** 3,
    TB: 1024 ** 4,
  };
  return Math.round(num * (multipliers[unit] || 1024 ** 3));
}

/* ─── Row detail expand ───────────────────────────────── */
interface RowProps {
  record: IsoRecord;
  isAdmin: boolean;
  onDelete: (id: string) => Promise<void>;
  onUpdateRecord: (
    id: string,
    updates: { notes?: string; downloadUrl?: string; sha256?: string },
  ) => Promise<void>;
}

function IsoRow({ record, isAdmin, onDelete, onUpdateRecord }: RowProps) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState(record.notes);
  const [downloadUrl, setDownloadUrl] = useState(record.downloadUrl || "");
  const [sha256, setSha256] = useState(record.sha256 || "");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedSha, setCopiedSha] = useState(false);
  const [rowError, setRowError] = useState("");

  useEffect(() => {
    setNotes(record.notes);
    setDownloadUrl(record.downloadUrl || "");
    setSha256(record.sha256 || "");
  }, [record]);

  const handleSave = async () => {
    setSaving(true);
    setRowError("");
    try {
      await onUpdateRecord(record.id, { notes, downloadUrl, sha256 });
    } catch (err) {
      setRowError(err instanceof Error ? err.message : "Unable to update link.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    setRowError("");
    try {
      await onDelete(record.id);
    } catch (err) {
      setRowError(err instanceof Error ? err.message : "Unable to remove ISO link.");
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const handleCopySha = () => {
    if (!record.sha256) return;
    navigator.clipboard.writeText(record.sha256);
    setCopiedSha(true);
    setTimeout(() => setCopiedSha(false), 2000);
  };

  const isDirty =
    notes !== record.notes ||
    downloadUrl !== (record.downloadUrl || "") ||
    sha256 !== (record.sha256 || "");

  return (
    <div className="rounded-xl border border-[var(--border)] bg-white overflow-hidden transition-shadow hover:shadow-sm">
      {/* ── Main row ── */}
      <div className="flex items-center gap-4 px-5 py-4">
        <div className="shrink-0 w-10 h-10 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)] flex items-center justify-center">
          <HardDrive className="w-5 h-5 text-[var(--text)]" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-[var(--text)] truncate">{record.name}</span>
            {record.version && (
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--border)] font-mono">
                v{record.version.replace(/^v/i, "")}
              </span>
            )}
            {record.fileSize && (
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono">
                {fmtFileSize(record.fileSize)}
              </span>
            )}
          </div>
          {record.fileName ? (
            <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5 font-mono">
              {record.fileName}
            </p>
          ) : (
            <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5 font-mono">
              {record.downloadUrl}
            </p>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-1.5 text-xs text-[var(--text-muted)] shrink-0">
          <CalendarDays className="w-3.5 h-3.5" />
          {fmtDate(record.uploadDate)}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {record.downloadUrl && (
            <a
              href={record.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-1.5 rounded-full bg-[#0a0a0a] text-white hover:bg-[#ff5c00] transition-colors"
              id={`iso-download-${record.id}`}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download ISO</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            title={open ? "Collapse details" : "Details & Manage"}
          >
            {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* ── Expanded detail ── */}
      {open && (
        <div className="border-t border-[var(--border)] bg-[var(--bg-subtle)] px-5 py-5 space-y-4">
          {rowError && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{rowError}</span>
            </div>
          )}

          {/* Upload date (mobile) */}
          <div className="sm:hidden flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <CalendarDays className="w-3.5 h-3.5" />
            Published: {fmtDate(record.uploadDate)}
          </div>

          {/* Download URL */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1 flex items-center gap-1.5">
              <LinkChainIcon className="w-3 h-3" />
              Download URL
            </p>
            {isAdmin ? (
              <input
                type="url"
                value={downloadUrl}
                onChange={(e) => setDownloadUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/... or S3 / R2 / OneDrive link"
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-white text-xs font-mono text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)] transition"
              />
            ) : (
              <p className="text-xs font-mono text-[var(--text-secondary)] break-all bg-white px-3 py-2 rounded-lg border border-[var(--border)]">
                {record.downloadUrl || "—"}
              </p>
            )}
          </div>

          {/* SHA-256 Checksum */}
          {(isAdmin || record.sha256) && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  SHA-256 Checksum
                </p>
                {record.sha256 && (
                  <button
                    type="button"
                    onClick={handleCopySha}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                  >
                    {copiedSha ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-600">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy SHA-256</span>
                      </>
                    )}
                  </button>
                )}
              </div>
              {isAdmin ? (
                <input
                  type="text"
                  value={sha256}
                  onChange={(e) => setSha256(e.target.value)}
                  placeholder="Optional 64-character SHA-256 checksum"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-white text-xs font-mono text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)] transition"
                />
              ) : (
                <p className="text-xs font-mono text-[var(--text)] break-all bg-white px-3 py-2 rounded-lg border border-[var(--border)]">
                  {record.sha256}
                </p>
              )}
            </div>
          )}

          {/* Notes */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1 flex items-center gap-1">
              <FileText className="w-3 h-3" /> Release Notes
            </p>
            {isAdmin ? (
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Add release notes, minimum specs, or verification remarks…"
                className="w-full px-3 py-2.5 rounded-lg border border-[var(--border)] bg-white text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)] transition resize-none"
              />
            ) : (
              <p className="text-xs text-[var(--text-secondary)] whitespace-pre-line bg-white p-3 rounded-lg border border-[var(--border)]">
                {record.notes || "No release notes provided."}
              </p>
            )}

            <div className="flex items-center justify-between mt-3 flex-wrap gap-2">
              <span className="text-[11px] text-[var(--text-muted)]">
                Added by <span className="font-medium text-[var(--text)]">{record.createdBy}</span> ·{" "}
                {new Date(record.createdAt).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </span>
              {isAdmin && (
                <div className="flex items-center gap-2">
                  {confirmDelete && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      disabled={deleting}
                      className="text-xs px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-white text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                      confirmDelete
                        ? "border-rose-500 bg-rose-600 text-white hover:bg-rose-700"
                        : "border-[var(--border)] bg-white text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                    }`}
                  >
                    {deleting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    {confirmDelete ? "Confirm Remove" : "Remove Link"}
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving || !isDirty}
                    className="inline-flex items-center gap-1.5 text-xs px-3.5 py-1.5 rounded-lg bg-[#0a0a0a] text-white hover:bg-[#ff5c00] disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    Save Changes
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Add ISO Link modal (Link-Only Mode) ─────────────────── */
interface AddModalProps {
  onClose: () => void;
  onAdded: (record: IsoRecord) => void;
}

function AddIsoModal({ onClose, onAdded }: AddModalProps) {
  const [form, setForm] = useState({
    name: "",
    version: "",
    downloadUrl: "",
    fileName: "",
    fileSizeInput: "",
    sha256: "",
    uploadDate: new Date().toISOString().slice(0, 10),
    notes: "",
  });
  const [exactBytes, setExactBytes] = useState<number | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [hashingPct, setHashingPct] = useState<number | null>(null);
  const [error, setError] = useState("");

  const localInspectRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const set = (key: keyof typeof form, val: string) =>
    setForm((f) => ({ ...f, [key]: val }));

  const handleInspectLocalFile = async (file: File | null) => {
    if (!file) return;
    setError("");
    setExactBytes(file.size);
    const prettySize = fmtFileSize(file.size) || "";

    setForm((prev) => {
      const autoName =
        prev.name.trim() ||
        file.name.replace(/\.[^/.]+$/, "").replace(/[-_.]+/g, " ");
      const verMatch = file.name.match(/v?(\d+\.\d+(?:\.\d+)?)/i);
      const autoVersion = prev.version.trim() || (verMatch?.[1] ?? "");
      return {
        ...prev,
        name: autoName,
        version: autoVersion,
        fileName: file.name,
        fileSizeInput: prettySize,
      };
    });

    const ac = new AbortController();
    abortRef.current = ac;
    setHashingPct(0);
    try {
      const digest = await computeFileSha256(
        file,
        (loaded, total) => {
          setHashingPct(Math.min(Math.round((loaded / total) * 100), 99));
        },
        ac.signal,
      );
      set("sha256", digest);
    } catch (err) {
      if (!ac.signal.aborted) {
        setError(err instanceof Error ? err.message : "Could not read local SHA-256.");
      }
    } finally {
      setHashingPct(null);
      abortRef.current = null;
      if (localInspectRef.current) localInspectRef.current.value = "";
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    onClose();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Please enter an ISO Name.");
      return;
    }
    if (!form.downloadUrl.trim()) {
      setError("Please paste the Download Link URL.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const parsedSize = exactBytes ?? parseHumanSizeToBytes(form.fileSizeInput);

      const res = await fetch("/api/iso-downloads", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          version: form.version.trim(),
          downloadUrl: form.downloadUrl.trim(),
          fileName: form.fileName.trim() || undefined,
          fileSize: parsedSize,
          sha256: form.sha256.trim(),
          uploadDate: form.uploadDate,
          notes: form.notes.trim(),
        }),
      });

      const data = (await res.json()) as { ok?: boolean; record?: IsoRecord; error?: string };
      if (!res.ok || !data.ok || !data.record) {
        setError(data.error ?? "Failed to register ISO download link.");
        return;
      }
      onAdded(data.record);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCancel();
      }}
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border border-[var(--border)] shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#ff5c00] mb-0.5 font-mono">
              External Cloud Link
            </p>
            <h3 className="text-xl font-bold text-[var(--text)]">Add ISO Download Link</h3>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4" id="add-iso-form">
          <div>
            <label className="block text-xs font-semibold text-[var(--text)] mb-1">
              Download URL (Google Drive / Cloudflare R2 / S3 / OneDrive / CDN){" "}
              <span className="text-rose-500">*</span>
            </label>
            <input
              type="url"
              value={form.downloadUrl}
              onChange={(e) => set("downloadUrl", e.target.value)}
              placeholder="https://drive.google.com/file/d/... or https://cdn.kyber-it.com/..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                ISO Title / Product Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. KYBER HCI Enterprise OS or MARSLOQ Appliance"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                Version
              </label>
              <input
                type="text"
                value={form.version}
                onChange={(e) => set("version", e.target.value)}
                placeholder="e.g. 2.2.12"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                Release Date
              </label>
              <input
                type="date"
                value={form.uploadDate}
                onChange={(e) => set("uploadDate", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                File Name <span className="text-[var(--text-muted)] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={form.fileName}
                onChange={(e) => set("fileName", e.target.value)}
                placeholder="e.g. kyber-hci-v2.2.12.iso"
                className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                File Size <span className="text-[var(--text-muted)] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={form.fileSizeInput}
                onChange={(e) => {
                  setExactBytes(undefined);
                  set("fileSizeInput", e.target.value);
                }}
                placeholder="e.g. 2.5 GB"
                className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)]"
              />
            </div>

            <div className="col-span-2">
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-semibold text-[var(--text)]">
                  SHA-256 Checksum{" "}
                  <span className="text-[var(--text-muted)] font-normal">(Optional)</span>
                </label>
                <input
                  ref={localInspectRef}
                  type="file"
                  accept=".iso,.img,.bin,.zip,.tar.gz"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    void handleInspectLocalFile(f);
                  }}
                />
                <button
                  type="button"
                  onClick={() => localInspectRef.current?.click()}
                  disabled={hashingPct !== null || saving}
                  className="text-[11px] font-medium text-[#ff5c00] hover:underline disabled:opacity-50 cursor-pointer"
                >
                  {hashingPct !== null
                    ? `Reading local SHA-256 (${hashingPct}%)…`
                    : "Auto-fill SHA-256 & size from local file (no upload)"}
                </button>
              </div>
              <input
                type="text"
                value={form.sha256}
                onChange={(e) => set("sha256", e.target.value)}
                placeholder="Optional 64-character hex SHA-256"
                className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)]"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                Release Notes
              </label>
              <textarea
                value={form.notes}
                onChange={(e) => set("notes", e.target.value)}
                rows={3}
                placeholder="QA verification, included modules (KSV, KSAN, KNET), or installation notes…"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)] resize-none"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={handleCancel}
              className="text-sm px-4 py-2 rounded-full border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || hashingPct !== null}
              className="inline-flex items-center gap-2 text-sm font-medium px-5 py-2 rounded-full bg-[#0a0a0a] text-white hover:bg-[#ff5c00] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>{saving ? "Saving Link…" : "Save ISO Link"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Main panel ──────────────────────────────────────── */
export default function IsoDownloadsPanel({ isAdmin }: { isAdmin: boolean }) {
  const [records, setRecords] = useState<IsoRecord[]>([]);
  const [storage, setStorage] = useState<{ persistent: boolean; mode: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/iso-downloads", { credentials: "include", cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load ISO download links.");
      const data = (await res.json()) as {
        records: IsoRecord[];
        storage?: { persistent: boolean; mode: string };
      };
      setRecords(data.records);
      if (data.storage) setStorage(data.storage);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/iso-downloads?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error || "Failed to remove ISO record.");
    }
    setRecords((prev) => prev.filter((r) => r.id !== id));
  };

  const handleUpdateRecord = async (
    id: string,
    updates: { notes?: string; downloadUrl?: string; sha256?: string },
  ) => {
    const res = await fetch(`/api/iso-downloads?id=${encodeURIComponent(id)}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      record?: IsoRecord;
      error?: string;
    };
    if (!res.ok || !data.record) {
      throw new Error(data.error || "Failed to update ISO record.");
    }
    setRecords((prev) => prev.map((r) => (r.id === id ? data.record! : r)));
  };

  const filtered = search.trim()
    ? records.filter(
        (r) =>
          r.name.toLowerCase().includes(search.toLowerCase()) ||
          r.version.toLowerCase().includes(search.toLowerCase()) ||
          r.sha256.toLowerCase().includes(search.toLowerCase()) ||
          r.notes.toLowerCase().includes(search.toLowerCase()),
      )
    : records;

  return (
    <div>
      {isAdmin && storage && !storage.persistent && (
        <div className="mb-5 p-4 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs flex items-start gap-2.5">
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

      {/* ── Toolbar ── */}
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search ISO links by name, version, SHA-256, or release notes…"
          className="flex-1 min-w-52 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-white text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30 focus:border-[var(--brand)] transition"
          id="iso-search"
        />
        {isAdmin && storage?.mode === "upstash-kv" && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
            <Check className="w-3.5 h-3.5" />
            Cloud KV Synced
          </span>
        )}
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0a0a0a] text-white text-sm font-medium hover:bg-[#ff5c00] transition-colors shrink-0 cursor-pointer"
            id="iso-add-btn"
          >
            <Plus className="w-4 h-4" />
            Add ISO Link
          </button>
        )}
      </div>

      {/* ── State: loading ── */}
      {loading && (
        <div className="flex items-center justify-center py-16 text-[var(--text-muted)]">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          Loading ISO links…
        </div>
      )}

      {/* ── State: error ── */}
      {!loading && error && (
        <div className="flex items-center gap-3 p-5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm">{error}</span>
          <button
            type="button"
            onClick={load}
            className="ml-auto text-sm underline hover:no-underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* ── State: empty ── */}
      {!loading && !error && filtered.length === 0 && (
        <div className="py-20 px-4 rounded-2xl border border-dashed border-[var(--border)] bg-white flex flex-col items-center gap-3 text-[var(--text-muted)]">
          <LinkChainIcon className="w-9 h-9 opacity-35" />
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            {search ? "No ISO links match your search." : "No ISO download links added yet."}
          </p>
          {isAdmin && !search && (
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0a0a0a] text-white text-xs font-medium hover:bg-[#ff5c00] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add First ISO Link
            </button>
          )}
        </div>
      )}

      {/* ── ISO list ── */}
      {!loading && !error && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((record) => (
            <IsoRow
              key={record.id}
              record={record}
              isAdmin={isAdmin}
              onDelete={handleDelete}
              onUpdateRecord={handleUpdateRecord}
            />
          ))}
          <p className="text-xs text-center text-[var(--text-muted)] pt-2">
            {filtered.length} ISO download link{filtered.length !== 1 ? "s" : ""} available
          </p>
        </div>
      )}

      {/* ── Add modal ── */}
      {showAdd && (
        <AddIsoModal
          onClose={() => setShowAdd(false)}
          onAdded={(record) => {
            setRecords((prev) => [record, ...prev]);
            setShowAdd(false);
          }}
        />
      )}
    </div>
  );
}
