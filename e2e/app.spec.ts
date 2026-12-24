import { createHash, randomBytes } from "node:crypto";
import { createClient } from "@libsql/client";
import { E2E_DB } from "../playwright.config";
import { expect, test } from "@playwright/test";

test.describe.configure({ mode: "serial" });

// Hai project (mobile, desktop) dùng chung CSDL: gắn tên project để dữ liệu không đụng nhau.
const tag = () => test.info().project.name;

test("trang Hôm nay hiện tờ lịch với ngày âm và Can Chi", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByText("Tiết", { exact: true })).toBeVisible();
  await expect(page.getByText("Năm", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sắp tới" })).toBeVisible();
});

test("tạo ngày giỗ âm lịch rồi thấy lần tới và giỗ lần thứ N", async ({ page }) => {
  await page.goto("/events/new");
  await page.getByLabel("Tên sự kiện").fill(`Giỗ ông nội E2E ${tag()}`);
  await page.getByLabel("Ngày", { exact: true }).selectOption("10");
  await page.getByLabel("Tháng", { exact: true }).selectOption("3");
  await page.getByLabel("Năm", { exact: true }).fill("2005");
  await expect(page.locator("p", { hasText: "Lần tới:" })).toContainText("Giỗ lần thứ");
  await page.getByRole("button", { name: "Tạo sự kiện" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu sự kiện.");
  await page.goto("/events");
  const row = page.getByRole("link", { name: new RegExp(`Giỗ ông nội E2E ${tag()}`) });
  await expect(row).toContainText("10/3");
  await expect(row).toContainText("giỗ lần thứ");
});

test("lịch tháng 4/2026 có ngày giỗ 26/04 và Giỗ Tổ", async ({ page }) => {
  await page.goto("/calendar?m=2026-04&d=2026-04-26");
  await expect(page.getByRole("heading", { name: "Tháng 4, 2026" })).toBeVisible();
  const aside = page.locator("main aside");
  await expect(aside).toContainText("mùng 10 tháng Ba");
  await expect(aside.getByRole("link", { name: `Giỗ ông nội E2E ${tag()}` })).toBeVisible();
  await expect(aside).toContainText("Giỗ Tổ Hùng Vương");
});

test("đổi ngày âm sang dương", async ({ page }) => {
  await page.goto("/convert");
  await page.getByRole("tab", { name: "Âm sang dương" }).click();
  await page.getByLabel("Ngày âm").selectOption("10");
  await page.getByLabel("Tháng âm").selectOption("3");
  await page.getByLabel("Năm âm").fill("2026");
  await expect(page.getByText("Chủ nhật, 26/04/2026")).toBeVisible();
});

test("gia phả: người đã mất tự sinh ngày giỗ", async ({ page }) => {
  await page.goto("/people/new");
  await page.getByLabel("Họ tên").fill("Lê Thị Bà");
  await page.getByLabel("Cách gọi trong nhà").fill(`bà nội E2E ${tag()}`);
  await page.getByLabel("Đã mất").check();
  const death = page.locator("fieldset").filter({ hasText: "Đã mất" });
  await death.getByLabel("Ngày", { exact: true }).selectOption("5");
  await death.getByLabel("Tháng", { exact: true }).selectOption("7");
  await page.getByRole("button", { name: "Thêm người" }).click();
  await expect(page).toHaveURL(/\/people$/);
  await expect(
    page.getByRole("link", { name: new RegExp(`bà nội E2E ${tag()}`) }).first(),
  ).toBeVisible();
  await page.goto("/events");
  await expect(
    page.getByRole("link", { name: new RegExp(`Giỗ bà nội E2E ${tag()}`) }),
  ).toBeVisible();
});

test("tạo nhóm gia đình và link mời", async ({ page }) => {
  await page.goto("/family");
  await page.getByLabel("Tên nhóm").last().fill(`Nhà E2E ${tag()}`);
  await page.getByRole("button", { name: "Tạo nhóm" }).click();
  await expect(page.getByRole("heading", { name: `Nhà E2E ${tag()}` })).toBeVisible();
  await page
    .locator("section", { has: page.getByRole("heading", { name: `Nhà E2E ${tag()}` }) })
    .getByRole("button", { name: "Mời" })
    .click();
  await expect(page.getByLabel("Link mời")).toHaveValue(/\/join\//);
});

test("link ICS trả về lịch (không cần đăng nhập)", async ({ page, playwright }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: /Tạo (thêm )?link/ }).click();
  const url = await page.locator("code").filter({ hasText: "/api/ics/" }).first().textContent();
  const anon = await playwright.request.newContext({ storageState: { cookies: [], origins: [] } });
  const res = await anon.get(url!.trim());
  expect(res.headers()["content-type"]).toContain("text/calendar");
  expect(await res.text()).toContain("SUMMARY:Giỗ ông nội E2E");
  await anon.dispose();
});

test("tắt một ngày lễ trong Cài đặt", async ({ page }) => {
  await page.goto("/settings");
  const btn = page.getByRole("button", { name: "Lễ Giáng sinh" });
  const before = await btn.getAttribute("aria-pressed");
  await btn.click();
  await expect(page.getByRole("button", { name: "Lễ Giáng sinh" })).toHaveAttribute(
    "aria-pressed",
    before === "true" ? "false" : "true",
  );
});

test("chưa đăng nhập thì về trang đăng nhập", async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await ctx.newPage();
  await page.goto("/events");
  await expect(page).toHaveURL(/\/signin/);
  await ctx.close();
});

