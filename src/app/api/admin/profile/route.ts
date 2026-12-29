
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, getDefaultTenant, logAudit } from "@/lib/auth";
import { DEFAULT_RT_PROFILE } from "@/lib/default-rt-profile";

export async function GET() {
  const session = await getCurrentSession();
  const tenantId = session?.tenantId ?? (await getDefaultTenant())?.id;
  if (!tenantId) return NextResponse.json({ data: DEFAULT_RT_PROFILE });

  const setting = await prisma.tenantSetting.findUnique({
    where: { tenantId_settingKey: { tenantId, settingKey: "rt_profile" } },
  });

  if (!setting) return NextResponse.json({ data: DEFAULT_RT_PROFILE });

  try {
    const parsed = JSON.parse(setting.settingValueJson);
    return NextResponse.json({ data: { ...DEFAULT_RT_PROFILE, ...parsed } });
  } catch {
    return NextResponse.json({ data: DEFAULT_RT_PROFILE });
  }
}

export async function PUT(req: Request) {
  const session = await getCurrentSession();
  if (!session || !session.isSuperadmin) {
    return NextResponse.json(
      { error: "Hanya superadmin yang dapat mengubah profil RT" },
      { status: 403 }
    );
  }

  const body = await req.json();
  const value = {
    title: String(body.title ?? DEFAULT_RT_PROFILE.title).trim(),
    description: Array.isArray(body.description)
      ? body.description.map((s: unknown) => String(s).trim()).filter(Boolean)
      : DEFAULT_RT_PROFILE.description,
    kasUrl: String(body.kasUrl ?? "").trim(),
    visi: String(body.visi ?? "").trim(),
    misi: Array.isArray(body.misi)
      ? body.misi.map((s: unknown) => String(s).trim()).filter(Boolean)
      : [],
  };

  await prisma.tenantSetting.upsert({
    where: { tenantId_settingKey: { tenantId: session.tenantId, settingKey: "rt_profile" } },
    update: { settingValueJson: JSON.stringify(value) },
    create: {
      tenantId: session.tenantId,
      settingKey: "rt_profile",
      settingValueJson: JSON.stringify(value),
    },
  });

  await logAudit({
    tenantId: session.tenantId,
    actorUserId: session.userId,
    action: "rt_profile.update",
    entityType: "tenant_setting",
    entityId: "rt_profile",
  });

  return NextResponse.json({ data: value, message: "Profil, Visi & Misi RT berhasil disimpan." });
}
