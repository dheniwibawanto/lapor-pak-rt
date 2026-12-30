import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant, logAudit } from "@/lib/auth";
import { encryptSensitive } from "@/lib/crypto";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "application/pdf",
]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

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
  const dir = path.join(process.cwd(), "public", "uploads", "warga-sementara");
  await mkdir(dir, { recursive: true });
  const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, filename), buffer);
  return `/uploads/warga-sementara/${filename}`;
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

  const items = await prisma.temporaryResident.findMany({
    where: {
      tenantId,
      ...(session?.isSuperadmin ? {} : { verificationStatus: "selesai" }),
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

  const isSuper = Boolean(session?.isSuperadmin);
  const safeData = items.map((r) =>
    isSuper
      ? {
          id: r.id,
          fullName: r.fullName,
          phone: r.phone,
          address: r.address,
          ktpUrl: r.ktpUrl,
          kkUrl: r.kkUrl,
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

    const formData = await req.formData();
    const fullName = String(formData.get("fullName") ?? "").trim();
    const nik = String(formData.get("nik") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const address = String(formData.get("address") ?? "").trim();
    const ktpFile = formData.get("ktp");
    const kkFile = formData.get("kk");

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: "Nama lengkap wajib diisi.", field: "fullName" },
        { status: 400 }
      );
    }
    if (!/^\d{16}$/.test(nik)) {
      return NextResponse.json(
        { error: "NIK wajib 16 digit angka.", field: "nik" },
        { status: 400 }
      );
    }
    if (phone.length < 8) {
      return NextResponse.json(
        { error: "Nomor HP wajib diisi dengan benar.", field: "phone" },
        { status: 400 }
      );
    }
    if (address.length < 3) {
      return NextResponse.json(
        { error: "Alamat / Blok / No. Kost wajib diisi.", field: "address" },
        { status: 400 }
      );
    }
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

    let ktpUrl: string;
    let kkUrl: string;
    try {
      ktpUrl = await saveUploadFile(ktpFile, "ktp");
      kkUrl = await saveUploadFile(kkFile, "kk");
    } catch (uploadErr) {
      return NextResponse.json(
        { error: uploadErr instanceof Error ? uploadErr.message : "File tidak valid" },
        { status: 400 }
      );
    }

    const created = await prisma.temporaryResident.create({
      data: {
        tenantId,
        fullName,
        nikEncrypted: encryptSensitive(nik),
        nikLast4: nik.slice(-4),
        phone,
        address,
        ktpUrl,
        kkUrl,
        verificationStatus: "menunggu",
      },
    });

    await logAudit({
      tenantId,
      actorUserId: userId,
      action: "temporary_resident.create",
      entityType: "temporary_resident",
      entityId: created.id,
      metadata: { fullName },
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
    console.error("TemporaryResident create error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan data warga sementara" },
      { status: 500 }
    );
  }
}
