import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var __LMS_PRISMA__: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  globalThis.__LMS_PRISMA__ ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV === "development") {
  globalThis.__LMS_PRISMA__ = prisma;
}

export { PrismaClient };
