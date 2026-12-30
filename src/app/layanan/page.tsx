import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { LayananClient } from "./LayananClient";

export const dynamic = "force-dynamic";

const DEFAULT_SERVICE_TYPES = [
  { code: "ktp-kk", name: "Surat Pengantar KTP / KK", description: "Pengantar pembuatan, perpanjangan, atau perubahan data KTP/KK" },
  { code: "domisili", name: "Surat Keterangan Domisili", description: "Keterangan tempat tinggal warga tetap maupun sementara" },
  { code: "sktm", name: "Surat Keterangan Tidak Mampu (SKTM)", description: "Pengantar keperluan beasiswa, kesehatan, atau bantuan sosial" },
  { code: "pindah", name: "Surat Pengantar Pindah / Datang", description: "Pengantar administrasi pindah keluar atau datang masuk" },
  { code: "sku", name: "Surat Keterangan Usaha (SKU)", description: "Keterangan kepemilikan usaha/UMKM di lingkungan RT" },
  { code: "kelahiran", name: "Surat Keterangan Kelahiran", description: "Pengantar pembuatan akta kelahiran" },
  { code: "kematian", name: "Surat Keterangan Kematian", description: "Pengantar pembuatan akta kematian" },
  { code: "skck", name: "Surat Pengantar SKCK", description: "Pengantar pembuatan Surat Keterangan Catatan Kepolisian" },
  { code: "belum-menikah", name: "Surat Keterangan Belum Menikah", description: "Pengantar keperluan pernikahan atau pekerjaan" },
  { code: "lainnya", name: "Surat Pengantar Lainnya", description: "Keperluan administrasi kelurahan/instansi lainnya" },
];

export default async function LayananPage() {
  const session = await getCurrentSession();
  const tenant = session
    ? await prisma.tenant.findUnique({ where: { id: session.tenantId } })
    : await getDefaultTenant();

  const tenantId = tenant?.id ?? "";
  let serviceTypes = tenantId
    ? await prisma.serviceType.findMany({ where: { tenantId, isActive: true }, orderBy: { name: "asc" } })
    : [];

  if (tenantId && serviceTypes.length === 0) {
    for (const s of DEFAULT_SERVICE_TYPES) {
      await prisma.serviceType.upsert({
        where: { tenantId_code: { tenantId, code: s.code } },
        update: {},
        create: { tenantId, code: s.code, name: s.name, description: s.description, isActive: true },
      });
    }
    serviceTypes = await prisma.serviceType.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: "asc" },
    });
  }

  const requests = tenantId
    ? await prisma.serviceRequest.findMany({
        where: { tenantId },
        include: { serviceType: { select: { name: true } }, resident: { select: { fullName: true } } },
        orderBy: { submittedAt: "desc" },
        take: 20,
      })
    : [];

  return (
    <AppShell rtLabel={tenant?.rtLabel ?? "RT 4"}>
      <LayananClient
        serviceTypes={serviceTypes}
        initialRequests={requests.map((r) => ({
          id: r.id,
          requestNumber: r.requestNumber,
          serviceName: r.serviceType.name,
          residentName: r.resident.fullName,
          purpose: r.purpose,
          status: r.status,
          submittedAt: r.submittedAt.toISOString(),
        }))}
      />
    </AppShell>
  );
}
