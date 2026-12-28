import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, logAudit } from "@/lib/auth";

const updateUserSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter").max(120),
  username: z.string().min(3, "Username minimal 3 karakter").max(100),
  phone: z.string().optional().nullable(),
  roleName: z
    .enum(["warga", "petugas", "sekretaris_rt", "ketua_rt", "admin_rt"])
    .optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || !session.isSuperadmin) {
    return NextResponse.json({ error: "Hanya superadmin yang diizinkan" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid" },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });
  }

  const username = parsed.data.username.toLowerCase().trim();
  if (username !== target.email) {
    const dup = await prisma.user.findUnique({ where: { email: username } });
    if (dup) {
      return NextResponse.json({ error: `Username "${username}" sudah digunakan` }, { status: 409 });
    }
  }

  await prisma.user.update({
    where: { id: target.id },
    data: {
      name: parsed.data.name.trim(),
      email: username,
      phone: parsed.data.phone?.trim() || null,
    },
  });

  if (parsed.data.roleName && !target.isSuperadmin) {
    const role = await prisma.role.findFirst({
      where: { name: parsed.data.roleName, tenantId: null },
    });
    if (role) {
      await prisma.membership.updateMany({
        where: { userId: target.id, tenantId: session.tenantId },
        data: { roleId: role.id },
      });
    }
  }

  await logAudit({
    tenantId: session.tenantId,
    actorUserId: session.userId,
    action: "user.update",
    entityType: "user",
    entityId: target.id,
    metadata: { username, role: parsed.data.roleName },
  });

  return NextResponse.json({ ok: true, message: `Akun "${username}" berhasil diperbarui.` });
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
  if (id === session.userId) {
    return NextResponse.json(
      { error: "Tidak dapat menghapus akun superadmin yang sedang digunakan." },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });
  }

  await prisma.user.delete({ where: { id: target.id } });

  await logAudit({
    tenantId: session.tenantId,
    actorUserId: session.userId,
    action: "user.delete",
    entityType: "user",
    entityId: target.id,
    metadata: { deletedUsername: target.email },
  });

  return NextResponse.json({ ok: true, message: `Akun "${target.email}" berhasil dihapus.` });
}
