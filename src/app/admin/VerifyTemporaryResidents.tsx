"use client";

import { useState } from "react";
import { CheckCircle2, Clock, ShieldCheck, Trash2, Pencil, FileText, ExternalLink } from "lucide-react";

interface TemporaryRow {
  id: string;
  fullName: string;
  phone: string | null;
  address: string | null;
  ktpUrl: string | null;
  kkUrl: string | null;
  verificationStatus: string;
}

function FilePreview({ url, label }: { url: string | null; label: string }) {
  if (!url) return <span className="text-[11px] text-[#7b9993]">{label}: Belum ada</span>;
  const isPdf = url.toLowerCase().endsWith(".pdf");
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group inline-flex flex-col gap-1 rounded-xl border border-white/15 bg-[#03110F] p-1.5 hover:border-amber-400/60 transition-colors"
    >
      {isPdf ? (
        <div className="w-24 h-16 rounded-lg bg-white/5 flex flex-col items-center justify-center text-amber-300">
          <FileText className="w-6 h-6" />
          <span className="text-[10px] font-bold">PDF</span>
        </div>
      ) : (
        <img src={url} alt={label} className="w-24 h-16 rounded-lg object-cover" />
      )}
      <span className="text-[10px] font-bold text-white/90 inline-flex items-center gap-1 justify-center">
        {label}
        <ExternalLink className="w-2.5 h-2.5 text-amber-300" />
      </span>
    </a>
  );
}

export function VerifyTemporaryResidents({
  initialItems,
}: {
  initialItems: TemporaryRow[];
}) {
  const [items, setItems] = useState(initialItems);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [form, setForm] = useState({ fullName: "", phone: "", address: "" });
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  function startEdit(r: TemporaryRow) {
    setEditingId(editingId === r.id ? null : r.id);
    setMsg(null);
    setForm({
      fullName: r.fullName,
      phone: r.phone ?? "",
      address: r.address ?? "",
    });
  }

  async function handleSaveEdit(id: string) {
    setSavingId(id);
    setMsg(null);
    const res = await fetch(`/api/warga-sementara/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "edit", ...form }),
    });
    const json = await res.json();
    setSavingId(null);
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal memperbarui data" });
      return;
    }
    setItems((prev) => prev.map((r) => (r.id === id ? { ...r, ...json.data } : r)));
    setEditingId(null);
    setMsg({ type: "ok", text: `Data warga sementara "${json.data.fullName}" berhasil diperbarui.` });
  }

  async function handleVerify(id: string) {
    setVerifyingId(id);
    setMsg(null);
    const res = await fetch(`/api/warga-sementara/${id}`, { method: "PATCH" });
    setVerifyingId(null);
    if (!res.ok) return;
    setItems((prev) =>
      prev.map((r) => (r.id === id ? { ...r, verificationStatus: "selesai" } : r))
    );
    setMsg({ type: "ok", text: "Data warga sementara berhasil diverifikasi (Selesai)." });
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Hapus data warga sementara "${name}" secara permanen?`)) return;
    setMsg(null);
    const res = await fetch(`/api/warga-sementara/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal menghapus data" });
      return;
    }
    setItems((prev) => prev.filter((r) => r.id !== id));
    setMsg({ type: "ok", text: json.message || "Data berhasil dihapus." });
  }

  return (
    <section className="space-y-2.5">
      <h2 className="text-sm font-extrabold">
        Data Warga Sementara Masuk ({items.length})
      </h2>

      {msg && (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs font-bold border ${
            msg.type === "ok"
              ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
              : "bg-red-950/80 border-[#F01825] text-red-100 animate-pulse"
          }`}
        >
          {msg.text}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-5 text-center text-xs text-[#9fb7b2]">
          Belum ada pendaftaran warga sementara yang masuk.
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((r) => {
            const isDone = r.verificationStatus === "selesai";
            return (
              <div
                key={r.id}
                className="rounded-2xl bg-[#071e1a] border border-amber-500/25 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <p className="font-bold text-sm truncate">{r.fullName}</p>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-950 text-amber-300 border border-amber-500/40 shrink-0">
                      Warga Sementara
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        isDone
                          ? "bg-emerald-900/60 text-emerald-300 border-emerald-500/30"
                          : "bg-amber-900/60 text-amber-300 border-amber-500/30"
                      }`}
                    >
                      {isDone ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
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
                  No. HP: {r.phone || "-"} · Alamat/Kost: {r.address || "-"}
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <FilePreview url={r.ktpUrl} label="Preview KTP" />
                  <FilePreview url={r.kkUrl} label="Preview KK" />
                </div>

                {editingId === r.id && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="grid sm:grid-cols-3 gap-2">
                      <input
                        placeholder="Nama lengkap"
                        value={form.fullName}
                        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="No. HP"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Alamat / Kost"
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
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
                        className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-bold disabled:opacity-60"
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
