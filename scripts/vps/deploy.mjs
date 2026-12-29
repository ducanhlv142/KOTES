#!/usr/bin/env node
// Đưa KOTES lên máy chủ (VPS) để chạy cả khi tắt máy tính. Phat-hanh.bat gọi file này.
//
// Mỗi lần chạy: lấy code mới nhất trên GitHub (nhánh main) → gửi lên VPS qua SSH → build, cập nhật
// bảng, khởi động lại (deploy/vps/install.sh) → chờ link https mở được → tải một bản sao lưu về máy.
// Lần đầu hỏi thêm địa chỉ VPS, tên miền, và có chép dữ liệu đang có trên máy lên không.
//
// Tùy chọn:
//   --setup            hỏi lại địa chỉ VPS, tên miền
//   --move-data        chép dữ liệu KOTES trên máy này lên, THAY dữ liệu trên máy chủ
//   --restore <file>   khôi phục máy chủ từ một file sao lưu
//   --backup           chỉ tải bản sao lưu mới nhất về
//   --status           xem máy chủ đang chạy gì
//
// Mật khẩu VPS chỉ gõ một lần, vào thẳng chương trình ssh; file này không đọc và không lưu nó.
// Cấu hình (.env) và dữ liệu chỉ đi từ máy này tới VPS, không qua GitHub.

import { spawnSync } from "node:child_process";
import dns from "node:dns/promises";
import * as fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

const SELF = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(SELF), "..", "..");
const STATE_DIR = path.join(ROOT, ".kotes-local");
const CONFIG = path.join(STATE_DIR, "vps.json");
const BACKUPS = path.join(STATE_DIR, "sao-luu");
const REMOTE = "/opt/kotes";
/** Biến chép từ .env của máy này lên máy chủ. Biến chỉ đúng trên máy này (CSDL, AUTH_URL, AI cục bộ) thì không. */
const ENV_KEYS =
  /^(AUTH_SECRET|AUTH_GOOGLE_(ID|SECRET)|EMAIL_(SERVER|FROM)|VAPID_(PUBLIC_KEY|PRIVATE_KEY|SUBJECT)|TELEGRAM_(BOT_TOKEN|BOT_USERNAME|WEBHOOK_SECRET)|ANTHROPIC_API_KEY|AI_MODEL|AI_LIMIT_(HOUR|DAY)|GUEST_(MODE|AI)|PLACES_ONLINE|EXPO_ACCESS_TOKEN)$/;

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const opt = (n) => argv[argv.indexOf(`--${n}`) + 1];
const E = process.env;

const step = (s) => console.log(`\n\x1b[1;35m›\x1b[0m \x1b[1m${s}\x1b[0m`);
const ok = (s) => console.log(`  \x1b[32m✓\x1b[0m ${s}`);
const warn = (s) => console.log(`  \x1b[33m!\x1b[0m ${s}`);
/** Lỗi có hướng dẫn: in gọn, không kèm dấu vết code. */
class Stop extends Error {}

const run = (cmd, args, o = {}) => {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: "utf8", stdio: "pipe", ...o });
  if (r.error?.code === "ENOENT")
    throw new Stop(
      cmd === "git"
        ? "Chưa có Git. Chạy kotes.bat một lần (nó tự cài Git), rồi mở lại Phat-hanh.bat."
        : `Windows chưa có lệnh ${cmd}. Mở Cài đặt → Hệ thống → Tính năng tùy chọn → thêm "OpenSSH Client", rồi chạy lại.`,
    );
  return r;
};

async function ask(question, fallback = "") {
  if (!process.stdin.isTTY) return fallback;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(`  ${question}`)).trim() || fallback;
  } finally {
    rl.close();
  }
}
const yes = async (q, fallback) =>
  /^(c|co|có|y|yes)$/i.test(await ask(`${q} (C = có, K = không): `, fallback));

