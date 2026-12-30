"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Users, UserPlus, Search, CheckCircle2, Clock, Pencil, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { formatTanggalIndonesia } from "@/lib/utils";

interface PermanentResidentItem {
  id: string;
  fullName: string;
  kkMasked?: string;
  nikMasked?: string;
  birthPlace?: string | null;
  birthDate?: string | null;
  gender?: string | null;
  educationLevel?: string | null;
  occupation?: string | null;
  phone?: string | null;
  address?: string | null;
  verificationStatus: string;
  isPublicView?: boolean;
}

interface TemporaryResidentItem {
  id: string;
  fullName: string;
  phone?: string | null;
  address?: string | null;
  ktpUrl?: string | null;
  kkUrl?: string | null;
  verificationStatus: string;
  isPublicView?: boolean;
}

const EDUCATION_OPTIONS = [
  "Tidak Sekolah",
  "SD / Sederajat",
  "SMP / Sederajat",
  "SMA / SMK / Sederajat",
  "Diploma (D1 - D3)",
  "Sarjana (S1 / D4)",
  "Magister (S2)",
  "Doktor (S3)",
];

const OCCUPATION_OPTIONS = [
  "Pelajar / Mahasiswa",
  "Mengurus Rumah Tangga",
  "Karyawan Swasta",
  "PNS / ASN",
  "TNI / Polri",
  "Wiraswasta / UMKM",
  "Buruh / Harian Lepas",
  "Pensiunan",
  "Belum / Tidak Bekerja",
  "Lainnya",
];

function WargaContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("type") === "sementara" ? "sementara" : "tetap";
  const [activeTab, setActiveTab] = useState<"tetap" | "sementara">(initialTab);
  const [permanentList, setPermanentList] = useState<PermanentResidentItem[]>([]);
  const [tempList, setTempList] = useState<TemporaryResidentItem[]>([]);
  const [q, setQ] = useState("");
  const [showForm, setShowForm] = useState(searchParams.get("tambah") === "1");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string; field?: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: "",
    address: "",
    phone: "",
    kk: "",
    nik: "",
    educationLevel: "",
    occupation: "",
  });

  function startEditTetap(r: PermanentResidentItem) {
    setEditingId(editingId === r.id ? null : r.id);
    setMessage(null);
    setEditForm({
      fullName: r.fullName,
      address: r.address ?? "",
      phone: r.phone ?? "",
      kk: r.kkMasked && r.kkMasked.length === 16 ? r.kkMasked : "",
      nik: r.nikMasked && r.nikMasked.length === 16 ? r.nikMasked : "",
      educationLevel: r.educationLevel ?? "",
      occupation: r.occupation ?? "",
    });
  }

  async function handleSaveEditTetap(id: string) {
    setSaving(true);
    setMessage(null);
    const res = await fetch(`/api/warga-tetap/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editForm),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setMessage({ type: "err", text: json.error || "Gagal memperbarui data warga", field: json.field });
      return;
    }
    setMessage({ type: "ok", text: `Data warga "${json.data.fullName}" berhasil diperbarui.` });
    setEditingId(null);
    loadData("tetap", q);
  }

  async function handleDeleteTetap(id: string, name: string) {
    if (!window.confirm(`Hapus data warga "${name}" secara permanen?`)) return;
    setMessage(null);
    const res = await fetch(`/api/warga-tetap/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      setMessage({ type: "err", text: json.error || "Gagal menghapus data warga" });
      return;
    }
    setMessage({ type: "ok", text: json.message || `Data warga "${name}" berhasil dihapus.` });
    loadData("tetap", q);
  }

  const [editingTempId, setEditingTempId] = useState<string | null>(null);
  const [editTempForm, setEditTempForm] = useState({ fullName: "", phone: "", address: "" });

  function startEditTemp(r: TemporaryResidentItem) {
    setEditingTempId(editingTempId === r.id ? null : r.id);
    setMessage(null);
    setEditTempForm({
      fullName: r.fullName,
      phone: r.phone ?? "",
      address: r.address ?? "",
    });
  }

  async function handleSaveEditTemp(id: string) {
    setSaving(true);
    setMessage(null);
    const res = await fetch(`/api/warga-sementara/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "edit", ...editTempForm }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setMessage({ type: "err", text: json.error || "Gagal memperbarui data warga sementara" });
      return;
    }
    setMessage({ type: "ok", text: `Data warga sementara "${json.data.fullName}" berhasil diperbarui.` });
    setEditingTempId(null);
    loadData("sementara", q);
  }

  async function handleDeleteTemp(id: string, name: string) {
    if (!window.confirm(`Hapus data warga sementara "${name}" secara permanen?`)) return;
    setMessage(null);
    const res = await fetch(`/api/warga-sementara/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      setMessage({ type: "err", text: json.error || "Gagal menghapus data warga sementara" });
      return;
    }
    setMessage({ type: "ok", text: json.message || `Data warga sementara "${name}" berhasil dihapus.` });
    loadData("sementara", q);
  }

  const [tetapForm, setTetapForm] = useState({
    fullName: "",
    kk: "",
    nik: "",
    birthPlace: "",
    birthDate: "",
    gender: "",
    educationLevel: "",
    occupation: "",
    occupationOther: "",
    phone: "",
    address: "",
    familyRole: "",
  });

  const [birthDay, setBirthDay] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [noNik, setNoNik] = useState(false);

  function updateBirthPart(d: string, m: string, y: string) {
    setBirthDay(d);
    setBirthMonth(m);
    setBirthYear(y);
    if (d && m && y) {
      const iso = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
      setTetapForm((prev) => ({ ...prev, birthDate: iso }));
    }
  }

  function handleManualBirthDate(iso: string) {
    setTetapForm((prev) => ({ ...prev, birthDate: iso }));
    if (iso && iso.includes("-")) {
      const [y, m, d] = iso.split("-");
      setBirthYear(y || "");
      setBirthMonth(m ? String(Number(m)) : "");
      setBirthDay(d ? String(Number(d)) : "");
    } else {
      setBirthYear("");
      setBirthMonth("");
      setBirthDay("");
    }
  }

  const [tempForm, setTempForm] = useState({
    fullName: "",
    nik: "",
    phone: "",
    address: "",
    familyRole: "",
  });
  const [ktpFile, setKtpFile] = useState<File | null>(null);
  const [kkFile, setKkFile] = useState<File | null>(null);
  const [tetapKtpFile, setTetapKtpFile] = useState<File | null>(null);
  const [tetapKkFile, setTetapKkFile] = useState<File | null>(null);

  async function loadData(_tab = activeTab, query = q) {
    setLoading(true);
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());

    const [resTetap, resTemp] = await Promise.all([
      fetch(`/api/warga-tetap?${params.toString()}`),
      fetch(`/api/warga-sementara?${params.toString()}`),
    ]);
    const [jsonTetap, jsonTemp] = await Promise.all([resTetap.json(), resTemp.json()]);
    setPermanentList(jsonTetap.data || []);
    setTempList(jsonTemp.data || []);
    setLoading(false);
  }

  useEffect(() => {
    loadData(activeTab, q);
  }, [activeTab]);

  async function handleSubmitTetap(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const fd = new FormData();
    Object.entries(tetapForm).forEach(([k, v]) => fd.append(k, v));
    if (tetapKtpFile) fd.append("ktp", tetapKtpFile);
    if (tetapKkFile) fd.append("kk", tetapKkFile);
    const res = await fetch("/api/warga-tetap", {
      method: "POST",
      body: fd,
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setMessage({ type: "err", text: json.error || "Gagal menyimpan data warga tetap", field: json.field });
      return;
    }
    setMessage({ type: "ok", text: `Data Warga Tetap "${json.fullName}" berhasil disimpan ke database.` });
    setTetapForm({
      fullName: "",
      kk: "",
      nik: "",
      birthPlace: "",
      birthDate: "",
      gender: "",
      educationLevel: "",
      occupation: "",
      occupationOther: "",
      phone: "",
      address: "",
      familyRole: "",
    });
    setTetapKtpFile(null);
    setTetapKkFile(null);
    setBirthDay("");
    setBirthMonth("");
    setBirthYear("");
    setNoNik(false);
    setShowForm(false);
    loadData("tetap", q);
  }

  async function handleSubmitTemp(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const fd = new FormData();
    fd.append("fullName", tempForm.fullName);
    fd.append("nik", tempForm.nik);
    fd.append("phone", tempForm.phone);
    fd.append("address", tempForm.address);
    if (ktpFile) fd.append("ktp", ktpFile);
    if (kkFile) fd.append("kk", kkFile);

    const res = await fetch("/api/warga-sementara", {
      method: "POST",
      body: fd,
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setMessage({
        type: "err",
        text: json.error || "Gagal menyimpan data warga sementara",
        field: json.field,
      });
      return;
    }
    setMessage({
      type: "ok",
      text: `Data Warga Sementara "${json.fullName}" berhasil dikirim dan menunggu verifikasi Superadmin.`,
    });
    setTempForm({
      fullName: "",
      nik: "",
      phone: "",
      address: "",
      familyRole: "",
    });
    setKtpFile(null);
    setKkFile(null);
    setShowForm(false);
    loadData("sementara", q);
  }

  return (
    <AppShell>
      <div className="px-4 lg:px-8 pt-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-extrabold flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-400" />
              Data Warga
            </h1>
            <p className="text-xs text-[#9fb7b2]">
              Database terpisah antara Warga Tetap dan Warga Sementara (Kontrak/Kost)
            </p>
          </div>
        </div>

        {/* Tab switch hidden so Warga Tetap and Warga Sementara stay separate */}

        {message && (
          <div
            className={`rounded-xl px-4 py-3 text-xs font-bold border ${
              message.type === "ok"
                ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
                : "bg-red-950/80 border-[#F01825] text-red-100 animate-pulse shadow-[0_0_20px_rgba(240,24,37,0.35)]"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Form: Daftarkan Warga Tetap */}
        {showForm && activeTab === "tetap" && (
          <form onSubmit={handleSubmitTetap} className="rounded-2xl bg-[#071e1a] border border-emerald-500/30 p-4 space-y-3.5">
            <div className="border-b border-white/10 pb-2.5">
              <h2 className="text-base font-extrabold text-white">Daftarkan Warga Tetap</h2>
              <p className="text-xs text-[#9fb7b2] mt-0.5">
                Warga baru yang menetap atau tambahan anggota keluarga baru dari warga yang lama
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-white/90 block mb-1">Nama *</label>
              <input
                required
                placeholder="Nama lengkap sesuai KTP / KK"
                value={tetapForm.fullName}
                onChange={(e) => setTetapForm({ ...tetapForm, fullName: e.target.value })}
                className={`w-full rounded-xl bg-[#03110F] border px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84] ${
                  message?.type === "err" && message.field === "fullName"
                    ? "border-[#F01825] ring-2 ring-[#F01825]/40 animate-pulse"
                    : "border-white/15"
                }`}
              />
              {message?.type === "err" && message.field === "fullName" && (
                <p className="text-[11px] font-bold text-[#ff6b74] mt-1 animate-pulse">
                  ⚠ Periksa & perbaiki kolom Nama ini
                </p>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-white/90 block mb-1">Nomor KK *</label>
                <input
                  required
                  minLength={16}
                  placeholder="16 digit Nomor KK (dienkripsi)"
                  maxLength={16}
                  value={tetapForm.kk}
                  onChange={(e) => setTetapForm({ ...tetapForm, kk: e.target.value.replace(/\D/g, "") })}
                  className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-white/90 block mb-1">
                  NIK {noNik ? "(opsional)" : "*"}
                </label>
                <input
                  required={!noNik}
                  disabled={noNik}
                  minLength={noNik ? undefined : 16}
                  placeholder={noNik ? "Belum memiliki NIK" : "16 digit NIK (dienkripsi)"}
                  maxLength={16}
                  value={noNik ? "" : tetapForm.nik}
                  onChange={(e) => setTetapForm({ ...tetapForm, nik: e.target.value.replace(/\D/g, "") })}
                  className={`w-full rounded-xl bg-[#03110F] border px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84] disabled:opacity-50 ${
                    message?.type === "err" && message.field === "nik"
                      ? "border-[#F01825] ring-2 ring-[#F01825]/40 animate-pulse"
                      : "border-white/15"
                  }`}
                />
                <label className="inline-flex items-center gap-2 mt-1.5 text-[11px] text-[#9fb7b2] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noNik}
                    onChange={(e) => {
                      setNoNik(e.target.checked);
                      if (e.target.checked) setTetapForm({ ...tetapForm, nik: "" });
                    }}
                  />
                  Belum memiliki NIK
                </label>
                {message?.type === "err" && message.field === "nik" && (
                  <p className="text-[11px] font-bold text-[#ff6b74] mt-1 animate-pulse">
                    ⚠ Periksa & perbaiki kolom NIK ini
                  </p>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-white/90 block mb-1">Tempat Lahir *</label>
                <input
                  required
                  placeholder="Contoh: Jakarta"
                  value={tetapForm.birthPlace}
                  onChange={(e) => setTetapForm({ ...tetapForm, birthPlace: e.target.value })}
                  className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-white/90 block mb-1">Jenis Kelamin *</label>
                <select
                  required
                  value={tetapForm.gender}
                  onChange={(e) => setTetapForm({ ...tetapForm, gender: e.target.value })}
                  className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white"
                >
                  <option value="">Pilih jenis kelamin</option>
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-white/90 block">
                Tanggal Lahir (pilih otomatis atau ketik manual)
              </label>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={birthDay}
                  onChange={(e) => updateBirthPart(e.target.value, birthMonth, birthYear)}
                  className="rounded-xl bg-[#03110F] border border-white/15 px-2.5 py-2 text-xs text-white"
                >
                  <option value="">Tanggal</option>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={String(d)}>
                      {d}
                    </option>
                  ))}
                </select>
                <select
                  value={birthMonth}
                  onChange={(e) => updateBirthPart(birthDay, e.target.value, birthYear)}
                  className="rounded-xl bg-[#03110F] border border-white/15 px-2.5 py-2 text-xs text-white"
                >
                  <option value="">Bulan</option>
                  {[
                    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
                    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
                  ].map((name, idx) => (
                    <option key={name} value={String(idx + 1)}>
                      {name}
                    </option>
                  ))}
                </select>
                <select
                  value={birthYear}
                  onChange={(e) => updateBirthPart(birthDay, birthMonth, e.target.value)}
                  className="rounded-xl bg-[#03110F] border border-white/15 px-2.5 py-2 text-xs text-white"
                >
                  <option value="">Tahun</option>
                  {Array.from({ length: 105 }, (_, i) => new Date().getFullYear() - i).map((y) => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <input
                required
                type="date"
                value={tetapForm.birthDate}
                onChange={(e) => handleManualBirthDate(e.target.value)}
                className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-white/90 block mb-1">Tingkat Pendidikan *</label>
                <select
                  required
                  value={tetapForm.educationLevel}
                  onChange={(e) => setTetapForm({ ...tetapForm, educationLevel: e.target.value })}
                  className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white"
                >
                  <option value="">Pilih pendidikan</option>
                  {EDUCATION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-white/90 block mb-1">Jenis Pekerjaan *</label>
                <select
                  required
                  value={tetapForm.occupation}
                  onChange={(e) =>
                    setTetapForm({
                      ...tetapForm,
                      occupation: e.target.value,
                      occupationOther: e.target.value === "Lainnya" ? tetapForm.occupationOther : "",
                    })
                  }
                  className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white"
                >
                  <option value="">Pilih pekerjaan</option>
                  {OCCUPATION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {tetapForm.occupation === "Lainnya" && (
              <div>
                <label className="text-xs font-semibold text-white/90 block mb-1">
                  Deskripsi Pekerjaan Lainnya *
                </label>
                <input
                  required
                  placeholder="Tuliskan jenis pekerjaan Anda..."
                  value={tetapForm.occupationOther}
                  onChange={(e) => setTetapForm({ ...tetapForm, occupationOther: e.target.value })}
                  className="w-full rounded-xl bg-[#03110F] border border-amber-400/50 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-white/90 block mb-1">
                Status dalam Keluarga (jika satu KK / sama nomor KK) *
              </label>
              <select
                required
                value={tetapForm.familyRole}
                onChange={(e) => setTetapForm({ ...tetapForm, familyRole: e.target.value })}
                className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white"
              >
                <option value="">Pilih status dalam keluarga</option>
                <option value="Kepala Keluarga">Kepala Keluarga</option>
                <option value="Istri">Istri</option>
                <option value="Anak">Anak</option>
                <option value="Orang Tua">Orang Tua</option>
                <option value="Famili Lain">Famili Lain</option>
              </select>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-white/90 block mb-1">No. WhatsApp / Telepon *</label>
                <input
                  required
                  placeholder="08xx-xxxx-xxxx"
                  value={tetapForm.phone}
                  onChange={(e) => setTetapForm({ ...tetapForm, phone: e.target.value })}
                  className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-white/90 block mb-1">Alamat / Blok Rumah *</label>
                <input
                  required
                  placeholder="Blok / No. Rumah"
                  value={tetapForm.address}
                  onChange={(e) => setTetapForm({ ...tetapForm, address: e.target.value })}
                  className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-white/90 block mb-1">
                  Upload KTP * <span className="text-[#9fb7b2] font-normal">(JPG, PNG, PDF maks. 5 MB)</span>
                </label>
                <input
                  required
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onChange={(e) => setTetapKtpFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-xs text-white file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:text-white file:font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-white/90 block mb-1">
                  Upload KK * <span className="text-[#9fb7b2] font-normal">(JPG, PNG, PDF maks. 5 MB)</span>
                </label>
                <input
                  required
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onChange={(e) => setTetapKkFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-xs text-white file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:text-white file:font-bold"
                />
              </div>
            </div>

            <button
              disabled={saving}
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#F01825] hover:bg-[#d1121e] text-sm font-bold disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Data Warga Tetap"}
            </button>
          </form>
        )}

        {/* Form: Warga Sementara */}
        {showForm && activeTab === "sementara" && (
          <form onSubmit={handleSubmitTemp} className="rounded-2xl bg-[#071e1a] border border-amber-500/35 p-4 space-y-3.5">
            <div className="border-b border-white/10 pb-2.5">
              <h2 className="text-base font-extrabold text-white">Masukkan Warga Sementara</h2>
              <p className="text-xs text-[#9fb7b2] mt-0.5">
                Warga hanya tinggal sementara / kost / ngontrak di lingkungan RT 4
              </p>
            </div>
            <div>
              <label className="text-xs font-semibold text-white/90 block mb-1">Nama *</label>
              <input
                required
                placeholder="Nama lengkap sesuai KTP"
                value={tempForm.fullName}
                onChange={(e) => setTempForm({ ...tempForm, fullName: e.target.value })}
                className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-white/90 block mb-1">NIK *</label>
              <input
                required
                minLength={16}
                maxLength={16}
                placeholder="16 digit NIK (dienkripsi)"
                value={tempForm.nik}
                onChange={(e) => setTempForm({ ...tempForm, nik: e.target.value.replace(/\D/g, "") })}
                className={`w-full rounded-xl bg-[#03110F] border px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84] ${
                  message?.type === "err" && message.field === "nik"
                    ? "border-[#F01825] ring-2 ring-[#F01825]/40 animate-pulse"
                    : "border-white/15"
                }`}
              />
              {message?.type === "err" && message.field === "nik" && (
                <p className="text-[11px] font-bold text-[#ff6b74] mt-1 animate-pulse">
                  ⚠ Periksa & perbaiki kolom NIK ini
                </p>
              )}
            </div>
            <div>
              <label className="text-xs font-semibold text-white/90 block mb-1">Nomor HP *</label>
              <input
                required
                placeholder="08xx-xxxx-xxxx"
                value={tempForm.phone}
                onChange={(e) => setTempForm({ ...tempForm, phone: e.target.value })}
                className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-white/90 block mb-1">Alamat lengkap (Blok / No. Kost) *</label>
              <input
                required
                placeholder="Contoh: Blok C1 No. 12 (Kost)"
                value={tempForm.address}
                onChange={(e) => setTempForm({ ...tempForm, address: e.target.value })}
                className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-white/90 block mb-1">
                  Upload KTP * <span className="text-[#9fb7b2] font-normal">(JPG, PNG, PDF maks. 5 MB)</span>
                </label>
                <input
                  required
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onChange={(e) => setKtpFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-xs text-white file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-amber-600 file:text-white file:font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-white/90 block mb-1">
                  Upload KK * <span className="text-[#9fb7b2] font-normal">(JPG, PNG, PDF maks. 5 MB)</span>
                </label>
                <input
                  required
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onChange={(e) => setKkFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-xl bg-[#03110F] border border-white/15 px-3 py-2 text-xs text-white file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-amber-600 file:text-white file:font-bold"
                />
              </div>
            </div>
            <button
              disabled={saving}
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-sm font-bold disabled:opacity-60"
            >
              {saving ? "Mengunggah & Menyimpan..." : "Simpan Data Warga Sementara"}
            </button>
          </form>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#7b9993] absolute left-3 top-3" />
          <input
            placeholder={`Cari data warga ${activeTab}...`}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loadData(activeTab, q)}
            className="w-full rounded-xl bg-[#071e1a] border border-white/10 pl-9 pr-3 py-2.5 text-sm text-white placeholder:text-[#6c8a84]"
          />
        </div>

        {/* Combined list: Warga Tetap & Warga Sementara */}
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 rounded-2xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : permanentList.length === 0 && tempList.length === 0 ? (
          <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-8 text-center text-sm text-[#9fb7b2]">
            Belum ada data warga yang terverifikasi.
          </div>
        ) : (
          <div className="space-y-2.5">
            {permanentList.map((r) => (
                <div key={r.id} className="rounded-2xl bg-[#071e1a] border border-emerald-500/20 p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-sm truncate">{r.fullName}</p>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-950 text-emerald-300 border border-emerald-500/40 shrink-0">
                          Warga Tetap
                        </span>
                      </div>
                      <p className="text-xs text-[#9fb7b2] truncate">
                        Alamat: {r.address || "-"}
                      </p>
                      {!r.isPublicView && (
                        <p className="text-xs text-[#9fb7b2] mt-0.5">
                          {r.gender || "-"} · {r.birthPlace ? `${r.birthPlace}, ` : ""}
                          {r.birthDate ? formatTanggalIndonesia(r.birthDate) : "Tgl lahir -"}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-900/60 text-emerald-300 border border-emerald-500/30">
                        {r.verificationStatus === "selesai" ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {r.verificationStatus === "selesai" ? "Selesai" : "Menunggu"}
                      </span>
                      {!r.isPublicView && (
                        <>
                          <button
                            type="button"
                            onClick={() => startEditTetap(r)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTetap(r.id, r.fullName)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-900/60 hover:bg-[#F01825] text-[11px] font-bold text-red-100"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  {!r.isPublicView && (
                    <>
                      <p className="text-[11px] text-[#b7ccc7]">
                        Pendidikan: {r.educationLevel || "-"} · Pekerjaan: {r.occupation || "-"}
                      </p>
                      <p className="text-[11px] text-[#7b9993] font-mono">
                        WA: {r.phone || "-"} · KK: {r.kkMasked} · NIK: {r.nikMasked}
                      </p>
                    </>
                  )}
                  {!r.isPublicView && editingId === r.id && (
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <div className="grid sm:grid-cols-2 gap-2">
                        <input
                          placeholder="Nama lengkap"
                          value={editForm.fullName}
                          onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                          className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          placeholder="Alamat / Blok & No. Rumah"
                          value={editForm.address}
                          onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                          className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          placeholder="Nomor KK (16 digit)"
                          maxLength={16}
                          value={editForm.kk}
                          onChange={(e) => setEditForm({ ...editForm, kk: e.target.value.replace(/\D/g, "") })}
                          className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          placeholder="NIK (16 digit)"
                          maxLength={16}
                          value={editForm.nik}
                          onChange={(e) => setEditForm({ ...editForm, nik: e.target.value.replace(/\D/g, "") })}
                          className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          placeholder="Pendidikan"
                          value={editForm.educationLevel}
                          onChange={(e) => setEditForm({ ...editForm, educationLevel: e.target.value })}
                          className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          placeholder="Pekerjaan"
                          value={editForm.occupation}
                          onChange={(e) => setEditForm({ ...editForm, occupation: e.target.value })}
                          className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          placeholder="No. WhatsApp"
                          value={editForm.phone}
                          onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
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
                          disabled={saving}
                          onClick={() => handleSaveEditTetap(r.id)}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-bold disabled:opacity-60"
                        >
                          {saving ? "..." : "Simpan Perubahan"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
            ))}
            {tempList.map((r) => (
              <div
                key={`temp-${r.id}`}
                className="rounded-2xl bg-[#071e1a] border border-amber-500/25 p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm truncate">{r.fullName}</p>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-950 text-amber-300 border border-amber-500/40 shrink-0">
                        Warga Sementara
                      </span>
                    </div>
                    <p className="text-xs text-[#9fb7b2] truncate">
                      Alamat: {r.address || "-"}
                    </p>
                    {!r.isPublicView && (
                      <p className="text-[11px] text-[#7b9993] mt-0.5">
                        No. HP: {r.phone || "-"}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-900/60 text-emerald-300 border border-emerald-500/30">
                      {r.verificationStatus === "selesai" ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {r.verificationStatus === "selesai" ? "Selesai" : "Menunggu"}
                    </span>
                    {!r.isPublicView && (
                      <>
                        <button
                          type="button"
                          onClick={() => startEditTemp(r)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTemp(r.id, r.fullName)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-900/60 hover:bg-[#F01825] text-[11px] font-bold text-red-100"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {!r.isPublicView && editingTempId === r.id && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="grid sm:grid-cols-3 gap-2">
                      <input
                        placeholder="Nama lengkap"
                        value={editTempForm.fullName}
                        onChange={(e) => setEditTempForm({ ...editTempForm, fullName: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="No. HP"
                        value={editTempForm.phone}
                        onChange={(e) => setEditTempForm({ ...editTempForm, phone: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Alamat / Blok"
                        value={editTempForm.address}
                        onChange={(e) => setEditTempForm({ ...editTempForm, address: e.target.value })}
                        className="rounded-xl bg-[#03110F] border border-white/15 px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setEditingTempId(null)}
                        className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-semibold"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSaveEditTemp(r.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-bold disabled:opacity-60"
                      >
                        {saving ? "..." : "Simpan Perubahan"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function WargaPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[#9fb7b2]">Memuat data warga...</div>}>
      <WargaContent />
    </Suspense>
  );
}
