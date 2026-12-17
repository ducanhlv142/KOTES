// Công cụ dòng lệnh cho kho tri thức. Dùng: pnpm knowledge <lệnh> [tùy chọn]
//
//   check [thư-mục…] [--strict]  Kiểm định dạng, nguồn, giấy phép, checksum, an toàn, độ mới
//   stamp                         Ghi checksum từng mục và updatedAt cho gói có thay đổi
//   eval                          Chạy bộ câu hỏi kiểm định (knowledge/eval/questions.json)
//   report                        Ghi knowledge/reports/coverage.json và docs/knowledge/COVERAGE.md
//   export-proverbs <file>        Xuất tục ngữ của packages/core cho bước build
//
// Ngày "hôm nay" lấy theo giờ Việt Nam, hoặc biến KNOWLEDGE_TODAY=YYYY-MM-DD.

import { createHash } from "node:crypto";
import { readdir, readFile, stat, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { PROVERBS } from "../../packages/core/src/proverbs";
import { freshness, stampPack, type FreshnessNote } from "../../src/modules/knowledge/integrity";
import { BUILT_IN_DIR, loadKnowledgeBase } from "../../src/modules/knowledge/loader";
import { runEval } from "../../src/modules/knowledge/eval";
import { CONFIDENCE, DOMAINS, packSchema, REVIEW } from "../../src/modules/knowledge/schema";

const ROOT = process.cwd();
const KDIR = path.join(ROOT, "knowledge");
const today =
  process.env.KNOWLEDGE_TODAY ??
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

const readJson = async <T,>(f: string): Promise<T> => JSON.parse(await readFile(f, "utf8")) as T;
const sha256File = async (f: string) =>
  createHash("sha256")
    .update(await readFile(f))
    .digest("hex");

interface ManifestSource {
  id: string;
  acquire?: { path: string; sha256: string };
  [k: string]: unknown;
}

async function packFiles() {
  return (await readdir(BUILT_IN_DIR)).filter((f) => f.endsWith(".json")).sort();
}

/** Kiểm gói có sẵn khớp danh mục nguồn và file gốc khớp checksum. */
async function manifestIssues(): Promise<string[]> {
  const issues: string[] = [];
  const { sources } = await readJson<{ sources: ManifestSource[] }>(
    path.join(KDIR, "manifests", "sources.json"),
  );
  const byId = new Map(sources.map((s) => [s.id, s]));
  for (const f of await packFiles()) {
    const p = await readJson<{ id: string; sources: Record<string, unknown>[] }>(
      path.join(BUILT_IN_DIR, f),
    );
    for (const s of p.sources) {
      const m = byId.get(String(s.id));
      if (!m) {
        issues.push(`${p.id}: nguồn "${s.id}" không có trong danh mục nguồn`);
        continue;
      }
      const expected = Object.fromEntries(Object.entries(m).filter(([k]) => k !== "acquire"));
      if (JSON.stringify(sortKeys(expected)) !== JSON.stringify(sortKeys(s)))
        issues.push(`${p.id}: nguồn "${s.id}" khác danh mục nguồn, cần build lại`);
    }
  }
  for (const s of sources)
    if (s.acquire) {
      const file = path.join(KDIR, s.acquire.path);
      try {
        const got = await sha256File(file);
        if (got !== s.acquire.sha256)
          issues.push(`File gốc ${s.acquire.path}: checksum không khớp`);
      } catch {
        issues.push(`Thiếu file gốc ${s.acquire.path} (chạy pnpm knowledge:build)`);
      }
    }
  return issues;
}

function sortKeys(o: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
}

async function check(args: string[]) {
  const strict = args.includes("--strict");
  const dirs = [
    BUILT_IN_DIR,
    ...args.filter((a) => !a.startsWith("--")).map((d) => path.resolve(d)),
  ];
  const { kb, errors } = await loadKnowledgeBase(dirs);
  for (const p of kb.list())
    console.log(
      `${p.id.padEnd(22)} v${p.version.padEnd(7)} ${p.domain}  ${String(p.entries).padStart(3)} mục  ${String(p.lines).padStart(5)} câu  ${p.tables.length} bảng`,
    );
  const all = kb.allEntries();
  const unstamped = all.filter((e) => !e.checksum).length;
  console.log(`\nTổng ${all.length} mục; ${count(all, "confidence")}`);
  const fresh = [...kb.packs.values()].flatMap((p) => freshness(p, today));
  const problems = [
    ...errors.map((e) => `Lỗi ${e.file}: ${e.message}`),
    ...(await manifestIssues()),
  ];
  if (unstamped) problems.push(`${unstamped} mục chưa có checksum (chạy pnpm knowledge stamp)`);
  for (const w of kb.warnings) console.warn(`Cảnh báo: ${w}`);
  for (const n of fresh)
    console.warn(`${n.level === "warning" ? "Cảnh báo" : "Ghi chú"} ${n.source}: ${n.message}`);
  for (const p of problems) console.error(p);
  const stale = fresh.filter((n) => n.level === "warning").length;
  const failed = problems.length > 0 || kb.warnings.length > 0 || (strict && stale > 0);
  console.log(failed ? "\nKHÔNG ĐẠT" : "\nĐạt");
  process.exit(failed ? 1 : 0);
}

function count(items: Record<string, unknown>[], key: string) {
  const c = new Map<string, number>();
  for (const i of items) c.set(String(i[key]), (c.get(String(i[key])) ?? 0) + 1);
  return [...c].map(([k, n]) => `${k} ${n}`).join(", ");
}

async function stamp() {
  for (const f of await packFiles()) {
    const file = path.join(BUILT_IN_DIR, f);
    const pack = packSchema.parse(await readJson(file));
    const { pack: out, changed } = stampPack(pack, today);
    await writeFile(file, `${JSON.stringify(out, null, 1)}\n`);
    console.log(`${pack.id}: ${changed ? `đổi, updatedAt ${out.updatedAt}` : "không đổi"}`);
  }
}

const QUESTIONS = path.join(KDIR, "eval", "questions.json");

async function evaluate() {
  const { kb } = await loadKnowledgeBase([BUILT_IN_DIR]);
  const r = await runEval(kb, QUESTIONS);
  for (const row of r.rows)
    if (row.rank !== 1 || !row.answerOk)
      console.log(
        `${row.id}: hạng ${row.rank ?? "-"}${row.answerOk ? "" : ", SAI ĐÁP ÁN"} (đầu bảng: ${row.top}) – ${row.question}`,
      );
  console.log(
    `\n${r.questions} câu · recall@1 ${pct(r.recallAt1)} · recall@5 ${pct(r.recallAt5)} · MRR ${r.mrr.toFixed(3)} · đáp án đúng ${pct(r.answerAccuracy)}`,
  );
  console.log(r.passed ? "Đạt" : "KHÔNG ĐẠT");
  process.exit(r.passed ? 0 : 1);
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

async function report() {
  const { kb, errors } = await loadKnowledgeBase([BUILT_IN_DIR]);
  const gaps = await readJson<{
    gaps: { id: string; domain: string; title: string; reason: string; blocker: string }[];
  }>(path.join(KDIR, "manifests", "gaps.json"));
  const evalResult = await runEval(kb, QUESTIONS);
  const packs = await Promise.all(
    [...kb.packs.values()].map(async (p) => {
      const size = (await stat(path.join(BUILT_IN_DIR, `${p.id}.json`))).size;
      const tally = (k: "confidence" | "review" | "nature") =>
        Object.fromEntries(
          [...new Set(p.entries.map((e) => e[k]))].map((v) => [
            v,
            p.entries.filter((e) => e[k] === v).length,
          ]),
        );
      return {
        id: p.id,
        domain: p.domain,
        version: p.version,
        updatedAt: p.updatedAt ?? null,
        bytes: size,
        entries: p.entries.length,
        tables: Object.keys(p.tables).length,
        textLines: p.texts.reduce((n, t) => n + t.lines.length, 0),
        sourced: p.entries.filter((e) => e.authored === "source").length,
        compiled: p.entries.filter((e) => e.authored === "compiled").length,
        confidence: tally("confidence"),
        review: tally("review"),
        nature: tally("nature"),
      };
    }),
  );
  const sources = new Map<
    string,
    {
      id: string;
      title: string;
      license: string;
      status: string;
      lastVerifiedAt: string | null;
      distributable: boolean;
      usedBy: string[];
    }
  >();
  for (const p of kb.packs.values())
    for (const s of p.sources) {
      const cur = sources.get(s.id) ?? {
        id: s.id,
        title: s.title,
        license: s.license,
        status: s.status,
        lastVerifiedAt: s.lastVerifiedAt ?? null,
        distributable: s.distributable,
        usedBy: [],
      };
      cur.usedBy.push(p.id);
      sources.set(s.id, cur);
    }
  const fresh: FreshnessNote[] = [...kb.packs.values()].flatMap((p) => freshness(p, today));
  const disputed = kb
    .allEntries()
    .filter((e) => e.confidence === "disputed")
    .map((e) => ({ id: e.id, school: e.school }));
  // Ngày báo cáo = ngày gói đổi gần nhất, để build lại không sinh khác biệt.
  const generatedAt =
    packs
      .map((p) => p.updatedAt ?? "")
      .sort()
      .at(-1) || today;
  const data = {
    generatedAt,
    totals: {
      packs: packs.length,
      entries: packs.reduce((s, p) => s + p.entries, 0),
      tables: packs.reduce((s, p) => s + p.tables, 0),
      textLines: packs.reduce((s, p) => s + p.textLines, 0),
      bytes: packs.reduce((s, p) => s + p.bytes, 0),
    },
    packs,
    sources: [...sources.values()],
    freshness: fresh,
    disputed,
    gaps: gaps.gaps,
    eval: { ...evalResult, rows: undefined },
    loadErrors: errors,
  };
  await mkdir(path.join(KDIR, "reports"), { recursive: true });
  await writeFile(
    path.join(KDIR, "reports", "coverage.json"),
    `${JSON.stringify(data, null, 2)}\n`,
  );
  await writeFile(path.join(ROOT, "docs", "knowledge", "COVERAGE.md"), coverageMd(data));
  console.log("Đã ghi knowledge/reports/coverage.json và docs/knowledge/COVERAGE.md");
}

type Report = {
  generatedAt: string;
  totals: { packs: number; entries: number; tables: number; textLines: number; bytes: number };
  packs: {
    id: string;
    domain: string;
    version: string;
    entries: number;
    tables: number;
    textLines: number;
    bytes: number;
    sourced: number;
    compiled: number;
    confidence: Record<string, number>;
    review: Record<string, number>;
  }[];
  sources: {
    id: string;
    title: string;
    license: string;
    status: string;
    lastVerifiedAt: string | null;
    usedBy: string[];
  }[];
  freshness: FreshnessNote[];
  disputed: { id: string; school?: string }[];
  gaps: { id: string; domain: string; title: string; reason: string; blocker: string }[];
  eval: {
    questions: number;
    recallAt1: number;
    recallAt5: number;
    mrr: number;
    answerAccuracy: number;
    passed: boolean;
  };
};

function coverageMd(r: Report): string {
  const kb = (b: number) => `${(b / 1024).toFixed(0)} KB`;
  const c = (o: Record<string, number>, k: string) => o[k] ?? 0;
  const L: string[] = [
    "# Báo cáo bao phủ kho tri thức",
    "",
    `File này do \`pnpm knowledge report\` sinh ra; số liệu tính tới lần đổi dữ liệu ngày ${r.generatedAt}. Đừng sửa tay.`,
    "",
    `Tổng: ${r.totals.packs} gói, ${r.totals.entries} mục, ${r.totals.tables} bảng tra, ${r.totals.textLines} câu văn bản, ${kb(r.totals.bytes)}.`,
    "",
    "## Theo gói",
    "",
    "| Gói | Mảng | Mục | Có nguồn | Tự soạn | Đã kiểm bằng test | Có nguồn, chưa kiểm | Các phái khác nhau | Chưa xác minh | Bảng | Câu | Dung lượng |",
    "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ...r.packs.map(
      (p) =>
        `| ${p.id} | ${p.domain} ${DOMAINS[p.domain as keyof typeof DOMAINS]} | ${p.entries} | ${p.sourced} | ${p.compiled} | ${c(p.confidence, "verified")} | ${c(p.confidence, "sourced")} | ${c(p.confidence, "disputed")} | ${c(p.confidence, "unverified")} | ${p.tables} | ${p.textLines} | ${kb(p.bytes)} |`,
    ),
    "",
    `Rà soát: chưa có mục nào được chuyên gia rà soát. ${r.packs.reduce((s, p) => s + c(p.review, "machine-checked"), 0)} mục tính toán đã kiểm bằng test tự động; các bảng tra được test đối chiếu với code (src/modules/knowledge/crosscheck.test.ts).`,
    "",
    "Ý nghĩa độ tin cậy:",
    "",
    ...Object.entries(CONFIDENCE).map(([k, v]) => `- \`${k}\`: ${v}`),
    "",
    "Ý nghĩa rà soát:",
    "",
    ...Object.entries(REVIEW).map(([k, v]) => `- \`${k}\`: ${v}`),
    "",
    "## Nguồn",
    "",
    "| Nguồn | Giấy phép | Trạng thái | Kiểm lần cuối | Dùng ở |",
    "|---|---|---|---|---|",
    ...r.sources.map(
      (s) =>
        `| ${s.title} (\`${s.id}\`) | ${s.license} | ${s.status} | ${s.lastVerifiedAt ?? "-"} | ${s.usedBy.join(", ")} |`,
    ),
    "",
    "## Chưa xác minh hoặc cần kiểm lại",
    "",
    ...(r.freshness.length
      ? r.freshness.map((n) => `- \`${n.source}\` (${n.pack}): ${n.message}`)
      : ["- Không có."]),
    "",
    "## Nội dung có khác biệt trường phái",
    "",
    ...r.disputed.map((d) => `- \`${d.id}\`: ${d.school ?? ""}`),
    "",
    "## Dữ liệu còn thiếu",
    "",
    "| Mảng | Thiếu | Vì sao | Loại vướng mắc |",
    "|---|---|---|---|",
    ...r.gaps.map((g) => `| ${g.domain} | ${g.title} | ${g.reason} | ${g.blocker} |`),
    "",
    "## Kiểm định truy xuất",
    "",
    `Bộ câu hỏi \`knowledge/eval/questions.json\`: ${r.eval.questions} câu, recall@1 ${pct(r.eval.recallAt1)}, recall@5 ${pct(r.eval.recallAt5)}, MRR ${r.eval.mrr.toFixed(3)}, đáp án đúng ${pct(r.eval.answerAccuracy)}. Kết quả: ${r.eval.passed ? "đạt" : "không đạt"} (đo bằng BM25 offline).`,
    "",
    "Chi tiết phần Tử Vi: [tu-vi-coverage.md](tu-vi-coverage.md).",
    "",
  ];
  return L.join("\n");
}

async function exportProverbs(file: string) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(PROVERBS, null, 0));
  console.log(`Đã xuất ${PROVERBS.length} tục ngữ`);
}

const [cmd, ...rest] = process.argv.slice(2);
const commands: Record<string, () => Promise<void>> = {
  check: () => check(rest),
  stamp,
  eval: evaluate,
  report,
  "export-proverbs": () =>
    exportProverbs(path.resolve(rest[0] ?? "knowledge/processed/proverbs.json")),
};
if (!cmd || !commands[cmd]) {
  console.error(`Lệnh: ${Object.keys(commands).join(" | ")}`);
  process.exit(2);
}
await commands[cmd]();
