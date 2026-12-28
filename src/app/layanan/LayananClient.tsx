"use client";

import { useState } from "react";
import { FileText, Send } from "lucide-react";
import { formatTanggalIndonesia, SERVICE_STATUS_LABELS } from "@/lib/utils";

interface ServiceTypeItem {
  id: string;
  name: string;
  description: string | null;
}

interface ResidentOption {
  id: string;
  fullName: string;
}

interface RequestItem {
  id: string;
  requestNumber: string;
  serviceName: string;
  residentName: string;
  purpose: string;
  status: string;
  submittedAt: string;
}

export function LayananClient({
  serviceTypes,
  residents,
  initialRequests,
}: {
  serviceTypes: ServiceTypeItem[];
  residents: ResidentOption[];
  initialRequests: RequestItem[];
}) {
  const [requests, setRequests] = useState(initialRequests);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [form, setForm] = useState({
    serviceTypeId: serviceTypes[0]?.id ?? "",
    residentId: residents[0]?.id ?? "",
    purpose: "",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal mengajukan surat" });
      return;
    }
    const sName = serviceTypes.find((s) => s.id === form.serviceTypeId)?.name ?? "Surat";
    const rName = residents.find((r) => r.id === form.residentId)?.fullName ?? "Warga";
    setRequests([
      {
        id: json.data.id,
        requestNumber: json.data.requestNumber,
        serviceName: sName,
        residentName: rName,
        purpose: json.data.purpose,
        status: json.data.status,
        submittedAt: json.data.submittedAt,
      },
      ...requests,
    ]);
    setMsg({ type: "ok", text: `Permohonan terkirim! Nomor: ${json.data.requestNumber}` });
    setForm({ ...form, purpose: "" });
  }

  return (
    <div className="px-4 lg:px-8 pt-6 space-y-6">
      <div>
        <h1 className="text-xl font-extrabold flex items-center gap-2">
          <FileText className="w-5 h-5 text-cyan-400" />
          Surat Pengantar / Keterangan
        </h1>
        <p className="text-xs text-[#9fb7b2]">
          Surat pengantar RT untuk keperluan administrasi kelurahan atau instansi terkait.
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
        <select
          required
          value={form.serviceTypeId}
          onChange={(e) => setForm({ ...form, serviceTypeId: e.target.value })}
          className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white"
        >
          {serviceTypes.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          required
          value={form.residentId}
          onChange={(e) => setForm({ ...form, residentId: e.target.value })}
          className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white"
        >
          {residents.map((r) => (
            <option key={r.id} value={r.id}>
              {r.fullName}
            </option>
          ))}
        </select>

        <textarea
          required
          rows={3}
          placeholder="Keperluan pengajuan surat..."
          value={form.purpose}
          onChange={(e) => setForm({ ...form, purpose: e.target.value })}
          className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
        />

        <button
          disabled={saving}
          type="submit"
          className="w-full py-3 rounded-xl bg-[#175c6e] hover:bg-[#1e748b] text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <Send className="w-4 h-4" />
          {saving ? "Mengajukan..." : "Ajukan Surat Pengantar"}
        </button>
      </form>

      <section className="space-y-2.5">
        <h2 className="text-sm font-extrabold">Daftar Permohonan Surat</h2>
        {requests.length === 0 ? (
          <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-6 text-center text-xs text-[#9fb7b2]">
            Belum ada permohonan surat.
          </div>
        ) : (
          requests.map((r) => (
            <div key={r.id} className="rounded-2xl bg-[#071e1a] border border-white/10 p-4 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-[#9fb7b2]">{r.requestNumber}</span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-900/50 text-cyan-200 border border-cyan-500/30">
                  {SERVICE_STATUS_LABELS[r.status] ?? r.status}
                </span>
              </div>
              <p className="font-bold text-sm">{r.serviceName}</p>
              <p className="text-xs text-[#b7ccc7]">{r.residentName} · {r.purpose}</p>
              <p className="text-[11px] text-[#7b9993]">{formatTanggalIndonesia(r.submittedAt)}</p>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
