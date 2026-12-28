"use client";

import { useEffect, useState } from "react";
import { UserPlus, KeyRound, Users, CheckCircle2, Pencil, Trash2 } from "lucide-react";

interface UserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isSuperadmin: boolean;
  memberships: {
    tenant: { rtLabel: string };
    role: { name: string };
  }[];
}

export function UserManagement() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newUser, setNewUser] = useState({
    name: "",
    username: "",
    password: "",
    phone: "",
    roleName: "warga",
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [changingPw, setChangingPw] = useState(false);

  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: "", username: "", phone: "", roleName: "warga" });
  const [savingEdit, setSavingEdit] = useState(false);

  async function loadUsers() {
    setLoading(true);
    const res = await fetch("/api/admin/users");
    if (res.ok) {
      const json = await res.json();
      setUsers(json.data || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setMsg(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUser),
    });
    const json = await res.json();
    setCreating(false);
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal membuat akun" });
      return;
    }
    setMsg({ type: "ok", text: `Akun "${json.data.email}" berhasil dibuat.` });
    setNewUser({ name: "", username: "", password: "", phone: "", roleName: "warga" });
    setShowCreate(false);
    loadUsers();
  }

  async function handleChangePassword(userId: string, username: string) {
    if (newPassword.length < 4) {
      setMsg({ type: "err", text: "Password baru minimal 4 karakter" });
      return;
    }
    setChangingPw(true);
    setMsg(null);
    const res = await fetch(`/api/admin/users/${userId}/password`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: newPassword }),
    });
    const json = await res.json();
    setChangingPw(false);
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal mengganti password" });
      return;
    }
    setMsg({ type: "ok", text: json.message || `Password "${username}" berhasil diubah.` });
    setEditingId(null);
    setNewPassword("");
  }

  function startEdit(u: UserRow) {
    setEditUserId(editUserId === u.id ? null : u.id);
    setEditingId(null);
    setEditForm({
      name: u.name,
      username: u.email,
      phone: u.phone ?? "",
      roleName: u.memberships[0]?.role.name ?? "warga",
    });
  }

  async function handleSaveEdit(userId: string) {
    setSavingEdit(true);
    setMsg(null);
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editForm),
    });
    const json = await res.json();
    setSavingEdit(false);
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal memperbarui akun" });
      return;
    }
    setMsg({ type: "ok", text: json.message || "Akun berhasil diperbarui." });
    setEditUserId(null);
    loadUsers();
  }

  async function handleDelete(userId: string, username: string) {
    if (!window.confirm(`Hapus akun "${username}" secara permanen?`)) return;
    setMsg(null);
    const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal menghapus akun" });
      return;
    }
    setMsg({ type: "ok", text: json.message || `Akun "${username}" berhasil dihapus.` });
    loadUsers();
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold flex items-center gap-2">
          <Users className="w-4 h-4 text-[#F01825]" />
          Manajemen Akun Pengguna (Superadmin)
        </h2>
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F01825] hover:bg-[#d1121e] text-xs font-bold transition-colors"
        >
          <UserPlus className="w-3.5 h-3.5" />
          {showCreate ? "Tutup" : "Buat Akun Warga"}
        </button>
      </div>

      {msg && (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs font-medium border flex items-center gap-2 ${
            msg.type === "ok"
              ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
              : "bg-red-950/60 border-red-500/40 text-red-200"
          }`}
        >
          {msg.type === "ok" && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreate} className="rounded-2xl bg-[#071e1a] border border-white/10 p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase text-[#9fb7b2]">Buat Akun Login Baru</h3>
          <div className="grid sm:grid-cols-2 gap-2.5">
            <input
              required
              placeholder="Nama lengkap warga"
              value={newUser.name}
              onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
              className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-sm text-white placeholder:text-[#6c8a84]"
            />
            <input
              required
              placeholder="Username login (mis: c1046)"
              value={newUser.username}
              onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
              className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-sm text-white placeholder:text-[#6c8a84]"
            />
            <input
              required
              type="text"
              placeholder="Password awal"
              value={newUser.password}
              onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-sm text-white placeholder:text-[#6c8a84]"
            />
            <select
              value={newUser.roleName}
              onChange={(e) => setNewUser({ ...newUser, roleName: e.target.value })}
              className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-sm text-white"
            >
              <option value="warga">Warga</option>
              <option value="petugas">Petugas</option>
              <option value="sekretaris_rt">Sekretaris RT</option>
              <option value="ketua_rt">Ketua RT</option>
              <option value="admin_rt">Admin RT</option>
            </select>
          </div>
          <input
            placeholder="Nomor WhatsApp (opsional)"
            value={newUser.phone}
            onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
            className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-sm text-white placeholder:text-[#6c8a84]"
          />
          <button
            disabled={creating}
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#F01825] hover:bg-[#d1121e] text-sm font-bold disabled:opacity-60"
          >
            {creating ? "Menyimpan..." : "Simpan & Aktifkan Akun"}
          </button>
        </form>
      )}

      {loading ? (
        <div className="h-24 rounded-2xl bg-white/5 animate-pulse" />
      ) : (
        <div className="space-y-2">
          {users.map((u) => {
            const roleLabel = u.isSuperadmin
              ? "superadmin"
              : u.memberships[0]?.role.name ?? "warga";
            const isEditing = editingId === u.id;
            return (
              <div
                key={u.id}
                className="rounded-2xl bg-[#071e1a] border border-white/10 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-sm truncate">{u.name}</p>
                    <p className="text-xs text-[#9fb7b2] font-mono truncate">
                      Login: {u.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white/10 text-white">
                      {roleLabel}
                    </span>
                    <button
                      onClick={() => startEdit(u)}
                      title="Edit akun"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        setEditingId(isEditing ? null : u.id);
                        setEditUserId(null);
                        setNewPassword("");
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#175c6e] hover:bg-[#1e748b] text-[11px] font-bold"
                    >
                      <KeyRound className="w-3 h-3" />
                      PW
                    </button>
                    {!u.isSuperadmin && (
                      <button
                        onClick={() => handleDelete(u.id, u.email)}
                        title="Hapus akun"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-900/60 hover:bg-[#F01825] text-[11px] font-bold text-red-100"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {editUserId === u.id && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input
                        placeholder="Nama lengkap"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Username"
                        value={editForm.username}
                        onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Telepon"
                        value={editForm.phone}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      {!u.isSuperadmin && (
                        <select
                          value={editForm.roleName}
                          onChange={(e) => setEditForm({ ...editForm, roleName: e.target.value })}
                          className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                        >
                          <option value="warga">Warga</option>
                          <option value="petugas">Petugas</option>
                          <option value="sekretaris_rt">Sekretaris RT</option>
                          <option value="ketua_rt">Ketua RT</option>
                          <option value="admin_rt">Admin RT</option>
                        </select>
                      )}
                    </div>
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => setEditUserId(null)}
                        className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-semibold"
                      >
                        Batal
                      </button>
                      <button
                        disabled={savingEdit}
                        onClick={() => handleSaveEdit(u.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-bold disabled:opacity-60"
                      >
                        {savingEdit ? "..." : "Simpan Perubahan"}
                      </button>
                    </div>
                  </div>
                )}

                {isEditing && (
                  <div className="flex gap-2 pt-1 border-t border-white/10">
                    <input
                      type="text"
                      placeholder="Password baru (min. 4 karakter)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="flex-1 rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white placeholder:text-[#6c8a84]"
                    />
                    <button
                      disabled={changingPw}
                      onClick={() => handleChangePassword(u.id, u.email)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#F01825] hover:bg-[#d1121e] text-xs font-bold disabled:opacity-60"
                    >
                      {changingPw ? "..." : "Simpan"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
