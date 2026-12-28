import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, canManageRt, isStaffRole, logAudit } from "@/lib/auth";
import { reportStatusSchema } from "@/lib/validators";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || (!isStaffRole(session.roleName) && !session.isSuperadmin)) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = reportStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Status tidak valid" },
      { status: 400 }
    );
  }

  const existing = await prisma.report.findFirst({
    where: { id, tenantId: session.tenantId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Laporan tidak ditemukan" }, { status: 404 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const r = await tx.report.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.status,
        resolvedAt: parsed.data.status === "selesai" ? new Date() : existing.resolvedAt,
      },
    });
    await tx.reportStatusHistory.create({
      data: {
        tenantId: session.tenantId,
        reportId: existing.id,
        oldStatus: existing.status,
        newStatus: parsed.data.status,
        changedBy: session.userId,
        note: parsed.data.note || null,
      },
    });
    return r;
  });

  if (canManageRt(session.roleName) || session.isSuperadmin) {
    await logAudit({
      tenantId: session.tenantId,
      actorUserId: session.userId,
      action: "report.status_update",
      entityType: "report",
      entityId: existing.id,
      metadata: { from: existing.status, to: parsed.data.status },
    });
  }

  return NextResponse.json({ data: updated });
}
