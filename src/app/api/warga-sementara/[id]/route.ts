import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, logAudit } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || !session.isSuperadmin) {
    return NextResponse.json({ error: "Hanya superadmin yang diizinkan" }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.temporaryResident.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Data warga sementara tidak ditemukan" }, { status: 404 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const isEdit = body.action === "edit";
  const updated = await prisma.temporaryResident.update({
    where: { id: existing.id },
    data: isEdit
      ? {
          fullName: String(body.fullName ?? existing.fullName).trim(),
          phone: String(body.phone ?? existing.phone ?? "").trim() || null,
          address: String(body.address ?? existing.address ?? "").trim() || null,
        }
      : { verificationStatus: "selesai" },
  });

  await logAudit({
    tenantId: session.tenantId,
    actorUserId: session.userId,
    action: isEdit ? "temporary_resident.update" : "temporary_resident.verify",
    entityType: "temporary_resident",
    entityId: existing.id,
    metadata: { fullName: updated.fullName },
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || !session.isSuperadmin) {
    return NextResponse.json({ error: "Hanya superadmin yang diizinkan" }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.temporaryResident.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Data warga sementara tidak ditemukan" }, { status: 404 });
  }

  await prisma.temporaryResident.delete({ where: { id: existing.id } });

  await logAudit({
    tenantId: session.tenantId,
    actorUserId: session.userId,
    action: "temporary_resident.delete",
    entityType: "temporary_resident",
    entityId: existing.id,
    metadata: { fullName: existing.fullName },
  });

  return NextResponse.json({ ok: true, message: `Data warga sementara "${existing.fullName}" berhasil dihapus.` });
}
