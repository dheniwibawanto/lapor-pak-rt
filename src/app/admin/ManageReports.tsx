"use client";

import { useState } from "react";
import { CheckCircle2, Clock, MessageSquare, Send, XCircle } from "lucide-react";
import { formatTanggalIndonesia, REPORT_STATUS_LABELS } from "@/lib/utils";

export interface AdminReportItem {
  id: string;
  ticketNumber: string;
  title: string;
  type: string;
  categoryName: string;
  description: string;
  locationText: string | null;
  status: string;
  createdAt: string;
  latestNote: string | null;
}

export function ManageReports({ initialItems }: { initialItems: AdminReportItem[] }) {
  const [items, setItems] = useState<AdminReportItem[]>(initialItems);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function updateStatus(id: string, status: "diproses" | "selesai" | "ditolak") {
    const note = (notes[id] ?? "").trim();
    if (status === "selesai" && !note) {
      setMsg({ type: "err", text: "Tuliskan jawaban / tanggapan sebelum menandai laporan selesai." });
      return;
    }

    setSavingId(id);
    setMsg(null);
    const res = await fetch(`/api/reports/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, note: note || undefined }),
    });
    const json = await res.json();
    setSavingId(null);

    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal memperbarui status laporan" });
      return;
    }

    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              latestNote: note || item.latestNote,
            }
          : item
      )
    );
    setMsg({
      type: "ok",
      text: `Laporan berhasil diperbarui menjadi "${REPORT_STATUS_LABELS[status] ?? status}".`,
    });
    if (status === "selesai") {
      setExpandedId(null);
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#F01825]" />
          Laporan Masuk Terbaru (Verifikasi & Tanggapan)
        </h2>
        <span className="text-[11px] text-[#9fb7b2]">{items.length} laporan</span>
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
          Belum ada laporan masuk.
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
                    <p className="text-[11px] font-mono text-[#7b9993]">{r.ticketNumber}</p>
                    <p className="font-bold text-sm text-white truncate">{r.title}</p>
                    <p className="text-xs text-[#9fb7b2]">
                      {r.categoryName} · {formatTanggalIndonesia(r.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                      isDone
                        ? "bg-emerald-900/60 text-emerald-300 border border-emerald-500/30"
                        : r.status === "ditolak"
                        ? "bg-red-900/60 text-red-300 border border-red-500/30"
                        : "bg-amber-900/60 text-amber-300 border border-amber-500/30"
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : r.status === "ditolak" ? (
                      <XCircle className="w-3 h-3" />
                    ) : (
                      <Clock className="w-3 h-3" />
                    )}
                    {REPORT_STATUS_LABELS[r.status] ?? r.status}
                  </span>
                </button>

                {r.latestNote && !isOpen && (
                  <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/20 px-3 py-2 text-xs text-emerald-200">
                    <span className="font-bold">Tanggapan:</span> {r.latestNote}
                  </div>
                )}

                {isOpen && (
                  <div className="pt-3 border-t border-white/10 space-y-3 text-xs">
                    <div className="space-y-1 text-[#d4e6e1]">
                      {r.locationText && (
                        <p>
                          <span className="text-[#7b9993]">Lokasi:</span> {r.locationText}
                        </p>
                      )}
                      <p className="whitespace-pre-line rounded-xl bg-[#03110F] border border-white/10 p-3">
                        {r.description}
                      </p>
                    </div>

                    {r.latestNote && (
                      <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/25 px-3 py-2 text-emerald-200">
                        <p className="font-bold mb-0.5">Tanggapan Sebelumnya:</p>
                        <p>{r.latestNote}</p>
                      </div>
                    )}

                    <div className="space-y-2">
                      <label className="block font-semibold text-white/90">
                        Jawaban / Tanggapan Pengurus RT
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Tuliskan jawaban, tindak lanjut, atau konfirmasi penyelesaian..."
                        value={notes[r.id] ?? ""}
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
                        Tanggapi & Tandai Selesai
                      </button>
                      <button
                        type="button"
                        disabled={savingId === r.id}
                        onClick={() => updateStatus(r.id, "diproses")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold disabled:opacity-60"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Proses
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
