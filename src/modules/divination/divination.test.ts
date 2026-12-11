import { describe, expect, it } from "vitest";
import { canChiYear, CHI, solarToJd } from "@/core/lunar";
import { zonedToUtc } from "@/core/time/zone";
import { seeded, seedFrom } from "./rng";
import { inputSchema } from "./fields";
import { BUILT_IN } from "./registry";
import { asksForGambling } from "./safety";
import {
  chiRelation,
  godOf,
  goodHours,
  hoangOc,
  kimLau,
  lucDieu,
  napAm,
  saoHan,
  sexagenary,
  tamTaiYears,
} from "./systems/vn-calendar";
import { lifePath, nameNumbers, reduce, chaldeanNumber, latinLetters } from "./systems/numerology";
import { castCoins, fromCast, meiHua } from "./systems/iching";
import { HEXAGRAMS } from "./data/iching";
import { TAROT } from "./data/tarot";
import {
  fourPillars,
  signOf,
  eclipticLongitude,
  tzolkin,
  yearStar,
  ascendant,
} from "./systems/astrology";
import * as Astro from "astronomy-engine";
import { packSchema, packToSystem } from "./packs";
import celtic from "../../../divination-packs/cay-celtic.json";
import loiNhan from "../../../divination-packs/loi-nhan.json";

const chi = (name: string) => CHI.indexOf(name as (typeof CHI)[number]);
const ctx = (seed = 1) => ({
  rng: seeded(seed),
  today: { year: 2026, month: 12, day: 11 },
  now: new Date("2026-12-11T05:00:00Z"),
  timeZone: "Asia/Ho_Chi_Minh",
});

describe("ngày giờ tốt xấu", () => {
  it.each([
    ["Tý", ["Tý", "Sửu", "Mão", "Ngọ", "Thân", "Dậu"]],
    ["Dần", ["Tý", "Sửu", "Thìn", "Tỵ", "Mùi", "Tuất"]],
    ["Mão", ["Tý", "Dần", "Mão", "Ngọ", "Mùi", "Dậu"]],
  ])("giờ hoàng đạo ngày %s", (day, expected) => {
    expect(
      goodHours(chi(day))
        .filter((h) => h.god.good)
        .map((h) => h.chi),
    ).toEqual(expected);
  });
  it("tháng Dần thì ngày Tý là Thanh Long", () => {
    expect(godOf(chi("Dần"), chi("Tý")).name).toBe("Thanh Long");
  });
  it("Lục Diệu: mùng 1 tháng Giêng giờ Tý là Đại An", () => {
    expect(lucDieu(1, 1, 0).name).toBe("Đại An");
    expect(lucDieu(1, 1, 1).name).toBe("Lưu Niên");
  });
});

describe("tuổi, mệnh, hạn", () => {
  it("nạp âm theo 60 hoa giáp", () => {
    expect(sexagenary({ can: "Giáp", chi: "Tý", name: "" })).toBe(0);
    expect(napAm(canChiYear(2026)).name).toBe("Thiên Hà Thủy"); // Bính Ngọ
    expect(napAm(canChiYear(1984)).name).toBe("Hải Trung Kim"); // Giáp Tý
    expect(napAm(canChiYear(2025)).name).toBe("Phú Đăng Hỏa"); // Ất Tỵ
  });
  it("sao chiếu mệnh", () => {
    expect(saoHan(19, "male").name).toBe("La Hầu");
    expect(saoHan(13, "male").name).toBe("Thái Bạch");
    expect(saoHan(19, "female").name).toBe("Kế Đô");
    expect(saoHan(24, "female").name).toBe("La Hầu");
  });
  it("Tam Tai, Kim Lâu, Hoang Ốc", () => {
    expect(tamTaiYears(chi("Tý")).map((i) => CHI[i])).toEqual(["Dần", "Mão", "Thìn"]);
    expect(tamTaiYears(chi("Ngọ")).map((i) => CHI[i])).toEqual(["Thân", "Dậu", "Tuất"]);
    expect(kimLau(28)).toBe("Kim Lâu Thân");
    expect(kimLau(27)).toBeNull();
    expect(hoangOc(35).name).toBe("Nhì Nghi");
    expect(hoangOc(30).name).toBe("Tam Địa Sát");
  });
  it("quan hệ địa chi", () => {
    expect(chiRelation(chi("Thân"), chi("Thìn")).text).toBe("tam hợp");
    expect(chiRelation(chi("Dần"), chi("Hợi")).text).toBe("lục hợp");
    expect(chiRelation(chi("Tý"), chi("Ngọ")).text).toBe("lục xung");
    expect(chiRelation(chi("Tý"), chi("Mùi")).text).toBe("lục hại");
  });
});

