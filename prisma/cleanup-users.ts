import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const toDelete = await prisma.user.findMany({
    where: { email: { not: "admin" } },
    select: { id: true, email: true },
  });
  const ids = toDelete.map((u) => u.id);

  if (ids.length > 0) {
    // Delete dependent records that don't have cascade delete
    await prisma.reportStatusHistory.deleteMany({ where: { changedBy: { in: ids } } });
    await prisma.reportComment.deleteMany({ where: { userId: { in: ids } } });
    await prisma.announcement.deleteMany({ where: { createdBy: { in: ids } } });
    const res = await prisma.user.deleteMany({ where: { id: { in: ids } } });
    console.log("Berhasil menghapus pengguna non-superadmin:", res.count);
  } else {
    console.log("Tidak ada pengguna non-superadmin untuk dihapus.");
  }

  const remaining = await prisma.user.findMany({
    select: { id: true, name: true, email: true, isSuperadmin: true },
  });
  console.log("Pengguna tersisa:", remaining);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
