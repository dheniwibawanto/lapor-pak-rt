import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, isStaffRole, logAudit } from "@/lib/auth";

const serviceStatusSchema = z.object({
  status: z.enum(["diajukan", "diverifikasi", "disetujui", "ditolak", "selesai"]),
  notes: z.string().max(500).optional(),
});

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
  const parsed = serviceStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Status tidak valid" },
      { status: 400 }
    );
  }

  const existing = await prisma.serviceRequest.findFirst({
    where: { id, tenantId: session.tenantId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Permohonan surat tidak ditemukan" }, { status: 404 });
  }

  const updated = await prisma.serviceRequest.update({
    where: { id: existing.id },
    data: {
      status: parsed.data.status,
      notes: parsed.data.notes?.trim() || existing.notes,
      completedAt: parsed.data.status === "selesai" ? new Date() : existing.completedAt,
    },
  });

  await logAudit({
    tenantId: session.tenantId,
    actorUserId: session.userId,
    action: "service_request.status_update",
    entityType: "service_request",
    entityId: existing.id,
    metadata: {
      requestNumber: existing.requestNumber,
      from: existing.status,
      to: parsed.data.status,
    },
  });

  return NextResponse.json({ data: updated });
}
