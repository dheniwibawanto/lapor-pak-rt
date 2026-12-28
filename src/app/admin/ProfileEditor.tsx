"use client";

import { useEffect, useState } from "react";
import { Building2, Plus, Trash2, Save, CheckCircle2 } from "lucide-react";

interface RtProfileData {
  title: string;
  description: string[];
  kasUrl: string;
  visi: string;
  misi: string[];
}

export function ProfileEditor() {
  const [data, setData] = useState<RtProfileData | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [newMisi, setNewMisi] = useState("");
  const [newParagraph, setNewParagraph] = useState("");

  useEffect(() => {
    fetch("/api/admin/profile")
      .then((r) => r.json())
      .then((json) => setData(json.data))
      .catch(() => {});
  }, []);

  async function handleSave() {
    if (!data) return;
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/admin/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    setSaving(false);
    if (res.ok) {
      setMsg(json.message || "Profil RT berhasil disimpan.");
    } else {
      setMsg(json.error || "Gagal menyimpan profil.");
    }
  }

  if (!data) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold flex items-center gap-2">
          <Building2 className="w-4 h-4 text-emerald-400" />
          Kelola Profil, Visi & Misi RT (Superadmin)
        </h2>
        <button
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-bold disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? "Menyimpan..." : "Simpan"}
        </button>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/40 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-4 space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-bold text-[#9fb7b2] block mb-1">Judul Profil</label>
            <input
              value={data.title}
              onChange={(e) => setData({ ...data, title: e.target.value })}
              className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#9fb7b2] block mb-1">Tautan Transparansi Kas</label>
            <input
              value={data.kasUrl}
              onChange={(e) => setData({ ...data, kasUrl: e.target.value })}
              className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[11px] font-bold text-[#9fb7b2] block">Paragraf Profil RT</label>
          {data.description.map((p, idx) => (
            <div key={idx} className="flex gap-2 items-start">
              <textarea
                rows={2}
                value={p}
                onChange={(e) => {
                  const next = [...data.description];
                  next[idx] = e.target.value;
                  setData({ ...data, description: next });
                }}
                className="flex-1 rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    description: data.description.filter((_, i) => i !== idx),
                  })
                }
                className="p-2 rounded-lg bg-red-900/50 hover:bg-[#F01825] text-red-100"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <div className="flex gap-2">
            <input
              placeholder="Tambah paragraf profil baru..."
              value={newParagraph}
              onChange={(e) => setNewParagraph(e.target.value)}
              className="flex-1 rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => {
                if (!newParagraph.trim()) return;
                setData({ ...data, description: [...data.description, newParagraph.trim()] });
                setNewParagraph("");
              }}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah
            </button>
          </div>
        </div>

        <div>
          <label className="text-[11px] font-bold text-[#9fb7b2] block mb-1">Visi RT 4</label>
          <textarea
            rows={2}
            value={data.visi}
            onChange={(e) => setData({ ...data, visi: e.target.value })}
            placeholder="Tuliskan visi RT 4..."
            className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-sm text-white"
          />
        </div>

        <div className="space-y-2">
          <label className="text-[11px] font-bold text-[#9fb7b2] block">Misi RT 4</label>
          {data.misi.map((m, idx) => (
            <div key={idx} className="flex gap-2 items-center">
              <input
                value={m}
                onChange={(e) => {
                  const next = [...data.misi];
                  next[idx] = e.target.value;
                  setData({ ...data, misi: next });
                }}
                className="flex-1 rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={() =>
                  setData({ ...data, misi: data.misi.filter((_, i) => i !== idx) })
                }
                className="p-2 rounded-lg bg-red-900/50 hover:bg-[#F01825] text-red-100"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <div className="flex gap-2">
            <input
              placeholder="Tambah poin misi baru..."
              value={newMisi}
              onChange={(e) => setNewMisi(e.target.value)}
              className="flex-1 rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => {
                if (!newMisi.trim()) return;
                setData({ ...data, misi: [...data.misi, newMisi.trim()] });
                setNewMisi("");
              }}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
