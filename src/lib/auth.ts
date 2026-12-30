import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME || "lprt_session";

export interface AuthSession {
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  isSuperadmin: boolean;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  rtLabel: string;
  rwLabel: string | null;
  tagline: string;
  slogan: string;
  leaderPhoto: string | null;
  roleName: string;
}

export async function createSession(userId: string, tenantId?: string) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.session.create({
    data: { token, userId, tenantId: tenantId ?? null, expiresAt },
  });
  return { token, expiresAt };
}

export async function getDefaultTenant() {
  const rt4 = await prisma.tenant.findUnique({ where: { slug: "rt-4" } });
  if (rt4) return rt4;
  return prisma.tenant.findFirst({ where: { status: "active" } });
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: {
      user: {
        include: {
          memberships: {
            where: { status: "active" },
            include: { tenant: true, role: true },
          },
        },
      },
    },
  });

  if (!session || session.expiresAt < new Date() || session.user.status !== "active") {
    return null;
  }

  const membership =
    session.user.memberships.find((m) => m.tenantId === session.tenantId) ??
    session.user.memberships[0];

  if (!membership) return null;

  return {
    userId: session.user.id,
    name: session.user.name,
    email: session.user.email,
    avatarUrl: session.user.avatarUrl,
    isSuperadmin: session.user.isSuperadmin,
    tenantId: membership.tenant.id,
    tenantName: membership.tenant.name,
    tenantSlug: membership.tenant.slug,
    rtLabel: membership.tenant.rtLabel,
    rwLabel: membership.tenant.rwLabel,
    tagline: membership.tenant.tagline,
    slogan: membership.tenant.slogan,
    leaderPhoto: membership.tenant.leaderPhoto,
    roleName: membership.role.name,
  };
}

export function isStaffRole(roleName: string): boolean {
  return ["admin_rt", "ketua_rt", "sekretaris_rt", "bendahara_rt", "petugas"].includes(roleName);
}

export function canManageRt(roleName: string): boolean {
  return ["admin_rt", "ketua_rt", "sekretaris_rt", "bendahara_rt"].includes(roleName);
}

export async function logAudit(params: {
  tenantId?: string | null;
  actorUserId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  await prisma.auditLog.create({
    data: {
      tenantId: params.tenantId ?? null,
      actorUserId: params.actorUserId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      metadataJson: JSON.stringify(params.metadata ?? {}),
    },
  });

  // Simpan maksimal 10 log terbaru agar tidak memenuhi storage
  const latest = await prisma.auditLog.findMany({
    where: { tenantId: params.tenantId ?? null },
    orderBy: { createdAt: "desc" },
    select: { id: true },
    take: 10,
  });
  if (latest.length === 10) {
    await prisma.auditLog.deleteMany({
      where: {
        tenantId: params.tenantId ?? null,
        id: { notIn: latest.map((l) => l.id) },
      },
    });
  }
}
