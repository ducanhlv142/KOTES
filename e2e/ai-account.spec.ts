import { expect, test, type Browser, type Page } from "@playwright/test";

async function guest(browser: Browser): Promise<Page> {
  // Mỗi khách một địa chỉ mạng, để cả bộ test không chạm giới hạn 10 khách mỗi giờ một địa chỉ.
  const ip = `10.7.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
  const ctx = await browser.newContext({
    storageState: { cookies: [], origins: [] },
    extraHTTPHeaders: { "x-forwarded-for": ip },
  });
  const page = await ctx.newPage();
  await page.goto("/signin");
  await page.getByRole("button", { name: "Dùng luôn, không cần đăng nhập" }).click();
  await page.waitForURL(/dashboard/);
  return page;
}
const jump = (to: URL) => ({
  contentType: "text/html",
  body: `<script>location.href=${JSON.stringify(to.toString())}</script>`,
});
async function ask(page: Page) {
  await page.goto("/assistant");
  await page.getByRole("textbox").fill("Chào");
  await page.getByRole("textbox").press("Enter");
}

test("khách đăng nhập OpenRouter là dùng được trợ lý, ngắt là thôi", async ({ browser }) => {
  const page = await guest(browser);
  await page.route("https://openrouter.ai/auth**", (route) => {
    const u = new URL(route.request().url());
    const back = new URL(u.searchParams.get("callback_url")!);
    back.searchParams.set("code", u.searchParams.get("code_challenge")!);
    back.searchParams.set("state", u.searchParams.get("state")!);
    return route.fulfill(jump(back));
  });
  await page.goto("/assistant");
  await page.getByRole("link", { name: /Đăng nhập OpenRouter/ }).click();
  await expect(page.getByText("Đã nối. Trợ lý AI sẵn sàng.")).toBeVisible();
  await expect(page.getByText("Đang dùng OpenRouter")).toBeVisible();
  // Khoá không bao giờ xuống trình duyệt.
  expect(await page.content()).not.toContain("sk-or-e2e");

  await page.getByLabel("Mô hình").selectOption({ label: "GPT E2E" });
  await page.getByRole("button", { name: "Đổi", exact: true }).click();
  await expect(page.getByText(/Mô hình miễn phí có giới hạn/)).toHaveCount(0);
  await ask(page);
  await expect(page.getByText("Chào từ openai/gpt-e2e")).toBeVisible();

  await page.goto("/settings#ai");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Ngắt kết nối" }).click();
  await expect(page.getByRole("link", { name: /Đăng nhập OpenRouter/ })).toBeVisible();
  await page.context().close();
});

test("tiếp tục với ChatGPT: đi qua 127.0.0.1 rồi về lại đúng phiên", async ({ browser }) => {
  const page = await guest(browser);
  await page.route("https://auth.openai.com/**", (route) => {
    const q = new URL(route.request().url()).searchParams;
    expect(q.get("client_id")).toBe("dynamic_agent_client");
    const back = new URL(q.get("redirect_uri")!);
    expect(back.hostname).toBe("127.0.0.1");
    back.searchParams.set("code", `${q.get("code_challenge")}.${q.get("nonce")}`);
    back.searchParams.set("state", q.get("state")!);
    back.searchParams.set("client_id", "oaiapp_e2e");
    return route.fulfill(jump(back));
  });
  await page.goto("/settings#ai");
  await page.getByRole("link", { name: /Tiếp tục với ChatGPT/ }).click();
  await expect(page.getByText("Đang dùng gói ChatGPT")).toBeVisible();
  await expect(page.getByText("me@example.com")).toBeVisible();
  await ask(page);
  await expect(page.getByText("Chào từ gói ChatGPT")).toBeVisible();
  await page.context().close();
});

test("link quay về do người khác gửi không nối được tài khoản lạ", async ({ browser }) => {
  const page = await guest(browser);
  await page.goto("/api/ai/connect/openrouter/callback?code=la&state=la");
  await expect(page.getByText(/Phiên đăng nhập đã hết hạn/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Đăng nhập OpenRouter/ })).toBeVisible();
  await page.context().close();
});