test("Huyền học: rút Tarot 3 lá rồi thấy trong lịch sử", async ({ page }) => {
  await page.goto("/divination");
  await expect(page.getByText("Lá bài hôm nay của bạn")).toBeVisible();
  await page.getByRole("link", { name: /^Tarot/ }).click();
  await page.getByLabel("Kiểu trải").selectOption("three");
  await page.getByRole("button", { name: "Rút" }).click();
  await expect(page.locator("#ket-qua li")).toHaveCount(3);
  const share = page.getByRole("link", { name: /Lưu ảnh để chia sẻ/ });
  await expect(share).toBeVisible();
  const img = await page.request.get((await share.getAttribute("href"))!);
  expect(img.headers()["content-type"]).toBe("image/png");
  await page.goto("/divination/history");
  await expect(page.getByText("Tarot").first()).toBeVisible();
});

test("Huyền học: xem ngày 26/04/2026 và tuổi hạn", async ({ page }) => {
  await page.goto("/divination/ngay-tot-xau");
  await page.getByLabel("Ngày cần xem").fill("2026-04-26");
  await page.getByRole("button", { name: "Xem" }).click();
  await expect(page.locator("#ket-qua")).toContainText("mùng 10 tháng Ba");
  await expect(page.locator("#ket-qua")).toContainText("Giờ hoàng đạo");
  await page.goto("/divination/tuoi-han");
  await page.getByLabel("Ngày sinh (dương lịch)").fill("1996-08-20");
  await page.getByLabel("Giới tính").selectOption("male");
  await page.getByRole("button", { name: "Xem" }).click();
  await expect(page.locator("#ket-qua")).toContainText("Bính Tý");
  await expect(page.locator("#ket-qua")).toContainText("Sao chiếu mệnh");
});

test("Huyền học: gói JSON được nạp", async ({ page }) => {
  await page.goto("/divination/pack-cay-celtic");
  await page.getByLabel("Ngày sinh").fill("1990-01-05");
  await page.getByRole("button", { name: "Xem" }).click();
  await expect(page.locator("#ket-qua")).toContainText("Bạch dương (Birch)");
});

test("đổi ngôn ngữ giao diện sang tiếng Trung rồi quay lại", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: "中文" }).click();
  await expect(page.getByRole("heading", { name: "设置", exact: true })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "即将到来" })).toBeVisible();
  await page.goto("/settings");
  await page.getByRole("button", { name: "Tiếng Việt" }).click();
  await expect(page.getByRole("heading", { name: "Cài đặt", exact: true })).toBeVisible();
});

