// Đối chiếu bảng trong gói tri thức (viết tay, độc lập) với code tính toán.
// Lệch ở đâu là một trong hai bên sai: sửa có bằng chứng, không sửa cho khớp bừa.

import { describe, expect, it } from "vitest";
import path from "node:path";
import { CAN, CHI, SOLAR_TERMS, canChiYear, type CanChi } from "@/core/lunar";
import { HOLIDAYS } from "@/core/holidays";
import { PROVERBS } from "@/core/proverbs";
import { loadKnowledgeBase } from "./loader";
import {
  napAm,
  saoHan,
  SAO_NAM,
  SAO_NU,
  tamTaiYears,
  kimLau,
  hoangOc,
  chiRelation,
} from "@/modules/divination/systems/vn-calendar";
import {
  buildChart,
  palaceCan,
  tuViPosition,
  LOC_TON,
  KHOI_VIET,
  TU_HOA,
  TRIET,
  TRUONG_SINH,
  TRUONG_SINH_START,
  THAI_TUE,
  BAC_SI,
  BY_GROUP,
  PALACES,
} from "@/modules/divination/systems/tu-vi";
import { HIDDEN_STEMS, tenGod } from "@/modules/divination/systems/astrology";
import { TRIGRAMS, PRE_HEAVEN, HEXAGRAMS, type TrigramKey } from "@/modules/divination/data/iching";
import { TAROT } from "@/modules/divination/data/tarot";
import { TAROT_SPREADS } from "@/modules/divination/systems/cards";
import {
  eightMansions,
  kuaNumber,
  KUA_TRIGRAM,
  LATER_HEAVEN,
} from "@/modules/divination/systems/bat-trach";
import { chaldeanNumber, lifePath, nameNumbers } from "@/modules/divination/systems/numerology";
import { KIEU_TEXT } from "@/modules/divination/systems/vn-draw";

const { kb } = await loadKnowledgeBase([path.join(process.cwd(), "knowledge-packs")]);
const T = <X>(pack: string, name: string) => kb.table<X>(pack, name)!;
const ci = (c: string) => CAN.indexOf(c as (typeof CAN)[number]);
const zi = (c: string) => CHI.indexOf(c as (typeof CHI)[number]);
const cc = (n: number): CanChi => ({
  can: CAN[n % 10],
  chi: CHI[n % 12],
  name: `${CAN[n % 10]} ${CHI[n % 12]}`,
});

describe("K01 lịch pháp", () => {
  it("Thiên Can, Địa Chi đúng thứ tự", () => {
    expect(T<{ name: string }[]>("k01-lich-phap", "thien-can").map((x) => x.name)).toEqual([
      ...CAN,
    ]);
    expect(T<{ name: string }[]>("k01-lich-phap", "dia-chi").map((x) => x.name)).toEqual([...CHI]);
  });
  it("bảng nạp âm 30 cặp khớp hàm napAm", () => {
    const table = T<{ pair: string[]; name: string; element: string }[]>("k01-lich-phap", "nap-am");
    expect(table).toHaveLength(30);
    table.forEach((row, i) => {
      expect(row.pair).toEqual([cc(2 * i).name, cc(2 * i + 1).name]);
      expect(napAm(cc(2 * i))).toEqual({ name: row.name, element: row.element });
      expect(napAm(cc(2 * i + 1)).name).toBe(row.name);
    });
  });
  it("24 tiết khí khớp thứ tự và kinh độ", () => {
    const t = T<{ name: string; longitude: number }[]>("k01-lich-phap", "tiet-khi");
    expect(t.map((x) => x.name)).toEqual([...SOLAR_TERMS]);
    t.forEach((x, i) => expect(x.longitude).toBe(i * 15));
  });
  it("ngày nghỉ theo luật có trong dữ liệu ngày lễ và đúng loại theo năm hiệu lực", () => {
    for (const h of T<{ key: string; fromYear: number }[]>("k01-lich-phap", "nghi-le-luat")) {
      const def = HOLIDAYS.find((x) => x.key === h.key);
      expect(def, h.key).toBeDefined();
      if (h.fromYear > 2021) expect(def!.publicFromYear, h.key).toBe(h.fromYear);
      else expect(def!.category, h.key).toBe("public");
    }
    const publicKeys = HOLIDAYS.filter((h) => h.category === "public" || h.publicFromYear).map(
      (h) => h.key,
    );
    const lawKeys = T<{ key: string }[]>("k01-lich-phap", "nghi-le-luat").map((h) => h.key);
    expect(new Set(publicKeys)).toEqual(new Set(lawKeys));
  });
});

