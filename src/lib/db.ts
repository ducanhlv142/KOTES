import { PrismaClient } from "@/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaPg } from "@prisma/adapter-pg";

// SQLite qua libSQL (có sẵn bản dựng cho Windows/macOS/Linux, không cần build tools);
// URL postgresql:// thì dùng driver pg.
function createClient() {
  const url = process.env.DATABASE_URL ?? "file:./dev.db";
  const adapter = url.startsWith("file:")
    ? new PrismaLibSql({ url })
    : new PrismaPg({ connectionString: url });
  return new PrismaClient({ adapter });
}

const g = globalThis as unknown as { prisma?: PrismaClient };
export const db = g.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") g.prisma = db;
