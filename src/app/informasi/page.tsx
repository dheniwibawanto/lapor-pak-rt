import { Info, Pin } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { formatTanggalIndonesia } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function InformasiPage() {
  const session = await getCurrentSession();
  const tenant = session
    ? await prisma.tenant.findUnique({ where: { id: session.tenantId } })
    : await getDefaultTenant();

  const items = tenant
    ? await prisma.announcement.findMany({
        where: { tenantId: tenant.id, status: "terbit" },
        orderBy: [{ isPriority: "desc" }, { publishedAt: "desc" }],
      })
    : [];

  return (
    <AppShell rtLabel={tenant?.rtLabel ?? "RT 4"}>
      <div className="px-4 lg:px-8 pt-6 space-y-5">
        <div>
          <h1 className="text-xl font-extrabold flex items-center gap-2">
            <Info className="w-5 h-5 text-purple-300" />
            Informasi & Pengumuman
          </h1>
          <p className="text-xs text-[#9fb7b2]">
            Kabar terbaru, jadwal kerja bakti, dan informasi penting warga {tenant?.rtLabel ?? "RT 4"}
          </p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-8 text-center text-sm text-[#9fb7b2]">
            Belum ada pengumuman yang diterbitkan.
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((a) => (
              <article
                key={a.id}
                className="rounded-2xl bg-[#071e1a] border border-white/10 p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#3b3556] text-purple-100">
                    {a.isPriority && <Pin className="w-3 h-3" />}
                    {a.category}
                  </span>
                  <span className="text-[11px] text-[#7b9993]">
                    {formatTanggalIndonesia(a.publishedAt)}
                  </span>
                </div>
                <h2 className="font-extrabold text-base">{a.title}</h2>
                <p className="text-sm text-[#c7dbd6] leading-relaxed">{a.content}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
