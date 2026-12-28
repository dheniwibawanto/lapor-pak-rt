import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

function encryptDemo(text: string): string {
  const keyHex = process.env.DATA_ENCRYPTION_KEY || "11".repeat(32);
  const key = Buffer.from(keyHex.slice(0, 64), "hex");
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${enc.toString("hex")}`;
}

async function main() {
  console.log("Seeding Lapor Pak RT 4 (Multi-Tenant SaaS demo data)...");

  // 1. Plans
  const plansData = [
    {
      name: "Free",
      code: "free",
      price: 0,
      billingInterval: "monthly",
      limitsJson: JSON.stringify({ maxResidents: 50, maxAdmins: 2, storageMb: 250 }),
      featuresJson: JSON.stringify(["Manajemen Warga", "Keluhan & Aspirasi", "Informasi Warga"]),
    },
    {
      name: "Starter",
      code: "starter",
      price: 99000,
      billingInterval: "monthly",
      limitsJson: JSON.stringify({ maxResidents: 200, maxAdmins: 5, storageMb: 1024 }),
      featuresJson: JSON.stringify(["Semua fitur Free", "Surat Pengantar Digital", "Program Unggulan", "Notifikasi In-App"]),
    },
    {
      name: "Professional",
      code: "professional",
      price: 249000,
      billingInterval: "monthly",
      limitsJson: JSON.stringify({ maxResidents: 1000, maxAdmins: 15, storageMb: 5120 }),
      featuresJson: JSON.stringify(["Semua fitur Starter", "Multi-Unit RW/RT", "Analitik SLA", "Audit Log Lengkap"]),
    },
    {
      name: "Enterprise",
      code: "enterprise",
      price: 599000,
      billingInterval: "monthly",
      limitsJson: JSON.stringify({ maxResidents: 10000, maxAdmins: 100, storageMb: 51200 }),
      featuresJson: JSON.stringify(["Semua fitur Pro", "Integrasi WhatsApp", "SSO & Custom Domain", "Dukungan Prioritas"]),
    },
  ];

  for (const p of plansData) {
    await prisma.plan.upsert({
      where: { code: p.code },
      update: p,
      create: p,
    });
  }
  const proPlan = await prisma.plan.findUniqueOrThrow({ where: { code: "professional" } });
  const starterPlan = await prisma.plan.findUniqueOrThrow({ where: { code: "starter" } });

  // 2. Permissions & Roles
  const permCodes = [
    ["tenant:manage", "Kelola profil dan pengaturan RT"],
    ["residents:read", "Lihat data warga"],
    ["residents:write", "Tambah/ubah data warga"],
    ["reports:read", "Lihat laporan warga"],
    ["reports:write", "Buat laporan warga"],
    ["reports:manage", "Verifikasi dan ubah status laporan"],
    ["letters:request", "Ajukan surat pengantar"],
    ["letters:approve", "Verifikasi dan setujui surat"],
    ["announcements:manage", "Kelola pengumuman"],
    ["programs:manage", "Kelola program unggulan"],
    ["audit:read", "Lihat audit log"],
  ] as const;

  for (const [code, description] of permCodes) {
    await prisma.permission.upsert({
      where: { code },
      update: { description },
      create: { code, description },
    });
  }

  const roleDefs = [
    { name: "admin_rt", description: "Admin RT" },
    { name: "ketua_rt", description: "Ketua RT" },
    { name: "sekretaris_rt", description: "Sekretaris RT" },
    { name: "petugas", description: "Petugas Layanan" },
    { name: "warga", description: "Warga" },
  ];

  const roles: Record<string, string> = {};
  for (const r of roleDefs) {
    const existing = await prisma.role.findFirst({ where: { name: r.name, tenantId: null } });
    const role = existing ?? (await prisma.role.create({ data: { name: r.name, description: r.description } }));
    roles[r.name] = role.id;
  }

  // 3. Tenants (RT 4 primary + RT 33 demo second tenant)
  const rt4 = await prisma.tenant.upsert({
    where: { slug: "rt-4" },
    update: {},
    create: {
      name: "Lapor Pak RT 4",
      slug: "rt-4",
      rtLabel: "RT 4",
      rwLabel: "RW 02",
      tagline: "Lingkungan Aman, Produktif, dan Berdaya",
      slogan: "Layanan Aspirasi, Keluhan, dan Informasi Warga",
      leaderPhoto: "/images/pak-rt-portrait.jpg",
      leaderName: "Bapak Ketua RT 4",
      address: "Jl. Melati Raya No. 4",
      village: "Cilandak Timur",
      district: "Pasar Minggu",
      city: "Jakarta Selatan",
      province: "DKI Jakarta",
      postalCode: "12560",
      phone: "0812-0000-0004",
      status: "active",
    },
  });

  const rt33 = await prisma.tenant.upsert({
    where: { slug: "rt-33" },
    update: {},
    create: {
      name: "Lapor Pak RT 33",
      slug: "rt-33",
      rtLabel: "RT 33",
      rwLabel: "RW 08",
      tagline: "Rukun, Aman, dan Sejahtera",
      slogan: "Layanan Aspirasi, Keluhan, dan Informasi Warga",
      leaderPhoto: "/images/pak-rt-portrait.jpg",
      leaderName: "Bapak Ketua RT 33",
      address: "Jl. Kenanga No. 33",
      village: "Kebon Baru",
      district: "Tebet",
      city: "Jakarta Selatan",
      province: "DKI Jakarta",
      postalCode: "12830",
      phone: "0812-0000-0033",
      status: "active",
    },
  });

  // Subscriptions
  const existingSub4 = await prisma.subscription.findFirst({ where: { tenantId: rt4.id } });
  if (!existingSub4) {
    const sub = await prisma.subscription.create({
      data: {
        tenantId: rt4.id,
        planId: proPlan.id,
        status: "active",
        currentPeriodEnd: new Date(Date.now() + 30 * 86400_000),
      },
    });
    await prisma.invoice.create({
      data: {
        tenantId: rt4.id,
        subscriptionId: sub.id,
        invoiceNumber: "INV-2026-0001",
        subtotal: proPlan.price,
        taxAmount: 0,
        totalAmount: proPlan.price,
        status: "paid",
        dueAt: new Date(),
        paidAt: new Date(),
      },
    });
  }

  const existingSub33 = await prisma.subscription.findFirst({ where: { tenantId: rt33.id } });
  if (!existingSub33) {
    await prisma.subscription.create({
      data: {
        tenantId: rt33.id,
        planId: starterPlan.id,
        status: "trial",
        trialEndsAt: new Date(Date.now() + 14 * 86400_000),
      },
    });
  }

  // 4. Demo Users
  const superadminHash = await bcrypt.hash("karbes01", 10);
  const wargaC1045Hash = await bcrypt.hash("c1045", 10);
  const demoPasswordHash = await bcrypt.hash("DemoPassword123!", 10);
  const superadmin = await prisma.user.upsert({
    where: { email: "admin" },
    update: { passwordHash: superadminHash, isSuperadmin: true },
    create: {
      name: "Superadmin Platform",
      email: "admin",
      phone: "0811-0000-0001",
      passwordHash: superadminHash,
      isSuperadmin: true,
    },
  });

  const adminRt4 = await prisma.user.upsert({
    where: { email: "pakrt4@laporpakrt.local" },
    update: {},
    create: {
      name: "Bapak Ketua RT 4 (Demo)",
      email: "pakrt4@laporpakrt.local",
      phone: "0812-0000-0004",
      avatarUrl: "/images/pak-rt-portrait.jpg",
      passwordHash: demoPasswordHash,
    },
  });

  const wargaRt4 = await prisma.user.upsert({
    where: { email: "c1045" },
    update: { passwordHash: wargaC1045Hash },
    create: {
      name: "Warga C1045",
      email: "c1045",
      phone: "0813-1111-2222",
      passwordHash: wargaC1045Hash,
    },
  });

  const petugasRt4 = await prisma.user.upsert({
    where: { email: "petugas@laporpakrt.local" },
    update: {},
    create: {
      name: "Agus Petugas (Demo)",
      email: "petugas@laporpakrt.local",
      phone: "0813-3333-4444",
      passwordHash: demoPasswordHash,
    },
  });

  // Memberships
  const memberships = [
    { tenantId: rt4.id, userId: adminRt4.id, roleId: roles.ketua_rt },
    { tenantId: rt4.id, userId: superadmin.id, roleId: roles.admin_rt },
    { tenantId: rt4.id, userId: wargaRt4.id, roleId: roles.warga },
    { tenantId: rt4.id, userId: petugasRt4.id, roleId: roles.petugas },
    { tenantId: rt33.id, userId: superadmin.id, roleId: roles.admin_rt },
  ];
  for (const m of memberships) {
    await prisma.membership.upsert({
      where: { tenantId_userId: { tenantId: m.tenantId, userId: m.userId } },
      update: {},
      create: m,
    });
  }

  // 5. Report Categories for RT 4
  const categories = [
    "Keamanan Lingkungan",
    "Infrastruktur & Fasilitas",
    "Kebersihan",
    "Ketertiban",
    "Sosial Kemasyarakatan",
    "Administrasi",
    "Saran & Aspirasi",
  ];
  const catMap: Record<string, string> = {};
  for (const name of categories) {
    const c = await prisma.reportCategory.upsert({
      where: { tenantId_name: { tenantId: rt4.id, name } },
      update: {},
      create: { tenantId: rt4.id, name },
    });
    catMap[name] = c.id;
  }

  // 6. Residents for RT 4 (27 demo residents)
  const existingResidents = await prisma.resident.count({ where: { tenantId: rt4.id } });
  let firstResidentId = "";
  if (existingResidents === 0) {
    const names = [
      "Budi Santoso", "Siti Rahma", "Ahmad Hidayat", "Dewi Lestari", "Hendra Wijaya",
      "Rina Marlina", "Joko Susilo", "Sri Wahyuni", "Dedi Kurniawan", "Nurlaila Sari",
      "Eko Prasetyo", "Yuniarti Putri", "Fajar Nugroho", "Indah Permata", "Rizky Ramadhan",
      "Lina Kusuma", "Teguh Santosa", "Mega Puspita", "Andi Saputra", "Wulan Dari",
      "Arif Rahman", "Fitri Handayani", "Bayu Setiawan", "Tuti Alawiyah", "Galih Pratama",
      "Ratna Juwita", "Surya Darma",
    ];
    for (let i = 0; i < names.length; i++) {
      const isTemp = i >= 21;
      const fakeNik = `317400000000${String(1000 + i)}`;
      const res = await prisma.resident.create({
        data: {
          tenantId: rt4.id,
          userId: i === 0 ? wargaRt4.id : null,
          fullName: names[i],
          nikEncrypted: encryptDemo(fakeNik),
          nikLast4: fakeNik.slice(-4),
          phone: `0813-2000-${String(1000 + i)}`,
          address: `Jl. Melati Raya Blok ${String.fromCharCode(65 + (i % 4))} No. ${i + 1}`,
          residentType: isTemp ? "sementara" : "tetap",
          residencyStatus: "aktif",
          verificationStatus: i === 26 ? "menunggu" : "terverifikasi",
          moveInDate: new Date(2024, i % 12, (i % 27) + 1),
          moveOutDate: isTemp ? new Date(2027, 6, 30) : null,
          notes: "Data demo development",
        },
      });
      if (i === 0) firstResidentId = res.id;
    }
  } else {
    const first = await prisma.resident.findFirst({ where: { tenantId: rt4.id } });
    firstResidentId = first?.id || "";
  }

  // 7. Service Types (Surat)
  const services = [
    {
      name: "Surat Pengantar Administrasi",
      code: "SPA",
      description: "Pengantar RT untuk keperluan pengurusan dokumen di kelurahan/instansi.",
      requirementsJson: JSON.stringify(["Foto KTP", "Foto KK"]),
    },
    {
      name: "Surat Keterangan Domisili",
      code: "SKD",
      description: "Keterangan tempat tinggal warga tetap atau sementara di lingkungan RT.",
      requirementsJson: JSON.stringify(["Foto KTP", "Bukti tinggal/kontrak"]),
    },
    {
      name: "Surat Keterangan Usaha",
      code: "SKU",
      description: "Keterangan usaha mikro/UMKM warga di wilayah RT.",
      requirementsJson: JSON.stringify(["Foto KTP", "Foto lokasi usaha"]),
    },
  ];
  for (const s of services) {
    await prisma.serviceType.upsert({
      where: { tenantId_code: { tenantId: rt4.id, code: s.code } },
      update: {},
      create: { tenantId: rt4.id, ...s },
    });
  }

  // 8. Reports (8 demo reports: 7 selesai, 1 diproses — matches reference card stats!)
  const existingReports = await prisma.report.count({ where: { tenantId: rt4.id } });
  if (existingReports === 0) {
    const demoReports = [
      { title: "Lampu jalan Blok A padam", cat: "Infrastruktur & Fasilitas", status: "selesai", type: "keluhan", priority: "tinggi", loc: "Depan Jl. Melati Blok A No. 3" },
      { title: "Saluran air tersumbat daun", cat: "Kebersihan", status: "selesai", type: "keluhan", priority: "sedang", loc: "Samping Pos Ronda" },
      { title: "Usulan jadwal kerja bakti Minggu", cat: "Sosial Kemasyarakatan", status: "selesai", type: "aspirasi", priority: "rendah", loc: "Seluruh RT 4" },
      { title: "Perbaikan engsel gerbang gang", cat: "Keamanan Lingkungan", status: "selesai", type: "keluhan", priority: "tinggi", loc: "Gerbang Utara RT 4" },
      { title: "Permintaan pengecatan garis polisi tidur", cat: "Ketertiban", status: "selesai", type: "permohonan", priority: "sedang", loc: "Persimpangan Blok B" },
      { title: "Sampah belum terangkut di TPS mini", cat: "Kebersihan", status: "selesai", type: "keluhan", priority: "tinggi", loc: "TPS Mini RT 4" },
      { title: "Penambahan titik lampu lorong belakang", cat: "Keamanan Lingkungan", status: "selesai", type: "aspirasi", priority: "sedang", loc: "Lorong Blok C" },
      { title: "Kamera CCTV Gang 2 perlu pembersihan lensa", cat: "Keamanan Lingkungan", status: "diproses", type: "keluhan", priority: "sedang", loc: "Tiang CCTV No. 4" },
    ];
    for (let i = 0; i < demoReports.length; i++) {
      const r = demoReports[i];
      const report = await prisma.report.create({
        data: {
          tenantId: rt4.id,
          ticketNumber: `TKT-RT4-2026-${String(i + 1).padStart(4, "0")}`,
          residentId: firstResidentId || null,
          categoryId: catMap[r.cat],
          type: r.type,
          title: r.title,
          description: `Laporan demo untuk pengujian alur ${r.type}: ${r.title}.`,
          locationText: r.loc,
          priority: r.priority,
          status: r.status,
          assignedToId: petugasRt4.id,
          resolvedAt: r.status === "selesai" ? new Date(Date.now() - (8 - i) * 86400_000) : null,
        },
      });
      await prisma.reportStatusHistory.create({
        data: {
          tenantId: rt4.id,
          reportId: report.id,
          oldStatus: null,
          newStatus: r.status,
          changedBy: adminRt4.id,
          note: "Status awal data demo",
        },
      });
    }
  }

  // 9. Featured Programs (3 programs)
  const programs = [
    {
      slug: "keamanan-cctv",
      name: "Program Keamanan CCTV",
      category: "cctv",
      description: "Pemantauan titik rawan lingkungan dengan 8 kamera CCTV terintegrasi untuk keamanan warga 24 jam.",
      coverImage: "/images/program-cctv.png",
      status: "aktif",
    },
    {
      slug: "ketahanan-pangan",
      name: "Ketahanan Pangan",
      category: "ketahanan_pangan",
      description: "Kebun hidroponik dan budidaya sayuran organik warga untuk memenuhi kebutuhan pangan sehat lingkungan.",
      coverImage: "/images/program-pangan.png",
      status: "aktif",
    },
    {
      slug: "wirausaha-warga",
      name: "Wirausaha Warga",
      category: "wirausaha",
      description: "Pemberdayaan UMKM lokal RT 4 melalui katalog digital, promosi bersama, dan pelatihan usaha.",
      coverImage: "/images/program-umkm.png",
      status: "aktif",
    },
  ];
  for (const p of programs) {
    await prisma.program.upsert({
      where: { tenantId_slug: { tenantId: rt4.id, slug: p.slug } },
      update: {},
      create: { tenantId: rt4.id, ...p },
    });
  }

  // 10. UMKM Business Profiles
  const existingBiz = await prisma.businessProfile.count({ where: { tenantId: rt4.id } });
  if (existingBiz === 0) {
    await prisma.businessProfile.createMany({
      data: [
        { tenantId: rt4.id, businessName: "Warung Sembako Berkah", ownerName: "Ibu Siti Rahma", category: "Sembako", description: "Kebutuhan harian lengkap harga terjangkau.", contactPublic: "0813-2000-1001" },
        { tenantId: rt4.id, businessName: "Dapur Nusantara Bu Dewi", ownerName: "Ibu Dewi Lestari", category: "Kuliner", description: "Catering harian dan kue tradisional.", contactPublic: "0813-2000-1003" },
        { tenantId: rt4.id, businessName: "Laundry Kilat Melati", ownerName: "Bpk. Hendra Wijaya", category: "Jasa", description: "Cuci setrika rapi, antar-jemput gratis dalam RT.", contactPublic: "0813-2000-1004" },
      ],
    });
  }

  // 11. Announcements
  const anns = [
    {
      slug: "kerja-bakti-akhir-tahun",
      title: "Kerja Bakti Lingkungan Minggu Ini",
      category: "Kegiatan",
      content: "Dihimbau seluruh warga RT 4 untuk mengikuti kerja bakti pembersihan saluran air dan taman mulai pukul 07.00 WIB di area Pos Ronda.",
      isPriority: true,
    },
    {
      slug: "jadwal-pemeriksaan-cctv",
      title: "Pemeliharaan Berkala Titik CCTV",
      category: "Keamanan",
      content: "Petugas akan melakukan pembersihan lensa dan pengecekan jaringan CCTV di Gang 1 hingga Gang 4 pada hari Sabtu pagi.",
      isPriority: false,
    },
    {
      slug: "panen-hidroponik-bersama",
      title: "Panen Raya Selada Hidroponik RT 4",
      category: "Ketahanan Pangan",
      content: "Warga dapat berpartisipasi pada panen bersama kebun ketahanan pangan mulai pukul 08.00 WIB.",
      isPriority: false,
    },
  ];
  for (const a of anns) {
    await prisma.announcement.upsert({
      where: { tenantId_slug: { tenantId: rt4.id, slug: a.slug } },
      update: {},
      create: { tenantId: rt4.id, createdBy: adminRt4.id, status: "terbit", ...a },
    });
  }

  // 12. Notification for demo
  const existingNotif = await prisma.notification.count({ where: { userId: wargaRt4.id } });
  if (existingNotif === 0) {
    await prisma.notification.create({
      data: {
        tenantId: rt4.id,
        userId: wargaRt4.id,
        type: "info",
        title: "Selamat Datang di Lapor Pak RT 4",
        body: "Akun warga Anda sudah aktif. Sampaikan aspirasi, keluhan, atau ajukan surat pengantar dengan mudah.",
        entityType: "tenant",
        entityId: rt4.id,
      },
    });
  }

  console.log("Seed selesai! Akun demo (password: DemoPassword123!):");
  console.log("- Superadmin : superadmin@laporpakrt.local");
  console.log("- Ketua RT 4 : pakrt4@laporpakrt.local");
  console.log("- Petugas    : petugas@laporpakrt.local");
  console.log("- Warga      : warga@laporpakrt.local");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
