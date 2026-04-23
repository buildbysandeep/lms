import { PrismaClient } from "@prisma/client";
import { env } from "../env.js";

declare global {

  var __PRISMA__: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  globalThis.__PRISMA__ ??
  new PrismaClient({
    log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (env.NODE_ENV === "development") {
  globalThis.__PRISMA__ = prisma;
}
