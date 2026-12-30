import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant, logAudit } from "@/lib/auth";
import { reportSchema } from "@/lib/validators";
import { decryptSensitive } from "@/lib/crypto";

async function resolveContext() {
  const session = await getCurrentSession();
  if (session) return { tenantId: session.tenantId, rtLabel: session.rtLabel, userId: session.userId };
  const def = await getDefaultTenant();
  return { tenantId: def?.id ?? "", rtLabel: def?.rtLabel ?? "RT 4", userId: null };
}

export async function GET(req: Request) {
  const { tenantId } = await resolveContext();
  if (!tenantId) return NextResponse.json({ data: [] });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const type = searchParams.get("type");

  const reports = await prisma.report.findMany({
    where: {
      tenantId,
      ...(status ? { status } : {}),
      ...(type ? { type } : {}),
    },
    include: {
      category: { select: { name: true } },
      resident: { select: { fullName: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ data: reports });
}

export async function POST(req: Request) {
  try {
    const { tenantId, rtLabel, userId } = await resolveContext();
    if (!tenantId) return NextResponse.json({ error: "Tenant tidak ditemukan" }, { status: 404 });

    const body = await req.json();
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Laporan tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const last4 = d.reporterNik.slice(-4);

    const [permanentCandidates, temporaryCandidates] = await Promise.all([
      prisma.permanentResident.findMany({
        where: { tenantId, nikLast4: last4 },
        select: { nikEncrypted: true },
      }),
      prisma.temporaryResident.findMany({
        where: { tenantId, nikLast4: last4 },
        select: { nikEncrypted: true },
      }),
    ]);

    const isRegistered =
      permanentCandidates.some((r) => r.nikEncrypted && decryptSensitive(r.nikEncrypted) === d.reporterNik) ||
      temporaryCandidates.some((r) => r.nikEncrypted && decryptSensitive(r.nikEncrypted) === d.reporterNik);

    if (!isRegistered) {
      return NextResponse.json(
        {
          error:
            "NIK Anda belum terdaftar di data warga tetap maupun sementara. Silakan daftarkan data warga terlebih dahulu sebelum membuat laporan.",
        },
        { status: 403 }
      );
    }

    const rtCode = rtLabel.replace(/\s+/g, "").toUpperCase();
    const year = new Date().getFullYear();

    const created = await prisma.$transaction(async (tx) => {
      let categoryId = d.categoryId?.trim();
      if (!categoryId) {
        const categoryName = d.type === "aspirasi" ? "Aspirasi" : "Keluhan";
        const existingCategory = await tx.reportCategory.findUnique({
          where: { tenantId_name: { tenantId, name: categoryName } },
          select: { id: true },
        });
        if (existingCategory) {
          categoryId = existingCategory.id;
        } else {
          const createdCategory = await tx.reportCategory.create({
            data: { tenantId, name: categoryName, isActive: true },
            select: { id: true },
          });
          categoryId = createdCategory.id;
        }
      }

      const count = await tx.report.count({ where: { tenantId } });
      const ticketNumber = `TKT-${rtCode}-${year}-${String(count + 1).padStart(4, "0")}`;

      const report = await tx.report.create({
        data: {
          tenantId,
          ticketNumber,
          categoryId,
          type: d.type,
          title: d.title.trim(),
          description: d.description.trim(),
          locationText: d.locationText?.trim() || null,
          priority: d.priority,
          status: "diajukan",
        },
      });

      if (userId) {
        await tx.reportStatusHistory.create({
          data: {
            tenantId,
            reportId: report.id,
            oldStatus: null,
            newStatus: "diajukan",
            changedBy: userId,
            note: "Laporan baru diajukan",
          },
        });
      }

      return report;
    });

    await logAudit({
      tenantId,
      actorUserId: userId,
      action: "report.create",
      entityType: "report",
      entityId: created.id,
      metadata: { ticketNumber: created.ticketNumber, type: d.type },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    console.error("Report create error:", err);
    return NextResponse.json({ error: "Gagal mengirim laporan" }, { status: 500 });
  }
}