describe("thần số học", () => {
  it("rút gọn giữ số chủ đạo", () => {
    expect(reduce(29)).toBe(11);
    expect(reduce(38)).toBe(11);
    expect(reduce(29, false)).toBe(2);
  });
  it("số chủ đạo và tên tiếng Việt", () => {
    // Ngày 29 → 11 (giữ số chủ đạo), tháng 2, năm 1996 → 25 → 7: 11 + 2 + 7 = 20 → 2
    expect(lifePath({ year: 1996, month: 2, day: 29 })).toBe(2);
    expect(lifePath({ year: 1990, month: 1, day: 9 })).toBe(11); // 9 + 1 + (19→10→1) = 11
    expect(latinLetters("Lê Văn Đức")).toBe("LEVANDUC");
    expect(nameNumbers("Lê Văn Đức").expression).toBe(reduce(3 + 5 + 4 + 1 + 5 + 4 + 3 + 3));
    expect(chaldeanNumber("Kim").compound).toBe(2 + 1 + 4);
  });
});

describe("Kinh Dịch", () => {
  it("64 quẻ đủ và không trùng hào", () => {
    expect(HEXAGRAMS).toHaveLength(64);
    expect(new Set(HEXAGRAMS.map((h) => h.lines.join(""))).size).toBe(64);
    expect(HEXAGRAMS[0].lines).toEqual([1, 1, 1, 1, 1, 1]);
    expect(HEXAGRAMS[10].name).toBe("Địa Thiên Thái");
    expect(HEXAGRAMS[10].lines).toEqual([1, 1, 1, 0, 0, 0]); // Càn dưới, Khôn trên
  });
  it("hào động đổi đúng quẻ biến", () => {
    const r = fromCast([9, 7, 7, 7, 7, 7]);
    expect(r.primary.name).toBe("Thuần Càn");
    expect(r.moving).toEqual([1]);
    expect(r.changed?.name).toBe("Thiên Phong Cấu");
    expect(fromCast([7, 8, 7, 8, 7, 8]).changed).toBeNull();
  });
  it("gieo xu chỉ ra 6–9, tỉ lệ đúng xấp xỉ", () => {
    const rng = seeded(42);
    const counts: Record<number, number> = { 6: 0, 7: 0, 8: 0, 9: 0 };
    for (let i = 0; i < 4000; i++) for (const v of castCoins(rng)) counts[v]++;
    const total = 24000;
    expect(counts[6] / total).toBeCloseTo(1 / 8, 1);
    expect(counts[7] / total).toBeCloseTo(3 / 8, 1);
  });
  it("Mai Hoa: năm Tý tháng 1 ngày 1 giờ Tý", () => {
    // 1 + 1 + 1 = 3 → Ly trên; 3 + 1 = 4 → Chấn dưới; 4 mod 6 = 4 → hào 4 động
    const r = meiHua({ year: 2020, month: 1, day: 1 }, 0);
    expect(r.primary.name).toBe("Hỏa Lôi Phệ Hạp");
    expect(r.moving).toEqual([4]);
  });
});

describe("Tarot và rút bài", () => {
  it("đủ 78 lá, id duy nhất", () => {
    expect(TAROT).toHaveLength(78);
    expect(new Set(TAROT.map((c) => c.id)).size).toBe(78);
  });
  it("cùng seed thì cùng kết quả, không lá trùng", () => {
    const tarot = BUILT_IN.find((s) => s.id === "tarot")!;
    const a = tarot.compute({ spread: "celtic" }, ctx(7));
    const b = tarot.compute({ spread: "celtic" }, ctx(7));
    expect(a).toEqual(b);
    expect(new Set(a.cards!.map((c) => c.id)).size).toBe(10);
    expect(tarot.compute({ spread: "celtic" }, ctx(8))).not.toEqual(a);
  });
  it("seed theo ngày ổn định", () => {
    expect(seedFrom("u1|2026-12-11")).toBe(seedFrom("u1|2026-12-11"));
    expect(seedFrom("u1|2026-12-11")).not.toBe(seedFrom("u1|2026-12-12"));
  });
});