describe("K03 Tử Vi", () => {
  const P = "k03-tu-vi";
  it("thứ tự 12 cung", () => {
    expect(T<{ list: string[] }>(P, "cung-thu-tu").list).toEqual([...PALACES]);
  });
  it("Ngũ Hổ Độn, Lộc Tồn, Khôi Việt, Tứ Hóa, Triệt theo can năm", () => {
    const nhd = T<Record<string, string>>(P, "ngu-ho-don");
    const loc = T<Record<string, string>>(P, "loc-ton");
    const kv = T<Record<string, string[]>>(P, "khoi-viet");
    const hoa = T<Record<string, string[]>>(P, "tu-hoa");
    const triet = T<Record<string, string[]>>(P, "triet");
    CAN.forEach((c, i) => {
      expect(CAN[palaceCan(i, 2)], c).toBe(nhd[c]);
      expect(CHI[LOC_TON[i]], c).toBe(loc[c]);
      expect(
        KHOI_VIET[i].map((z) => CHI[z]),
        c,
      ).toEqual(kv[c]);
      expect([...TU_HOA[i]], c).toEqual(hoa[c]);
      expect(
        TRIET[i % 5].map((z) => CHI[z]),
        c,
      ).toEqual(triet[c]);
    });
  });
  it("ví dụ an Tử Vi theo cục và ngày", () => {
    for (const ex of T<{ examples: { cuc: number; day: number; cung: string }[] }>(P, "an-tu-vi")
      .examples)
      expect(CHI[tuViPosition(ex.cuc, ex.day)]).toBe(ex.cung);
  });
  it("các vòng sao đúng thứ tự", () => {
    expect([...TRUONG_SINH]).toEqual(T<{ order: string[] }>(P, "trang-sinh").order);
    expect([...THAI_TUE]).toEqual(T<{ order: string[] }>(P, "thai-tue").order);
    expect([...BAC_SI]).toEqual(T<{ order: string[] }>(P, "bac-si").order);
    const start = T<{ start: Record<string, string> }>(P, "trang-sinh").start;
    for (const [el, z] of Object.entries(start)) expect(CHI[TRUONG_SINH_START[el]]).toBe(z);
    const cuc = T<Record<string, number>>(P, "cuc");
    for (const el of ["Thủy", "Mộc", "Kim", "Thổ", "Hỏa"]) expect(typeof cuc[el]).toBe("number");
  });
  it("sao theo nhóm tam hợp", () => {
    const tab = T<Record<string, Record<string, string>>>(P, "theo-tam-hop");
    const groups: [string, number][] = [
      ["Thân Tý Thìn", 0],
      ["Tỵ Dậu Sửu", 1],
      ["Dần Ngọ Tuất", 2],
      ["Hợi Mão Mùi", 3],
    ];
    for (const [name, g] of groups) {
      expect(CHI[BY_GROUP.thienMa[g]]).toBe(tab[name]["Thiên Mã"]);
      expect(CHI[BY_GROUP.daoHoa[g]]).toBe(tab[name]["Đào Hoa"]);
      expect(CHI[BY_GROUP.hoaStart[g]]).toBe(tab[name]["Hỏa Tinh khởi"]);
      expect(CHI[BY_GROUP.linhStart[g]]).toBe(tab[name]["Linh Tinh khởi"]);
      expect(CHI[BY_GROUP.tieuVanStart[g]]).toBe(tab[name]["Tiểu vận khởi"]);
    }
  });
  it("lá số dựng từ code khớp bảng chòm chính tinh, Tuần và Thái Tuế (100 lá số)", () => {
    const tvOff = T<Record<string, number>>(P, "chinh-tinh-tu-vi");
    const tpOff = T<Record<string, number>>(P, "chinh-tinh-thien-phu");
    const tuan = T<Record<string, string[]>>(P, "tuan");
    for (let k = 0; k < 100; k++) {
      const birth = { year: 1950 + ((k * 7) % 70), month: 1 + (k % 12), day: 1 + ((k * 5) % 28) };
      const c = buildChart(birth, (k * 3) % 24, k % 2 ? "male" : "female");
      const pos = (s: string) => c.palaces.findIndex((p) => p.main.includes(s));
      const z = pos("Tử Vi");
      const f = pos("Thiên Phủ");
      expect((z + f) % 12).toBe(4);
      for (const [s, d] of Object.entries(tvOff).filter(([, v]) => typeof v === "number"))
        expect(pos(s)).toBe((((z + d) % 12) + 12) % 12);
      for (const [s, d] of Object.entries(tpOff).filter(([, v]) => typeof v === "number"))
        expect(pos(s)).toBe((f + d) % 12);
      const yz = zi(c.year.chi);
      const yc = ci(c.year.can);
      const tuanKey = `Giáp ${CHI[(((yz - yc) % 12) + 12) % 12]}`;
      expect(c.tuan.map((x) => CHI[x])).toEqual(tuan[tuanKey]);
      expect(c.palaces[yz].thaiTue).toBe("Thái Tuế");
    }
  });
});

