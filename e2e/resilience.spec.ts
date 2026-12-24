import { expect, test } from "@playwright/test";

test("bấm Lưu lúc mất kết nối: báo dưới form, giữ nguyên chữ, thử lại được", async ({ page }) => {
  await page.goto("/events/new");
  await page.getByLabel("Tên sự kiện").fill("Giỗ bà cố");
  await page.route("**/events/new", (r) =>
    r.request().method() === "POST" ? r.abort() : r.continue(),
  );
  await page.getByRole("button", { name: "Tạo sự kiện" }).click();
  await expect(page.getByText("Chưa lưu được vì không nối được tới KOTES")).toBeVisible();
  await expect(page.getByLabel("Tên sự kiện")).toHaveValue("Giỗ bà cố");
  await page.unroute("**/events/new");
  await page.getByRole("button", { name: "Tạo sự kiện" }).click();
  await expect(page.getByText("Đã lưu sự kiện.")).toBeVisible();
});

test("form người thân báo lỗi thì không xóa chữ đã gõ", async ({ page }) => {
  await page.goto("/people/new");
  await page.getByLabel("Họ tên").fill("Lê Thị Bưởi");
  await page.locator('[name="birthDay"]').selectOption("3");
  await page.locator("form button:not([type=button])").last().click();
  await expect(page.getByText("Ngày sinh: cần cả ngày và tháng")).toBeVisible();
  await expect(page.getByLabel("Họ tên")).toHaveValue("Lê Thị Bưởi");
});

test("link tới sự kiện không còn: trang tiếng Việt, có đường về", async ({ page }) => {
  await page.goto("/events/khong-co");
  await expect(page.getByRole("heading", { name: "Không tìm thấy trang này" })).toBeVisible();
  await page.getByRole("link", { name: "Về trang Hôm nay" }).click();
  await expect(page).toHaveURL(/dashboard/);
});

test("link mời tạo xong có ô chép và nút gửi", async ({ page }) => {
  await page.goto("/family");
  await page.getByLabel("Tên nhóm").last().fill("Nhà thử link");
  await page.getByRole("button", { name: "Tạo", exact: false }).last().click();
  await expect(page.getByText("Nhà thử link").first()).toBeVisible();
  await page.getByRole("button", { name: "Mời", exact: true }).last().click();
  await expect(page.getByLabel("Link mời")).toHaveValue(/\/join\//);
  await expect(page.getByRole("button", { name: "Gửi link" })).toBeVisible();
});

test("nhập từ CSV tự làm: xem trước, thêm, nhập lại không bị nhân đôi", async ({ page }) => {
  const file = {
    name: "gio.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      `Tên;Loại;Lịch;Ngày\nGiỗ cụ Tổ ${test.info().project.name};giỗ;âm;16/11/2010\n`,
    ),
  };
  await page.goto("/events/import");
  await page.locator('input[type="file"]').last().setInputFiles(file);
  await page.getByRole("button", { name: "Thêm 1 sự kiện" }).click();
  await expect(page.getByText("Đã thêm 1 sự kiện.")).toBeVisible();
  await page.locator('input[type="file"]').last().setInputFiles(file);
  await expect(page.getByText("Đã có trong KOTES nên không chọn sẵn.")).toBeVisible();
});

test("việc chuẩn bị tự lưu", async ({ page }) => {
  await page.goto("/events/new");
  await page.getByLabel("Tên sự kiện").fill(`Giỗ tự lưu ${test.info().project.name}`);
  await page.getByRole("button", { name: "Tạo sự kiện" }).click();
  await page.getByLabel("Thêm việc").fill("Mua hoa");
  await page.getByLabel("Thêm việc").press("Enter");
  await expect(page.getByText("Đã lưu danh sách.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Mua hoa")).toBeVisible();
});
