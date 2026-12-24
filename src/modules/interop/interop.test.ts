import { describe, expect, it } from "vitest";
import { buildIcs, foldLine, icsEscape } from "./ics";
import { parseCsv, sampleCsv, toCsv } from "./csv";
import { eventsToCsv, markDuplicates, parseEventsCsv, parseEventsJson } from "./transfer";
import { buildAgenda } from "@/modules/events/agenda";
import { eventInputSchema } from "@/modules/events/schema";

describe("ICS", () => {
  it("escape và gập dòng không cắt giữa ký tự tiếng Việt", () => {
    expect(icsEscape("Giỗ ông; bà, cô\\chú\nxong")).toBe("Giỗ ông\; bà\\, cô\\\\chú\\nxong");
    const long = `SUMMARY:${"Giỗ ông nội ".repeat(12)}`;
    const folded = foldLine(long);
    for (const l of folded.split("\r\n"))
      expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(folded.split("\r\n ").join("")).toBe(long);
  });
  it("mỗi lần xảy ra là một sự kiện cả ngày", () => {
    const items = buildAgenda(
      [
        {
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
        },
      ],
      { year: 2026, month: 1, day: 1 },
      { year: 2027, month: 12, day: 31 },
      { holidays: false },
    );
    const ics = buildIcs(items, {
      name: "KOTES",
      now: new Date("2026-12-11T00:00:00Z"),
      host: "kotes.vn",
    });
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain("DTSTART;VALUE=DATE:20260426\r\nDTEND;VALUE=DATE:20260427");
    expect(ics).toContain("SUMMARY:Giỗ ông nội (Giỗ lần thứ 21)");
    expect(ics).toContain("UID:event-e1-2026-04-26@kotes.vn");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
});

describe("CSV", () => {
  it("ngoặc kép, dấu phẩy, xuống dòng trong ô, BOM", () => {
    expect(parseCsv('\uFEFFa,b\r\n"x, y","dòng 1\ndòng 2"\n"có ""ngoặc"""\n')).toEqual([
      ["a", "b"],
      ["x, y", "dòng 1\ndòng 2"],
      ['có "ngoặc"'],
    ]);
  });
  it("chặn công thức Excel", () => {
    expect(toCsv([["=HYPERLINK(1)", "ok"]])).toBe("\uFEFF'=HYPERLINK(1),ok\r\n");
  });
  it("xuất rồi nhập lại giữ nguyên", () => {
    const ev = eventInputSchema.parse({
      title: "Giỗ bà, ngoại",
      kind: "memorial",
      calendar: "lunar",
      day: 10,
      month: 6,
      year: 2025,
      isLeapMonth: true,
      note: 'nhà "ngoại"',
    });
    const rows = parseEventsCsv(eventsToCsv([ev]));
    expect(rows[0].errors).toEqual([]);
    expect(rows[0].input).toMatchObject({
      title: "Giỗ bà, ngoại",
      isLeapMonth: true,
      year: 2025,
      note: 'nhà "ngoại"',
    });
  });
  it("chấp nhận chữ Việt và báo lỗi theo dòng", () => {
    const rows = parseEventsCsv(
      "title,kind,calendar,day,month\nGiỗ ông,giỗ,âm,12,3\nSai,giỗ,âm,31,3\n",
    );
    expect(rows[0].input).toMatchObject({ kind: "memorial", calendar: "lunar" });
    expect(rows[1]).toMatchObject({ line: 3, input: null });
    expect(rows[1].errors[0]).toMatch(/30/);
  });
});

describe("CSV người dùng tự làm", () => {
  it("file mẫu nhập được cả hai kiểu tiêu đề", () => {
    for (const vi of [true, false]) {
      const rows = parseEventsCsv(sampleCsv(vi));
      expect(rows.map((r) => r.errors)).toEqual([[], [], []]);
      expect(rows[0].input).toMatchObject({ kind: "memorial", calendar: "lunar", year: 2010 });
    }
  });
  it("Excel tiếng Việt xuất dấu chấm phẩy, cột ngày ghi gọn", () => {
    const rows = parseEventsCsv(
      "Tên;Loại;Lịch;Ngày\nGiỗ bà;giỗ;âm;16/11/2010\nHọp họ;khác;dương;2-3\n",
    );
    expect(rows[0].input).toMatchObject({ day: 16, month: 11, year: 2010, calendar: "lunar" });
    expect(rows[1].input).toMatchObject({ day: 2, month: 3, year: null, calendar: "solar" });
  });
  it("nhập lại file cũ thì đánh dấu trùng", () => {
    const rows = parseEventsCsv(
      "title,calendar,day,month\nGiỗ bà,âm,1,2\ngiỗ  bà,âm,1,2\nKhác,âm,1,2\n",
    );
    const marked = markDuplicates(rows, [{ title: "Khác", calendar: "lunar", day: 1, month: 2 }]);
    expect(marked.map((r) => Boolean(r.duplicate))).toEqual([false, true, true]);
  });
});

describe("JSON", () => {
  it("từ chối file lạ, bỏ liên kết nhóm khi nhập", () => {
    expect(parseEventsJson("{}")[0].errors[0]).toMatch(/KOTES/);
    const rows = parseEventsJson(
      JSON.stringify({
        format: "kotes",
        version: 1,
        events: [
          { title: "A", kind: "other", calendar: "solar", day: 1, month: 1, familyId: "fam" },
        ],
      }),
    );
    expect(rows[0].input).toMatchObject({ title: "A", familyId: null });
  });
});