describe("K04 Bát tự", () => {
  it("tàng can khớp", () => {
    const t = T<Record<string, string[]>>("k04-bat-tu", "tang-can");
    CHI.forEach((z, i) =>
      expect(
        HIDDEN_STEMS[i].map((c) => CAN[c]),
        z,
      ).toEqual(t[z]),
    );
  });
  it("ví dụ thập thần khớp hàm tenGod", () => {
    for (const ex of T<{ day: string; other: string; god: string }[]>(
      "k04-bat-tu",
      "vi-du-thap-than",
    ))
      expect(tenGod(ci(ex.day), ci(ex.other))).toBe(ex.god);
  });
});

describe("K05 Kinh Dịch", () => {
  const tri = T<
    {
      name: string;
      lines: number[];
      key: TrigramKey;
      preHeavenNumber: number;
      laterHeavenDirection: string;
    }[]
  >("k05-kinh-dich", "bat-quai");
  it("8 quẻ đơn: hào, số Tiên Thiên, phương Hậu Thiên", () => {
    expect(tri).toHaveLength(8);
    for (const t of tri) {
      expect(TRIGRAMS[t.key].name).toBe(t.name);
      expect(TRIGRAMS[t.key].lines).toEqual(t.lines);
      expect(PRE_HEAVEN[t.preHeavenNumber - 1]).toBe(t.key);
      expect(LATER_HEAVEN[t.key]).toBe(t.laterHeavenDirection);
    }
  });
  it("64 quẻ thứ tự Văn Vương khớp dữ liệu quẻ", () => {
    const hx = T<{ n: number; name: string; upper: TrigramKey; lower: TrigramKey }[]>(
      "k05-kinh-dich",
      "64-que",
    );
    expect(hx).toHaveLength(64);
    expect(new Set(hx.map((h) => `${h.upper}/${h.lower}`)).size).toBe(64);
    hx.forEach((h, i) => {
      const d = HEXAGRAMS[i];
      expect(d.number).toBe(h.n);
      expect([d.upper, d.lower], d.name).toEqual([h.upper, h.lower]);
      const last = d.name.split(" ").at(-1)!;
      expect(d.name.startsWith("Thuần") ? TRIGRAMS[d.upper].name : last, d.name).toBe(
        h.name.split(" ").at(-1),
      );
    });
  });
});

describe("K06 Tarot", () => {
  it("78 lá cùng id và tên tiếng Anh, không trùng", () => {
    const cards = T<{ id: string; nameEn: string }[]>("k06-tarot", "cards");
    expect(cards).toHaveLength(78);
    expect(cards.map((c) => [c.id, c.nameEn])).toEqual(TAROT.map((c) => [c.id, c.nameEn]));
    expect(new Set(cards.map((c) => c.id)).size).toBe(78);
  });
  it("kiểu trải bài khớp", () => {
    const sp = T<{ id: string; positions: string[] }[]>("k06-tarot", "spreads");
    for (const s of sp) expect(TAROT_SPREADS[s.id].positions).toEqual(s.positions);
    expect(sp.map((s) => s.id).sort()).toEqual(Object.keys(TAROT_SPREADS).sort());
  });
});