// ---------- code ----------
/** Lấy bản mới nhất từ GitHub. Không lấy được thì dừng: không đưa bản cũ lên. */
function fetchCode() {
  step("Code mới nhất từ GitHub");
  if (E.KOTES_REF) {
    ok(`Dùng ${E.KOTES_REF} (KOTES_REF)`);
    return E.KOTES_REF;
  }
  if (run("git", ["fetch", "origin", "main"], { stdio: "inherit" }).status !== 0)
    throw new Stop(
      "Không lấy được code mới từ GitHub. Kiểm tra mạng và đăng nhập GitHub, rồi chạy lại.",
    );
  const before = fs.readFileSync(SELF, "utf8");
  // Cập nhật luôn thư mục trên máy nếu được. Đang sửa dở thì thôi: bản gửi đi vẫn lấy từ GitHub.
  run("git", ["pull", "--ff-only", "origin", "main"]);
  if (!flag("again") && fs.readFileSync(SELF, "utf8") !== before) {
    const r = spawnSync(process.execPath, [SELF, ...argv, "--again"], { stdio: "inherit" });
    process.exit(r.status ?? 1);
  }
  const head = run("git", ["log", "-1", "--format=%h %s", "origin/main"]).stdout.trim();
  ok(head);
  return "origin/main";
}

function packCode(ref, file) {
  // autocrlf=false: Git trên Windows đổi xuống dòng khi đóng gói, làm sai mã băm của gói tri thức.
  const r = run("git", [
    "-c",
    "core.autocrlf=false",
    "-c",
    "core.eol=lf",
    "archive",
    "--format=tar.gz",
    "-o",
    file,
    ref,
  ]);
  if (r.status !== 0) throw new Stop(`Không đóng gói được code: ${r.stderr.trim()}`);
  ok(
    `Đóng gói ${(fs.statSync(file).size / 1e6).toFixed(1)} MB (chỉ mã nguồn, không có .env hay dữ liệu)`,
  );
}

// ---------- SSH ----------
const KEY = E.KOTES_VPS_KEY || path.join(os.homedir(), ".ssh", "kotes_vps");
const target = (cfg) => `${cfg.user}@${cfg.host}`;
const sshArgs = (cfg) => [
  "-i",
  KEY,
  "-o",
  "IdentitiesOnly=yes",
  "-o",
  "StrictHostKeyChecking=accept-new",
  "-o",
  "ConnectTimeout=15",
  "-o",
  "ServerAliveInterval=30",
  "-o",
  "ServerAliveCountMax=20",
  target(cfg),
];
const ssh = (cfg, command, o = {}) =>
  run("ssh", ["-o", "BatchMode=yes", ...sshArgs(cfg), command], o);
const sudo = (cfg, command) => (cfg.user === "root" ? command : `sudo ${command}`);

/** Vào được máy chủ bằng khóa riêng của KOTES; lần đầu thì gõ mật khẩu VPS một lần để gắn khóa. */
function connect(cfg) {
  step(`Nối tới máy chủ ${target(cfg)}`);
  if (!fs.existsSync(KEY)) {
    fs.mkdirSync(path.dirname(KEY), { recursive: true });
    const r = run("ssh-keygen", ["-q", "-t", "ed25519", "-N", "", "-C", "kotes-vps", "-f", KEY]);
    if (r.status !== 0) throw new Stop(`Không tạo được khóa SSH: ${r.stderr.trim()}`);
  }
  let r = ssh(cfg, "true");
  if (r.status !== 0 && /Permission denied/i.test(r.stderr)) {
    console.log(`  Lần đầu: gõ mật khẩu VPS (nhà cung cấp gửi qua email) rồi bấm Enter.
  Lúc gõ màn hình không hiện gì, đó là bình thường. Từ lần sau không hỏi nữa.\n`);
    const pub = fs.readFileSync(`${KEY}.pub`, "utf8").trim();
    const add = `umask 077; mkdir -p ~/.ssh; touch ~/.ssh/authorized_keys; grep -qF '${pub}' ~/.ssh/authorized_keys || echo '${pub}' >> ~/.ssh/authorized_keys`;
    run(
      "ssh",
      ["-o", "StrictHostKeyChecking=accept-new", "-o", "ConnectTimeout=15", target(cfg), add],
      {
        stdio: "inherit",
      },
    );
    r = ssh(cfg, "true");
  }
  if (r.status === 0) return ok("Đã vào được máy chủ");
  if (/IDENTIFICATION HAS CHANGED/i.test(r.stderr))
    throw new Stop(
      `Máy chủ này khác với lần trước. Nếu m vừa cài lại VPS thì chạy lệnh sau rồi thử lại:\n    ssh-keygen -R ${cfg.host}\n  Nếu không cài lại thì đừng tiếp tục, hỏi nhà cung cấp VPS trước.`,
    );
  if (/Permission denied/i.test(r.stderr))
    throw new Stop(
      "Sai mật khẩu hoặc sai tên đăng nhập VPS. Chạy lại và gõ đúng mật khẩu trong email của nhà cung cấp.",
    );
  throw new Stop(
    `Không nối được tới ${cfg.host}. Kiểm tra: địa chỉ IP đúng chưa, VPS đã bật chưa, mạng có ổn không.\n  (${r.stderr.trim().split("\n").at(-1)})`,
  );
}

