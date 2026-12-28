import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant, logAudit } from "@/lib/auth";
import { serviceRequestSchema } from "@/lib/validators";

async function resolveContext() {
  const session = await getCurrentSession();
  if (session) return { tenantId: session.tenantId, rtLabel: session.rtLabel, userId: session.userId };
  const def = await getDefaultTenant();
  return { tenantId: def?.id ?? "", rtLabel: def?.rtLabel ?? "RT 4", userId: null };
}

export async function GET() {
  const { tenantId } = await resolveContext();
  if (!tenantId) return NextResponse.json({ data: [] });

  const requests = await prisma.serviceRequest.findMany({
    where: { tenantId },
    include: {
      resident: { select: { fullName: true } },
      serviceType: { select: { name: true, code: true } },
      issuedLetter: { select: { letterNumber: true, issuedAt: true } },
    },
    orderBy: { submittedAt: "desc" },
  });

  return NextResponse.json({ data: requests });
}

export async function POST(req: Request) {
  try {
    const { tenantId, rtLabel, userId } = await resolveContext();
    if (!tenantId) return NextResponse.json({ error: "Tenant tidak ditemukan" }, { status: 404 });

    const body = await req.json();
    const parsed = serviceRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Permohonan surat tidak valid" },
        { status: 400 }
      );
    }

    const rtCode = rtLabel.replace(/\s+/g, "").toUpperCase();
    const year = new Date().getFullYear();

    const created = await prisma.$transaction(async (tx) => {
      const count = await tx.serviceRequest.count({ where: { tenantId } });
      const requestNumber = `REQ-${rtCode}-${year}-${String(count + 1).padStart(4, "0")}`;
      return tx.serviceRequest.create({
        data: {
          tenantId,
          requestNumber,
          residentId: parsed.data.residentId,
          serviceTypeId: parsed.data.serviceTypeId,
          purpose: parsed.data.purpose.trim(),
          status: "diajukan",
        },
      });
    });

    await logAudit({
      tenantId,
      actorUserId: userId,
      action: "service_request.create",
      entityType: "service_request",
      entityId: created.id,
      metadata: { requestNumber: created.requestNumber },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    console.error("Service request create error:", err);
    return NextResponse.json({ error: "Gagal mengajukan surat" }, { status: 500 });
  }
}