test("lời nhắc tùy ý: nhắc trước 10 ngày và 2 tuần, giờ riêng", async ({ page }) => {
  await page.goto("/events/new");
  await page.getByLabel("Tên sự kiện").fill(`Sinh nhật nhắc sớm ${tag()}`);
  await page.getByRole("button", { name: "Tùy chỉnh từng lời nhắc" }).click();
  const days = page.getByLabel("Số ngày nhắc trước");
  await expect(days).toHaveCount(3); // mặc định: 3, 1, 0
  await days.first().fill("10");
  await page.getByRole("button", { name: "Trước 2 tuần" }).click();
  await expect(days).toHaveCount(4);
  await page.getByRole("button", { name: "Tạo sự kiện" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu sự kiện.");
  await expect(page.getByText("Trước 2 tuần lúc 07:00")).toBeVisible();
  await page.getByRole("link", { name: "Sửa" }).click();
  await expect(days).toHaveCount(4);
  const saved = await page
    .getByLabel("Số ngày nhắc trước")
    .evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
  expect(saved).toEqual(["14", "10", "1", "0"]);
});

test("bật nhắc mùng 1, Rằm trong Cài đặt", async ({ page }) => {
  await page.goto("/settings");
  const on = page.getByLabel("Bật nhắc mùng 1, Rằm");
  if (!(await on.isChecked())) await on.check();
  const three = page.getByRole("button", { name: "Trước 3 ngày" });
  if ((await three.getAttribute("aria-pressed")) !== "true") await three.click();
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText("Đã lưu.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Bật nhắc mùng 1, Rằm")).toBeChecked();
  await expect(page.getByRole("button", { name: "Trước 3 ngày" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("giao diện tiếng Anh: chọn English thì menu, lịch và form đổi sang tiếng Anh", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([{ name: "kotes-locale", value: "en", url: baseURL! }]);
  await page.goto("/dashboard");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "Coming up" })).toBeVisible();
  await page.goto("/calendar?m=2026-04&d=2026-04-26");
  await expect(page.getByRole("heading", { name: "April 2026" })).toBeVisible();
  await expect(page.locator("main aside")).toContainText("Hung Kings' Commemoration Day");
  // App máy tính xin lịch theo ngôn ngữ trang: tên ngày lễ trả về bằng ngôn ngữ đó.
  const agenda = await page.request.get("/api/agenda?from=2026-04-26&days=1&lang=ja");
  const items = (await agenda.json()).items as { source: string; title: string }[];
  expect(items.find((i) => i.source === "holiday")?.title).toMatch(/[\u3040-\u30ff\u4e00-\u9fff]/);
  await page.goto("/events/new");
  await expect(page.getByLabel("Event name")).toBeVisible();
  await expect(page.getByRole("button", { name: "Create event" })).toBeVisible();
  // App điện thoại báo ngôn ngữ cho máy chủ để lời nhắc gửi đúng tiếng.
  expect((await page.request.patch("/api/me", { data: { locale: "ko" } })).ok()).toBe(true);
  expect((await page.request.patch("/api/me", { data: { locale: "xx" } })).status()).toBe(400);
  expect((await page.request.patch("/api/me", { data: { locale: "vi" } })).ok()).toBe(true);
  await context.clearCookies({ name: "kotes-locale" });
});

test("bảo mật: header chống nhúng, CSP có nonce, chặn spam link đăng nhập", async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(120_000);
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await ctx.newPage();
  const res = await page.goto(`${baseURL}/signin`);
  const h = res!.headers();
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-powered-by"]).toBeUndefined();
  expect(h["content-security-policy"]).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  // Trang vẫn chạy JavaScript dưới CSP: đổi ngôn ngữ là tính năng phía trình duyệt.
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("button", { name: "Email me a sign-in code" })).toBeVisible();
  // Lần thứ 4 trong 10 phút cho cùng email thì bị chặn.
  const email = `spam-${Date.now()}@kotes.local`;
  for (let i = 0; i < 4; i++) {
    await page.goto(`${baseURL}/signin`);
    await page.getByPlaceholder("you@example.com").fill(email);
    await page.getByRole("button", { name: "Email me a sign-in code" }).click();
    await page.waitForURL(/verify-request|\/signin\?.*wait=/, { timeout: 25_000 });
  }
  await expect(page).toHaveURL(/wait=10/);
  await expect(page.getByText(/try again in 10 minutes/)).toBeVisible();
  await ctx.close();
});