function put(cfg, file, remote) {
  const { size } = fs.statSync(file);
  const fd = fs.openSync(file, "r");
  try {
    const r = ssh(cfg, `umask 077; cat > '${remote}'; wc -c < '${remote}'`, {
      stdio: [fd, "pipe", "pipe"],
    });
    if (r.status !== 0 || Number(r.stdout) !== size)
      throw new Stop(`Gửi file lên máy chủ bị đứt giữa chừng, chạy lại. ${r.stderr.trim()}`);
  } finally {
    fs.closeSync(fd);
  }
}
const putText = (cfg, text, remote) => {
  if (ssh(cfg, `umask 077; cat > '${remote}'`, { input: text }).status !== 0)
    throw new Stop("Gửi cấu hình lên máy chủ không được, chạy lại.");
};

// ---------- thiết lập lần đầu ----------
const readConfig = () => {
  try {
    return JSON.parse(fs.readFileSync(CONFIG, "utf8"));
  } catch {
    return null;
  }
};
const isIp = (s) => /^(\d{1,3}\.){3}\d{1,3}$/.test(s) && s.split(".").every((n) => Number(n) < 256);
const cleanDomain = (s) =>
  s
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/\.$/, "");

async function configure(old) {
  if (E.KOTES_VPS_HOST)
    return { host: E.KOTES_VPS_HOST, user: E.KOTES_VPS_USER || "root", domain: E.KOTES_VPS_DOMAIN };
  if (old && !flag("setup")) return old;
  if (!process.stdin.isTTY)
    throw new Stop("Chưa cài đặt địa chỉ VPS. Bấm đúp Phat-hanh.bat để điền.");
  step("Cài đặt lần đầu");
  console.log(
    "  Cần một VPS chạy Ubuntu 24.04, RAM 2 GB. Địa chỉ IP nằm trong email nhà cung cấp gửi.\n",
  );
  let host = "";
  while (!isIp(host)) {
    host = await ask(`Địa chỉ IP của VPS${old ? ` [${old.host}]` : ""}: `, old?.host);
    if (!isIp(host)) warn("IP có dạng 103.12.34.56");
  }
  const user = await ask(`Tên đăng nhập VPS [${old?.user ?? "root"}]: `, old?.user ?? "root");
  if (!/^[a-z_][a-z0-9_-]*$/.test(user)) throw new Stop("Tên đăng nhập VPS không hợp lệ.");
  const free = `${host.replaceAll(".", "-")}.sslip.io`;
  console.log(`
  Tên miền: gõ tên đã mua (vd kotes.io.vn).
  Chưa mua thì cứ bấm Enter, dùng tạm ${free} (miễn phí). Mua sau thì chạy lại, bấm S để đổi.`);
  let domain = "";
  while (!/^([a-z0-9-]+\.)+[a-z0-9-]+$/.test(domain) || isIp(domain)) {
    const keep = old && old.host === host ? old.domain : free;
    domain = cleanDomain(await ask(`Tên miền [${keep}]: `, keep));
  }
  return { host, user, domain };
}

