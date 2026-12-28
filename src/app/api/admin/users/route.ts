import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, logAudit } from "@/lib/auth";
import { createUserSchema } from "@/lib/validators";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || !session.isSuperadmin) {
    return NextResponse.json({ error: "Hanya superadmin yang diizinkan" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      isSuperadmin: true,
      createdAt: true,
      memberships: {
        select: {
          tenant: { select: { rtLabel: true } },
          role: { select: { name: true } },
        },
      },
    },
  });

  return NextResponse.json({ data: users });
}

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session || !session.isSuperadmin) {
    return NextResponse.json({ error: "Hanya superadmin yang dapat membuat akun baru" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data akun tidak valid" },
        { status: 400 }
      );
    }

    const username = parsed.data.username.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email: username } });
    if (existing) {
      return NextResponse.json({ error: `Username "${username}" sudah digunakan` }, { status: 409 });
    }

    const role = await prisma.role.findFirst({ where: { name: parsed.data.roleName, tenantId: null } });
    if (!role) {
      return NextResponse.json({ error: "Role tidak ditemukan" }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const created = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email: username,
        phone: parsed.data.phone?.trim() || null,
        passwordHash,
        status: "active",
        memberships: {
          create: {
            tenantId: session.tenantId,
            roleId: role.id,
            status: "active",
          },
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        isSuperadmin: true,
        memberships: {
          select: {
            tenant: { select: { rtLabel: true } },
            role: { select: { name: true } },
          },
        },
      },
    });

    await logAudit({
      tenantId: session.tenantId,
      actorUserId: session.userId,
      action: "user.create",
      entityType: "user",
      entityId: created.id,
      metadata: { username, role: parsed.data.roleName },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    console.error("Create user error:", err);
    return NextResponse.json({ error: "Gagal membuat akun" }, { status: 500 });
  }
}
