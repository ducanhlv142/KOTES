import { describe, expect, it } from "vitest";
import {
  chiOfHour,
  datePattern,
  formatDateInput,
  parseDateInput,
  parseTimeInput,
} from "./date-input";

describe("ngày gõ tay", () => {
  it("hiển thị theo thói quen từng nước", () => {
    expect(formatDateInput("2002-02-14", "vi")).toBe("14/02/2002");
    expect(formatDateInput("2002-02-14", "en")).toBe("02/14/2002");
    expect(formatDateInput("2002-02-14", "ja")).toBe("2002/02/14");
    expect(formatDateInput("2002-02-14", "ko")).toBe("2002.02.14");
    expect(datePattern("vi")).toBe("dd/mm/yyyy");
    expect(datePattern("zh")).toBe("yyyy/mm/dd");
  });
  it("hiểu nhiều cách gõ", () => {
    for (const s of [
      "14/02/2002",
      "14-2-2002",
      "14.02.2002",
      "14022002",
      "2002-02-14",
      "2002/2/14",
    ])
      expect(parseDateInput(s, "vi")).toBe("2002-02-14");
    expect(parseDateInput("02/14/2002", "en")).toBe("2002-02-14");
    expect(parseDateInput("2002年2月14日", "ja")).toBe("2002-02-14");
    expect(parseDateInput("20020214", "ko")).toBe("2002-02-14");
  });
  it("từ chối ngày không có thật và chữ đang gõ dở", () => {
    expect(parseDateInput("31/02/2002", "vi")).toBeNull();
    expect(parseDateInput("29/02/2023", "vi")).toBeNull();
    expect(parseDateInput("29/02/2024", "vi")).toBe("2024-02-29");
    expect(parseDateInput("14/02", "vi")).toBeNull();
    expect(parseDateInput("14/02/02", "vi")).toBeNull();
  });
});

describe("giờ gõ tay", () => {
  it("hiểu nhiều cách gõ", () => {
    expect(parseTimeInput("22:30")).toBe("22:30");
    expect(parseTimeInput("2230")).toBe("22:30");
    expect(parseTimeInput("930")).toBe("09:30");
    expect(parseTimeInput("22h30")).toBe("22:30");
    expect(parseTimeInput("7h")).toBe("07:00");
    expect(parseTimeInput("10:30 pm")).toBe("22:30");
    expect(parseTimeInput("12am")).toBe("00:00");
    expect(parseTimeInput("24:00")).toBeNull();
    expect(parseTimeInput("ab")).toBeNull();
  });
  it("giờ nào thuộc canh nào", () => {
    expect(chiOfHour(23)).toBe(0); // Tý 23–1
    expect(chiOfHour(0)).toBe(0);
    expect(chiOfHour(1)).toBe(1); // Sửu
    expect(chiOfHour(22)).toBe(11); // Hợi 21–23
  });
});
