import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, logAudit } from "@/lib/auth";
import { encryptSensitive, decryptSensitive } from "@/lib/crypto";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || !session.isSuperadmin) {
    return NextResponse.json({ error: "Hanya superadmin yang diizinkan" }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.permanentResident.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Data warga tidak ditemukan" }, { status: 404 });
  }

  const body = await req.json();
  const fullName = String(body.fullName ?? existing.fullName).trim();
  const kk = String(body.kk ?? "").replace(/\D/g, "");
  const nik = String(body.nik ?? "").replace(/\D/g, "");
  const birthPlace = String(body.birthPlace ?? existing.birthPlace ?? "").trim();
  const birthDateStr = body.birthDate ? String(body.birthDate) : "";
  const gender = String(body.gender ?? existing.gender ?? "").trim();
  const educationLevel = String(body.educationLevel ?? existing.educationLevel ?? "").trim();
  const occupation = String(body.occupation ?? existing.occupation ?? "").trim();
  const phone = String(body.phone ?? existing.phone ?? "").trim();
  const address = String(body.address ?? existing.address ?? "").trim();

  if (nik && nik.length !== 16) {
    return NextResponse.json({ error: "NIK harus 16 digit angka" }, { status: 400 });
  }
  if (kk && kk.length !== 16) {
    return NextResponse.json({ error: "Nomor KK harus 16 digit angka" }, { status: 400 });
  }

  // Duplicate check on NIK and KK only (excluding current record)
  const others = await prisma.permanentResident.findMany({
    where: { tenantId: existing.tenantId, id: { not: existing.id } },
    select: { fullName: true, nikEncrypted: true, kkEncrypted: true },
  });
  for (const o of others) {
    if (nik) {
      const otherNik = o.nikEncrypted ? decryptSensitive(o.nikEncrypted) : "";
      if (otherNik && otherNik === nik) {
        return NextResponse.json(
          {
            error: `NIK "${nik}" sudah terdaftar atas nama ${o.fullName}. Silakan perbaiki kolom NIK.`,
            field: "nik",
          },
          { status: 409 }
        );
      }
    }
    if (kk) {
      const otherKk = o.kkEncrypted ? decryptSensitive(o.kkEncrypted) : "";
      if (otherKk && otherKk === kk) {
        return NextResponse.json(
          {
            error: `Nomor KK "${kk}" sudah terdaftar atas nama ${o.fullName}. Silakan perbaiki kolom Nomor KK.`,
            field: "kk",
          },
          { status: 409 }
        );
      }
    }
  }

  const updated = await prisma.permanentResident.update({
    where: { id: existing.id },
    data: {
      fullName,
      ...(kk.length === 16
        ? { kkEncrypted: encryptSensitive(kk), kkLast4: kk.slice(-4) }
        : {}),
      ...(nik.length === 16
        ? { nikEncrypted: encryptSensitive(nik), nikLast4: nik.slice(-4) }
        : {}),
      birthPlace: birthPlace || null,
      birthDate: birthDateStr ? new Date(birthDateStr) : existing.birthDate,
      gender: gender || null,
      educationLevel: educationLevel || null,
      occupation: occupation || null,
      phone: phone || null,
      address: address || null,
    },
  });

  await logAudit({
    tenantId: session.tenantId,
    actorUserId: session.userId,
    action: "permanent_resident.update",
    entityType: "permanent_resident",
    entityId: existing.id,
    metadata: { fullName },
  });

  return NextResponse.json({
    data: {
      id: updated.id,
      fullName: updated.fullName,
      birthPlace: updated.birthPlace,
      birthDate: updated.birthDate,
      gender: updated.gender,
      educationLevel: updated.educationLevel,
      occupation: updated.occupation,
      phone: updated.phone,
      address: updated.address,
      kkLast4: updated.kkEncrypted ? decryptSensitive(updated.kkEncrypted) || updated.kkLast4 : updated.kkLast4,
      nikLast4: updated.nikEncrypted ? decryptSensitive(updated.nikEncrypted) || updated.nikLast4 : updated.nikLast4,
      verificationStatus: updated.verificationStatus,
    },
  });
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
  const existing = await prisma.permanentResident.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Data warga tidak ditemukan" }, { status: 404 });
  }

  await prisma.permanentResident.delete({ where: { id: existing.id } });

  await logAudit({
    tenantId: session.tenantId,
    actorUserId: session.userId,
    action: "permanent_resident.delete",
    entityType: "permanent_resident",
    entityId: existing.id,
    metadata: { fullName: existing.fullName },
  });

  return NextResponse.json({ ok: true, message: `Data warga "${existing.fullName}" berhasil dihapus.` });
}
