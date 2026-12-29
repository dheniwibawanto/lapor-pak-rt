import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, canManageRt } from "@/lib/auth";
import { announcementSchema } from "@/lib/validators";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || (!canManageRt(session.roleName) && !session.isSuperadmin)) {
    return NextResponse.json({ error: "Hanya pengurus RT/Superadmin yang diizinkan" }, { status: 403 });
  }
  const { id } = await context.params;
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Pengumuman tidak ditemukan" }, { status: 404 });
  }
  const body = await req.json();
  const parsed = announcementSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data pengumuman tidak valid" },
      { status: 400 }
    );
  }
  const updated = await prisma.announcement.update({
    where: { id: existing.id },
    data: {
      title: parsed.data.title?.trim() ?? existing.title,
      category: parsed.data.category ?? existing.category,
      content: parsed.data.content?.trim() ?? existing.content,
      isPriority: parsed.data.isPriority ?? existing.isPriority,
      publishedAt: body.publishedAt ? new Date(body.publishedAt) : existing.publishedAt,
    },
  });
  return NextResponse.json({ data: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || (!canManageRt(session.roleName) && !session.isSuperadmin)) {
    return NextResponse.json({ error: "Hanya pengurus RT/Superadmin yang diizinkan" }, { status: 403 });
  }
  const { id } = await context.params;
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Pengumuman tidak ditemukan" }, { status: 404 });
  }
  await prisma.announcement.delete({ where: { id: existing.id } });
  return NextResponse.json({ ok: true });
}
