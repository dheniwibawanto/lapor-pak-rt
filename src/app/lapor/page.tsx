import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { LaporClient } from "./LaporClient";

export const dynamic = "force-dynamic";

export default async function LaporPage() {
  const session = await getCurrentSession();
  const tenant = session
    ? await prisma.tenant.findUnique({ where: { id: session.tenantId } })
    : await getDefaultTenant();

  const tenantId = tenant?.id ?? "";
  const isSuperadmin = Boolean(session?.isSuperadmin || session?.roleName === "ketua_rt");
  const [categories, reports] = tenantId
    ? await Promise.all([
        prisma.reportCategory.findMany({ where: { tenantId, isActive: true }, orderBy: { name: "asc" } }),
        prisma.report.findMany({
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
          take: 30,
        }),
      ])
    : [[], []];

  return (
    <AppShell rtLabel={tenant?.rtLabel ?? "RT 4"}>
      <LaporClient
        categories={categories}
        initialReports={reports.map((r) => ({
          id: r.id,
          ticketNumber: r.ticketNumber,
          title: r.title,
          type: r.type,
          status: r.status,
          priority: r.priority,
          categoryName: r.category.name,
          locationText: r.locationText,
          description: isSuperadmin
            ? r.description
            : r.description.replace(/^\[PELAPOR:[^\]]*\]\s*/i, ""),
          createdAt: r.createdAt.toISOString(),
          latestNote: r.statusHistory[0]?.note ?? null,
        }))}
      />
    </AppShell>
  );
}
