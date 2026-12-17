// Kiểm tra gói tri thức: định dạng, trùng ID, nguồn, phiên bản. Dùng: pnpm knowledge:check [thư-mục…]
import path from "node:path";
import { loadKnowledgeBase, BUILT_IN_DIR } from "../src/modules/knowledge/loader";

const dirs = [BUILT_IN_DIR, ...process.argv.slice(2).map((d) => path.resolve(d))];
const { kb, errors } = await loadKnowledgeBase(dirs);

for (const p of kb.list())
  console.log(
    `${p.id.padEnd(22)} v${p.version.padEnd(7)} ${p.domain}  ${String(p.entries).padStart(3)} mục  ${String(p.lines).padStart(5)} câu  bảng: ${p.tables.join(", ") || "-"}`,
  );
const all = kb.allEntries();
const compiled = all.filter((e) => e.authored === "compiled").length;
console.log(
  `\nTổng ${all.length} mục: ${all.length - compiled} có nguồn, ${compiled} KOTES biên soạn.`,
);
for (const w of kb.warnings) console.warn(`Cảnh báo: ${w}`);
for (const e of errors) console.error(`Lỗi ${e.file}: ${e.message}`);
process.exit(errors.length || kb.warnings.length ? 1 : 0);
