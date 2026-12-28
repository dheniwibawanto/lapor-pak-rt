import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, logAudit } from "@/lib/auth";

export async function PATCH(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || !session.isSuperadmin) {
    return NextResponse.json(
      { error: "Hanya superadmin yang dapat memverifikasi data warga" },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const existing = await prisma.permanentResident.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Data warga tidak ditemukan" }, { status: 404 });
  }

  const updated = await prisma.permanentResident.update({
    where: { id: existing.id },
    data: { verificationStatus: "selesai" },
  });

  await logAudit({
    tenantId: session.tenantId,
    actorUserId: session.userId,
    action: "permanent_resident.verify",
    entityType: "permanent_resident",
    entityId: existing.id,
    metadata: { fullName: existing.fullName, status: "selesai" },
  });

  return NextResponse.json({ data: updated });
}
