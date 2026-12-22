import { expect, test, type Browser } from "@playwright/test";
import { createClient } from "@libsql/client";
import { E2E_DB } from "../playwright.config";

/** Bấm nút Google rồi "đăng nhập" ở trang Google giả với hồ sơ cho trước. */
async function signInWithGoogle(browser: Browser, profile: Record<string, unknown>) {
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await ctx.newPage();
  await page.route("https://accounts.google.com/**", (route) => {
    const u = new URL(route.request().url());
    const back = new URL(u.searchParams.get("redirect_uri")!);
    const nonce = u.searchParams.get("nonce");
    back.searchParams.set(
      "code",
      Buffer.from(JSON.stringify({ ...profile, ...(nonce ? { nonce } : {}) })).toString(
        "base64url",
      ),
    );
    const state = u.searchParams.get("state");
    if (state) back.searchParams.set("state", state);
    // Google thật cũng quay về bằng một lượt điều hướng từ trang của họ.
    return route.fulfill({
      contentType: "text/html",
      body: `<script>location.href=${JSON.stringify(back.toString())}</script>`,
    });
  });
  await page.goto("/signin");
  await page.getByRole("button", { name: "Đăng nhập với Google" }).click();
  return { ctx, page };
}

async function query(sql: string, args: string[]) {
  const db = createClient({ url: E2E_DB });
  const r = await db.execute({ sql, args });
  db.close();
  return r.rows;
}

const uid = () => `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
const addUser = (id: string, email: string) =>
  query(`INSERT INTO "User" (id, email, emailVerified, createdAt) VALUES (?, ?, ?, ?)`, [
    id,
    email,
    new Date().toISOString(),
    new Date().toISOString(),
  ]);

test("Google: người mới thì tạo tài khoản", async ({ browser }) => {
  const id = uid();
  const { ctx, page } = await signInWithGoogle(browser, {
    sub: id,
    email: `moi${id}@gmail.com`,
    email_verified: true,
    name: "Người Mới",
  });
  await expect(page).toHaveURL(/\/dashboard/);
  await ctx.close();
});

test("Google: email đã có tài khoản thì vào đúng tài khoản cũ", async ({ browser }) => {
  const id = uid();
  const email = `cu${id}@gmail.com`;
  await addUser(`u${id}`, email);
  const { ctx, page } = await signInWithGoogle(browser, { sub: id, email, email_verified: true });
  await expect(page).toHaveURL(/\/dashboard/);
  const rows = await query(`SELECT userId FROM "Account" WHERE providerAccountId = ?`, [id]);
  expect(rows[0]?.userId).toBe(`u${id}`);
  await ctx.close();
});

test("Google: email ngoài Google không được tự ghép vào tài khoản có sẵn", async ({ browser }) => {
  const id = uid();
  const email = `ngoai${id}@example.com`;
  await addUser(`u${id}`, email);
  const { ctx, page } = await signInWithGoogle(browser, { sub: id, email, email_verified: true });
  await expect(page.getByText(/Email này đã có tài khoản/)).toBeVisible();
  expect(await query(`SELECT 1 FROM "Account" WHERE providerAccountId = ?`, [id])).toHaveLength(0);
  await ctx.close();
});
