import { describe, expect, it } from "vitest";
import path from "node:path";
import { KnowledgeBase } from "./base";
import { loadKnowledgeBase, loadPackDir } from "./loader";
import { packSchema, type KnowledgePack } from "./schema";
import { fold } from "./search";

const DIR = path.join(process.cwd(), "knowledge-packs");

describe("gói tri thức có sẵn", async () => {
  const { packs, errors } = await loadPackDir(DIR);
  const { kb } = await loadKnowledgeBase([DIR]);

  it("mọi gói hợp lệ, đủ 10 mảng K01–K10", () => {
    expect(errors).toEqual([]);
    expect(new Set(packs.map((p) => p.pack.domain))).toEqual(
      new Set(["K01", "K02", "K03", "K04", "K05", "K06", "K07", "K08", "K09", "K10"]),
    );
    expect(kb.warnings).toEqual([]);
  });

  it("không trùng ID giữa các gói, mọi mục có nguồn hoặc ghi là biên soạn", () => {
    const ids = packs.flatMap((p) => p.pack.entries.map((e) => e.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const { pack } of packs)
      for (const e of pack.entries) {
        if (e.authored === "source") expect(e.sources.length, e.id).toBeGreaterThan(0);
        expect(kb.cite(e.id).length, e.id).toBeGreaterThan(0);
      }
    expect(new Set(packs.map((p) => p.pack.id)).size).toBe(packs.length);
  });

  it("tìm kiếm có dấu và không dấu", () => {
    expect(kb.search("ông công ông táo")[0].id).toBe("k02-phong-tuc.ong-cong-ong-tao");
    expect(kb.search("ong cong ong tao")[0].id).toBe("k02-phong-tuc.ong-cong-ong-tao");
    expect(kb.search("nghỉ lễ luật lao động")[0].id).toBe("k01-lich-phap.nghi-le-luat");
    const line = kb.search("trăm năm trong cõi người ta", { kind: "line" })[0];
    expect(line.id).toBe("k09-truyen-kieu.toan-van:1");
    expect(kb.cite(line.id)[0].text).toMatch(/câu 1$/);
    expect(fold("Đoạn trường")).toBe("doan truong");
  });

  it("tra bảng quy tắc theo đường dẫn", () => {
    expect(kb.lookup("k03-tu-vi/loc-ton/Giáp")).toBe("Dần");
    expect(kb.lookup("k07-phong-thuy/so-quai/9")).toBe("Ly");
    expect(kb.lookup("k03-tu-vi/khong-co")).toBeNull();
  });

  it("trích nguồn pháp luật kèm điều khoản", () => {
    const c = kb.cite("k01-lich-phap.nghi-le-luat");
    expect(c.map((x) => x.text).join(" | ")).toMatch(/45\/2019\/QH14.*Điều 112/);
  });
});

describe("phiên bản và xung đột", () => {
  const base = (over: Partial<KnowledgePack>): KnowledgePack =>
    packSchema.parse({
      format: "kotes-knowledge-pack",
      schemaVersion: 1,
      id: "k02-thu",
      version: "1.0.0",
      domain: "K02",
      title: "Thử",
      description: "",
      language: "vi",
      license: "x",
      sources: [{ id: "s", title: "S", license: "x", kind: "compiled" }],
      entries: [
        { id: "k02-thu.a", title: "A", summary: "aa", nature: "custom", authored: "compiled" },
      ],
      ...over,
    });

  it("bản mới hơn thay bản cũ, bản cũ hơn bị bỏ", () => {
    const kb = new KnowledgeBase();
    kb.add(base({}));
    kb.add(base({ version: "1.2.0", title: "Mới" }));
    kb.add(base({ version: "1.1.0", title: "Cũ" }));
    expect(kb.packs.get("k02-thu")?.title).toBe("Mới");
    expect(kb.warnings).toHaveLength(1);
  });

  it("gói khác trùng ID mục thì bị từ chối", () => {
    const kb = new KnowledgeBase();
    kb.add(base({}));
    const other = { ...base({}), id: "k02-khac" };
    kb.add(other);
    expect(kb.packs.has("k02-khac")).toBe(false);
  });

  it("schema bắt lỗi: ID sai tiền tố, nguồn không tồn tại, mục 'source' thiếu nguồn", () => {
    const bad = packSchema.safeParse({
      ...base({}),
      entries: [
        {
          id: "khac.a",
          title: "A",
          summary: "a",
          nature: "custom",
          authored: "source",
          sources: [],
        },
        {
          id: "k02-thu.b",
          title: "B",
          summary: "b",
          nature: "custom",
          authored: "source",
          sources: [{ ref: "khong-co" }],
        },
      ],
    });
    expect(bad.success).toBe(false);
    expect(bad.error!.issues.map((i) => i.message).join("\n")).toMatch(/tiền tố|bắt đầu bằng/);
  });
});
