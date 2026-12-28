import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant, logAudit } from "@/lib/auth";
import { residentSchema } from "@/lib/validators";
import { encryptSensitive, } from "@/lib/crypto";
import { maskNik } from "@/lib/utils";

async function resolveTenantId() {
  const session = await getCurrentSession();
  if (session) return { tenantId: session.tenantId, userId: session.userId };
  const def = await getDefaultTenant();
  return { tenantId: def?.id ?? "", userId: null };
}

export async function GET(req: Request) {
  const { tenantId } = await resolveTenantId();
  if (!tenantId) return NextResponse.json({ data: [] });

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const q = searchParams.get("q")?.trim();

  const residents = await prisma.resident.findMany({
    where: {
      tenantId,
      ...(type === "tetap" || type === "sementara" ? { residentType: type } : {}),
      ...(q
        ? {
            OR: [
              { fullName: { contains: q } },
              { address: { contains: q } },
              { phone: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  const safeData = residents.map((r) => ({
    id: r.id,
    fullName: r.fullName,
    nikMasked: maskNik(r.nikLast4),
    phone: r.phone,
    email: r.email,
    address: r.address,
    residentType: r.residentType,
    residencyStatus: r.residencyStatus,
    verificationStatus: r.verificationStatus,
    moveInDate: r.moveInDate,
    moveOutDate: r.moveOutDate,
    createdAt: r.createdAt,
  }));

  return NextResponse.json({ data: safeData });
}

export async function POST(req: Request) {
  try {
    const { tenantId, userId } = await resolveTenantId();
    if (!tenantId) {
      return NextResponse.json({ error: "Tenant tidak ditemukan" }, { status: 404 });
    }
    const body = await req.json();
    const parsed = residentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data warga tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const nikClean = d.nik && d.nik.length === 16 ? d.nik : null;

    const created = await prisma.resident.create({
      data: {
        tenantId,
        userId,
        fullName: d.fullName.trim(),
        nikEncrypted: nikClean ? encryptSensitive(nikClean) : null,
        nikLast4: nikClean ? nikClean.slice(-4) : null,
        phone: d.phone.trim(),
        email: d.email || null,
        address: d.address.trim(),
        residentType: d.residentType,
        residencyStatus: "aktif",
        verificationStatus: "menunggu",
        moveOutDate: d.moveOutDate ? new Date(d.moveOutDate) : null,
        notes: d.notes || null,
      },
    });

    await logAudit({
      tenantId,
      actorUserId: userId,
      action: "resident.create",
      entityType: "resident",
      entityId: created.id,
      metadata: { residentType: d.residentType },
    });

    return NextResponse.json(
      {
        id: created.id,
        fullName: created.fullName,
        residentType: created.residentType,
        verificationStatus: created.verificationStatus,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Resident create error:", err);
    return NextResponse.json({ error: "Gagal menyimpan data warga" }, { status: 500 });
  }
}
