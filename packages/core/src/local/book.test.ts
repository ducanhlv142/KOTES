import { describe, expect, it } from "vitest";
import { eventInputSchema } from "../events/schema";
import { emptyBook, handleLocal, parseBook, toEventInput, type LocalBook } from "./book";

let n = 0;
const env = (now = new Date(2026, 11, 20, 9, 0), locale: "vi" | "en" = "vi") => ({
  now,
  locale,
  newId: () => `e${++n}`,
});

function phone(start: LocalBook = emptyBook()) {
  let book = start;
  return {
    get book() {
      return book;
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    call(method: string, path: string, json?: unknown, e = env()): any {
      const r = handleLocal(book, { method, path, json }, e);
      if (r.book) book = r.book;
      return { status: r.status, ...(r.body as object) };
    },
  };
}

const gio = {
  title: "Giỗ ông",
  kind: "memorial",
  calendar: "lunar",
  day: 16,
  month: 11,
  year: 2010,
};

describe("sổ trên máy", () => {
  it("thêm, xem, sửa, xóa sự kiện; sổ lưu ra chữ rồi đọc lại y nguyên", () => {
    const p = phone();
    const { event } = p.call("POST", "/api/events", gio);
    expect(event.rules.map((r: { daysBefore: number }) => r.daysBefore)).toEqual([3, 1, 0]);
    expect(p.call("GET", "/api/events").events).toHaveLength(1);
    const edited = p.call("PATCH", `/api/events/${event.id}`, { title: "Giỗ ông nội" });
    expect(edited.event).toMatchObject({ title: "Giỗ ông nội", year: 2010, rules: event.rules });
    expect(parseBook(JSON.stringify(p.book))).toEqual(p.book);
    expect(p.call("DELETE", `/api/events/${event.id}`).status).toBe(204);
    expect(p.call("GET", `/api/events/${event.id}`).status).toBe(404);
  });

  it("lịch sắp tới có cả sự kiện và ngày lễ", () => {
    const p = phone();
    p.call("POST", "/api/events", gio);
    const { items } = p.call("GET", "/api/agenda?days=60&from=2026-12-20");
    const mine = items.filter((i: { source: string }) => i.source === "event");
    expect(mine).toMatchObject([{ iso: "2026-12-24", title: "Giỗ ông", anniversary: 16 }]);
    expect(items.some((i: { source: string }) => i.source === "holiday")).toBe(true);
  });

  it("lời nhắc theo giờ của máy, đúng thứ tự, đổi giờ thì theo", () => {
    const p = phone();
    const { event } = p.call("POST", "/api/events", gio);
    const first = p.call("GET", "/api/me/reminders?limit=60").items;
    expect(new Date(first[0].at)).toEqual(new Date(2026, 11, 21, 7, 0));
    expect(first[0].url).toBe(`/events/${event.id}`);
    p.call("PATCH", `/api/events/${event.id}`, {
      reminders: [{ daysBefore: 0, timeOfDay: "05:30", channels: ["push"], enabled: true }],
    });
    const next = p.call("GET", "/api/me/reminders").items;
    expect(new Date(next[0].at)).toEqual(new Date(2026, 11, 24, 5, 30));
  });

  it("nhắc mùng 1, Rằm chỉ qua thông báo của điện thoại", () => {
    const p = phone();
    const { lunar } = p.call("GET", "/api/me/notify");
    const saved = p.call("PUT", "/api/me/notify", {
      lunar: { ...lunar, enabled: true, channels: ["push", "email"] },
    });
    expect(saved.lunar.channels).toEqual(["push"]);
    expect(p.call("GET", "/api/me/reminders").items.length).toBeGreaterThan(20);
  });

  it("dữ liệu sai báo lỗi theo ngôn ngữ, không đụng vào sổ", () => {
    const p = phone();
    const bad = p.call("POST", "/api/events", { ...gio, day: 31 }, env(undefined, "en"));
    expect(bad.status).toBe(400);
    expect(bad.details[0].message).toMatch(/at most 30 days/);
    expect(p.book.events).toHaveLength(0);
  });

  it("chuyển lên tài khoản: mọi sự kiện trong sổ đều hợp lệ với máy chủ", () => {
    const p = phone();
    p.call("POST", "/api/events", { ...gio, note: "Làm ở nhà bác", sound: "chuong_chua" });
    for (const e of p.book.events) {
      const r = eventInputSchema.parse(toEventInput(e));
      expect(r).toMatchObject({ title: "Giỗ ông", note: "Làm ở nhà bác", sound: "chuong_chua" });
      expect(r.reminders).toHaveLength(3);
    }
  });

  it("file hỏng hoặc không phải sổ thì trả null", () => {
    for (const s of ["", "{", "[]", '{"version":2}']) expect(parseBook(s)).toBeNull();
  });
});
