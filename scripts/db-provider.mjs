// Dùng: node scripts/db-provider.mjs postgresql|sqlite — đổi provider trong prisma/schema.prisma
import { readFileSync, writeFileSync } from "node:fs";
const p = process.argv[2];
if (!["postgresql", "sqlite"].includes(p)) throw new Error("provider: postgresql | sqlite");
const f = "prisma/schema.prisma";
writeFileSync(
  f,
  readFileSync(f, "utf8").replace(/(datasource db \{\s*provider = )"\w+"/, `$1"${p}"`),
);
console.log("provider =", p);
