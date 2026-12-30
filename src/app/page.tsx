import Link from "next/link";
import {
  Bell,
  Menu,
  UserPlus,
  UserRoundPlus,
  FileText,
  Megaphone,
  Info,
  Shield,
  Sprout,
  Store,
  Users,
  CheckCircle2,
  BarChart3,
  LogIn,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { LoginModalButton } from "@/components/LoginModalButton";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getCurrentSession();
  const tenant = session
    ? await prisma.tenant.findUnique({ where: { id: session.tenantId } })
    : await getDefaultTenant();

  const tenantId = tenant?.id ?? "";
  const rtLabel = tenant?.rtLabel ?? "RT 4";
  const slogan = tenant?.slogan ?? "Layanan Aspirasi, Keluhan, dan Informasi Warga";
  const tagline = tenant?.tagline ?? "Lingkungan Aman, Produktif, dan Berdaya";
  const leaderPhoto = tenant?.leaderPhoto ?? "/images/pak-rt-portrait.jpg";

  const [
    permanentCount,
    temporaryCount,
    reportCount,
    doneCount,
    unreadNotifs,
    programs,
    announcements,
  ] = tenantId
    ? await Promise.all([
        prisma.permanentResident.count({
          where: { tenantId, verificationStatus: "selesai" },
        }),
        prisma.temporaryResident.count({
          where: { tenantId, verificationStatus: "selesai" },
        }),
        prisma.report.count({ where: { tenantId } }),
        prisma.report.count({ where: { tenantId, status: "selesai" } }),
        session
          ? prisma.notification.count({ where: { userId: session.userId, readAt: null } })
          : Promise.resolve(1),
        prisma.program.findMany({ where: { tenantId }, orderBy: { createdAt: "asc" }, take: 3 }),
        prisma.announcement.findMany({
          where: { tenantId, status: "terbit" },
          orderBy: [{ isPriority: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
          take: 20,
        }),
      ])
    : [0, 0, 0, 0, 0, [], []];

  const residentCount = permanentCount + temporaryCount;
  const infoAnnouncements = announcements
    .filter((a) => a.category !== "Unggulan")
    .slice(0, 5);
  const featuredAnnouncements = announcements
    .filter((a) => a.category === "Unggulan")
    .slice(0, 5);

  const programIcons = [Shield, Sprout, Store];

  return (
    <AppShell rtLabel={rtLabel} isSuperadmin={Boolean(session?.isSuperadmin)}>
      {/* Hero Banner with full framed portrait matching user preference */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#041714] via-[#03110F] to-[#1a0507] border-b border-[#F01825]/40 pt-3 pb-5 px-4 lg:rounded-b-3xl lg:px-8">
        {/* Top bar */}
        <div className="relative z-10 flex items-center justify-between mb-4">
          <Link
            href="/admin"
            aria-label="Menu pengurus"
            className="inline-flex items-center gap-2 p-2 -ml-2 rounded-xl hover:bg-white/10 transition-colors"
          >
            <Menu className="w-5 h-5 text-white" />
            <span className="text-xs font-semibold text-white/90">Struktur</span>
          </Link>
          <div className="flex items-center gap-1.5">
            <LoginModalButton
              userName={session?.name ?? null}
              isSuperadmin={Boolean(session?.isSuperadmin)}
            />
            <Link
              href="/profil"
              aria-label="Notifikasi"
              className="relative inline-flex items-center gap-1.5 px-2 py-1.5 rounded-xl hover:bg-white/10 transition-colors"
            >
              <Bell className="w-4 h-4 text-amber-300" />
              <span className="text-xs font-semibold text-white/90 hidden sm:inline">
                {unreadNotifs > 0 ? `${unreadNotifs} Info` : "Info"}
              </span>
            </Link>
          </div>
        </div>

        {/* Brand left + Full framed portrait right */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5 mb-2.5">
              {/* House + Megaphone SVG mark */}
              <svg
                viewBox="0 0 64 64"
                className="w-12 h-12 sm:w-14 sm:h-14 shrink-0"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M10 30L32 12L54 30V54H10V30Z"
                  stroke="#ffffff"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
                <path d="M22 36L38 29V45L22 38V36Z" fill="#ffffff" />
                <rect x="19" y="35" width="4" height="5" rx="1" fill="#ffffff" />
                <path d="M24 40L26 47H23L21 40H24Z" fill="#ffffff" />
                <path
                  d="M43 32L49 28M44 37H51M43 42L49 46"
                  stroke="#F01825"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
              <div>
                <h1 className="text-[28px] sm:text-4xl font-black italic tracking-tight leading-[0.95] text-white">
                  Lapor
                  <span className="block text-[#F01825]">Pak RT</span>
                </h1>
              </div>
            </div>

            <p className="text-[13px] sm:text-sm font-medium italic text-white/90 leading-snug mb-3.5 max-w-md">
              {slogan} {rtLabel}
            </p>

            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center px-3 py-1 rounded-lg bg-[#F01825] text-white text-sm sm:text-base font-black tracking-wide shadow-md shadow-[#F01825]/30">
                {rtLabel}
              </span>
              <span className="h-8 w-[1.5px] bg-white/40" />
              <p className="text-[11px] sm:text-xs font-medium text-white/90 leading-tight max-w-[180px]">
                {tagline}
              </p>
            </div>
          </div>

          {/* Full uncropped portrait inside rounded red-bordered frame */}
          <div className="shrink-0 w-[124px] h-[156px] sm:w-[165px] sm:h-[205px] rounded-2xl overflow-hidden border border-[#F01825]/60 bg-[#1a1a1a] shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
            <img
              src={leaderPhoto}
              alt={`Foto ${tenant?.leaderName ?? "Pak RT"}`}
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>
      </section>

      <div className="px-4 lg:px-8 space-y-6 mt-2">
        {/* Top 3 Service Cards */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <Link
            href="/warga?type=tetap&tambah=1"
            className="rounded-2xl bg-gradient-to-b from-[#0f4c2f] to-[#082c1b] border border-emerald-400/20 p-3 sm:p-4 flex flex-col items-center text-center hover:border-emerald-400/50 transition-colors active:scale-[0.98]"
          >
            <UserPlus className="w-8 h-8 sm:w-10 sm:h-10 text-white mb-2" />
            <span className="text-[12px] sm:text-sm font-bold leading-tight text-white">
              Tambahkan Warga (Tetap)
            </span>
          </Link>

          <Link
            href="/warga?type=sementara&tambah=1"
            className="rounded-2xl bg-gradient-to-b from-[#7a5410] to-[#3c2906] border border-amber-400/25 p-3 sm:p-4 flex flex-col items-center text-center hover:border-amber-400/60 transition-colors active:scale-[0.98]"
          >
            <UserRoundPlus className="w-8 h-8 sm:w-10 sm:h-10 text-white mb-2" />
            <span className="text-[12px] sm:text-sm font-bold leading-tight text-white">
              Tambahkan Warga (Sementara)
            </span>
          </Link>

          <Link
            href="/layanan"
            className="rounded-2xl bg-gradient-to-b from-[#175c6e] to-[#0b313c] border border-cyan-400/20 p-3 sm:p-4 flex flex-col items-center text-center hover:border-cyan-400/50 transition-colors active:scale-[0.98]"
          >
            <FileText className="w-8 h-8 sm:w-10 sm:h-10 text-white mb-2" />
            <span className="text-[12px] sm:text-sm font-bold leading-tight text-white">
              Surat Pengantar / Keterangan
            </span>
          </Link>
        </section>

        {/* Wide Action Card: Keluhan Warga */}
        <section>
          <Link
            href="/lapor"
            className="rounded-2xl bg-gradient-to-r from-[#8f1820] to-[#3a0d11] border border-[#F01825]/35 px-4 py-4 flex items-center gap-3 hover:border-[#F01825]/70 transition-colors active:scale-[0.98]"
          >
            <Megaphone className="w-9 h-9 text-white shrink-0" />
            <span className="text-sm sm:text-base font-extrabold leading-tight text-white">
              Keluhan & Aspirasi Warga
            </span>
          </Link>
        </section>

        {/* Informasi Terbaru langsung tampil di Beranda */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Info className="w-5 h-5 text-purple-300" />
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                Informasi Terbaru {rtLabel}
              </h2>
            </div>
            <Link
              href="/informasi"
              className="text-xs font-semibold text-[#9fb7b2] hover:text-white transition-colors"
            >
              Lihat semua →
            </Link>
          </div>

          {infoAnnouncements.length === 0 ? (
            <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-4 text-xs text-[#9fb7b2]">
              Belum ada informasi terbaru saat ini.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {infoAnnouncements.map((a) => {
                const match = a.content.match(/\[LAMPIRAN\](\/[^\s]+)/i);
                const attachmentUrl = match?.[1] ?? null;
                const isImage = Boolean(
                  attachmentUrl && /\.(png|jpe?g|webp|gif)$/i.test(attachmentUrl)
                );
                const isPdf = Boolean(attachmentUrl && /\.pdf$/i.test(attachmentUrl));
                return (
                  <Link
                    key={a.id}
                    href={`/informasi?id=${a.id}`}
                    className="group block space-y-2"
                  >
                    <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#071e1a] border border-white/10 group-hover:border-purple-300/50 transition-colors">
                      {isImage && attachmentUrl ? (
                        <img
                          src={attachmentUrl}
                          alt={a.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0f2e28] to-[#051613] text-[#9fb7b2] gap-1">
                          {isPdf ? (
                            <FileText className="w-6 h-6 text-[#F01825]" />
                          ) : (
                            <Info className="w-6 h-6 text-purple-300" />
                          )}
                          <span className="text-[10px] font-bold uppercase tracking-wide">
                            {isPdf ? "Dokumen PDF" : a.isPriority ? "Penting" : a.category}
                          </span>
                        </div>
                      )}
                      {a.isPriority && (
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#F01825] text-white text-[9px] font-black uppercase">
                          Penting
                        </span>
                      )}
                    </div>
                    <p className="font-bold text-xs leading-snug text-white group-hover:text-purple-200 line-clamp-2 transition-colors">
                      {a.title}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Program Unggulan RT (from announcements with category = "Unggulan") */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-5 rounded-full bg-[#F01825]" />
            <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
              Program Unggulan {rtLabel}
            </h2>
          </div>

          {featuredAnnouncements.length === 0 ? (
            <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-4 text-xs text-[#9fb7b2]">
              Belum ada program unggulan. Tambahkan dari Panel Pengurus → Pengumuman dengan kategori <strong className="text-white">Unggulan</strong>.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {featuredAnnouncements.map((a) => {
                const match = a.content.match(/\[LAMPIRAN\](\/[^\s]+)/i);
                const attachmentUrl = match?.[1] ?? null;
                const isImage = Boolean(
                  attachmentUrl && /\.(png|jpe?g|webp|gif)$/i.test(attachmentUrl)
                );
                const isPdf = Boolean(attachmentUrl && /\.pdf$/i.test(attachmentUrl));
                return (
                  <Link
                    key={a.id}
                    href={`/informasi?id=${a.id}`}
                    className="group block space-y-2"
                  >
                    <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#071e1a] border border-[#F01825]/50 group-hover:border-[#F01825] transition-colors">
                      {isImage && attachmentUrl ? (
                        <img
                          src={attachmentUrl}
                          alt={a.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#2a0a0d] to-[#051613] text-[#9fb7b2] gap-1">
                          {isPdf ? (
                            <FileText className="w-6 h-6 text-[#F01825]" />
                          ) : (
                            <Shield className="w-6 h-6 text-[#F01825]" />
                          )}
                          <span className="text-[10px] font-bold uppercase tracking-wide text-white/80">
                            {isPdf ? "Dokumen PDF" : "Unggulan"}
                          </span>
                        </div>
                      )}
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#F01825] text-white text-[9px] font-black uppercase">
                        Unggulan
                      </span>
                    </div>
                    <p className="font-bold text-xs leading-snug text-white group-hover:text-red-200 line-clamp-2 transition-colors">
                      {a.title}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Statistik Layanan (real DB counts) */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="w-5 h-5 text-[#F01825]" />
            <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
              Statistik Layanan
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <Link
              href="/warga"
              className="rounded-2xl bg-[#07261c] border border-emerald-500/20 hover:border-emerald-400/50 p-3 flex items-center gap-2.5 transition-colors"
            >
              <Users className="w-7 h-7 sm:w-8 sm:h-8 text-emerald-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs text-[#b9d6cc] leading-tight">
                  Warga Terdaftar
                </p>
                <p className="text-xl sm:text-2xl font-black text-white tabular-nums">
                  {residentCount}
                </p>
              </div>
            </Link>

            <Link
              href="/lapor"
              className="rounded-2xl bg-[#08262d] border border-cyan-400/20 hover:border-cyan-400/50 p-3 flex items-center gap-2.5 transition-colors"
            >
              <FileText className="w-7 h-7 sm:w-8 sm:h-8 text-cyan-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs text-[#b9d2d6] leading-tight">
                  Laporan Masuk
                </p>
                <p className="text-xl sm:text-2xl font-black text-white tabular-nums">
                  {reportCount}
                </p>
              </div>
            </Link>

            <Link
              href="/lapor"
              className="rounded-2xl bg-[#072618] border border-emerald-400/25 hover:border-emerald-400/60 p-3 flex items-center gap-2.5 transition-colors"
            >
              <CheckCircle2 className="w-7 h-7 sm:w-8 sm:h-8 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs text-[#b9d6c2] leading-tight">
                  Selesai Ditanggapi
                </p>
                <p className="text-xl sm:text-2xl font-black text-white tabular-nums">
                  {doneCount}
                </p>
              </div>
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