describe("K07 phong thủy và xem tuổi", () => {
  const P = "k07-phong-thuy";
  it("bảng Bát Trạch viết tay khớp phép du niên", () => {
    const bt = T<Record<string, Record<string, string>>>(P, "bat-trach");
    for (const kua of [1, 2, 3, 4, 6, 7, 8, 9]) {
      const fromCode = Object.fromEntries(eightMansions(kua).map((d) => [d.star, d.direction]));
      expect(fromCode, `số quái ${kua}`).toEqual(bt[String(kua)]);
      expect(T<Record<string, string>>(P, "so-quai")[String(kua)]).toBe(
        TRIGRAMS[KUA_TRIGRAM[kua]].name,
      );
    }
  });
  it("ví dụ cung phi", () => {
    const ex = T<{ examples: { year: number; gender: "male" | "female"; cung: string }[] }>(
      P,
      "cung-phi-cong-thuc",
    ).examples;
    for (const e of ex)
      expect(TRIGRAMS[KUA_TRIGRAM[kuaNumber(e.year, e.gender)]].name, `${e.year} ${e.gender}`).toBe(
        e.cung,
      );
  });
  it("Tam Tai, Kim Lâu, Hoang Ốc, Cửu Diệu", () => {
    const tt = T<Record<string, string[]>>(P, "tam-tai");
    for (const [group, years] of Object.entries(tt))
      for (const z of group.split(" "))
        expect(tamTaiYears(zi(z)).map((x) => CHI[x])).toEqual(years);
    const kl = T<Record<string, string>>(P, "kim-lau");
    for (let age = 1; age <= 99; age++) expect(kimLau(age)).toBe(kl[String(age % 9)] ?? null);
    for (const ex of T<{ examples: { age: number; cung: string }[] }>(P, "hoang-oc").examples)
      expect(hoangOc(ex.age).name).toBe(ex.cung);
    const cd = T<{ male: string[]; female: string[] }>(P, "cuu-dieu");
    expect([...SAO_NAM]).toEqual(cd.male);
    expect([...SAO_NU]).toEqual(cd.female);
    expect(saoHan(10, "male").name).toBe(cd.male[0]);
    expect(saoHan(19, "female").name).toBe(cd.female[0]);
  });
  it("hợp xung Địa Chi khớp chiRelation", () => {
    for (const [a, b] of T<string[][]>(P, "luc-hop"))
      expect(chiRelation(zi(a), zi(b)).text).toBe("lục hợp");
    for (const [a, b] of T<string[][]>(P, "luc-xung"))
      expect(chiRelation(zi(a), zi(b)).text).toBe("lục xung");
    for (const [a, b] of T<string[][]>(P, "luc-hai"))
      expect(chiRelation(zi(a), zi(b)).text).toBe("lục hại");
    for (const [a, b, c] of T<string[][]>(P, "tam-hop")) {
      expect(chiRelation(zi(a), zi(b)).text).toBe("tam hợp");
      expect(chiRelation(zi(b), zi(c)).text).toBe("tam hợp");
    }
  });
});

describe("K08 thần số học", () => {
  it("bảng chữ cái Pythagoras và Chaldean", () => {
    const py = T<Record<string, number>>("k08-than-so", "pythagoras");
    const ch = T<Record<string, number>>("k08-than-so", "chaldean");
    for (const [letter, v] of Object.entries(py))
      expect(nameNumbers(letter).expression, letter).toBe(v);
    for (const [letter, v] of Object.entries(ch))
      expect(chaldeanNumber(letter).compound, letter).toBe(v);
  });
  it("ví dụ số đường đời", () => {
    for (const ex of T<{ date: string; lifePath: number }[]>("k08-than-so", "vi-du-duong-doi")) {
      const [y, m, d] = ex.date.split("-").map(Number);
      expect(lifePath({ year: y, month: m, day: d })).toBe(ex.lifePath);
    }
  });
});

describe("K09 văn học dân gian", () => {
  it("tục ngữ chân lịch khớp danh sách trong lõi", () => {
    expect(T<string[]>("k09-dan-gian", "tuc-ngu-chan-lich")).toEqual([...PROVERBS]);
  });
  it("Truyện Kiều đủ 3.254 câu lục bát, bói Kiều dùng đúng văn bản này", () => {
    const text = kb.text("k09-truyen-kieu", "toan-van")!;
    expect(text.lines).toHaveLength(3254);
    const syl = (s: string) => s.split(/[\s,.;:!?"“”‘’()]+/).filter(Boolean).length;
    text.lines.forEach((l, i) => expect(syl(l), `câu ${i + 1}: ${l}`).toBe(i % 2 === 0 ? 6 : 8));
    expect(KIEU_TEXT).toEqual(text.lines);
    const tones = T<{ tones: Record<string, string> }>("k09-truyen-kieu", "y-cau").tones;
    for (const n of Object.keys(tones)) expect(Number(n) % 2).toBe(1);
  });
  it("năm Can Chi dùng trong gói K01 khớp lõi lịch", () => {
    expect(canChiYear(2026).name).toBe("Bính Ngọ");
  });
});
