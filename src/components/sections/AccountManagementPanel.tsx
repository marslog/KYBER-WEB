"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AlertCircle, Check, Loader2, Plus, Shield, Trash2, X } from "lucide-react";
import type { PortalRole, PortalUserPublic } from "@/lib/portalUserStore";
import { EMPTY_PARTNER_PROFILE, type PartnerProfile } from "@/lib/partnerProfile";

type UserFormState = PartnerProfile & {
  username: string;
  password: string;
  role: PortalRole;
};

const EMPTY_FORM: UserFormState = {
  ...EMPTY_PARTNER_PROFILE,
  username: "",
  password: "",
  role: "user",
};

export default function AccountManagementPanel() {
  const [users, setUsers] = useState<PortalUserPublic[]>([]);
  const [currentUsername, setCurrentUsername] = useState("");
  const [storage, setStorage] = useState<{ persistent: boolean; mode: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [createForm, setCreateForm] = useState<UserFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<UserFormState>(EMPTY_FORM);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/portal-users", {
        credentials: "include",
        cache: "no-store",
      });
      const data = (await response.json()) as {
        users?: PortalUserPublic[];
        currentUsername?: string;
        storage?: { persistent: boolean; mode: string };
        error?: string;
      };
      if (!response.ok) {
        setError(data.error || "Unable to load users.");
        return;
      }
      setUsers(data.users || []);
      if (typeof data.currentUsername === "string") setCurrentUsername(data.currentUsername);
      if (data.storage) setStorage(data.storage);
    } catch {
      setError("Unable to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/portal-users", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const data = (await response.json()) as { ok?: boolean; user?: PortalUserPublic; error?: string };
      if (!response.ok || !data.user) {
        setError(data.error || "Unable to create user.");
        return;
      }

      setCreateForm(EMPTY_FORM);
      setMessage(`Account "${data.user.username}" saved to database.`);
      await loadUsers();
    } catch {
      setError("Unable to create user.");
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(user: PortalUserPublic) {
    setEditingId(user.id);
    setConfirmDeleteId(null);
    setEditForm({
      username: user.username,
      partnerName: user.partnerName || "",
      partnerContact: user.partnerContact || "",
      partnerPosition: user.partnerPosition || "",
      partnerMobile: user.partnerMobile || "",
      partnerEmail: user.partnerEmail || "",
      password: "",
      role: user.role,
    });
    setError("");
    setMessage("");
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm(EMPTY_FORM);
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingId) return;

    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/portal-users?id=${encodeURIComponent(editingId)}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: editForm.username,
          partnerName: editForm.partnerName,
          partnerContact: editForm.partnerContact,
          partnerPosition: editForm.partnerPosition,
          partnerMobile: editForm.partnerMobile,
          partnerEmail: editForm.partnerEmail,
          role: editForm.role,
          ...(editForm.password ? { password: editForm.password } : {}),
        }),
      });
      const data = (await response.json()) as { ok?: boolean; user?: PortalUserPublic; error?: string };
      if (!response.ok || !data.user) {
        setError(data.error || "Unable to update user.");
        return;
      }

      cancelEdit();
      setMessage(`Account "${data.user.username}" updated in database.`);
      await loadUsers();
    } catch {
      setError("Unable to update user.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(user: PortalUserPublic) {
    if (confirmDeleteId !== user.id) {
      setConfirmDeleteId(user.id);
      setError("");
      setMessage("");
      return;
    }

    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/portal-users?id=${encodeURIComponent(user.id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Unable to delete user.");
        setConfirmDeleteId(null);
        return;
      }

      setConfirmDeleteId(null);
      if (editingId === user.id) cancelEdit();
      setMessage(`Account "${user.username}" removed from database.`);
      await loadUsers();
    } catch {
      setError("Unable to delete user.");
      setConfirmDeleteId(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {storage && !storage.persistent && (
        <div className="p-4 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <p className="font-semibold">
              Temporary Serverless Storage (/tmp) — Connect Upstash Redis (KV) to persist accounts permanently
            </p>
            <p className="text-amber-800 mt-0.5">
              Connect Upstash Redis in <strong>Vercel Dashboard → Storage</strong> and redeploy once.
            </p>
          </div>
        </div>
      )}

      {/* Top feedback banners */}
      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-sm flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-rose-500 hover:text-rose-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {message && (
        <div
          role="status"
          className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-sm flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{message}</span>
          </div>
          <button
            type="button"
            onClick={() => setMessage("")}
            className="text-emerald-600 hover:text-emerald-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Create User Form */}
      <section className="rounded-xl border border-[var(--border)] bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-3 flex-wrap mb-5">
          <div>
            <h2 className="text-lg font-semibold">Create User Account</h2>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">
              Add a partner user or administrator. Passwords are encrypted with one-way hashing and persisted in the database.
            </p>
          </div>
          {storage?.mode === "upstash-kv" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
              <Check className="w-3.5 h-3.5" />
              Cloud KV Synced
            </span>
          )}
        </div>

        <form onSubmit={handleCreate} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="create-username" className="block text-xs font-semibold text-[var(--text)] mb-1.5">
              Username <span className="text-rose-500">*</span>
            </label>
            <input
              id="create-username"
              value={createForm.username}
              onChange={(event) => setCreateForm((prev) => ({ ...prev, username: event.target.value }))}
              placeholder="e.g. partner01"
              required
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm focus:outline-none focus:border-[var(--brand)]"
            />
          </div>
          <div>
            <label htmlFor="create-password" className="block text-xs font-semibold text-[var(--text)] mb-1.5">
              Password <span className="text-rose-500">*</span>
            </label>
            <input
              id="create-password"
              type="password"
              value={createForm.password}
              onChange={(event) => setCreateForm((prev) => ({ ...prev, password: event.target.value }))}
              placeholder="Enter password"
              required
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm focus:outline-none focus:border-[var(--brand)]"
            />
          </div>
          <div>
            <label htmlFor="create-role" className="block text-xs font-semibold text-[var(--text)] mb-1.5">
              Role (RBAC)
            </label>
            <select
              id="create-role"
              value={createForm.role}
              onChange={(event) =>
                setCreateForm((prev) => ({ ...prev, role: event.target.value as PortalRole }))
              }
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[var(--brand)]"
            >
              <option value="user">User (Read KB &amp; Download ISO)</option>
              <option value="admin">Administrator (Full Access)</option>
            </select>
          </div>
          <div>
            <label htmlFor="create-partnerName" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Organization / Partner Name (ชื่อพาร์ทเนอร์ / องค์กร)
            </label>
            <input
              id="create-partnerName"
              value={createForm.partnerName}
              onChange={(event) => setCreateForm((prev) => ({ ...prev, partnerName: event.target.value }))}
              placeholder="e.g. KYBER Partner Co., Ltd."
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm focus:outline-none focus:border-[var(--brand)]"
            />
          </div>
          <div>
            <label htmlFor="create-partnerContact" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Contact Person (ชื่อผู้ติดต่อ)
            </label>
            <input
              id="create-partnerContact"
              value={createForm.partnerContact}
              onChange={(event) => setCreateForm((prev) => ({ ...prev, partnerContact: event.target.value }))}
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm focus:outline-none focus:border-[var(--brand)]"
            />
          </div>
          <div>
            <label htmlFor="create-partnerPosition" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Position (ตำแหน่ง)
            </label>
            <input
              id="create-partnerPosition"
              value={createForm.partnerPosition}
              onChange={(event) => setCreateForm((prev) => ({ ...prev, partnerPosition: event.target.value }))}
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm focus:outline-none focus:border-[var(--brand)]"
            />
          </div>
          <div>
            <label htmlFor="create-partnerMobile" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Mobile Number (เบอร์มือถือ)
            </label>
            <input
              id="create-partnerMobile"
              type="tel"
              value={createForm.partnerMobile}
              onChange={(event) => setCreateForm((prev) => ({ ...prev, partnerMobile: event.target.value }))}
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm focus:outline-none focus:border-[var(--brand)]"
            />
          </div>
          <div>
            <label htmlFor="create-partnerEmail" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Email (อีเมล)
            </label>
            <input
              id="create-partnerEmail"
              type="email"
              value={createForm.partnerEmail}
              onChange={(event) => setCreateForm((prev) => ({ ...prev, partnerEmail: event.target.value }))}
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm focus:outline-none focus:border-[var(--brand)]"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 w-full rounded-full bg-[#0a0a0a] hover:bg-[#ff5c00] text-white text-sm font-medium px-5 py-2.5 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span>{submitting ? "Saving…" : "Create Account"}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Edit User Card (shown directly above table when editing) */}
      {editingId && (
        <section className="rounded-xl border-2 border-[#0a0a0a] bg-white p-6 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Edit User Account</h2>
            <button
              type="button"
              onClick={cancelEdit}
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleUpdate} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="edit-username" className="block text-xs font-semibold text-[var(--text)] mb-1.5">
                Username <span className="text-rose-500">*</span>
              </label>
              <input
                id="edit-username"
                value={editForm.username}
                onChange={(event) => setEditForm((prev) => ({ ...prev, username: event.target.value }))}
                required
                className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[var(--brand)]"
              />
            </div>
            <div>
              <label htmlFor="edit-password" className="block text-xs font-semibold text-[var(--text)] mb-1.5">
                New Password (Optional)
              </label>
              <input
                id="edit-password"
                type="password"
                value={editForm.password}
                onChange={(event) => setEditForm((prev) => ({ ...prev, password: event.target.value }))}
                placeholder="Leave blank to keep current"
                className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[var(--brand)]"
              />
            </div>
            <div>
              <label htmlFor="edit-role" className="block text-xs font-semibold text-[var(--text)] mb-1.5">
                Role (RBAC)
              </label>
              <select
                id="edit-role"
                value={editForm.role}
                onChange={(event) =>
                  setEditForm((prev) => ({ ...prev, role: event.target.value as PortalRole }))
                }
                className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[var(--brand)]"
              >
                <option value="user">User</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
            <div>
              <label htmlFor="edit-partnerName" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Organization / Partner Name (ชื่อพาร์ทเนอร์ / องค์กร)
              </label>
              <input
                id="edit-partnerName"
                value={editForm.partnerName}
                onChange={(event) => setEditForm((prev) => ({ ...prev, partnerName: event.target.value }))}
                className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[var(--brand)]"
              />
            </div>
            <div>
              <label htmlFor="edit-partnerContact" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Contact Person (ชื่อผู้ติดต่อ)
              </label>
              <input
                id="edit-partnerContact"
                value={editForm.partnerContact}
                onChange={(event) => setEditForm((prev) => ({ ...prev, partnerContact: event.target.value }))}
                className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[var(--brand)]"
              />
            </div>
            <div>
              <label htmlFor="edit-partnerPosition" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Position (ตำแหน่ง)
              </label>
              <input
                id="edit-partnerPosition"
                value={editForm.partnerPosition}
                onChange={(event) => setEditForm((prev) => ({ ...prev, partnerPosition: event.target.value }))}
                className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[var(--brand)]"
              />
            </div>
            <div>
              <label htmlFor="edit-partnerMobile" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Mobile Number (เบอร์มือถือ)
              </label>
              <input
                id="edit-partnerMobile"
                type="tel"
                value={editForm.partnerMobile}
                onChange={(event) => setEditForm((prev) => ({ ...prev, partnerMobile: event.target.value }))}
                className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[var(--brand)]"
              />
            </div>
            <div>
              <label htmlFor="edit-partnerEmail" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Email (อีเมล)
              </label>
              <input
                id="edit-partnerEmail"
                type="email"
                value={editForm.partnerEmail}
                onChange={(event) => setEditForm((prev) => ({ ...prev, partnerEmail: event.target.value }))}
                className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[var(--brand)]"
              />
            </div>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-1.5 flex-1 rounded-full bg-[#0a0a0a] hover:bg-[#ff5c00] text-white text-sm font-medium px-4 py-2.5 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>Save Changes</span>
              </button>
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-full border border-[var(--border)] px-4 py-2.5 text-sm bg-white hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* User Table */}
      <section className="rounded-xl border border-[var(--border)] bg-white overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-lg font-semibold">Registered Portal Accounts</h2>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">
              Edit roles, reset passwords, or remove accounts. At least one administrator must remain.
            </p>
          </div>
          <span className="text-xs font-medium text-[var(--text-muted)]">
            {users.length} account{users.length !== 1 ? "s" : ""}
          </span>
        </div>

        {loading ? (
          <div className="px-6 py-10 flex items-center justify-center text-sm text-[var(--text-muted)]">
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
            Loading accounts from database…
          </div>
        ) : users.length === 0 ? (
          <p className="px-6 py-8 text-sm text-[var(--text-muted)]">No accounts found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-[var(--bg-subtle)] text-left text-xs uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-6 py-3 font-semibold">Username</th>
                  <th className="px-6 py-3 font-semibold">Role</th>
                  <th className="px-6 py-3 font-semibold">Organization / Partner</th>
                  <th className="px-6 py-3 font-semibold">Contact</th>
                  <th className="px-6 py-3 font-semibold">Updated</th>
                  <th className="px-6 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const isSelf = currentUsername && user.username === currentUsername;
                  const isConfirming = confirmDeleteId === user.id;

                  return (
                    <tr key={user.id} className="border-t border-[var(--border)] hover:bg-[var(--bg-subtle)]/40">
                      <td className="px-6 py-4 font-semibold text-[var(--text)]">
                        <div className="flex items-center gap-2">
                          <span>{user.username}</span>
                          {isSelf && (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--text-secondary)]">
                              You
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                            user.role === "admin"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          {user.role === "admin" && <Shield className="w-3 h-3" />}
                          {user.role === "admin" ? "Administrator" : "User"}
                        </span>
                      </td>
                      <td className="px-6 py-4">{user.partnerName || "—"}</td>
                      <td className="px-6 py-4 text-[var(--text-secondary)]">
                        <div>{user.partnerContact || "—"}</div>
                        {user.partnerEmail && (
                          <div className="text-xs text-[var(--text-muted)]">{user.partnerEmail}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs text-[var(--text-secondary)]">
                        {new Date(user.updatedAt).toLocaleString("en-GB")}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(user)}
                            className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:border-[#0a0a0a] transition-colors cursor-pointer"
                          >
                            Edit
                          </button>
                          {isConfirming && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDelete(user)}
                            disabled={submitting || Boolean(isSelf)}
                            title={isSelf ? "You cannot delete your active session account" : "Delete user"}
                            className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                              isConfirming
                                ? "border-rose-600 bg-rose-600 text-white hover:bg-rose-700"
                                : "border-rose-200 text-rose-600 hover:bg-rose-50"
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {isConfirming ? "Confirm" : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
