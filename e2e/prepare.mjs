// Chạy trước khi bật server E2E: tạo CSDL sạch và áp migration.
// (Playwright có thể bật webServer trước globalSetup, nên CSDL phải sẵn sàng ở đây.)
import { execSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";

mkdirSync("e2e/.data", { recursive: true });
if (!process.env.E2E_SKIP_MIGRATE) {
  rmSync("e2e/.data/e2e.db", { force: true });
  execSync("pnpm exec prisma migrate deploy", { stdio: "inherit" });
}
