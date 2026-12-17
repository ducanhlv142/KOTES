import { describe, expect, it } from "vitest";
import {
  buildChart,
  currentDecade,
  decadeStart,
  palaceCan,
  tieuVan,
  tuVi,
  tuViPosition,
} from "./tu-vi";
import { seeded } from "../rng";

describe("Tử Vi Đẩu Số", () => {
  it("an Tử Vi theo cục và ngày (lẻ lùi, chẵn tiến)", () => {
    // Thủy nhị cục: mùng 1 Sửu, mùng 2 Dần, mùng 3 Dần, mùng 4 Mão
    expect([1, 2, 3, 4].map((d) => tuViPosition(2, d))).toEqual([1, 2, 2, 3]);
    // Mộc tam cục: 1 Thìn, 2 Sửu, 3 Dần, 4 Tỵ, 5 Dần, 6 Mão
    expect([1, 2, 3, 4, 5, 6].map((d) => tuViPosition(3, d))).toEqual([4, 1, 2, 5, 2, 3]);
    // Hỏa lục cục mùng 1 ở Dậu; Kim tứ cục mùng 1 ở Hợi
    expect(tuViPosition(6, 1)).toBe(9);
    expect(tuViPosition(4, 1)).toBe(11);
  });

  it("can cung theo Ngũ Hổ Độn", () => {
    expect(palaceCan(0, 2)).toBe(2); // năm Giáp: Bính Dần
    expect(palaceCan(5, 2)).toBe(2); // năm Kỷ: Bính Dần
    expect(palaceCan(1, 2)).toBe(4); // năm Ất: Mậu Dần
    expect(palaceCan(0, 0)).toBe(2); // năm Giáp: Bính Tý (Tý đứng sau Hợi)
  });

  it("lá số đủ 14 chính tinh, Thiên Phủ đối xứng Tử Vi qua trục Dần–Thân", () => {
    const c = buildChart({ year: 1990, month: 6, day: 15 }, 8, "male");
    const all = c.palaces.flatMap((p) => p.main);
    expect(all).toHaveLength(14);
    expect(new Set(all).size).toBe(14);
    const z = c.palaces.findIndex((p) => p.main.includes("Tử Vi"));
    const f = c.palaces.findIndex((p) => p.main.includes("Thiên Phủ"));
    expect((z + f) % 12).toBe(4);
    // Cung Mệnh đúng tên, mười hai cung không trùng
    expect(c.palaces[c.menh].name).toBe("Mệnh");
    expect(new Set(c.palaces.map((p) => p.name)).size).toBe(12);
    expect(c.palaces.flatMap((p) => p.minor).filter((s) => s.startsWith("Hóa"))).toHaveLength(4);
  });

  it("tháng Giêng giờ Tý: Mệnh và Thân cùng ở Dần", () => {
    // 10/02/2024 là mùng 1 Tết Giáp Thìn
    const c = buildChart({ year: 2024, month: 2, day: 10 }, 0, "female");
    expect(c.lunar).toMatchObject({ day: 1, month: 1, year: 2024 });
    expect(c.menh).toBe(2);
    expect(c.than).toBe(2);
    expect(c.year.name).toBe("Giáp Thìn");
    // Giáp Thìn: Tuần ở Dần Mão, Triệt ở Thân Dậu; dương nữ đi nghịch
    expect(c.tuan).toEqual([2, 3]);
    expect(c.triet).toEqual([8, 9]);
    expect(c.direction).toBe(-1);
    expect(decadeStart(c, c.menh)).toBe(c.cuc.n);
  });

  it("23h tính sang ngày hôm sau", () => {
    const a = buildChart({ year: 2024, month: 2, day: 9 }, 23, "male");
    expect(a.lunar.day).toBe(1);
    expect(a.hourChi).toBe(0);
  });

  it("compute trả 12 cung", () => {
    const r = tuVi.compute(
      { birthDate: "1995-08-20", birthTime: "14:30", gender: "male" },
      {
        rng: seeded(1),
        today: { year: 2026, month: 1, day: 1 },
        now: new Date(),
        timeZone: "Asia/Ho_Chi_Minh",
      },
    );
    expect(r.sections[0].items).toHaveLength(12);
    expect(r.title).toMatch(/^Mệnh .+ cục$/);
  });
});

describe("Tử Vi: các vòng sao và vận hạn", () => {
  // 20/8/1995 14:30, nam: Ất Hợi (âm nam), Hỏa lục cục, đại vận nghịch.
  const c = buildChart({ year: 1995, month: 8, day: 20 }, 14, "male");
  const at = (s: string) => c.palaces.find((p) => p.main.includes(s) || p.minor.includes(s))!.chi;
  it("Tràng Sinh khởi Dần (Hỏa cục), đi nghịch với âm nam", () => {
    expect(c.cuc.n).toBe(6);
    expect(c.palaces[2].truongSinh).toBe("Tràng Sinh");
    expect(c.palaces[1].truongSinh).toBe("Mộc Dục");
  });
  it("Thái Tuế ở chi năm Hợi, đi thuận", () => {
    expect(c.palaces[11].thaiTue).toBe("Thái Tuế");
    expect(c.palaces[0].thaiTue).toBe("Thiếu Dương");
  });
  it("Bác Sĩ đứng cùng Lộc Tồn, đi nghịch", () => {
    const lt = at("Lộc Tồn");
    expect(c.palaces[lt].bacSi).toBe("Bác Sĩ");
    expect(c.palaces[(lt + 11) % 12].bacSi).toBe("Lực Sĩ");
  });
  it("sao theo nhóm Hợi Mão Mùi: Thiên Mã Tỵ, Đào Hoa Tý; Hồng Loan và Thiên Hỷ xung chiếu", () => {
    expect(at("Thiên Mã")).toBe(5);
    expect(at("Đào Hoa")).toBe(0);
    expect(at("Hồng Loan")).toBe(4); // Hợi: khởi Tý ở Mão, nghịch 11 cung → Thìn
    expect((at("Thiên Hỷ") - at("Hồng Loan") + 12) % 12).toBe(6);
  });
  it("Hỏa Tinh, Linh Tinh: âm nam giờ Mùi, Hỏa nghịch từ Dậu, Linh thuận từ Tuất", () => {
    expect(at("Hỏa Tinh")).toBe(2); // Dậu − 7
    expect(at("Linh Tinh")).toBe(5); // Tuất + 7
  });
  it("tiểu vận và đại vận theo tuổi", () => {
    expect(tieuVan(c, 1)).toBe(1); // Hợi Mão Mùi khởi Sửu
    expect(tieuVan(c, 2)).toBe(2); // nam thuận
    expect(currentDecade(c, 6)).toBe(c.menh);
    expect(currentDecade(c, 5)).toBeNull();
    expect(currentDecade(c, 16)).toBe((c.menh + 11) % 12);
  });
});