async function checkDomain(cfg) {
  if (E.KOTES_VPS_HOST || cfg.domain.endsWith(".sslip.io")) return;
  step(`Tên miền ${cfg.domain}`);
  const resolver = new dns.Resolver({ timeout: 5000, tries: 2 });
  resolver.setServers(["1.1.1.1", "8.8.8.8"]);
  const ips = await resolver.resolve4(cfg.domain).catch(() => []);
  if (ips.includes(cfg.host)) return ok(`Đã trỏ về ${cfg.host}`);
  warn(ips.length ? `Đang trỏ về ${ips.join(", ")}, chưa phải ${cfg.host}` : "Chưa trỏ về đâu cả");
  const label = cfg.domain.split(".").length > 3 ? "phần đứng trước tên miền chính" : "@";
  console.log(`  Vào trang quản lý tên miền (nơi m mua), phần DNS, thêm một bản ghi:
     Loại: A     Tên: ${label}     Giá trị: ${cfg.host}
  Nếu quản lý DNS ở Cloudflare: để đám mây màu xám (DNS only).
  Lưu xong chờ 5 đến 30 phút.`);
  if (!(await yes("Vẫn cài tiếp? Link chỉ mở được sau khi tên miền trỏ đúng", "k")))
    throw new Stop("Trỏ tên miền xong thì chạy lại Phat-hanh.bat.");
}

// ---------- cấu hình và dữ liệu trên máy này ----------
function localEnv() {
  const file = path.join(ROOT, ".env");
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = /^([A-Z][A-Z0-9_]*)=(.*)$/.exec(line.trim());
    if (m) out[m[1]] = m[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  return out;
}

/** Chép CSDL trên máy ra một file nguyên vẹn (cả khi KOTES đang chạy). Trả về null nếu không có gì để chép. */
async function exportLocalDb(env, out) {
  const url = env.DATABASE_URL || "file:./dev.db";
  if (!url.startsWith("file:")) return null;
  const src = path.resolve(ROOT, url.slice(5));
  if (!fs.existsSync(src) || fs.statSync(src).size === 0) return null;
  let createClient;
  try {
    ({ createClient } = createRequire(path.join(ROOT, "package.json"))("@libsql/client"));
  } catch {
    throw new Stop(
      "Chưa cài thư viện KOTES trên máy này. Chạy kotes.bat một lần rồi mở lại Phat-hanh.bat.",
    );
  }
  // Mở đúng như KOTES mở (đường dẫn tương đối), khỏi vướng dấu cách hay dấu tiếng Việt trong đường dẫn.
  process.chdir(ROOT);
  const db = createClient({ url, timeout: 10_000 });
  try {
    const count = async (guest) => {
      const cmp = guest ? "LIKE" : "NOT LIKE";
      const q = (t) =>
        `(SELECT COUNT(*) FROM "${t}" x JOIN "User" u ON u.id = x.ownerId WHERE u.email ${cmp} '%@guest.kotes.invalid')`;
      const { rows } = await db.execute(`SELECT ${q("Event")} AS events, ${q("Person")} AS people`);
      return { events: Number(rows[0].events), people: Number(rows[0].people) };
    };
    const [real, guest] = [await count(false), await count(true)];
    await db.execute({ sql: "VACUUM INTO ?", args: [out] });
    return { real, guest };
  } finally {
    db.close();
  }
}

async function chooseData(cfg, installed, env, tmp) {
  if (flag("restore")) {
    const file = path.resolve(opt("restore") ?? "");
    if (
      !fs.existsSync(file) ||
      !fs.readFileSync(file).subarray(0, 15).equals(Buffer.from("SQLite format 3"))
    )
      throw new Stop(`Không phải file sao lưu KOTES: ${file}`);
    if (
      !flag("yes") &&
      !(await yes(`Thay toàn bộ dữ liệu trên máy chủ bằng ${path.basename(file)}?`, "k"))
    )
      throw new Stop("Chưa đổi gì.");
    return { file, secrets: false };
  }
  if (installed && !flag("move-data")) return null;
  const file = path.join(tmp, "local.db");
  const n = await exportLocalDb(env, file);
  if (!n) {
    if (flag("move-data")) throw new Stop("Máy này không có dữ liệu KOTES để chép.");
    return null;
  }
  if (!installed && n.real.events + n.real.people + n.guest.events + n.guest.people === 0)
    return null;
  step("Dữ liệu KOTES trên máy này");
  console.log(
    `  Tài khoản đăng nhập: ${n.real.events} sự kiện, ${n.real.people} người trong gia phả.`,
  );
  if (n.guest.events + n.guest.people > 0) {
    warn(`Chế độ không đăng nhập: ${n.guest.events} sự kiện, ${n.guest.people} người.`);
    console.log(`  Phần không đăng nhập gắn với trình duyệt đang mở localhost, sang link mới sẽ KHÔNG thấy.
  Muốn mang theo: mở KOTES trên máy này, đăng nhập bằng email của m, rồi chạy lại Phat-hanh.bat.`);
  }
  const q = installed
    ? "Chép lên và THAY toàn bộ dữ liệu trên máy chủ?"
    : "Chép dữ liệu này lên máy chủ luôn?";
  if (!flag("yes") && !(await yes(q, "k"))) {
    if (installed) throw new Stop("Chưa đổi gì.");
    ok("Không chép. Muốn chép sau: mở cmd ở thư mục này, chạy  Phat-hanh.bat --move-data");
    return null;
  }
  return { file, secrets: true };
}

// ---------- sao lưu, tình trạng ----------
function pullBackup(cfg) {
  const find = sudo(cfg, `sh -c 'ls -t ${REMOTE}/backups/kotes-*.db 2>/dev/null | head -1'`);
  const remote = ssh(cfg, find).stdout.trim();
  if (!/^\/opt\/kotes\/backups\/kotes-[\d-]+\.db$/.test(remote)) return null;
  fs.mkdirSync(BACKUPS, { recursive: true });
  const file = path.join(BACKUPS, path.posix.basename(remote));
  const fd = fs.openSync(`${file}.tmp`, "w");
  const r = ssh(cfg, sudo(cfg, `cat '${remote}'`), { stdio: ["ignore", fd, "pipe"] });
  fs.closeSync(fd);
  if (r.status !== 0) {
    fs.rmSync(`${file}.tmp`, { force: true });
    return null;
  }
  fs.renameSync(`${file}.tmp`, file);
  // Giữ 10 bản mới nhất trên máy này.
  const all = fs
    .readdirSync(BACKUPS)
    .filter((f) => /^kotes-[\d-]+\.db$/.test(f))
    .sort();
  for (const f of all.slice(0, -10)) fs.rmSync(path.join(BACKUPS, f));
  return file;
}

async function waitPublic(url, ms) {
  for (
    const end = Date.now() + ms;
    Date.now() < end;
    await new Promise((r) => setTimeout(r, 4000))
  ) {
    try {
      if ((await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(10_000) })).ok)
        return true;
    } catch {
      /* chứng chỉ chưa xong hoặc tên miền chưa lan tới */
    }
  }
  return false;
}

