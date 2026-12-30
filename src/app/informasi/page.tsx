import Link from "next/link";
import { Info, Pin } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { formatTanggalIndonesia } from "@/lib/utils";
import { AnnouncementEditor } from "@/app/admin/AnnouncementEditor";

export const dynamic = "force-dynamic";

export default async function InformasiPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  const session = await getCurrentSession();
  const tenant = session
    ? await prisma.tenant.findUnique({ where: { id: session.tenantId } })
    : await getDefaultTenant();

  const items = tenant
    ? await prisma.announcement.findMany({
        where: {
          tenantId: tenant.id,
          status: "terbit",
          ...(id ? { id } : {}),
        },
        orderBy: [{ createdAt: "desc" }],
      })
    : [];

  return (
    <AppShell rtLabel={tenant?.rtLabel ?? "RT 4"} isSuperadmin={Boolean(session?.isSuperadmin)}>
      <div className="px-4 lg:px-8 pt-6 space-y-5">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <h1 className="text-xl font-extrabold flex items-center gap-2">
              <Info className="w-5 h-5 text-purple-300" />
              Informasi & Pengumuman
            </h1>
            <p className="text-xs text-[#9fb7b2]">
              Kabar terbaru, jadwal kerja bakti, dan informasi penting warga {tenant?.rtLabel ?? "RT 4"}
            </p>
          </div>
          {id && (
            <Link
              href="/informasi"
              className="text-xs font-semibold text-[#9fb7b2] hover:text-white transition-colors"
            >
              Lihat semua informasi →
            </Link>
          )}
        </div>

        {session?.isSuperadmin && !id ? (
          <AnnouncementEditor
            initialItems={items.map((a) => ({
              id: a.id,
              title: a.title,
              category: a.category,
              content: a.content,
              isPriority: a.isPriority,
              publishedAt: a.publishedAt ? a.publishedAt.toISOString() : null,
            }))}
          />
        ) : items.length === 0 ? (
          <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-8 text-center text-sm text-[#9fb7b2]">
            Belum ada pengumuman yang diterbitkan.
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((a, idx) => {
              const hasAttachment = a.content.includes("\n[LAMPIRAN]");
              const text = hasAttachment ? a.content.split("\n[LAMPIRAN]")[0] : a.content;
              const url = hasAttachment ? a.content.split("\n[LAMPIRAN]")[1].trim() : null;
              const isImg = Boolean(url && /\.(jpe?g|png|webp|gif|bmp)$/i.test(url));
              const isLatest = idx === 0;
              return (
                <article
                  key={a.id}
                  className={`rounded-2xl p-4 space-y-2 border ${
                    isLatest
                      ? "bg-[#0a2923] border-emerald-500/45 shadow-lg shadow-emerald-950/30"
                      : "bg-[#071e1a] border-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      {isLatest && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                          Terbaru
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#3b3556] text-purple-100">
                        {a.isPriority && <Pin className="w-3 h-3" />}
                        {a.category}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#7b9993]">
                      {a.publishedAt
                        ? new Intl.DateTimeFormat("id-ID", {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          }).format(new Date(a.publishedAt))
                        : formatTanggalIndonesia(a.publishedAt)}
                    </span>
                  </div>
                  <h2 className="font-extrabold text-base">{a.title}</h2>
                  <p className="text-sm text-[#c7dbd6] leading-relaxed whitespace-pre-wrap">{text}</p>
                  {url && isImg && (
                    id ? (
                      <div className="pt-2 flex justify-center">
                        <img
                          src={url}
                          alt={a.title}
                          className="w-auto max-w-full h-auto max-h-[75vh] rounded-xl border border-white/10 object-contain bg-[#03110F]"
                        />
                      </div>
                    ) : (
                      <div className="pt-2 flex justify-center">
                        <a href={url} target="_blank" rel="noreferrer" className="inline-block max-w-full">
                          <img
                            src={url}
                            alt={a.title}
                            className="w-auto max-w-full h-auto max-h-[360px] rounded-xl border border-white/10 object-contain bg-[#03110F] hover:opacity-90 transition"
                          />
                        </a>
                      </div>
                    )
                  )}
                  {url && !isImg && /\.pdf$/i.test(url) && (
                    <div className="space-y-2 pt-2 flex flex-col items-center">
                      <iframe
                        src={url}
                        title={a.title}
                        className="w-full max-w-2xl aspect-[4/3] max-h-[520px] rounded-xl border border-white/10 bg-white"
                      />
                      <a href={url} target="_blank" rel="noreferrer" className="inline-block text-xs font-bold text-emerald-300 underline">
                        Buka PDF Ukuran Penuh
                      </a>
                    </div>
                  )}
                  {url && !isImg && !/\.pdf$/i.test(url) && (
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-xs font-bold text-emerald-300"
                    >
                      📄 Preview / Unduh {url.split("/").pop()}
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
