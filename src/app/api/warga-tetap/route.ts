import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant, logAudit } from "@/lib/auth";
import { permanentResidentSchema } from "@/lib/validators";
import { encryptSensitive, decryptSensitive } from "@/lib/crypto";
import { maskNik } from "@/lib/utils";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "application/pdf",
]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

async function saveUploadFile(file: File, prefix: string): Promise<string> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error(`Format file ${prefix} harus JPG, PNG, atau PDF.`);
  }
  if (file.size > MAX_SIZE_BYTES) {
    throw new Error(`Ukuran file ${prefix} maksimal 5 MB.`);
  }
  const ext =
    file.type === "application/pdf"
      ? ".pdf"
      : file.type === "image/png"
      ? ".png"
      : ".jpg";
  const dir = path.join(process.cwd(), "public", "uploads", "warga-tetap");
  await mkdir(dir, { recursive: true });
  const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, filename), buffer);
  return `/uploads/warga-tetap/${filename}`;
}

async function resolveContext() {
  const session = await getCurrentSession();
  if (session) return { tenantId: session.tenantId, userId: session.userId };
  const def = await getDefaultTenant();
  return { tenantId: def?.id ?? "", userId: null };
}

export async function GET(req: Request) {
  const session = await getCurrentSession();
  const { tenantId } = await resolveContext();
  if (!tenantId) return NextResponse.json({ data: [] });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();

  const items = await prisma.permanentResident.findMany({
    where: {
      tenantId,
      // Public/non-superadmin only sees verified (selesai) residents
      ...(session?.isSuperadmin ? {} : { verificationStatus: "selesai" }),
      ...(q
        ? {
            OR: [
              { fullName: { contains: q } },
              { occupation: { contains: q } },
              { educationLevel: { contains: q } },
              { address: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  const isSuper = Boolean(session?.isSuperadmin);
  const safeData = items.map((r) =>
    isSuper
      ? {
          id: r.id,
          fullName: r.fullName,
          kkMasked: r.kkEncrypted ? decryptSensitive(r.kkEncrypted) || maskNik(r.kkLast4) : maskNik(r.kkLast4),
          nikMasked: r.nikEncrypted ? decryptSensitive(r.nikEncrypted) || maskNik(r.nikLast4) : maskNik(r.nikLast4),
          birthPlace: r.birthPlace,
          birthDate: r.birthDate,
          gender: r.gender,
          educationLevel: r.educationLevel,
          occupation: r.occupation,
          phone: r.phone,
          address: r.address,
          verificationStatus: r.verificationStatus,
          createdAt: r.createdAt,
          isPublicView: false,
        }
      : {
          id: r.id,
          fullName: r.fullName,
          address: r.address,
          verificationStatus: r.verificationStatus,
          isPublicView: true,
        }
  );

  return NextResponse.json({ data: safeData });
}

export async function POST(req: Request) {
  try {
    const { tenantId, userId } = await resolveContext();
    if (!tenantId) {
      return NextResponse.json({ error: "Tenant tidak ditemukan" }, { status: 404 });
    }

    const contentType = req.headers.get("content-type") || "";
    let body: Record<string, unknown> = {};
    let ktpUrl: string | null = null;
    let kkUrl: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      formData.forEach((v, k) => {
        if (typeof v === "string") body[k] = v;
      });
      const ktpFile = formData.get("ktp");
      const kkFile = formData.get("kk");
      if (!(ktpFile instanceof File) || ktpFile.size === 0) {
        return NextResponse.json(
          { error: "Upload KTP wajib (JPG, PNG, atau PDF maks. 5 MB).", field: "ktp" },
          { status: 400 }
        );
      }
      if (!(kkFile instanceof File) || kkFile.size === 0) {
        return NextResponse.json(
          { error: "Upload KK wajib (JPG, PNG, atau PDF maks. 5 MB).", field: "kk" },
          { status: 400 }
        );
      }
      try {
        ktpUrl = await saveUploadFile(ktpFile, "ktp");
        kkUrl = await saveUploadFile(kkFile, "kk");
      } catch (uploadErr) {
        return NextResponse.json(
          { error: uploadErr instanceof Error ? uploadErr.message : "File tidak valid" },
          { status: 400 }
        );
      }
    } else {
      body = await req.json();
    }

    const parsed = permanentResidentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Data warga tetap tidak valid",
          field: String(parsed.error.issues[0]?.path[0] ?? ""),
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const kkClean = d.kk && d.kk.length === 16 ? d.kk : null;
    const nikClean = d.nik && d.nik.length === 16 ? d.nik : null;
    const finalOccupation =
      d.occupation === "Lainnya" && d.occupationOther?.trim()
        ? `Lainnya: ${d.occupationOther.trim()}`
        : d.occupation || null;

    // Duplicate detection on NIK and KK only
    const existingList = await prisma.permanentResident.findMany({
      where: { tenantId },
      select: { fullName: true, nikEncrypted: true, kkEncrypted: true },
    });
    for (const ex of existingList) {
      if (nikClean && ex.nikEncrypted) {
        const exNik = decryptSensitive(ex.nikEncrypted);
        if (exNik && exNik === nikClean) {
          return NextResponse.json(
            {
              error: `Data duplikat: NIK "${nikClean}" sudah terdaftar atas nama ${ex.fullName}. Silakan periksa dan perbaiki kolom NIK.`,
              field: "nik",
            },
            { status: 409 }
          );
        }
      }
      if (kkClean && ex.kkEncrypted) {
        const exKk = decryptSensitive(ex.kkEncrypted);
        if (exKk && exKk === kkClean) {
          return NextResponse.json(
            {
              error: `Data duplikat: Nomor KK "${kkClean}" sudah terdaftar atas nama ${ex.fullName}. Silakan periksa dan perbaiki kolom Nomor KK.`,
              field: "kk",
            },
            { status: 409 }
          );
        }
      }
    }

    const created = await prisma.permanentResident.create({
      data: {
        tenantId,
        fullName: d.fullName.trim(),
        kkEncrypted: kkClean ? encryptSensitive(kkClean) : null,
        kkLast4: kkClean ? kkClean.slice(-4) : null,
        nikEncrypted: nikClean ? encryptSensitive(nikClean) : null,
        nikLast4: nikClean ? nikClean.slice(-4) : null,
        birthPlace: d.birthPlace?.trim() || null,
        birthDate: d.birthDate ? new Date(d.birthDate) : null,
        gender: d.gender || null,
        educationLevel: d.educationLevel || null,
        occupation: finalOccupation,
        phone: d.phone?.trim() || null,
        address: d.address?.trim() || null,
        notes: ktpUrl || kkUrl ? JSON.stringify({ ktpUrl, kkUrl }) : null,
        verificationStatus: "menunggu",
      },
    });

    await logAudit({
      tenantId,
      actorUserId: userId,
      action: "permanent_resident.create",
      entityType: "permanent_resident",
      entityId: created.id,
      metadata: { fullName: created.fullName },
    });

    return NextResponse.json(
      {
        id: created.id,
        fullName: created.fullName,
        verificationStatus: created.verificationStatus,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("PermanentResident create error:", err);
    return NextResponse.json({ error: "Gagal menyimpan data warga tetap" }, { status: 500 });
  }
}
