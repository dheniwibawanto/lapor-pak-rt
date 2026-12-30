import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().min(1, "Username atau email wajib diisi"),
  password: z.string().min(4, "Password minimal 4 karakter"),
});

export const createUserSchema = z.object({
  name: z.string().min(2, "Nama lengkap wajib diisi"),
  username: z.string().min(3, "Username minimal 3 karakter").max(100),
  password: z.string().min(4, "Password minimal 4 karakter"),
  phone: z.string().optional(),
  roleName: z.enum(["ketua_rt", "bendahara_rt", "sekretaris_rt"]).default("sekretaris_rt"),
});

export const changePasswordSchema = z.object({
  password: z.string().min(4, "Password baru minimal 4 karakter"),
});

export const permanentResidentSchema = z
  .object({
    fullName: z.string().min(2, "Nama wajib diisi"),
    kk: z.string().regex(/^\d{16}$/, "Nomor KK wajib 16 digit angka"),
    nik: z.string().regex(/^\d{16}$/, "NIK wajib 16 digit angka"),
    birthPlace: z.string().min(2, "Tempat lahir wajib diisi"),
    birthDate: z.string().min(1, "Tanggal lahir wajib diisi"),
    gender: z.enum(["Laki-laki", "Perempuan"], {
      errorMap: () => ({ message: "Jenis kelamin wajib dipilih" }),
    }),
    educationLevel: z.string().min(1, "Tingkat pendidikan wajib dipilih"),
    occupation: z.string().min(1, "Jenis pekerjaan wajib dipilih"),
    occupationOther: z.string().optional().or(z.literal("")),
    phone: z.string().min(8, "Nomor WhatsApp / Telepon wajib diisi"),
    address: z.string().min(3, "Alamat / Blok Rumah wajib diisi"),
  })
  .refine(
    (data) =>
      data.occupation !== "Lainnya" ||
      (data.occupationOther && data.occupationOther.trim().length >= 2),
    {
      message: "Deskripsi pekerjaan lainnya wajib diisi",
      path: ["occupationOther"],
    }
  );

export const residentSchema = z.object({
  fullName: z.string().min(2, "Nama lengkap wajib diisi"),
  nik: z
    .string()
    .regex(/^\d{16}$/, "NIK harus 16 digit angka")
    .optional()
    .or(z.literal("")),
  phone: z.string().min(8, "Nomor telepon wajib diisi"),
  email: z.string().email("Email tidak valid").optional().or(z.literal("")),
  address: z.string().min(5, "Alamat lengkap wajib diisi"),
  residentType: z.enum(["tetap", "sementara"]),
  moveOutDate: z.string().optional().or(z.literal("")),
  notes: z.string().max(500).optional(),
});

export const reportSchema = z.object({
  type: z.enum(["keluhan", "aspirasi"]).default("keluhan"),
  categoryId: z.string().optional().default(""),
  reporterNik: z.string().regex(/^\d{16}$/, "NIK pelapor wajib 16 digit angka"),
  title: z.string().min(4, "Judul minimal 4 karakter").max(120),
  description: z.string().min(10, "Deskripsi minimal 10 karakter").max(2000),
  locationText: z.string().max(200).optional(),
  priority: z.enum(["rendah", "sedang", "tinggi", "darurat"]).default("sedang"),
});

export const reportStatusSchema = z.object({
  status: z.enum([
    "diajukan",
    "diverifikasi",
    "diproses",
    "menunggu_konfirmasi",
    "selesai",
    "ditolak",
    "dibatalkan",
  ]),
  note: z.string().max(500).optional(),
});

export const serviceRequestSchema = z.object({
  serviceTypeId: z.string().min(1, "Jenis surat wajib dipilih"),
  nik: z.string().regex(/^\d{16}$/, "NIK wajib 16 digit angka"),
  purpose: z.string().min(5, "Keperluan surat wajib diisi").max(500),
});

export const announcementSchema = z.object({
  title: z.string().min(4, "Judul pengumuman minimal 4 karakter").max(160),
  category: z.string().min(2).max(50).default("Umum"),
  content: z.string().min(10, "Isi pengumuman minimal 10 karakter").max(4000),
  isPriority: z.boolean().default(false),
});