// ---------- chính ----------
async function main() {
  console.log("\x1b[1;35mKOTES\x1b[0m · đưa web lên máy chủ");
  if (E.KOTES_DRY_RUN) {
    const file = path.join(os.tmpdir(), "kotes-thu.tgz");
    packCode(E.KOTES_REF || "HEAD", file);
    console.log(`[thu] ${file}`);
    return;
  }
  const old = readConfig();
  if (
    old &&
    !flag("setup") &&
    !flag("backup") &&
    !flag("status") &&
    !flag("again") &&
    process.stdin.isTTY
  ) {
    console.log(`\n  Máy chủ: ${old.host}     Link: https://${old.domain}\n`);
    const pick = (
      await ask(
        "Enter = đưa bản mới lên · S = đổi máy chủ/tên miền · B = tải sao lưu · X = xem tình trạng: ",
      )
    ).toLowerCase();
    if (pick === "s") argv.push("--setup");
    else if (pick === "b") argv.push("--backup");
    else if (pick === "x") argv.push("--status");
    else if (pick) throw new Stop("Không có lựa chọn đó. Chưa làm gì, chạy lại nhé.");
  }
  const only = flag("backup") || flag("status");
  if (only && !old && !E.KOTES_VPS_HOST) throw new Stop("Chưa đưa KOTES lên máy chủ lần nào.");
  const ref = only ? null : fetchCode();
  const cfg = await configure(old);
  const url = `https://${cfg.domain}`;

  if (flag("status")) {
    connect(cfg);
    const names =
      "docker ps -a --filter label=com.docker.compose.project=kotes-vps --format '{{.Names}}  {{.Status}}'";
    console.log(ssh(cfg, sudo(cfg, names)).stdout.trim() || "  Không có gì đang chạy");
    console.log(ssh(cfg, "free -m | head -2; df -h / | tail -1").stdout);
    console.log((await waitPublic(url, 1)) ? `  ${url} mở được` : `  ${url} KHÔNG mở được`);
    return;
  }
  if (flag("backup")) {
    connect(cfg);
    const file = pullBackup(cfg);
    if (!file) throw new Stop("Máy chủ chưa có bản sao lưu nào.");
    return ok(`Đã lưu ${file}`);
  }

  await checkDomain(cfg);
  connect(cfg);
  if (!E.KOTES_VPS_HOST) {
    fs.mkdirSync(STATE_DIR, { recursive: true });
    fs.writeFileSync(CONFIG, JSON.stringify(cfg, null, 2));
  }

  const env = localEnv();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kotes-"));
  let data;
  try {
    const installed = ssh(cfg, `test -e ${REMOTE}/installed`).status === 0;
    data = await chooseData(cfg, installed, env, tmp);

    step("Gửi lên máy chủ");
    const code = path.join(tmp, "code.tgz");
    packCode(ref, code);
    const inbox = ssh(cfg, "umask 077; mktemp -d /tmp/kotes.XXXXXXXX").stdout.trim();
    if (!/^\/tmp\/kotes\.\w+$/.test(inbox))
      throw new Stop("Máy chủ không tạo được thư mục nhận file.");
    put(cfg, code, `${inbox}/code.tgz`);
    if (data) put(cfg, data.file, `${inbox}/kotes.db`);
    if (data?.secrets) putText(cfg, "1", `${inbox}/take-secrets`);
    const lines = Object.entries(env).filter(([k, v]) => v && ENV_KEYS.test(k));
    putText(cfg, lines.map(([k, v]) => `${k}=${v}\n`).join(""), `${inbox}/env.in`);
    putText(cfg, cfg.domain, `${inbox}/domain`);
    ok("Đã gửi");

    const install = `tar -xzOf ${inbox}/code.tgz deploy/vps/install.sh > ${inbox}/install.sh && ${sudo(cfg, `bash ${inbox}/install.sh ${inbox}`)}`;
    // Tài khoản thường: sudo có thể hỏi mật khẩu, cần cửa sổ gõ được (-t).
    const tty = cfg.user !== "root" && process.stdin.isTTY ? ["-t"] : [];
    if (run("ssh", [...tty, ...sshArgs(cfg), install], { stdio: "inherit" }).status !== 0)
      throw new Stop(
        "Chưa đưa được bản mới lên. Đọc dòng ✗ màu đỏ ở trên, sửa rồi chạy lại Phat-hanh.bat.",
      );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  step("Sao lưu về máy này");
  const saved = pullBackup(cfg);
  if (saved) ok(saved);
  else ok("Chưa có bản nào (bản đầu tiên có vào 3 giờ sáng mai)");

  step("Chờ link mở được (lần đầu có thể vài phút)");
  const live = await waitPublic(url, 5 * 60_000);
  if (live) {
    console.log(`\n\x1b[1;32m  KOTES đã lên mạng:  ${url}\x1b[0m\n  Tắt máy này web vẫn chạy.`);
  } else {
    warn(`Trên máy chủ đã chạy, nhưng ${url} chưa mở được. Thường do một trong hai:`);
    console.log(`   - Tên miền chưa trỏ về ${cfg.host}, hoặc vừa trỏ xong: chờ thêm 30 phút rồi mở lại link.
   - Nhà cung cấp VPS chặn cổng 80, 443: vào trang quản lý VPS, phần tường lửa, mở hai cổng đó.`);
  }
  if (!env.EMAIL_SERVER)
    warn(
      "Chưa cài email: người thân dùng được ở chế độ không đăng nhập, nhưng chưa đăng nhập bằng email được.\n    Mở kotes.bat, bấm 7, điền EMAIL_SERVER, rồi chạy lại Phat-hanh.bat.",
    );
  if (env.AUTH_GOOGLE_ID)
    warn(
      `Đăng nhập Google: vào Google Cloud, thêm địa chỉ này vào Authorized redirect URIs:\n    ${url}/api/auth/callback/google`,
    );
  if (data?.secrets)
    warn(
      "Từ giờ dùng KOTES ở link trên. Đừng chạy kotes.bat trên máy này nữa, kẻo mỗi lời nhắc gửi hai lần.",
    );
  if (!live) process.exitCode = 1;
}

main().catch((err) => {
  console.error(`\n\x1b[31m✗ ${err instanceof Stop ? err.message : err.stack}\x1b[0m`);
  process.exitCode = 1;
});
