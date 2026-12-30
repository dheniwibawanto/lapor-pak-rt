"use client";

import { useState } from "react";
import { CheckCircle2, Clock, FileText, XCircle } from "lucide-react";
import { formatTanggalIndonesia, SERVICE_STATUS_LABELS } from "@/lib/utils";

export interface AdminServiceItem {
  id: string;
  requestNumber: string;
  serviceName: string;
  residentName: string;
  purpose: string;
  status: string;
  notes: string | null;
  submittedAt: string;
}

export function ManageServices({ initialItems }: { initialItems: AdminServiceItem[] }) {
  const [items, setItems] = useState<AdminServiceItem[]>(initialItems);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function updateStatus(id: string, status: "disetujui" | "selesai" | "ditolak") {
    const note = (notes[id] ?? "").trim();
    setSavingId(id);
    setMsg(null);
    const res = await fetch(`/api/services/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, notes: note || undefined }),
    });
    const json = await res.json();
    setSavingId(null);

    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal memperbarui status surat" });
      return;
    }

    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              notes: note || item.notes,
            }
          : item
      )
    );
    setMsg({
      type: "ok",
      text: `Status permohonan surat diperbarui menjadi "${SERVICE_STATUS_LABELS[status] ?? status}".`,
    });
    if (status === "selesai") {
      setExpandedId(null);
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold flex items-center gap-2">
          <FileText className="w-4 h-4 text-cyan-400" />
          Surat & Layanan (Konfirmasi Pengurus)
        </h2>
        <span className="text-[11px] text-[#9fb7b2]">{items.length} permohonan</span>
      </div>

      {msg && (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs font-medium border ${
            msg.type === "ok"
              ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
              : "bg-red-950/60 border-red-500/40 text-red-200"
          }`}
        >
          {msg.text}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-6 text-center text-xs text-[#9fb7b2]">
          Belum ada permohonan surat masuk.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((r) => {
            const isOpen = expandedId === r.id;
            const isDone = r.status === "selesai";
            return (
              <div
                key={r.id}
                className="rounded-2xl bg-[#071e1a] border border-white/10 p-4 space-y-3"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : r.id)}
                  className="w-full text-left flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[11px] font-mono text-[#7b9993]">{r.requestNumber}</p>
                    <p className="font-bold text-sm text-white truncate">{r.serviceName}</p>
                    <p className="text-xs text-[#9fb7b2]">
                      {r.residentName} · {formatTanggalIndonesia(r.submittedAt)}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                      isDone
                        ? "bg-emerald-900/60 text-emerald-300 border border-emerald-500/30"
                        : r.status === "ditolak"
                        ? "bg-red-900/60 text-red-300 border border-red-500/30"
                        : "bg-cyan-900/60 text-cyan-200 border border-cyan-500/30"
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : r.status === "ditolak" ? (
                      <XCircle className="w-3 h-3" />
                    ) : (
                      <Clock className="w-3 h-3" />
                    )}
                    {SERVICE_STATUS_LABELS[r.status] ?? r.status}
                  </span>
                </button>

                {r.notes && !isOpen && (
                  <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/20 px-3 py-2 text-xs text-emerald-200">
                    <span className="font-bold">Catatan:</span> {r.notes}
                  </div>
                )}

                {isOpen && (
                  <div className="pt-3 border-t border-white/10 space-y-3 text-xs">
                    <div className="rounded-xl bg-[#03110F] border border-white/10 p-3 text-[#d4e6e1]">
                      <span className="text-[#7b9993] block mb-0.5">Keperluan:</span>
                      <p className="whitespace-pre-line">{r.purpose}</p>
                    </div>

                    <div className="space-y-2">
                      <label className="block font-semibold text-white/90">
                        Catatan Pengurus RT (opsional)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Mis: Surat siap diambil di rumah Pak RT..."
                        value={notes[r.id] ?? r.notes ?? ""}
                        onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                        className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-xs text-white placeholder:text-[#6c8a84]"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={savingId === r.id}
                        onClick={() => updateStatus(r.id, "selesai")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Selesai Dilayani
                      </button>
                      <button
                        type="button"
                        disabled={savingId === r.id}
                        onClick={() => updateStatus(r.id, "disetujui")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-700 hover:bg-cyan-600 text-white text-xs font-bold disabled:opacity-60"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        Setujui / Proses
                      </button>
                      <button
                        type="button"
                        disabled={savingId === r.id}
                        onClick={() => updateStatus(r.id, "ditolak")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-900/70 hover:bg-[#F01825] text-white text-xs font-bold disabled:opacity-60"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Tolak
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
