"use client";

import { useState } from "react";
import { Info, Pencil, Trash2, Pin } from "lucide-react";

interface AnnouncementItem {
  id: string;
  title: string;
  category: string;
  content: string;
  isPriority: boolean;
  publishedAt?: string | null;
}

const formatHariTanggal = (iso?: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
};

const splitContent = (raw: string) => {
  const idx = raw.indexOf("\n[LAMPIRAN]");
  if (idx === -1) return { text: raw, attachment: null as string | null };
  return { text: raw.slice(0, idx), attachment: raw.slice(idx + 11).trim() };
};

export function AnnouncementEditor({ initialItems }: { initialItems: AnnouncementItem[] }) {
  const [items, setItems] = useState<AnnouncementItem[]>(initialItems);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: "", category: "Umum", content: "", isPriority: false, publishedAt: "" });
  const [file, setFile] = useState<File | null>(null);
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");

  function updateDatePart(d: string, m: string, y: string) {
    setDay(d);
    setMonth(m);
    setYear(y);
    if (d && m && y) {
      setForm((prev) => ({ ...prev, publishedAt: `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}` }));
    }
  }

  function handleManualDate(iso: string) {
    setForm((prev) => ({ ...prev, publishedAt: iso }));
    if (iso && iso.includes("-")) {
      const [y, m, d] = iso.split("-");
      setYear(y || "");
      setMonth(m ? String(Number(m)) : "");
      setDay(d ? String(Number(d)) : "");
    } else {
      setYear("");
      setMonth("");
      setDay("");
    }
  }
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ title: "", category: "Umum", content: "", isPriority: false, publishedAt: "" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const fd = new FormData();
    fd.append("title", form.title);
    fd.append("category", form.category);
    fd.append("content", form.content);
    fd.append("isPriority", String(form.isPriority));
    if (form.publishedAt) fd.append("publishedAt", form.publishedAt);
    if (file) fd.append("file", file);

    const res = await fetch("/api/announcements", {
      method: "POST",
      body: fd,
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal menerbitkan pengumuman" });
      return;
    }
    setItems([json.data, ...items]);
    setForm({ title: "", category: "Umum", content: "", isPriority: false, publishedAt: "" });
    setFile(null);
    setDay("");
    setMonth("");
    setYear("");
    setShowCreate(false);
    setMsg({ type: "ok", text: "Pengumuman berhasil diterbitkan." });
  }

  function startEdit(item: AnnouncementItem) {
    setEditingId(item.id);
    setEditForm({
      title: item.title,
      category: item.category,
      content: item.content,
      isPriority: item.isPriority,
      publishedAt: item.publishedAt ? String(item.publishedAt).slice(0, 10) : "",
    });
  }

  async function handleSaveEdit(id: string) {
    setSaving(true);
    setMsg(null);
    const res = await fetch(`/api/announcements/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editForm),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal memperbarui pengumuman" });
      return;
    }
    setItems(items.map((x) => (x.id === id ? json.data : x)));
    setEditingId(null);
    setMsg({ type: "ok", text: "Pengumuman diperbarui." });
  }

  async function handleDelete(id: string, title: string) {
    if (!window.confirm(`Hapus pengumuman "${title}"?`)) return;
    setMsg(null);
    const res = await fetch(`/api/announcements/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json();
      setMsg({ type: "err", text: json.error || "Gagal menghapus pengumuman" });
      return;
    }
    setItems(items.filter((x) => x.id !== id));
    setMsg({ type: "ok", text: "Pengumuman dihapus." });
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-sm font-extrabold flex items-center gap-2">
          <Info className="w-4 h-4 text-purple-300" />
          Editorial Informasi & Pengumuman
        </h2>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="px-3.5 py-2 rounded-xl bg-[#F01825] hover:bg-[#d1121e] text-xs font-bold text-white"
        >
          {showCreate ? "Tutup Form" : "+ Tambah Informasi"}
        </button>
      </div>

      {msg && (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs font-bold border ${
            msg.type === "ok"
              ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
              : "bg-red-950/80 border-[#F01825] text-red-100"
          }`}
        >
          {msg.text}
        </div>
      )}

      {showCreate && (
      <form onSubmit={handleCreate} className="rounded-2xl bg-[#071e1a] border border-emerald-500/30 p-4 space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            required
            placeholder="Judul pengumuman..."
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-sm text-white placeholder:text-[#6c8a84]"
          />
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-sm text-white"
          >
            <option value="Informasi">Informasi</option>
            <option value="Unggulan">Unggulan</option>
            <option value="Umum">Umum</option>
            <option value="Kerja Bakti">Kerja Bakti</option>
            <option value="Keamanan">Keamanan</option>
            <option value="Rapat">Rapat</option>
            <option value="Penting">Penting</option>
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-xs text-[#9fb7b2] block">
            Tanggal / Jadwal Kegiatan (pilih otomatis atau ketik manual)
          </label>
          <div className="grid grid-cols-3 gap-2">
            <select
              value={day}
              onChange={(e) => updateDatePart(e.target.value, month, year)}
              className="rounded-xl bg-[#03110F] border border-white/15 px-2.5 py-2 text-xs text-white"
            >
              <option value="">Tanggal</option>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={String(d)}>{d}</option>
              ))}
            </select>
            <select
              value={month}
              onChange={(e) => updateDatePart(day, e.target.value, year)}
              className="rounded-xl bg-[#03110F] border border-white/15 px-2.5 py-2 text-xs text-white"
            >
              <option value="">Bulan</option>
              {["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"].map((n, idx) => (
                <option key={n} value={String(idx + 1)}>{n}</option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => updateDatePart(day, month, e.target.value)}
              className="rounded-xl bg-[#03110F] border border-white/15 px-2.5 py-2 text-xs text-white"
            >
              <option value="">Tahun</option>
              {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 1 + i).map((y) => (
                <option key={y} value={String(y)}>{y}</option>
              ))}
            </select>
          </div>
          <input
            type="date"
            aria-label="Tanggal / Jadwal Kegiatan (manual)"
            value={form.publishedAt}
            onChange={(e) => handleManualDate(e.target.value)}
            className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-sm text-white"
          />
        </div>
        <textarea
          required
          rows={3}
          placeholder="Isi pengumuman / informasi warga..."
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-sm text-white placeholder:text-[#6c8a84]"
        />
        <div>
          <label className="text-xs text-[#9fb7b2] block mb-1">
            Lampiran (opsional: Gambar, PDF Surat Edaran, PowerPoint, DOC)
          </label>
          <input
            type="file"
            accept="image/*,.pdf,.ppt,.pptx,.doc,.docx,.bmp,.gif"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-xs text-white file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-purple-700 file:text-white file:font-bold"
          />
        </div>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <label className="inline-flex items-center gap-2 text-xs text-[#cbd5e1] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isPriority}
              onChange={(e) => setForm({ ...form, isPriority: e.target.checked })}
            />
            <Pin className="w-3.5 h-3.5 text-amber-300" />
            Sematkan sebagai Prioritas
          </label>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-[#F01825] hover:bg-[#d1121e] text-xs font-bold text-white disabled:opacity-60"
          >
            {saving ? "Menerbitkan..." : "Terbitkan Pengumuman"}
          </button>
        </div>
      </form>
      )}

      <div className="space-y-3">
        {items.map((item, idx) => (
          <div key={item.id} className="space-y-2">
            {idx === 1 && (
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7b9993] pt-2">
                Riwayat Informasi Sebelumnya
              </p>
            )}
            <div
              className={`rounded-2xl p-3.5 space-y-2 border ${
                idx === 0
                  ? "bg-[#0a2923] border-emerald-500/45 shadow-lg shadow-emerald-950/30"
                  : "bg-[#071e1a] border-white/10 opacity-90"
              }`}
            >
            {editingId === item.id ? (
              <div className="space-y-2">
                <input
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                />
                <input
                  type="date"
                  aria-label="Edit Tanggal"
                  value={editForm.publishedAt}
                  onChange={(e) => setEditForm({ ...editForm, publishedAt: e.target.value })}
                  className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                />
                <textarea
                  rows={2}
                  value={editForm.content}
                  onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                  className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                />
                <div className="flex gap-2 justify-end">
                  <button type="button" onClick={() => setEditingId(null)} className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-semibold">
                    Batal
                  </button>
                  <button type="button" disabled={saving} onClick={() => handleSaveEdit(item.id)} className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-bold">
                    Simpan
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#3b3556] text-purple-100 mb-1">
                      {item.isPriority && <Pin className="w-2.5 h-2.5" />}
                      {item.category}
                    </span>
                    <p className="font-bold text-sm">{item.title}</p>
                    {item.publishedAt && (
                      <p className="text-[11px] text-[#7b9993]">
                        {formatHariTanggal(item.publishedAt)}
                      </p>
                    )}
                    <p className="text-xs text-[#9fb7b2] mt-0.5">{splitContent(item.content).text}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => startEdit(item)} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white">
                      <Pencil className="w-3 h-3" /> Edit
                    </button>
                    <button type="button" onClick={() => handleDelete(item.id, item.title)} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-900/60 hover:bg-[#F01825] text-[11px] font-bold text-red-100">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                {splitContent(item.content).attachment && (
                  /\.(jpe?g|png|webp|gif|bmp)$/i.test(splitContent(item.content).attachment!) ? (
                    <div className="flex justify-center pt-1">
                      <a href={splitContent(item.content).attachment!} target="_blank" rel="noreferrer" className="inline-block max-w-full">
                        <img
                          src={splitContent(item.content).attachment!}
                          alt={item.title}
                          className="w-auto max-w-full h-auto max-h-[360px] rounded-xl border border-white/10 object-contain bg-[#03110F] hover:opacity-90 transition"
                        />
                      </a>
                    </div>
                  ) : /\.pdf$/i.test(splitContent(item.content).attachment!) ? (
                    <div className="space-y-1.5 pt-1 flex flex-col items-center">
                      <iframe
                        src={splitContent(item.content).attachment!}
                        title={item.title}
                        className="w-full max-w-2xl aspect-[4/3] max-h-[520px] rounded-xl border border-white/10 bg-white"
                      />
                      <a href={splitContent(item.content).attachment!} target="_blank" rel="noreferrer" className="inline-block text-[11px] font-bold text-emerald-300 underline">
                        Buka PDF Ukuran Penuh
                      </a>
                    </div>
                  ) : (
                    <a
                      href={splitContent(item.content).attachment!}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-emerald-300"
                    >
                      📄 Preview / Unduh {splitContent(item.content).attachment!.split("/").pop()}
                    </a>
                  )
                )}
              </div>
            )}
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-4 text-xs text-[#9fb7b2]">
            Belum ada pengumuman yang diterbitkan.
          </div>
        )}
      </div>
    </section>
  );
}