describe("chiêm tinh và lá số", () => {
  it("Mặt Trời 1/1/2000 ở Ma Kết, 21/7 ở Cự Giải", () => {
    expect(signOf(eclipticLongitude(Astro.Body.Sun, new Date("2000-01-01T12:00:00Z")))[0]).toBe(
      "Ma Kết",
    );
    expect(signOf(eclipticLongitude(Astro.Body.Sun, new Date("2026-07-21T12:00:00Z")))[0]).toBe(
      "Cự Giải",
    );
  });
  it("cung Mọc: lúc Mặt Trời mọc thì cung Mọc ≈ cung Mặt Trời", () => {
    // Xuân phân 2026 tại xích đạo, 06:00 giờ địa phương kinh độ 0 ≈ Mặt Trời mọc → cung Mọc gần 0° (Bạch Dương).
    const asc = ascendant(new Date("2026-03-20T06:07:00Z"), 0, 0);
    expect(Math.min(asc, 360 - asc)).toBeLessThan(5);
  });
  it("Bát tự 01/01/2000 12:00 (Hà Nội): Kỷ Mão, Bính Tý, Mậu Ngọ, Mậu Ngọ", () => {
    const d = { year: 2000, month: 1, day: 1 };
    const p = fourPillars(d, 12, zonedToUtc(d, "12:00", "Asia/Ho_Chi_Minh"));
    expect([p.year.name, p.month.name, p.day.name, p.hour?.name]).toEqual([
      "Kỷ Mão",
      "Bính Tý",
      "Mậu Ngọ",
      "Mậu Ngọ",
    ]);
  });
  it("Bát tự sau Lập Xuân đổi năm và tháng Dần", () => {
    const d = { year: 2026, month: 2, day: 10 };
    const p = fourPillars(d, 8, zonedToUtc(d, "08:00", "Asia/Ho_Chi_Minh"));
    expect(p.year.name).toBe("Bính Ngọ");
    expect(p.month.name).toBe("Canh Dần"); // Bính → Canh Dần
  });
  it("Cửu Tinh và Tzolk'in", () => {
    expect([2024, 2025, 2026].map(yearStar)).toEqual([3, 2, 1]);
    const t = tzolkin(584283);
    expect(t).toEqual({ number: 4, sign: 19 }); // 4 Ajaw
    // 21/12/2012 = 4 Ajaw (kết thúc b'ak'tun 13)
    expect(tzolkin(solarToJd({ year: 2012, month: 12, day: 21 }))).toEqual({ number: 4, sign: 19 });
  });
});

describe("đăng ký hệ và gói JSON", () => {
  it("mọi hệ dựng sẵn có field hợp lệ và chạy được với dữ liệu mẫu", () => {
    const sample: Record<string, string> = {
      date: "2026-04-26",
      birthDate: "1996-02-29",
      a: "1990-05-01",
      b: "1992-08-15",
      gender: "male",
      fullName: "Lê Văn Đức",
      dream: "Tôi mơ thấy nước",
      birthTime: "08:30",
      place: "danang",
      image: "x",
    };
    for (const s of BUILT_IN) {
      const input = inputSchema(s.fields).parse(
        Object.fromEntries(
          s.fields.map((f) => [f.name, sample[f.name] ?? (f.type === "select" ? f.default : "")]),
        ),
      );
      const r = s.compute(input, ctx());
      expect(r.title, s.id).toBeTruthy();
    }
  });
  it("gói mẫu hợp lệ; bảng ngày vắt qua năm mới", () => {
    const tree = packToSystem(packSchema.parse(celtic));
    expect(tree.compute({ birthDate: "2000-01-05" }, ctx()).title).toBe("Bạch dương (Birch)");
    expect(tree.compute({ birthDate: "2000-12-24" }, ctx()).title).toBe("Bạch dương (Birch)");
    expect(tree.compute({ birthDate: "2000-12-23" }, ctx()).title).toBe("Cơm cháy (Elder)");
    const cards = packToSystem(packSchema.parse(loiNhan));
    expect(cards.compute({ spread: "1" }, ctx()).cards).toHaveLength(3);
  });
  it("gói sai bị từ chối", () => {
    expect(packSchema.safeParse({ ...loiNhan, id: "Có Dấu" }).success).toBe(false);
  });
});

describe("an toàn", () => {
  it("chặn câu hỏi số lô đề", () => {
    expect(asksForGambling("mơ thấy rắn đánh con gì, lô đề số mấy")).toBe(true);
    expect(asksForGambling("Mơ thấy rắn đánh con gì")).toBe(true);
    expect(asksForGambling("mơ thấy rắn có ý nghĩa gì")).toBe(false);
    expect(asksForGambling("vấn đề công việc và lô đất mới")).toBe(false);
  });
});
