import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { SqliteAdapter } from "./sqlite";

let dir: string;
let url: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "kotes-sqlite-"));
  url = `file:${join(dir, "t.db")}`;
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const open = () => new SqliteAdapter({ url }).createClient({ url });

it("tiến trình khác đang đọc dở thì web vẫn chốt được giao dịch", async () => {
  const web = open();
  await web.executeMultiple("CREATE TABLE t (n); INSERT INTO t VALUES (1);");
  const worker = createClient({ url });
  const reading = await worker.transaction("read");
  await reading.execute("SELECT * FROM t");
  const tx = await web.transaction("deferred");
  await tx.execute("INSERT INTO t VALUES (2)");
  await tx.commit();
  expect((await web.execute("SELECT * FROM t")).rows).toHaveLength(2);
  reading.close();
});

it("chốt giao dịch lỗi thì nhả khóa, truy vấn sau vẫn chạy", async () => {
  const web = open();
  await web.executeMultiple(
    "PRAGMA foreign_keys=on; CREATE TABLE p (id PRIMARY KEY);" +
      "CREATE TABLE c (p REFERENCES p(id) DEFERRABLE INITIALLY DEFERRED);",
  );
  const tx = await web.transaction("deferred");
  await tx.execute("INSERT INTO c VALUES ('không có')");
  await expect(tx.commit()).rejects.toThrow();
  await web.execute("INSERT INTO p VALUES ('sau')");
  expect((await web.execute("SELECT * FROM p")).rows).toHaveLength(1);
});
