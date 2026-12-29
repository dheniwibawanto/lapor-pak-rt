import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant, canManageRt } from "@/lib/auth";
import { announcementSchema } from "@/lib/validators";

export async function GET() {
  const session = await getCurrentSession();
  const tenantId = session?.tenantId ?? (await getDefaultTenant())?.id;
  if (!tenantId) return NextResponse.json({ data: [] });

  const items = await prisma.announcement.findMany({
    where: { tenantId, status: "terbit" },
    orderBy: [{ createdAt: "desc" }],
  });
  return NextResponse.json({ data: items });
}

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session || (!canManageRt(session.roleName) && !session.isSuperadmin)) {
    return NextResponse.json({ error: "Hanya pengurus RT yang dapat membuat pengumuman" }, { status: 403 });
  }

  const contentType = req.headers.get("content-type") || "";
  let title = "";
  let category = "Umum";
  let content = "";
  let isPriority = false;
  let publishedAt: string | null = null;
  let attachmentUrl: string | null = null;

  if (contentType.includes("multipart/form-data")) {
    const fd = await req.formData();
    title = String(fd.get("title") || "");
    category = String(fd.get("category") || "Umum");
    content = String(fd.get("content") || "");
    isPriority = fd.get("isPriority") === "true";
    publishedAt = fd.get("publishedAt") ? String(fd.get("publishedAt")) : null;
    const file = fd.get("file");
    if (file instanceof File && file.size > 0) {
      const ext = path.extname(file.name) || ".bin";
      const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
      const uploadDir = path.join(process.cwd(), "public", "uploads", "announcements");
      await mkdir(uploadDir, { recursive: true });
      const buf = Buffer.from(await file.arrayBuffer());
      await writeFile(path.join(uploadDir, safeName), buf);
      attachmentUrl = `/uploads/announcements/${safeName}`;
    }
  } else {
    const body = await req.json();
    title = body.title;
    category = body.category ?? "Umum";
    content = body.content;
    isPriority = Boolean(body.isPriority);
    publishedAt = body.publishedAt || null;
  }

  const parsed = announcementSchema.safeParse({ title, category, content, isPriority });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data pengumuman tidak valid" },
      { status: 400 }
    );
  }

  const finalContent = attachmentUrl
    ? `${parsed.data.content.trim()}\n[LAMPIRAN]${attachmentUrl}`
    : parsed.data.content.trim();

  const slug = `${parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 50)}-${Date.now()}`;
  const created = await prisma.announcement.create({
    data: {
      tenantId: session.tenantId,
      title: parsed.data.title.trim(),
      slug,
      category: parsed.data.category,
      content: finalContent,
      isPriority: parsed.data.isPriority,
      publishedAt: publishedAt ? new Date(publishedAt) : new Date(),
      status: "terbit",
      createdBy: session.userId,
    },
  });
  return NextResponse.json({ data: created }, { status: 201 });
}
