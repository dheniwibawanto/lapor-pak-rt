"use client";

import { useState } from "react";
import { CheckCircle2, Clock, ShieldCheck, Pencil, Trash2 } from "lucide-react";

interface PermanentRow {
  id: string;
  fullName: string;
  gender: string | null;
  birthPlace: string | null;
  birthDate: string | null;
  educationLevel: string | null;
  occupation: string | null;
  phone: string | null;
  address: string | null;
  kkLast4: string | null;
  nikLast4: string | null;
  verificationStatus: string;
}

export function VerifyPermanentResidents({
  initialItems,
}: {
  initialItems: PermanentRow[];
}) {
  const [items, setItems] = useState(initialItems);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    kk: "",
    nik: "",
    birthPlace: "",
    birthDate: "",
    gender: "",
    educationLevel: "",
    occupation: "",
    phone: "",
    address: "",
  });

  async function handleVerify(id: string) {
    setVerifyingId(id);
    setMsg(null);
    const res = await fetch(`/api/warga-tetap/${id}/verify`, { method: "PATCH" });
    setVerifyingId(null);
    if (!res.ok) return;
    setItems((prev) =>
      prev.map((r) => (r.id === id ? { ...r, verificationStatus: "selesai" } : r))
    );
    setMsg({ type: "ok", text: "Data warga berhasil diverifikasi (Selesai)." });
  }

  function startEdit(r: PermanentRow) {
    setEditingId(editingId === r.id ? null : r.id);
    setMsg(null);
    setForm({
      fullName: r.fullName,
      kk: r.kkLast4 && r.kkLast4.length === 16 ? r.kkLast4 : "",
      nik: r.nikLast4 && r.nikLast4.length === 16 ? r.nikLast4 : "",
      birthPlace: r.birthPlace ?? "",
      birthDate: r.birthDate ? r.birthDate.slice(0, 10) : "",
      gender: r.gender ?? "",
      educationLevel: r.educationLevel ?? "",
      occupation: r.occupation ?? "",
      phone: r.phone ?? "",
      address: r.address ?? "",
    });
  }

  async function handleSaveEdit(id: string) {
    setSavingId(id);
    setMsg(null);
    const res = await fetch(`/api/warga-tetap/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    setSavingId(null);
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal memperbarui data warga" });
      return;
    }
    setItems((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...json.data } : r))
    );
    setEditingId(null);
    setMsg({ type: "ok", text: `Data warga "${json.data.fullName}" berhasil diperbarui.` });
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Hapus data warga "${name}" secara permanen?`)) return;
    setMsg(null);
    const res = await fetch(`/api/warga-tetap/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal menghapus data warga" });
      return;
    }
    setItems((prev) => prev.filter((r) => r.id !== id));
    setMsg({ type: "ok", text: json.message || `Data warga "${name}" berhasil dihapus.` });
  }

  return (
    <section className="space-y-2.5">
      <h2 className="text-sm font-extrabold">
        Data Warga Tetap Masuk ({items.length})
      </h2>

      {msg && (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs font-bold border ${
            msg.type === "ok"
              ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
              : "bg-red-950/80 border-[#F01825] text-red-100 animate-pulse shadow-[0_0_20px_rgba(240,24,37,0.35)]"
          }`}
        >
          {msg.text}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-5 text-center text-xs text-[#9fb7b2]">
          Belum ada pendaftaran warga tetap yang masuk.
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((r) => {
            const isDone = r.verificationStatus === "selesai";
            const isEditing = editingId === r.id;
            return (
              <div
                key={r.id}
                className="rounded-2xl bg-[#071e1a] border border-emerald-500/20 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <p className="font-bold text-sm truncate">{r.fullName}</p>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-950 text-emerald-300 border border-emerald-500/40 shrink-0">
                      Warga Tetap
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        isDone
                          ? "bg-emerald-900/60 text-emerald-300 border-emerald-500/30"
                          : "bg-amber-900/60 text-amber-300 border-amber-500/30"
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {isDone ? "Selesai (Valid)" : "Menunggu"}
                    </span>
                    {!isDone && (
                      <button
                        disabled={verifyingId === r.id}
                        onClick={() => handleVerify(r.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-[11px] font-bold text-white disabled:opacity-60"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {verifyingId === r.id ? "..." : "Verifikasi"}
                      </button>
                    )}
                    <button
                      onClick={() => startEdit(r)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(r.id, r.fullName)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-900/60 hover:bg-[#F01825] text-[11px] font-bold text-red-100"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-[#b7ccc7]">
                  {r.gender || "-"} · {r.birthPlace || "-"},{" "}
                  {r.birthDate ? new Date(r.birthDate).toLocaleDateString("id-ID") : "-"}
                </p>
                <p className="text-xs text-[#9fb7b2]">
                  Pendidikan: {r.educationLevel || "-"} · Pekerjaan: {r.occupation || "-"}
                </p>
                <p className="text-[11px] text-[#7b9993] font-mono">
                  WA: {r.phone || "-"} · Alamat: {r.address || "-"} · KK: {r.kkLast4 || "-"} · NIK: {r.nikLast4 || "-"}
                </p>

                {isEditing && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input
                        placeholder="Nama lengkap"
                        value={form.fullName}
                        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Alamat / Blok & No. Rumah"
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Nomor KK (16 digit)"
                        maxLength={16}
                        value={form.kk}
                        onChange={(e) => setForm({ ...form, kk: e.target.value.replace(/\D/g, "") })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="NIK (16 digit)"
                        maxLength={16}
                        value={form.nik}
                        onChange={(e) => setForm({ ...form, nik: e.target.value.replace(/\D/g, "") })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Tempat Lahir"
                        value={form.birthPlace}
                        onChange={(e) => setForm({ ...form, birthPlace: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        type="date"
                        value={form.birthDate}
                        onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Pendidikan"
                        value={form.educationLevel}
                        onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Pekerjaan"
                        value={form.occupation}
                        onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="No. WhatsApp"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-semibold"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={savingId === r.id}
                        onClick={() => handleSaveEdit(r.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-bold disabled:opacity-60"
                      >
                        {savingId === r.id ? "..." : "Simpan Perubahan"}
                      </button>
                    </div>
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
