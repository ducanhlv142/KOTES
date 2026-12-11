import { execSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { createClient } from "@libsql/client";
import { E2E_DB } from "../playwright.config";

/** Tạo CSDL sạch, một người dùng và phiên đăng nhập sẵn (cookie Auth.js) cho mọi test. */
export default async function globalSetup() {
  mkdirSync("e2e/.data", { recursive: true });
  if (!process.env.E2E_SKIP_MIGRATE) {
    rmSync("e2e/.data/e2e.db", { force: true });
    execSync("pnpm exec prisma migrate deploy", {
      stdio: "inherit",
      env: { ...process.env, DATABASE_URL: E2E_DB },
    });
  }
  // SQL thuần (Prisma client sinh ra là ESM, Playwright nạp setup dạng CJS).
  const db = createClient({ url: E2E_DB });
  const userId = `e2e${randomBytes(8).toString("hex")}`;
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 86_400_000);
  await db.execute({ sql: `DELETE FROM "User" WHERE email LIKE '%@e2e.kotes'`, args: [] });
  await db.execute({
    sql: `INSERT INTO "User" (id, email, name, emailVerified, locale, timezone, aiEnabled, createdAt) VALUES (?, ?, ?, ?, 'vi', 'Asia/Ho_Chi_Minh', 1, ?)`,
    args: [userId, "me@e2e.kotes", "Người thử", Date.now(), Date.now()],
  });
  await db.execute({
    sql: `INSERT INTO "Session" (id, sessionToken, userId, expires) VALUES (?, ?, ?, ?)`,
    args: [`s${userId}`, token, userId, expires.getTime()],
  });
  db.close();
  writeFileSync(
    "e2e/.data/auth.json",
    JSON.stringify({
      cookies: [
        {
          name: "authjs.session-token",
          value: token,
          domain: "localhost",
          path: "/",
          expires: Math.floor(expires.getTime() / 1000),
          httpOnly: true,
          secure: false,
          sameSite: "Lax",
        },
      ],
      origins: [],
    }),
  );
}
