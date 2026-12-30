import { ShieldCheck, Building2, Users, FileText, CreditCard } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant, canManageRt } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { formatRupiah, REPORT_STATUS_LABELS } from "@/lib/utils";
import { decryptSensitive } from "@/lib/crypto";
import { UserManagement } from "./UserManagement";
import { VerifyPermanentResidents } from "./VerifyPermanentResidents";
import { VerifyTemporaryResidents } from "./VerifyTemporaryResidents";
import { ProfileEditor } from "./ProfileEditor";
import { AnnouncementEditor } from "./AnnouncementEditor";
import { ManageReports } from "./ManageReports";
import { ManageServices } from "./ManageServices";
import { AdminTabs } from "./AdminTabs";

export const dynamic = "force-dynamic";

function formatAuditMessage(action: string, metadataJson: string | null): string {
  let meta: Record<string, unknown> = {};
  if (metadataJson) {
    try {
      meta = JSON.parse(metadataJson) as Record<string, unknown>;
    } catch {
      meta = {};
    }
  }
  const ticket = typeof meta.ticketNumber === "string" ? ` (${meta.ticketNumber})` : "";
  const fullName = typeof meta.fullName === "string" ? ` "${meta.fullName}"` : "";
  const title = typeof meta.title === "string" ? ` "${meta.title}"` : "";
  const from = typeof meta.from === "string" ? REPORT_STATUS_LABELS[meta.from] ?? meta.from : "";
  const to = typeof meta.to === "string" ? REPORT_STATUS_LABELS[meta.to] ?? meta.to : "";

  switch (action) {
    case "report.create":
      return `Membuat laporan baru${ticket}`;
    case "report.status_update":
      return from && to
        ? `Mengubah status laporan dari "${from}" menjadi "${to}"${ticket}`
        : `Memperbarui status laporan${ticket}`;
    case "service_request.create":
      return `Mengajukan permohonan surat${typeof meta.requestNumber === "string" ? ` (${meta.requestNumber})` : ""}`;
    case "service_request.status_update":
      return `Memperbarui status permohonan surat${typeof meta.requestNumber === "string" ? ` (${meta.requestNumber})` : ""}${to ? ` menjadi "${to}"` : ""}`;
    case "permanent_resident.create":
      return `Menambahkan data warga tetap${fullName}`;
    case "permanent_resident.update":
      return `Mengedit data warga tetap${fullName}`;
    case "permanent_resident.delete":
      return `Menghapus data warga tetap${fullName}`;
    case "permanent_resident.verify":
      return `Memverifikasi data warga tetap${fullName}`;
    case "temporary_resident.create":
      return `Menambahkan data warga sementara${fullName}`;
    case "temporary_resident.update":
      return `Mengedit data warga sementara${fullName}`;
    case "temporary_resident.delete":
      return `Menghapus data warga sementara${fullName}`;
    case "temporary_resident.verify":
      return `Memverifikasi data warga sementara${fullName}`;
    case "announcement.create":
      return `Menambahkan pengumuman baru${title}`;
    case "announcement.update":
      return `Mengedit pengumuman${title}`;
    case "announcement.delete":
      return `Menghapus pengumuman${title}`;
    case "profile.update":
      return "Memperbarui profil, visi & misi RT";
    case "user.create":
      return `Membuat akun pengguna baru${typeof meta.email === "string" ? ` (${meta.email})` : ""}`;
    case "user.update":
      return `Mengedit akun pengguna${typeof meta.email === "string" ? ` (${meta.email})` : ""}`;
    case "user.delete":
      return `Menghapus akun pengguna${typeof meta.email === "string" ? ` (${meta.email})` : ""}`;
    default:
      return action.replace(/[._]/g, " ");
  }
}

