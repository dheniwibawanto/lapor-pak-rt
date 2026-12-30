"use client";

import { useState } from "react";
import { Megaphone, Send, CheckCircle2, Clock } from "lucide-react";
import { formatTanggalIndonesia, REPORT_STATUS_LABELS } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
}

interface ReportItem {
  id: string;
  ticketNumber: string;
  title: string;
  type: string;
  status: string;
  priority: string;
  categoryName: string;
  locationText: string | null;
  description?: string;
  createdAt: string;
  latestNote?: string | null;
}

const maskText = (val: string) => {
  const s = val.trim();
  if (s.length <= 4) return "*".repeat(Math.max(s.length, 3));
  return `${s.slice(0, 2)}${"*".repeat(Math.min(s.length - 4, 8))}${s.slice(-2)}`;
};

export function LaporClient({
  categories,
  initialReports,
}: {
  categories: Category[];
  initialReports: ReportItem[];
}) {
  const [reports, setReports] = useState(initialReports);
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [form, setForm] = useState({
    type: "keluhan",
    categoryId: categories[0]?.id ?? "",
    reporterName: "",
    reporterNik: "",
    title: "",
    description: "",
    locationText: "",
    priority: "sedang",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const fullDescription = `[PELAPOR: ${form.reporterName.trim()} | NIK: ${form.reporterNik.trim()}]\n${form.description}`;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: form.type,
        categoryId: form.categoryId,
        reporterNik: form.reporterNik.trim(),
        title: form.title,
        description: fullDescription,
        locationText: form.locationText,
        priority: form.priority,
      }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal mengirim laporan" });
      return;
    }
    const catName =
      categories.find((c) => c.id === form.categoryId)?.name ??
      (form.type === "aspirasi" ? "Aspirasi" : "Keluhan");
    setReports([
      {
        id: json.data.id,
        ticketNumber: json.data.ticketNumber,
        title: json.data.title,
        type: json.data.type,
        status: json.data.status,
        priority: json.data.priority,
        categoryName: catName,
        locationText: json.data.locationText,
        description: form.description,
        createdAt: json.data.createdAt,
      },
      ...reports,
    ]);
    setMsg({
      type: "ok",
      text: `Laporan terkirim! Pelapor: ${maskText(form.reporterName)} (${maskText(form.reporterNik)}) • Nomor tiket: ${json.data.ticketNumber}`,
    });
    setForm({ ...form, reporterName: "", reporterNik: "", title: "", description: "", locationText: "" });
  }

  return (
    <div className="px-4 lg:px-8 pt-6 space-y-6">
      <div>
        <h1 className="text-xl font-extrabold flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#F01825]" />
          Buat Laporan & Keluhan
        </h1>
        <p className="text-xs text-[#9fb7b2]">
          Sampaikan keluhan atau aspirasi Anda langsung ke pengurus RT
        </p>
      </div>

      {msg && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-medium border ${
            msg.type === "ok"
              ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
              : "bg-red-950/60 border-red-500/40 text-red-200"
          }`}
        >
          {msg.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-2xl bg-[#071e1a] border border-white/10 p-4 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          {[
            { v: "keluhan", l: "Keluhan" },
            { v: "aspirasi", l: "Aspirasi" },
          ].map((t) => (
            <button
              key={t.v}
              type="button"
              onClick={() => setForm({ ...form, type: t.v })}
              className={`py-2 rounded-xl text-xs font-bold border ${
                form.type === t.v
                  ? "bg-[#7f1017] border-[#F01825] text-white"
                  : "bg-[#03110F] border-white/10 text-[#9fb7b2]"
              }`}
            >
              {t.l}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <input
            required
            placeholder="Nama Pelapor *"
            value={form.reporterName}
            onChange={(e) => setForm({ ...form, reporterName: e.target.value })}
            className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
          />
          <input
            required
            minLength={16}
            maxLength={16}
            placeholder="NIK Pelapor (16 digit) *"
            value={form.reporterNik}
            onChange={(e) => setForm({ ...form, reporterNik: e.target.value.replace(/\D/g, "") })}
            className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
          />
        </div>

        <input
          required
          placeholder="Judul singkat laporan"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
        />

        <input
          placeholder="Lokasi kejadian (opsional)"
          value={form.locationText}
          onChange={(e) => setForm({ ...form, locationText: e.target.value })}
          className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
        />

        <textarea
          required
          rows={3}
          placeholder="Jelaskan detail keluhan atau aspirasi Anda..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
        />

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 rounded-xl bg-[#F01825] hover:bg-[#d1121e] text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <Send className="w-4 h-4" />
          {saving ? "Mengirim..." : "Kirim Laporan"}
        </button>
      </form>

      <section className="space-y-2.5">
        <h2 className="text-sm font-extrabold">Riwayat Laporan Terbaru</h2>
        {reports.map((r) => {
          const isOpen = expandedTicketId === r.id;
          return (
            <div key={r.id} className="rounded-2xl bg-[#071e1a] border border-white/10 overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandedTicketId(isOpen ? null : r.id)}
                className="w-full p-4 flex items-center justify-between gap-2 text-left hover:bg-white/5 transition-colors"
              >
                <p className="text-sm font-mono font-bold text-white">{r.ticketNumber}</p>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                    r.status === "selesai"
                      ? "bg-emerald-900/60 text-emerald-300 border border-emerald-500/30"
                      : "bg-amber-900/60 text-amber-300 border border-amber-500/30"
                  }`}
                >
                  {r.status === "selesai" ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <Clock className="w-3 h-3" />
                  )}
                  {REPORT_STATUS_LABELS[r.status] ?? r.status}
                </span>
              </button>
              {isOpen && (
                <div className="px-4 pb-4 pt-2 border-t border-white/10 space-y-2 text-xs text-[#9fb7b2]">
                  <p>
                    <span className="text-[#7b9993]">Jenis:</span> {r.categoryName} ·{" "}
                    {formatTanggalIndonesia(r.createdAt)}
                  </p>
                  <p>
                    <span className="text-[#7b9993]">Status:</span>{" "}
                    {REPORT_STATUS_LABELS[r.status] ?? r.status}
                  </p>
                  {r.locationText && (
                    <p>
                      <span className="text-[#7b9993]">Lokasi:</span> {r.locationText}
                    </p>
                  )}
                  <div className="rounded-xl bg-[#03110F] border border-white/10 p-3 text-[#d4e6e1] space-y-1">
                    <p className="font-bold text-white">{r.title}</p>
                    {r.description && (
                      <p className="whitespace-pre-line">{r.description}</p>
                    )}
                  </div>
                  {r.latestNote ? (
                    <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/25 p-3 text-emerald-200">
                      <p className="font-bold mb-0.5">Tanggapan Pengurus RT:</p>
                      <p>{r.latestNote}</p>
                    </div>
                  ) : (
                    <p className="italic text-[#7b9993]">Belum ada tanggapan dari pengurus RT.</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
