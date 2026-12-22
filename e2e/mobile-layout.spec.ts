// Bố cục trên điện thoại: đo mọi trang ở vài khổ máy Android/iPhone, gồm máy nhỏ, xoay ngang và
// cỡ chữ lớn. Trang có `overflow-x: clip` nên phải gỡ ra trước khi đo, không thì lỗi bị che mất.

import { expect, test, type Page } from "@playwright/test";

const PAGES = [
  "/dashboard",
  "/calendar",
  "/events",
  "/events/new",
  "/events/import",
  "/people",
  "/people/new",
  "/family",
  "/divination",
  "/divination/profile",
  "/divination/tu-vi",
  "/knowledge",
  "/convert",
  "/more",
  "/settings",
  "/assistant",
];
const SIZES = [
  { name: "Android nhỏ", width: 320, height: 640, css: "" },
  { name: "Android 360", width: 360, height: 740, css: "" },
  { name: "Android cỡ chữ lớn", width: 360, height: 740, css: "html{font-size:130%!important}" },
  { name: "xoay ngang", width: 740, height: 340, css: "" },
  { name: "iPhone nhỏ", width: 375, height: 667, css: "" },
];

/** Các phần tử thò ra ngoài màn hình (bỏ qua vùng cuộn ngang có chủ ý và lớp hạt theo mùa). */
async function overflowing(page: Page, css: string) {
  await page.evaluate((extra) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`html,body{overflow-x:visible!important}${extra}`);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }, css);
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const bad: string[] = [];
    for (const el of document.querySelectorAll("body *")) {
      if (el.closest(".season-fx, .sr-only")) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || (r.right <= vw + 1 && r.left >= -1)) continue;
      let clipped = false;
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement)
        if (/auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX)) clipped = true;
      if (!clipped) bad.push(`${el.tagName} ${Math.round(r.left)}..${Math.round(r.right)}`);
    }
    return bad;
  });
}

test.skip(({ isMobile }) => !isMobile, "chỉ cho điện thoại");

for (const { name, width, height, css } of SIZES)
  test(`không trang nào tràn ngang: ${name}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height });
    for (const path of PAGES) {
      await page.goto(path);
      expect(await overflowing(page, css), path).toEqual([]);
    }
  });

test("trang xác nhận đăng nhập không tràn khi email dài", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({
    viewport: { width: 320, height: 640 },
    storageState: { cookies: [], origins: [] },
  });
  const page = await ctx.newPage();
  const email = "nguyenphuocvinhthuyhoanglong.giadinh@example.com";
  const cb = `${baseURL}/api/auth/callback/nodemailer?${new URLSearchParams({ token: "x", email })}`;
  await page.goto(`${baseURL}/signin/verify?u=${encodeURIComponent(cb)}`);
  await expect(page.getByText(email)).toBeVisible();
  expect(await overflowing(page, "")).toEqual([]);
  await ctx.close();
});

test("bảng chọn ngày và giờ nằm trọn trong màn hình khi xoay ngang", async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 340 });
  await page.goto("/divination/profile");
  for (const id of ["birthDate", "birthTime"]) {
    await page.locator(`#${id}`).locator("xpath=following::button[1]").click();
    const box = page.getByRole("dialog");
    await expect(box).toBeVisible();
    await expect
      .poll(async () => {
        const b = await box.boundingBox();
        return b ? b.y >= 0 && b.y + b.height <= 341 : false;
      })
      .toBe(true);
    await page.keyboard.press("Escape");
    await expect(box).toBeHidden();
  }
});
