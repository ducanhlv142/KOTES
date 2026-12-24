import { expect, test, type Browser, type Page } from "@playwright/test";
import { createClient } from "@libsql/client";
import { createHash, randomInt } from "node:crypto";
import { E2E_DB } from "../playwright.config";

const SECRET = "e2e-secret-not-for-production";
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

async function query(sql: string, args: (string | number)[] = []) {
  const db = createClient({ url: E2E_DB });
  await db.execute("PRAGMA busy_timeout = 5000");
  const r = await db.execute({ sql, args });
  db.close();
  return r.rows;
}

async function anonymous(browser: Browser): Promise<Page> {
  // Mỗi test một địa chỉ IP, để giới hạn số lượt mở mới không dính nhau.
  const ip = `10.${randomInt(255)}.${randomInt(255)}.${randomInt(255)}`;
  const ctx = await browser.newContext({
    storageState: { cookies: [], origins: [] },
    extraHTTPHeaders: { "x-forwarded-for": ip },
  });
  return ctx.newPage();
}

async function startGuest(page: Page) {
  await page.goto("/signin");
  await page.getByRole("button", { name: "Dùng luôn, không cần đăng nhập" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

async function addEvent(page: Page, title: string) {
  await page.goto("/events/new");
  await page.getByLabel("Tên sự kiện").fill(title);
  await page.getByRole("button", { name: "Tạo sự kiện" }).click();
  await expect(page.getByText("Đã lưu sự kiện.")).toBeVisible();
}

/** Xin mã cho email rồi đặt lại thành mã biết trước (máy chủ chỉ lưu bản băm). */
async function requestCode(page: Page, email: string) {
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: /Gửi/ }).click();
  await expect(page.getByLabel("Mã 6 số")).toBeVisible();
  const code = String(randomInt(100_000, 999_999));
  await query(`UPDATE "VerificationToken" SET token = ? WHERE identifier = ?`, [
    sha(`code|${email}|${code}|${SECRET}`),
    `code:${email}`,
  ]);
  return code;
}

test("dùng luôn không đăng nhập, rồi đăng nhập bằng mã: giữ nguyên dữ liệu", async ({
  browser,
}) => {
  const page = await anonymous(browser);
  const id = `${Date.now()}`;
  await startGuest(page);
  await expect(page.getByText("Bắt đầu với một ngày cần nhớ")).toBeVisible();
  await addEvent(page, `Giỗ cụ ${id}`);

  // Mở lại trình duyệt vẫn còn.
  await page.goto("/events");
  await expect(page.getByText(`Giỗ cụ ${id}`)).toBeVisible();

  await page.goto("/signin");
  await expect(page.getByText("Đăng nhập để giữ dữ liệu")).toBeVisible();
  const email = `khach${id}@example.com`;
  const code = await requestCode(page, email);

  await page.getByLabel("Mã 6 số").fill(code === "111111" ? "222222" : "111111");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page.getByText(/Mã không đúng/)).toBeVisible();

  await page.getByLabel("Mã 6 số").fill(`${code.slice(0, 3)} ${code.slice(3)}`);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.goto("/settings");
  await expect(page.getByText(email).last()).toBeVisible();
  await page.goto("/events");
  await expect(page.getByText(`Giỗ cụ ${id}`)).toBeVisible();
  await page.context().close();
});

test("khách đăng nhập Google vào tài khoản có sẵn: gộp dữ liệu, hủy giữa chừng thì dùng tiếp", async ({
  browser,
}) => {
  const page = await anonymous(browser);
  const id = `${Date.now()}`;
  const email = `google${id}@gmail.com`;
  const now = new Date().toISOString();
  await query(`INSERT INTO "User" (id, email, emailVerified, createdAt) VALUES (?, ?, ?, ?)`, [
    `g${id}`,
    email,
    now,
    now,
  ]);
  await startGuest(page);
  await addEvent(page, `Sinh nhật mẹ ${id}`);

  let cancel = true;
  await page.route("https://accounts.google.com/**", (route) => {
    const u = new URL(route.request().url());
    const back = new URL(u.searchParams.get("redirect_uri")!);
    const nonce = u.searchParams.get("nonce");
    const profile = { sub: id, email, email_verified: true, ...(nonce ? { nonce } : {}) };
    if (cancel) back.searchParams.set("error", "access_denied");
    else back.searchParams.set("code", Buffer.from(JSON.stringify(profile)).toString("base64url"));
    const state = u.searchParams.get("state");
    if (state) back.searchParams.set("state", state);
    return route.fulfill({
      contentType: "text/html",
      body: `<script>location.href=${JSON.stringify(back.toString())}</script>`,
    });
  });

  await page.goto("/signin");
  await page.getByRole("button", { name: "Đăng nhập với Google" }).click();
  await page.getByRole("button", { name: "Dùng tiếp, không đăng nhập" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.goto("/events");
  await expect(page.getByText(`Sinh nhật mẹ ${id}`)).toBeVisible();

  cancel = false;
  await page.goto("/signin");
  await page.getByRole("button", { name: "Đăng nhập với Google" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  const rows = await query(`SELECT ownerId FROM "Event" WHERE title = ?`, [`Sinh nhật mẹ ${id}`]);
  expect(rows[0].ownerId).toBe(`g${id}`);
  await page.context().close();
});

test("vào nhóm gia đình từ link mời, không cần đăng nhập", async ({ browser }) => {
  const id = `${Date.now()}`;
  await query(`INSERT INTO "Family" (id, name, createdAt) VALUES (?, ?, ?)`, [
    `f${id}`,
    `Nhà ${id}`,
    new Date().toISOString(),
  ]);
  await query(
    `INSERT INTO "FamilyInvite" (id, familyId, token, role, expiresAt) VALUES (?, ?, ?, 'viewer', ?)`,
    [`i${id}`, `f${id}`, `tok${id}`, new Date(Date.now() + 86_400_000).toISOString()],
  );
  const page = await anonymous(browser);
  await page.goto(`/join/tok${id}`);
  await page.getByLabel("Tên của bạn").fill("Cô Hoa");
  await page.getByRole("button", { name: "Vào nhóm, không cần đăng nhập" }).click();
  await expect(page).toHaveURL(/\/family/);
  await expect(page.getByRole("heading", { name: `Nhà ${id}` })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Cô Hoa" })).toBeVisible();
  await page.context().close();
});

test("khách thoát và xóa dữ liệu", async ({ browser }) => {
  const page = await anonymous(browser);
  const id = `${Date.now()}`;
  await startGuest(page);
  await addEvent(page, `Xóa tôi ${id}`);
  await page.goto("/settings");
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Thoát và xóa dữ liệu" }).click();
  await expect(page).toHaveURL(/\/signin/);
  await expect(page.getByRole("button", { name: "Dùng luôn, không cần đăng nhập" })).toBeVisible();
  expect(await query(`SELECT 1 FROM "Event" WHERE title = ?`, [`Xóa tôi ${id}`])).toHaveLength(0);
  await page.context().close();
});
