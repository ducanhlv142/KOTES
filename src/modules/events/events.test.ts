import { describe, expect, it } from "vitest";
import { canDelete, canEdit, canView, canWriteToFamily, type FamilyRole } from "./access";
import { anniversaryLabel, buildAgenda, type AgendaEvent } from "./agenda";
import { eventInputSchema } from "./schema";
import { todayIn } from "@/lib/dates";

const ok = (data: object) => eventInputSchema.safeParse(data);
const base = { title: "Giỗ ông nội", kind: "memorial", calendar: "lunar", day: 12, month: 3 };

describe("eventInputSchema", () => {
  it("áp giá trị mặc định", () => {
    const r = eventInputSchema.parse(base);
    expect(r).toMatchObject({
      recurrence: "yearly",
      isLeapMonth: false,
      leapMonthPolicy: "regular_month",
      day30Policy: "use_29",
      feb29Policy: "feb28",
      priority: 0,
    });
  });

  it.each([
    ["ngày âm 31", { ...base, day: 31 }],
    ["tháng nhuận cho lịch dương", { ...base, calendar: "solar", isLeapMonth: true }],
    ["31/04 dương", { ...base, calendar: "solar", day: 31, month: 4 }],
    ["29/02/2025 dương", { ...base, calendar: "solar", day: 29, month: 2, year: 2025 }],
    ["một lần không có năm", { ...base, recurrence: "once" }],
    ["năm 2026 không nhuận", { ...base, year: 2026, isLeapMonth: true, month: 6 }],
    ["2025 nhuận tháng 6 chứ không phải 5", { ...base, year: 2025, isLeapMonth: true, month: 5 }],
    ["30/12 âm 2025 (tháng thiếu)", { ...base, year: 2025, month: 12, day: 30 }],
    ["hằng tháng gắn tháng nhuận", { ...base, recurrence: "monthly", isLeapMonth: true }],
    ["màu sai định dạng", { ...base, color: "red" }],
  ])("từ chối: %s", (_n, data) => {
    expect(ok(data).success).toBe(false);
  });

  it.each([
    ["29/02 dương không có năm", { ...base, calendar: "solar", day: 29, month: 2 }],
    ["29/02/2024", { ...base, calendar: "solar", day: 29, month: 2, year: 2024 }],
    ["tháng 6 nhuận 2025", { ...base, year: 2025, isLeapMonth: true, month: 6 }],
    ["30 âm không có năm", { ...base, day: 30, month: 12 }],
  ])("chấp nhận: %s", (_n, data) => {
    expect(ok(data).success).toBe(true);
  });

  it("thông báo lỗi tháng nhuận dễ hiểu", () => {
    const r = ok({ ...base, year: 2025, isLeapMonth: true, month: 5 });
    expect(r.error?.issues[0].message).toBe("Năm 2025 nhuận tháng 6, không phải tháng 5");
  });
});

describe("phân quyền", () => {
  const roles = new Map<string, FamilyRole>([
    ["fam-a", "owner"],
    ["fam-b", "editor"],
    ["fam-c", "viewer"],
  ]);
  const personal = { ownerId: "u1", familyId: null };
  it("sự kiện cá nhân: chỉ chủ", () => {
    expect(canView(personal, "u1", roles)).toBe(true);
    expect(canView(personal, "u2", roles)).toBe(false);
    expect(canEdit(personal, "u2", roles)).toBe(false);
  });
  it("sự kiện nhóm theo vai trò", () => {
    const ev = (familyId: string, ownerId = "x") => ({ ownerId, familyId });
    expect(canView(ev("fam-c"), "u1", roles)).toBe(true);
    expect(canEdit(ev("fam-c"), "u1", roles)).toBe(false);
    expect(canEdit(ev("fam-b"), "u1", roles)).toBe(true);
    expect(canDelete(ev("fam-b"), "u1", roles)).toBe(false); // editor không xóa sự kiện người khác
    expect(canDelete(ev("fam-b", "u1"), "u1", roles)).toBe(true);
    expect(canDelete(ev("fam-a"), "u1", roles)).toBe(true);
    expect(canView(ev("fam-z"), "u1", roles)).toBe(false);
  });
  it("ghi vào nhóm", () => {
    expect(canWriteToFamily(null, roles)).toBe(true);
    expect(canWriteToFamily("fam-c", roles)).toBe(false);
    expect(canWriteToFamily("fam-z", roles)).toBe(false);
  });
});

describe("agenda", () => {
  const ev = (o: Partial<AgendaEvent>): AgendaEvent => ({
    id: "e1",
    title: "Giỗ ông nội",
    kind: "memorial",
    familyId: null,
    color: null,
    icon: null,
    priority: 0,
    calendar: "lunar",
    day: 10,
    month: 3,
    year: 2005,
    recurrence: "yearly",
    ...o,
  });

  it("nhãn lần thứ N", () => {
    expect(anniversaryLabel("memorial", 21)).toBe("Giỗ lần thứ 21");
    expect(anniversaryLabel("birthday", 30)).toBe("30 tuổi");
    expect(anniversaryLabel("memorial", 0)).toBeNull();
    expect(anniversaryLabel("other", 3)).toBeNull();
  });

  it("gộp sự kiện + ngày lễ, sự kiện riêng đứng trước khi trùng ngày", () => {
    const items = buildAgenda(
      [ev({})],
      { year: 2026, month: 4, day: 20 },
      { year: 2026, month: 5, day: 1 },
    );
    const day = items.filter((i) => i.iso === "2026-04-26");
    expect(day.map((i) => i.source)).toEqual(["event", "holiday"]);
    expect(day[0]).toMatchObject({ label: "Giỗ lần thứ 21", daysUntil: 6 });
    expect(day[1].ref).toBe("gio-to-hung-vuong");
    expect(items.map((i) => i.daysUntil)).toEqual(
      [...items.map((i) => i.daysUntil)].sort((a, b) => a - b),
    );
  });

  it("tắt ngày lễ", () => {
    const items = buildAgenda(
      [],
      { year: 2026, month: 1, day: 1 },
      { year: 2026, month: 12, day: 31 },
      {
        holidays: false,
      },
    );
    expect(items).toEqual([]);
  });
});

describe("todayIn", () => {
  it("theo múi giờ", () => {
    const t = new Date("2026-12-10T18:30:00Z"); // 01:30 ngày 11 giờ VN
    expect(todayIn("Asia/Ho_Chi_Minh", t)).toEqual({ year: 2026, month: 12, day: 11 });
    expect(todayIn("UTC", t)).toEqual({ year: 2026, month: 12, day: 10 });
  });
});

describe("seed demo", () => {
  it("mọi sự kiện mẫu đều hợp lệ", async () => {
    const { events } = await import("../../../prisma/seed-data");
    for (const e of events) expect(eventInputSchema.safeParse(e).success, e.title).toBe(true);
  });
});
