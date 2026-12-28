import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, logAudit } from "@/lib/auth";
import { changePasswordSchema } from "@/lib/validators";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || !session.isSuperadmin) {
    return NextResponse.json({ error: "Hanya superadmin yang dapat mengganti password akun lain" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Password tidak valid" },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  await prisma.user.update({
    where: { id: target.id },
    data: { passwordHash },
  });

  await logAudit({
    tenantId: session.tenantId,
    actorUserId: session.userId,
    action: "user.password_change",
    entityType: "user",
    entityId: target.id,
    metadata: { targetUsername: target.email },
  });

  return NextResponse.json({ ok: true, message: `Password untuk "${target.email}" berhasil diubah` });
}
