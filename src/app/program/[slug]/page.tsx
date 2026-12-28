import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Store, Shield, Sprout } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

export const dynamic = "force-dynamic";

export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getCurrentSession();
  const tenant = session
    ? await prisma.tenant.findUnique({ where: { id: session.tenantId } })
    : await getDefaultTenant();

  if (!tenant) notFound();

  const program = await prisma.program.findUnique({
    where: { tenantId_slug: { tenantId: tenant.id, slug } },
  });
  if (!program) notFound();

  const businesses =
    program.category === "wirausaha"
      ? await prisma.businessProfile.findMany({ where: { tenantId: tenant.id, status: "aktif" } })
      : [];

  return (
    <AppShell rtLabel={tenant.rtLabel}>
      <div className="px-4 lg:px-8 pt-6 space-y-5">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9fb7b2] hover:text-white">
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </Link>

        <div className="rounded-3xl overflow-hidden border border-[#F01825]/50 bg-[#071e1a]">
          <img
            src={program.coverImage ?? "/images/program-cctv.png"}
            alt={program.name}
            className="w-full h-52 sm:h-64 object-cover"
          />
          <div className="p-5 space-y-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-900/60 text-emerald-300 border border-emerald-500/30">
              {program.status}
            </span>
            <h1 className="text-2xl font-extrabold">{program.name}</h1>
            <p className="text-sm text-[#c7dbd6] leading-relaxed">{program.description}</p>
          </div>
        </div>

        {program.category === "cctv" && (
          <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-4 text-sm text-[#c7dbd6] space-y-1">
            <p className="font-bold flex items-center gap-2 text-white">
              <Shield className="w-4 h-4 text-[#F01825]" />
              Kebijakan Privasi & Keamanan CCTV
            </p>
            <p className="text-xs text-[#9fb7b2]">
              Akses tayangan langsung, alamat IP kamera, dan kredensial perangkat tidak ditampilkan ke publik.
              Hanya pengurus berwenang yang dapat mengakses rekaman sesuai prosedur keamanan lingkungan.
            </p>
          </div>
        )}

        {program.category === "ketahanan_pangan" && (
          <div className="rounded-2xl bg-[#071e1a] border border-white/10 p-4 text-sm text-[#c7dbd6] space-y-1">
            <p className="font-bold flex items-center gap-2 text-white">
              <Sprout className="w-4 h-4 text-emerald-400" />
              Kebun Hidroponik & Pangan Sehat
            </p>
            <p className="text-xs text-[#9fb7b2]">
              Warga dapat bergabung dalam jadwal tanam, perawatan nutrisi hidroponik, dan panen bersama setiap akhir pekan.
            </p>
          </div>
        )}

        {program.category === "wirausaha" && (
          <section className="space-y-3">
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <Store className="w-4 h-4 text-[#F01825]" />
              Katalog UMKM Warga {tenant.rtLabel}
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {businesses.map((b) => (
                <div key={b.id} className="rounded-2xl bg-[#071e1a] border border-white/10 p-4 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-amber-300">{b.category}</span>
                  <h3 className="font-bold text-sm">{b.businessName}</h3>
                  <p className="text-xs text-[#b7ccc7]">{b.description}</p>
                  <p className="text-[11px] text-[#7b9993] pt-1">
                    {b.ownerName} · {b.contactPublic ?? "-"}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
