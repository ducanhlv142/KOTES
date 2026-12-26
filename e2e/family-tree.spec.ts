import { expect, test, type Browser, type Page } from "@playwright/test";

/** Mỗi test một người dùng mới tinh (khách) để cây trống từ đầu. */
async function freshGuest(browser: Browser): Promise<Page> {
  const { viewport, isMobile, hasTouch, userAgent } = test.info().project.use;
  const context = await browser.newContext({
    viewport: viewport ?? undefined,
    isMobile,
    hasTouch,
    userAgent,
    storageState: { cookies: [], origins: [] },
  });
  const page = await context.newPage();
  await page.goto("/signin");
  await page.getByRole("button", { name: "Dùng luôn, không cần đăng nhập" }).click();
  await page.waitForURL(/dashboard/);
  return page;
}
const card = (page: Page, name: string) => page.locator("[data-person]", { hasText: name });
const save = (page: Page) => page.getByRole("button", { name: "Thêm người" }).click();
const y = async (page: Page, name: string) => (await card(page, name).boundingBox())!.y;

test("có F1 trước, thêm F0 sau: F1 thành nhánh của F0, bấm vào thấy ngày mất", async ({
  browser,
}) => {
  const page = await freshGuest(browser);
  await page.goto("/people");
  await expect(page.getByText("Cây nhà bạn bắt đầu từ đâu cũng được")).toBeVisible();

  // F1: đã mất, đủ ngày.
  await page.getByRole("link", { name: "Thêm người" }).click();
  await page.getByLabel("Họ tên").fill("Lê Văn Thành");
  await page.getByLabel("Giới tính").selectOption("male");
  await page.locator('[name="birthYear"]').fill("1932");
  await page.getByLabel("Đã mất").check();
  await page.locator('[name="deathDay"]').selectOption("16");
  await page.locator('[name="deathMonth"]').selectOption("11");
  await page.locator('[name="deathYear"]').fill("2010");
  await save(page);
  await expect(page).toHaveURL(/\/people\?p=/);
  await expect(card(page, "Lê Văn Thành")).toContainText("Hưởng thọ 79 tuổi");
  const panel = page.getByRole("complementary", { name: "Lê Văn Thành" });
  await expect(panel.getByText("21/12/2010")).toBeVisible();
  await expect(panel.getByText("Giỗ tới")).toBeVisible();

  // Con của F1, tự điền sẵn cha.
  await panel.getByRole("link", { name: "Con", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Thêm con của Lê Văn Thành" })).toBeVisible();
  await page.getByLabel("Họ tên").fill("Lê Văn Hùng");
  await save(page);
  await expect(card(page, "Lê Văn Hùng")).toContainText("Sinh ?");
  await page.getByRole("button", { name: "Đóng" }).click();
  expect(await y(page, "Lê Văn Thành")).toBeLessThan(await y(page, "Lê Văn Hùng"));

  // F0 thêm sau, chưa nhớ ngày nào cả.
  await page.getByRole("button", { name: "Xem cả cây" }).click();
  await page.getByRole("link", { name: "Thêm cha hoặc mẹ của Lê Văn Thành" }).click();
  await page.getByLabel("Họ tên").fill("Lê Văn Tổ");
  await expect(page.getByLabel("Đã mất")).toBeChecked();
  await save(page);
  await expect(card(page, "Lê Văn Tổ")).toContainText("Hưởng ? tuổi");
  const f0 = page.getByRole("complementary", { name: "Lê Văn Tổ" });
  await expect(f0.getByText("Chưa có ngày mất")).toBeVisible();
  await expect(f0.getByRole("button", { name: "Lê Văn Thành" })).toBeVisible();
  await page.getByRole("button", { name: "Đóng" }).click();
  await page.getByRole("button", { name: "Xem cả cây" }).click();
  await expect(page.getByText("Đời 3")).toBeVisible();
  await page.waitForTimeout(500);
  expect(await y(page, "Lê Văn Tổ")).toBeLessThan(await y(page, "Lê Văn Thành"));
  await page.context().close();
});

test("kéo cây thì không mở nhầm người, bấm mới mở; bỏ con thì tách nhánh", async ({ browser }) => {
  const page = await freshGuest(browser);
  await page.goto("/people/new");
  await page.getByLabel("Họ tên").fill("Phạm Thị Con");
  await save(page);
  await page.waitForURL(/\?p=/);
  await page.goto("/people/new");
  await page.getByLabel("Họ tên").fill("Phạm Văn Cha");
  await page.getByText("Con (đã có trong gia phả)").click();
  await page.getByLabel("Phạm Thị Con").check();
  await save(page);
  await page.waitForURL(/\?p=/);
  await page.getByRole("button", { name: "Đóng" }).click();
  await expect(page.getByText("Đời 2")).toBeVisible();

  // Chờ cây trượt xong mới đo.
  await expect(page.locator(".tree-canvas[data-glide]")).toHaveCount(0);
  const box = (await card(page, "Phạm Văn Cha").boundingBox())!;
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y + 40, { steps: 5 });
  await page.mouse.up();
  const moved = (await card(page, "Phạm Văn Cha").boundingBox())!;
  expect(Math.abs(moved.x - box.x - 30)).toBeLessThan(2);
  await expect(page.getByRole("complementary", { name: "Phạm Văn Cha" })).toHaveCount(0);
  await card(page, "Phạm Văn Cha").click();
  await page.getByRole("link", { name: "Sửa thông tin" }).click();
  await page.getByLabel("Phạm Thị Con").uncheck();
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await page.waitForURL(/\?p=/);
  await expect(page.getByText("Chưa nối vào cây")).toBeVisible();
  await page.context().close();
});

test("không cho con làm cha của tổ tiên mình", async ({ browser }) => {
  const page = await freshGuest(browser);
  await page.goto("/people/new");
  await page.getByLabel("Họ tên").fill("Ông Vòng");
  await save(page);
  await page.waitForURL(/\?p=/);
  const ong = new URL(page.url()).searchParams.get("p")!;
  await page.goto(`/people/new?rel=child&of=${ong}`);
  await page.getByLabel("Họ tên").fill("Cháu Vòng");
  await save(page);
  await page.waitForURL((u) => u.searchParams.get("p") !== ong && u.searchParams.has("p"));
  await page.goto(`/people/${ong}`);
  await page.locator("#fatherId").selectOption({ label: "Cháu Vòng" });
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByText("vừa là tổ tiên vừa là con cháu")).toBeVisible();
  await page.context().close();
});