test("hồ sơ ngày sinh: chọn ngày trên lịch, canh giờ, nơi sinh từ kho địa danh", async ({
  page,
}) => {
  await page.goto("/divination/profile");
  // Lịch: bấm tiêu đề để chọn năm → tháng → ngày.
  await page.getByRole("button", { name: "Mở lịch chọn ngày" }).click();
  await page.getByRole("button", { name: "Chọn năm" }).click();
  while (!(await page.getByRole("option", { name: "2002" }).isVisible()))
    await page.getByRole("button", { name: "12 năm trước" }).click();
  await page.getByRole("option", { name: "2002" }).click();
  await page.getByRole("option", { name: "Tháng 2" }).click();
  await page.getByRole("button", { name: /14\/02\/2002|Thứ năm, 14/ }).click();
  await expect(page.locator("#birthDate")).toHaveValue("14/02/2002");
  // Giờ: chọn canh giờ Hợi (21–23 giờ) → 22:00.
  await page.getByRole("button", { name: "Mở bảng chọn giờ" }).click();
  await page.getByRole("button", { name: /^Hợi/ }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(page.locator("#birthTime")).toHaveValue("22:00");
  // Nơi sinh: gõ không dấu, chọn trong gợi ý.
  await page.locator("#place").fill("da nang");
  await page
    .getByRole("option", { name: /Đà Nẵng/ })
    .first()
    .click();
  await expect(page.locator("#place")).toHaveValue("Đà Nẵng, Việt Nam");
  await page.getByRole("button", { name: "Lưu" }).click();
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(page.locator("#birthDate")).toHaveValue("14/02/2002");
  await expect(page.locator("#birthTime")).toHaveValue("22:00");
  await expect(page.locator("#place")).toHaveValue("Đà Nẵng, Việt Nam");
});

test("link đăng nhập: tải trước (như Safari, ứng dụng email) không làm hết hạn, bấm nút mới đăng nhập", async ({
  browser,
  baseURL,
}) => {
  const email = `verify-${Date.now()}@e2e.kotes`;
  const raw = randomBytes(32).toString("hex");
  const hashed = createHash("sha256").update(`${raw}e2e-secret-not-for-production`).digest("hex");
  const db = createClient({ url: E2E_DB });
  await db.execute({
    sql: `INSERT INTO "VerificationToken" (identifier, token, expires) VALUES (?, ?, ?)`,
    args: [email, hashed, Date.now() + 3_600_000],
  });
  db.close();
  const callback = `${baseURL}/api/auth/callback/nodemailer?${new URLSearchParams({ callbackUrl: `${baseURL}/dashboard`, token: raw, email })}`;
  const link = `${baseURL}/signin/verify?u=${encodeURIComponent(callback)}`;
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  // Lượt tải trước: chỉ mở trang xác nhận, link chưa bị dùng.
  expect((await ctx.request.get(link)).ok()).toBe(true);
  const page = await ctx.newPage();
  await page.goto(link);
  await expect(page.getByText(email)).toBeVisible();
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  // Dùng lại link lần nữa thì báo rõ đã dùng/hết hạn.
  const again = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const p2 = await again.newPage();
  await p2.goto(link);
  await p2.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(p2.getByText(/đã được dùng hoặc đã hết hạn/)).toBeVisible();
  await ctx.close();
  await again.close();
});
