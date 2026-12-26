import { PrismaClient } from "@/app/generated/prisma";

// One client for the whole server. Without this, every route file opens its
// own connection pool, and dev hot-reloads keep adding more.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