test("chọn kiểu cây và đặt tên dòng họ: thấy ngay, mở lại vẫn giữ", async ({ browser }) => {
  const page = await freshGuest(browser);
  await page.goto("/people/new");
  await page.getByLabel("Họ tên").fill("Đặng Văn Tổ");
  await page.getByLabel("Giới tính").selectOption("male");
  await save(page);
  await page.waitForURL(/\?p=/);
  await page.goto("/people");
  const canvas = page.locator(".tree-canvas");
  await expect(canvas).toHaveAttribute("data-look", "lacquer");
  await expect(canvas.getByText("Họ Đặng")).toBeVisible();

  await page.getByRole("button", { name: "Kiểu cây" }).click();
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.ok());
  await page.getByRole("button", { name: "Cội đa" }).click();
  await expect(canvas).toHaveAttribute("data-look", "banyan");
  await saved;
  await page.getByLabel("Tên ghi trên cây").fill("Họ Đặng, chi 2");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText("Đã lưu tên.")).toBeVisible();
  await expect(canvas.getByText("Họ Đặng, chi 2")).toBeVisible();

  await page.reload();
  await expect(canvas).toHaveAttribute("data-look", "banyan");
  await expect(canvas.getByText("Họ Đặng, chi 2")).toBeVisible();
  // Để trống thì quay về lấy theo họ.
  await page.getByRole("button", { name: "Kiểu cây" }).click();
  await page.getByLabel("Tên ghi trên cây").fill("");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(canvas.getByText("Họ Đặng", { exact: true })).toBeVisible();
  await page.context().close();
});
