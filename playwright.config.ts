import { pathToFileURL } from "node:url";
import { defineConfig, devices } from "@playwright/test";

// E2E: build trước (`pnpm build`), rồi `pnpm e2e`. Dùng CSDL SQLite riêng ở e2e/.data.
const PORT = 3100;
export const E2E_DB = "file:./e2e/.data/e2e.db";

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  globalSetup: "./e2e/global-setup.ts",
  use: {
    baseURL: `http://localhost:${PORT}`,
    storageState: "e2e/.data/auth.json",
    locale: "vi-VN",
    timezoneId: "Asia/Ho_Chi_Minh",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: `node e2e/prepare.mjs && pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: {
      DATABASE_URL: E2E_DB,
      AUTH_SECRET: "e2e-secret-not-for-production",
      AUTH_URL: `http://localhost:${PORT}`,
      AUTH_TRUST_HOST: "true",
      // Google giả (e2e/fake-providers.mjs): thử trọn luồng đăng nhập Google mà không gọi ra ngoài.
      AUTH_GOOGLE_ID: "e2e.apps.googleusercontent.com",
      AUTH_GOOGLE_SECRET: "e2e-google-secret",
      NODE_OPTIONS: `--import=${pathToFileURL("e2e/fake-providers.mjs").href}`,
      // Không tra OpenStreetMap trong test: kết quả chỉ từ kho GeoNames, chạy được khi mất mạng.
      PLACES_ONLINE: "0",
    },
  },
});
