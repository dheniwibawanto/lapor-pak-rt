import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { LayananClient } from "./LayananClient";

export const dynamic = "force-dynamic";

export default async function LayananPage() {
  const session = await getCurrentSession();
  const tenant = session
    ? await prisma.tenant.findUnique({ where: { id: session.tenantId } })
    : await getDefaultTenant();

  const tenantId = tenant?.id ?? "";
  const [serviceTypes, residents, requests] = tenantId
    ? await Promise.all([
        prisma.serviceType.findMany({ where: { tenantId, isActive: true } }),
        prisma.resident.findMany({ where: { tenantId }, select: { id: true, fullName: true }, orderBy: { fullName: "asc" } }),
        prisma.serviceRequest.findMany({
          where: { tenantId },
          include: { serviceType: { select: { name: true } }, resident: { select: { fullName: true } } },
          orderBy: { submittedAt: "desc" },
          take: 20,
        }),
      ])
    : [[], [], []];

  return (
    <AppShell rtLabel={tenant?.rtLabel ?? "RT 4"}>
      <LayananClient
        serviceTypes={serviceTypes}
        residents={residents}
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
