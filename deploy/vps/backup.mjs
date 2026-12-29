// Chạy trong container: chép CSDL đang dùng ra /backups thành một file nguyên vẹn, giữ 14 bản mới nhất.
import { createClient } from "@libsql/client";
import { existsSync, readdirSync, rmSync } from "node:fs";

const DIR = "/backups";
const KEEP = 14;
if (!existsSync("/data/kotes.db")) {
  console.log("Chưa có dữ liệu để sao lưu");
  process.exit(0);
}
// Giờ Việt Nam: kotes-2026-12-29-030000.db
const stamp = new Date(Date.now() + 7 * 3_600_000)
  .toISOString()
  .slice(0, 19)
  .replace("T", "-")
  .replaceAll(":", "");
const file = `${DIR}/kotes-${stamp}.db`;
const db = createClient({ url: "file:/data/kotes.db", timeout: 10_000 });
// VACUUM INTO chép được cả khi web đang ghi; chép file thường thì có thể ra bản hỏng.
await db.execute(`VACUUM INTO '${file}'`);
db.close();
const old = readdirSync(DIR)
  .filter((f) => /^kotes-[\d-]+\.db$/.test(f))
  .sort()
  .slice(0, -KEEP);
for (const f of old) rmSync(`${DIR}/${f}`);
console.log(`Đã sao lưu: ${file}`);
