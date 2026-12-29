import { ShieldCheck, Building2, Users, FileText, CreditCard } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { formatRupiah, REPORT_STATUS_LABELS } from "@/lib/utils";
import { decryptSensitive } from "@/lib/crypto";
import { UserManagement } from "./UserManagement";
import { VerifyPermanentResidents } from "./VerifyPermanentResidents";
import { VerifyTemporaryResidents } from "./VerifyTemporaryResidents";
import { ProfileEditor } from "./ProfileEditor";
import { AnnouncementEditor } from "./AnnouncementEditor";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getCurrentSession();
  const tenant = session
    ? await prisma.tenant.findUnique({ where: { id: session.tenantId } })
    : await getDefaultTenant();

  if (!session?.isSuperadmin) {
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
  const [tenantsCount, residentsCount, pendingResidents, reports, subscription, permanentResidents, temporaryResidents, announcements] = await Promise.all([
    prisma.tenant.count(),
    tenantId ? prisma.resident.count({ where: { tenantId } }) : 0,
    tenantId ? prisma.resident.count({ where: { tenantId, verificationStatus: "menunggu" } }) : 0,
    tenantId
      ? prisma.report.findMany({
          where: { tenantId },
          include: { category: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 10,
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

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-4">
            <Building2 className="w-4 h-4 text-cyan-300 mb-1" />
            <p className="text-[11px] text-[#9fb7b2]">Total Tenant</p>
            <p className="text-2xl font-black">{tenantsCount}</p>
          </div>
          <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-4">
            <Users className="w-4 h-4 text-emerald-300 mb-1" />
            <p className="text-[11px] text-[#9fb7b2]">Warga {tenant?.rtLabel}</p>
            <p className="text-2xl font-black">{residentsCount}</p>
          </div>
          <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-4">
            <FileText className="w-4 h-4 text-amber-300 mb-1" />
            <p className="text-[11px] text-[#9fb7b2]">Menunggu Verifikasi</p>
            <p className="text-2xl font-black">{pendingResidents}</p>
          </div>
          <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-4">
            <CreditCard className="w-4 h-4 text-[#F01825] mb-1" />
            <p className="text-[11px] text-[#9fb7b2]">Paket Aktif</p>
            <p className="text-lg font-extrabold truncate">{subscription?.plan.name ?? "Free"}</p>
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

        {session?.isSuperadmin && <ProfileEditor />}

        {session?.isSuperadmin && (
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
        )}

        {session?.isSuperadmin && <UserManagement />}

        {session?.isSuperadmin && (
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
        )}

        {session?.isSuperadmin && (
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
        )}

        <section className="space-y-2.5">
          <h2 className="text-sm font-extrabold">Laporan Masuk Terbaru</h2>
          <div className="space-y-2">
            {reports.map((r) => (
              <div key={r.id} className="rounded-2xl bg-[#071e1a] border border-white/10 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-[#7b9993]">{r.ticketNumber}</p>
                  <p className="font-bold text-sm truncate">{r.title}</p>
                  <p className="text-xs text-[#9fb7b2]">{r.category.name}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/10 text-white shrink-0">
                  {REPORT_STATUS_LABELS[r.status] ?? r.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
