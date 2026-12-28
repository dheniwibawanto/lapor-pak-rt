import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant, canManageRt } from "@/lib/auth";
import { announcementSchema } from "@/lib/validators";

export async function GET() {
  const session = await getCurrentSession();
  const tenantId = session?.tenantId ?? (await getDefaultTenant())?.id;
  if (!tenantId) return NextResponse.json({ data: [] });

  const items = await prisma.announcement.findMany({
    where: { tenantId, status: "terbit" },
    orderBy: [{ isPriority: "desc" }, { publishedAt: "desc" }],
  });
  return NextResponse.json({ data: items });
}

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session || (!canManageRt(session.roleName) && !session.isSuperadmin)) {
    return NextResponse.json({ error: "Hanya pengurus RT yang dapat membuat pengumuman" }, { status: 403 });
  }
  const body = await req.json();
  const parsed = announcementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data pengumuman tidak valid" },
      { status: 400 }
    );
  }
  const slug = `${parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 50)}-${Date.now()}`;
  const created = await prisma.announcement.create({
    data: {
      tenantId: session.tenantId,
      title: parsed.data.title.trim(),
      slug,
      category: parsed.data.category,
      content: parsed.data.content.trim(),
      isPriority: parsed.data.isPriority,
      status: "terbit",
      createdBy: session.userId,
    },
  });
  return NextResponse.json({ data: created }, { status: 201 });
}
