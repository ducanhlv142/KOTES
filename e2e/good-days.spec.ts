import { expect, test } from "@playwright/test";

test("tìm ngày đẹp rồi thêm thẳng vào lịch", async ({ page }) => {
  await page.goto("/good-days?from=2027-01-01");
  await page.getByText("Khai trương").click();
  await page.getByLabel("Trong khoảng").selectOption({ label: "6 tháng tới" });
  await page.getByText("Chỉ thứ bảy, chủ nhật").click();
  await page.getByRole("button", { name: "Tìm ngày" }).click();
  await expect(page).toHaveURL(/for=opening/);
  const cards = page.locator("[data-pick]");
  await expect(cards.first()).toBeVisible();
  for (const iso of await cards.evaluateAll((l) => l.map((x) => x.getAttribute("data-pick")!)))
    expect([0, 6]).toContain(new Date(`${iso}T00:00:00Z`).getUTCDay());
  await expect(cards.first()).toContainText("Nên làm: khai trương");

  const iso = (await cards.first().getAttribute("data-pick"))!;
  await cards.first().getByRole("link", { name: "Thêm vào lịch" }).click();
  await expect(page.getByRole("textbox").first()).toHaveValue("Khai trương");
  await page
    .getByRole("button", { name: /^(Lưu|Tạo)/ })
    .first()
    .click();
  await page.waitForURL(/\/events\/(?!new)/);
  await expect(page.locator("main")).toContainText(iso.split("-").reverse().join("/"));
});

test("lịch tháng đánh dấu ngày và nói rõ nên làm gì", async ({ page }) => {
  await page.goto("/calendar?m=2026-12&d=2026-12-26");
  await expect(page.locator("[data-mark=good]").first()).toBeAttached();
  const aside = page.locator("aside").filter({ hasText: "26/12/2026" });
  await expect(aside).toContainText("Nên tránh");
  await expect(aside).toContainText(/cưới hỏi/i);
  await expect(aside).toContainText("Tuổi Thìn");
});

test("Kinh Dịch có hào từ, giải mộng chạy không cần AI", async ({ page }) => {
  await page.goto("/divination/kinh-dich");
  await page.getByRole("button", { name: "Rút", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^Lời quẻ/ }).first()).toBeVisible();
  await page.goto("/divination/giai-mong");
  await page.getByPlaceholder("Tôi mơ thấy…").fill("Tôi mơ thấy rụng răng");
  await page.getByRole("button", { name: "Xem", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Rụng răng" }).first()).toBeVisible();
});