export default async function AdminPage() {
  const session = await getCurrentSession();
  const tenant = session
    ? await prisma.tenant.findUnique({ where: { id: session.tenantId } })
    : await getDefaultTenant();

  const hasAdminAccess = Boolean(
    session && (session.isSuperadmin || canManageRt(session.roleName))
  );
  const canManageAccounts = Boolean(
    session && (session.isSuperadmin || session.roleName === "ketua_rt")
  );

  if (!hasAdminAccess || !session) {
    return (
      <AppShell rtLabel={tenant?.rtLabel ?? "RT 4"} isSuperadmin={false}>
        <div className="px-4 lg:px-8 pt-16 max-w-md mx-auto text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F01825]/15 border border-[#F01825]/40 flex items-center justify-center">
            <ShieldCheck className="w-7 h-7 text-[#F01825]" />
          </div>
          <h1 className="text-xl font-extrabold">Akses Khusus Superadmin</h1>
          <p className="text-sm text-[#9fb7b2]">
            Panel Pengurus hanya dapat diakses oleh Superadmin. Silakan login terlebih dahulu.
          </p>
          <a
            href="/profil"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#F01825] hover:bg-[#d1121e] text-sm font-bold text-white"
          >
            Login Superadmin
          </a>
        </div>
      </AppShell>
    );
  }

  const tenantId = tenant?.id ?? "";
  const [tenantsCount, residentsCount, pendingResidents, reports, subscription, permanentResidents, temporaryResidents, announcements, auditLogs, serviceRequests] = await Promise.all([
    prisma.tenant.count(),
    tenantId ? prisma.resident.count({ where: { tenantId } }) : 0,
    tenantId ? prisma.resident.count({ where: { tenantId, verificationStatus: "menunggu" } }) : 0,
    tenantId
      ? prisma.report.findMany({
          where: { tenantId },
          include: {
            category: { select: { name: true } },
            statusHistory: {
              orderBy: { createdAt: "desc" },
              take: 1,
              select: { note: true },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 20,
        })
      : [],
    tenantId
      ? prisma.subscription.findFirst({
          where: { tenantId },
          include: { plan: true },
        })
      : null,
    session?.isSuperadmin && tenantId
      ? prisma.permanentResident.findMany({
          where: { tenantId },
          orderBy: { createdAt: "desc" },
          take: 50,
        })
      : [],
    session?.isSuperadmin && tenantId
      ? prisma.temporaryResident.findMany({
          where: { tenantId },
          orderBy: { createdAt: "desc" },
          take: 50,
        })
      : [],
    session?.isSuperadmin && tenantId
      ? prisma.announcement.findMany({
          where: { tenantId },
          orderBy: [{ createdAt: "desc" }],
          take: 50,
        })
      : [],
    canManageAccounts && tenantId
      ? prisma.auditLog.findMany({
          where: { tenantId },
          include: { actor: { select: { name: true, email: true } } },
          orderBy: { createdAt: "desc" },
          take: 10,
        })
      : [],
    tenantId
      ? prisma.serviceRequest.findMany({
          where: { tenantId },
          include: {
            serviceType: { select: { name: true } },
            resident: { select: { fullName: true } },
          },
          orderBy: { submittedAt: "desc" },
          take: 30,
        })
      : [],
  ]);

  return (
    <AppShell rtLabel={tenant?.rtLabel ?? "RT 4"} isSuperadmin={true}>
      <div className="px-4 lg:px-8 pt-6 space-y-6">
        <div>
          <h1 className="text-xl font-extrabold flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#F01825]" />
            Panel Pengurus & SaaS
          </h1>
          <p className="text-xs text-[#9fb7b2]">
            Ringkasan operasional {tenant?.name ?? "Lapor Pak RT 4"} dan status langganan platform
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-4">
            <Users className="w-4 h-4 text-emerald-300 mb-1" />
            <p className="text-[11px] text-[#9fb7b2]">Warga {tenant?.rtLabel}</p>
            <p className="text-2xl font-black">
              {permanentResidents.filter((r) => r.verificationStatus === "selesai").length +
                temporaryResidents.filter((r) => r.verificationStatus === "selesai").length}
            </p>
          </div>
          <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-4">
            <FileText className="w-4 h-4 text-amber-300 mb-1" />
            <p className="text-[11px] text-[#9fb7b2]">Menunggu Verifikasi</p>
            <p className="text-2xl font-black">
              {permanentResidents.filter((r) => r.verificationStatus !== "selesai").length +
                temporaryResidents.filter((r) => r.verificationStatus !== "selesai").length}
            </p>
          </div>
          <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-4">
            <Building2 className="w-4 h-4 text-cyan-300 mb-1" />
            <p className="text-[11px] text-[#9fb7b2]">Laporan Masuk</p>
            <p className="text-2xl font-black">{reports.length}</p>
          </div>
        </div>

        {subscription && (
          <div className="rounded-2xl bg-gradient-to-r from-[#0a2923] to-[#071b18] border border-emerald-500/25 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-emerald-300 font-bold uppercase">Status Langganan: {subscription.status}</p>
              <p className="text-sm font-bold">
                Paket {subscription.plan.name} — {formatRupiah(subscription.plan.price)} / bulan
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-900/60 border border-emerald-400/30 text-xs font-bold text-emerald-200">
              Multi-Tenant Aktif
            </span>
          </div>
        )}

        <AdminTabs
          canManageAccounts={canManageAccounts}
          reportBadge={reports.filter((r) => r.status !== "selesai" && r.status !== "ditolak").length}
          suratBadge={serviceRequests.filter((s) => s.status !== "selesai" && s.status !== "ditolak").length}
          suratSlot={
            <ManageServices
              initialItems={serviceRequests.map((s) => ({
                id: s.id,
                requestNumber: s.requestNumber,
                serviceName: s.serviceType.name,
                residentName: s.resident.fullName,
                purpose: s.purpose,
                status: s.status,
                notes: s.notes,
                submittedAt: s.submittedAt.toISOString(),
              }))}
            />
          }
          wargaBadge={
            permanentResidents.filter((r) => r.verificationStatus !== "selesai").length +
            temporaryResidents.filter((r) => r.verificationStatus !== "selesai").length
          }
          laporanSlot={
            <ManageReports
              initialItems={reports.map((r) => ({
                id: r.id,
                ticketNumber: r.ticketNumber,
                title: r.title,
                type: r.type,
                categoryName: r.category.name,
                description: r.description,
                locationText: r.locationText,
                status: r.status,
                createdAt: r.createdAt.toISOString(),
                latestNote: r.statusHistory[0]?.note ?? null,
              }))}
            />
          }
          wargaSlot={
            <>
              <VerifyPermanentResidents
                initialItems={permanentResidents.map((r) => ({
                  id: r.id,
                  fullName: r.fullName,
                  gender: r.gender,
                  birthPlace: r.birthPlace,
                  birthDate: r.birthDate ? r.birthDate.toISOString() : null,
                  educationLevel: r.educationLevel,
                  occupation: r.occupation,
                  phone: r.phone,
                  address: r.address,
                  kkLast4: r.kkEncrypted ? decryptSensitive(r.kkEncrypted) || r.kkLast4 : r.kkLast4,
                  nikLast4: r.nikEncrypted ? decryptSensitive(r.nikEncrypted) || r.nikLast4 : r.nikLast4,
                  verificationStatus: r.verificationStatus,
                }))}
              />
              <VerifyTemporaryResidents
                initialItems={temporaryResidents.map((r) => ({
                  id: r.id,
                  fullName: r.fullName,
                  phone: r.phone,
                  address: r.address,
                  ktpUrl: r.ktpUrl,
                  kkUrl: r.kkUrl,
                  verificationStatus: r.verificationStatus,
                }))}
              />
            </>
          }
          pengumumanSlot={
            <AnnouncementEditor
              initialItems={announcements.map((a) => ({
                id: a.id,
                title: a.title,
                category: a.category,
                content: a.content,
                isPriority: a.isPriority,
                publishedAt: a.publishedAt ? a.publishedAt.toISOString() : null,
              }))}
            />
          }
          profilSlot={<ProfileEditor />}
          akunSlot={canManageAccounts ? <UserManagement /> : null}
          logSlot={
            canManageAccounts ? (
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold">Log Aktivitas Sistem (Khusus Superadmin)</h2>
                  <span className="text-[11px] text-[#9fb7b2]">{auditLogs.length} catatan terbaru</span>
                </div>
                {auditLogs.length === 0 ? (
                  <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-6 text-center text-xs text-[#9fb7b2]">
                    Belum ada log aktivitas tercatat.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {auditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-2xl bg-[#071e1a] border border-white/10 p-3.5 space-y-1 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-white">
                            {log.actor ? log.actor.name : "Warga / Publik"}
                          </p>
                          <span className="text-[10px] text-[#7b9993] shrink-0">
                            {log.createdAt.toLocaleString("id-ID")}
                          </span>
                        </div>
                        <p className="text-[#d4e6e1]">
                          {formatAuditMessage(log.action, log.metadataJson)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ) : null
          }
        />
      </div>
    </AppShell>
  );
}
