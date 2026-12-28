# Lapor Pak RT 4 — Sistem Informasi & Layanan Digital Warga (Multi-Tenant SaaS)

Aplikasi web SaaS production-ready untuk pengelolaan lingkungan RT/RW di Indonesia, menggunakan **Next.js (App Router + TypeScript)**, **Tailwind CSS**, **Prisma ORM**, **Zod**, dan **Vitest**.

## Fitur Utama
- **Desain Sesuai Referensi**: Tema charcoal `#03110F`, aksen merah `#F01825`, foto profil pimpinan RT di hero banner, navigasi bawah mobile dengan tombol bulat merah **Buat Laporan**, serta sidebar responsif di desktop.
- **Multi-Tenant SaaS**: Mendukung banyak RT sekaligus (contoh seed: **RT 4** dan **RT 33**) dengan isolasi data per tenant (`tenantId`).
- **Manajemen Warga (`/warga`)**: Tambah & cari warga tetap/sementara, enkripsi NIK AES-256-GCM, masking NIK di UI.
- **Keluhan, Permohonan & Aspirasi (`/lapor`)**: Nomor tiket otomatis berbasis transaksi DB (`TKT-RT4-2026-0001`), riwayat status, dan kategori.
- **Surat Pengantar / Keterangan (`/layanan`)**: Pengajuan surat digital dengan nomor permohonan unik per tenant.
- **Informasi & Pengumuman (`/informasi`)**: Pengumuman prioritas dan jadwal kegiatan warga.
- **Program Unggulan (`/program/[slug]`)**: Keamanan CCTV (tanpa ekspos IP/live publik), Ketahanan Pangan, dan Wirausaha Warga (katalog UMKM).
- **Panel Pengurus & SaaS (`/admin`)**: Ringkasan tenant, warga menunggu verifikasi, laporan masuk, dan paket langganan aktif.
- **Autentikasi & RBAC (`/profil`)**: Login dengan session cookie HTTP-only, bcryptjs, dan pencatatan audit log.

## Menjalankan Secara Lokal

```bash
cd lapor-pak-rt
cp .env.example .env   # (opsional, .env lokal sudah disiapkan untuk SQLite)
npm install
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

## Akun Demo (Development Only)
Password semua akun demo: `DemoPassword123!`
- Superadmin: `superadmin@laporpakrt.local`
- Ketua RT 4: `pakrt4@laporpakrt.local`
- Petugas: `petugas@laporpakrt.local`
- Warga: `warga@laporpakrt.local`

> **Penting**: Jangan gunakan password demo di produksi. Ganti `AUTH_SECRET`, `DATA_ENCRYPTION_KEY`, dan gunakan `DATABASE_URL` PostgreSQL untuk deployment produksi.

## Pengujian
```bash
npm test
npm run build
```
