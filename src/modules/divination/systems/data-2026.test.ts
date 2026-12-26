// Dữ liệu nhập ngày 26/12/2026: đối chiếu với nguồn độc lập, không chỉ kiểm "có dữ liệu".

import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { solarToLunar } from "@/core/lunar";
import { hexagramOf } from "../data/iching";
import { TAROT } from "../data/tarot";
import { lineName, zhouYi } from "./iching";
import { DREAM_SYMBOLS, giaiMong, symbolsIn } from "./dream";
import { buildChart, doSang } from "./tu-vi";
import charts from "../../../../knowledge/raw/iztro/charts.json";

describe("Chu Dịch, bản Ngô Tất Tố", () => {
  it("đủ 64 quẻ, 384 hào, đúng thứ tự với quẻ trong app", () => {
    for (let n = 1; n <= 64; n++) {
      const q = zhouYi(n);
      expect(hexagramOf(q.lines).number).toBe(n);
      expect(q.hao).toHaveLength(6);
      for (const h of q.hao) {
        expect(h.han.length).toBeGreaterThan(1);
        expect(h.nghia).toMatch(/^[\p{Lu}[].+[.!?”)]$/u);
        expect(h.nghia).not.toMatch(/NGHĨA|LỜI KINH|\?\?\?/);
      }
    }
  });
  it("câu quen thuộc đúng chỗ", () => {
    expect(zhouYi(1).hao[0].nghia).toBe("Rồng lặn chớ dùng.");
    expect(zhouYi(2).hao[0].han).toBe("履霜堅冰至");
    expect(lineName({ lines: [1, 1, 1, 1, 1, 1] }, 1)).toBe("Sơ cửu");
    expect(lineName({ lines: [0, 0, 0, 0, 0, 0] }, 2)).toBe("Lục nhị");
    expect(lineName({ lines: [0, 0, 0, 0, 0, 0] }, 6)).toBe("Thượng lục");
  });
});

describe("Tử Vi đối chiếu iztro", () => {
  it("vị trí Mệnh, 14 chính tinh và độ sáng khớp ở mọi lá số có cùng ngày âm", () => {
    const LEVEL: Record<string, string> = {
      庙: "Miếu",
      旺: "Vượng",
      得: "Đắc",
      利: "Lợi",
      平: "Bình",
      不: "Bất",
      陷: "Hãm",
    };
    const DAY =
      "初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六 廿七 廿八 廿九 三十".split(
        " ",
      );
    let same = 0;
    for (const c of charts.charts) {
      const [year, month, day] = c.solar;
      // Lịch Việt (UTC+7) và lịch Trung Hoa (UTC+8) thỉnh thoảng lệch nhau một ngày.
      if (DAY[solarToLunar({ year, month, day }).day - 1] !== c.lunar.slice(-2)) continue;
      same++;
      const k = buildChart({ year, month, day }, c.hourChi * 2, c.male ? "male" : "female");
      expect(k.menh, c.solar.join("-")).toBe(c.menh);
      for (const [star, [chi, light]] of Object.entries(c.stars) as [string, [number, string]][]) {
        expect(k.palaces[chi].main, `${c.solar.join("-")} ${star}`).toContain(star);
        expect(doSang(star, chi)).toBe(LEVEL[light]);
      }
    }
    expect(same).toBeGreaterThanOrEqual(57);
  });
});

describe("Tarot và giấc mơ", () => {
  it("lá nào cũng có tranh", () => {
    for (const c of TAROT) expect(existsSync(`public/tarot/${c.id}.webp`), c.id).toBe(true);
  });
  it("tìm biểu tượng: từ dài trước, theo thứ tự kể, không bắt nhầm giữa chữ", () => {
    const ids = (t: string) => symbolsIn(t).map((s) => s.id);
    expect(ids("Tôi mơ bị chó cắn rồi rụng răng, sau đó bay lên")).toEqual([
      "cho-can",
      "rang",
      "bay",
    ]);
    expect(ids("mơ thấy RẮN bò trong nhà")).toContain("ran");
    expect(ids("không có gì cả")).toEqual([]);
    expect(ids("mơ thấy ma trận số")).not.toContain("tien");
  });
  it("từ điển không trùng từ khóa, không có con số", () => {
    const keys = DREAM_SYMBOLS.flatMap((s) => s.tu);
    expect(new Set(keys).size).toBe(keys.length);
    for (const s of DREAM_SYMBOLS) expect(s.danGian + s.tamLy).not.toMatch(/\d|lô|số đề|xổ số/);
  });
  it("không nhận ra gì thì vẫn trả lời", () => {
    const r = giaiMong.compute({ dream: "xyz" }, {} as never);
    expect(r.sections[0].heading).toMatch(/Chưa nhận ra/);
  });
});
