#!/usr/bin/env node
// Chạy KOTES trên máy mình bằng một lệnh (kotes.bat trên Windows, ./kotes.sh trên macOS/Linux).
//
// Mỗi lần chạy:
//   1. Kéo bản mới từ git (bỏ qua nếu m đang sửa code dở).
//   2. Chỉ cài lại thư viện khi pnpm-lock.yaml đổi.
//   3. Tạo .env nếu chưa có: tự sinh AUTH_SECRET và khóa thông báo đẩy (VAPID).
//   4. Cập nhật CSDL (prisma migrate deploy, chỉ thêm bảng/cột mới).
//   5. Chỉ build lại khi mã nguồn đổi.
//   6. Chạy web + tiến trình gửi lời nhắc, mở trình duyệt.
//
// Tùy chọn:
//   --setup-fixed bật địa chỉ cố định qua Tailscale Funnel (làm một lần; sau đó --tunnel dùng nó)
//   --setup-google hỏi mã đăng nhập Google rồi ghi vào .env (làm một lần)
//   --no-fixed    tắt địa chỉ cố định, quay về đường hầm Cloudflare
//   --tunnel      mở đường hầm Cloudflare để iPhone truy cập qua HTTPS (tự cài cloudflared trên Windows)
//   --dev         chạy chế độ phát triển (pnpm dev, không build)
//   --port 3000   đổi cổng
//   --no-pull     không kéo bản mới từ git
//   --rebuild     build lại dù mã nguồn không đổi
//   --reinstall   cài lại thư viện dù lockfile không đổi
//   --no-worker   không chạy tiến trình gửi lời nhắc
//   --no-open     không tự mở trình duyệt
//
// Chỉ dùng thư viện có sẵn của Node để chạy được cả khi chưa cài gì.

import { spawn as rawSpawn, spawnSync as rawSpawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const STATE_DIR = path.join(ROOT, ".kotes-local");
const STATE_FILE = path.join(STATE_DIR, "state.json");
const WIN = process.platform === "win32";

// Windows cần shell để chạy pnpm.cmd, nhưng Node 24 cảnh báo (DEP0190) khi vừa bật shell vừa
// truyền mảng tham số. Khi có shell thì tự ghép một dòng lệnh, có ngoặc kép cho tham số có dấu cách.
const quote = (a) => (/^[\w@%+=:,./\\-]+$/.test(a) ? a : `"${String(a).replace(/"/g, '""')}"`);
const shellArgs = (cmd, args, opts) =>
  opts?.shell && args?.length
    ? [[cmd, ...args].map(quote).join(" "), [], opts]
    : [cmd, args ?? [], opts];
const spawn = (cmd, args, opts) => rawSpawn(...shellArgs(cmd, args, opts));
const spawnSync = (cmd, args, opts) => rawSpawnSync(...shellArgs(cmd, args, opts));

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const PORT = Number(opt("port", "3000"));

const c = {
  step: (s) => console.log(`\n\x1b[1;35m›\x1b[0m \x1b[1m${s}\x1b[0m`),
  ok: (s) => console.log(`  \x1b[32m✓\x1b[0m ${s}`),
  skip: (s) => console.log(`  \x1b[2m· ${s}\x1b[0m`),
  warn: (s) => console.log(`  \x1b[33m!\x1b[0m ${s}`),
  fail: (s) => console.error(`\n\x1b[31m✗ ${s}\x1b[0m`),
};

function run(cmd, args, { quiet = false, allowFail = false } = {}) {
  const r = spawnSync(cmd, args, {
    cwd: ROOT,
    stdio: quiet ? "pipe" : "inherit",
    shell: WIN,
    encoding: "utf8",
  });
  if (r.status !== 0 && !allowFail) {
    if (quiet) process.stderr.write(`${r.stdout ?? ""}${r.stderr ?? ""}`);
    throw new Error(`Lệnh lỗi: ${cmd} ${args.join(" ")}`);
  }
  return r;
}

const has = (cmd) =>
  spawnSync(WIN ? "where" : "which", [cmd], { stdio: "ignore", shell: WIN }).status === 0;

const readState = () => {
  try {
    return JSON.parse(readFileSync(STATE_FILE, "utf8"));
  } catch {
    return {};
  }
};
const saveState = (s) => {
  mkdirSync(STATE_DIR, { recursive: true });
  writeFileSync(STATE_FILE, JSON.stringify(s, null, 2));
};

/** Băm nội dung các file/thư mục (bỏ node_modules, .next…) để biết có gì đổi không. */
function hashPaths(paths) {
  const h = createHash("sha256");
  const skip = new Set(["node_modules", ".next", ".git", ".kotes-local", "generated", ".state"]);
  const walk = (p) => {
    if (!existsSync(p)) return;
    const st = statSync(p);
    if (st.isDirectory()) {
      for (const name of readdirSync(p).sort()) if (!skip.has(name)) walk(path.join(p, name));
    } else {
      h.update(path.relative(ROOT, p));
      h.update(readFileSync(p));
    }
  };
  for (const p of paths) walk(path.join(ROOT, p));
  return h.digest("hex");
}

// pnpm: dùng bản đã cài, nếu không có thì qua corepack (đi kèm Node 22–24), cuối cùng là npx.
process.env.COREPACK_ENABLE_DOWNLOAD_PROMPT = "0";
function pnpmCommand() {
  if (has("pnpm")) return ["pnpm", []];
  if (has("corepack")) return ["corepack", ["pnpm"]];
  const pm = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")).packageManager;
  return ["npx", ["-y", pm]];
}
const [PNPM, PNPM_PRE] = pnpmCommand();
const pnpm = (args, o) => run(PNPM, [...PNPM_PRE, ...args], o);

// ---------- .env ----------
function readEnv(file) {
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}
function getEnv(text, key) {
  const m = new RegExp(`^${key}=(.*)$`, "m").exec(text);
  return m ? m[1].trim().replace(/^"(.*)"$/, "$1") : undefined;
}
function setEnv(text, key, value) {
  const line = `${key}="${value}"`;
  const re = new RegExp(`^#?\\s*${key}=.*$`, "m");
  return re.test(text) ? text.replace(re, line) : `${text.trimEnd()}\n${line}\n`;
}

function ensureEnv() {
  c.step("Cấu hình (.env)");
  const file = path.join(ROOT, ".env");
  let text = readEnv(file);
  if (!text) {
    text = readFileSync(path.join(ROOT, ".env.example"), "utf8");
    c.ok("Tạo .env từ .env.example");
  }
  if (!getEnv(text, "AUTH_SECRET")) {
    text = setEnv(text, "AUTH_SECRET", randomBytes(32).toString("base64"));
    c.ok("Sinh AUTH_SECRET");
  }
  if (!getEnv(text, "VAPID_PUBLIC_KEY") || !getEnv(text, "VAPID_PRIVATE_KEY")) {
    try {
      const webpush = createRequire(path.join(ROOT, "package.json"))("web-push");
      const k = webpush.generateVAPIDKeys();
      text = setEnv(text, "VAPID_PUBLIC_KEY", k.publicKey);
      text = setEnv(text, "VAPID_PRIVATE_KEY", k.privateKey);
      c.ok("Sinh khóa thông báo đẩy (VAPID)");
    } catch {
      c.warn("Chưa sinh được khóa thông báo đẩy; chạy lại sau khi cài xong thư viện");
    }
  }
  if (!getEnv(text, "AUTH_TRUST_HOST")) text = setEnv(text, "AUTH_TRUST_HOST", "true");
  writeFileSync(file, text);
  if (!getEnv(text, "EMAIL_SERVER"))
    c.skip("Chưa đặt EMAIL_SERVER: link đăng nhập sẽ in ra ở cửa sổ này");
  return file;
}

// ---------- Tailscale Funnel: địa chỉ HTTPS cố định ----------
function tailscalePath(install) {
  if (has("tailscale")) return "tailscale";
  const known = WIN
    ? [`${process.env.ProgramFiles}\\Tailscale\\tailscale.exe`]
    : ["/Applications/Tailscale.app/Contents/MacOS/Tailscale", "/usr/bin/tailscale"];
  const found = known.find((p) => existsSync(p));
  if (found || !install) return found ?? null;
  if (!WIN) {
    c.warn("Chưa có Tailscale. Cài ở https://tailscale.com/download rồi chạy lại.");
    return null;
  }
  c.ok("Cài Tailscale bằng winget…");
  run(
    "winget",
    [
      "install",
      "--id",
      "tailscale.tailscale",
      "-e",
      "--accept-source-agreements",
      "--accept-package-agreements",
    ],
    { allowFail: true },
  );
  return known.find((p) => existsSync(p)) ?? null;
}

function tailscaleStatus(bin) {
  const r = spawnSync(bin, ["status", "--json"], { shell: WIN, encoding: "utf8" });
  try {
    const j = JSON.parse(r.stdout);
    return {
      running: j.BackendState === "Running",
      dns: String(j.Self?.DNSName ?? "").replace(/\.$/, ""),
    };
  } catch {
    return { running: false, dns: "" };
  }
}

/**
 * Bật Funnel cho cổng web, trả về https://<máy>.<tailnet>.ts.net (không đổi giữa các lần chạy).
 * Lần đầu: đăng nhập Tailscale và cho phép Funnel qua link nó in ra (bấm một lần).
 */
function startTailscale({ install = false } = {}) {
  const bin = tailscalePath(install);
  if (!bin) return null;
  let st = tailscaleStatus(bin);
  if (!st.running) {
    c.ok("Đăng nhập Tailscale (trình duyệt sẽ mở; đăng nhập xong quay lại đây)…");
    spawnSync(bin, ["up"], { stdio: "inherit", shell: WIN });
    st = tailscaleStatus(bin);
  }
  if (!st.running || !st.dns) {
    c.warn(
      "Tailscale chưa đăng nhập; mở ứng dụng Tailscale ở khay hệ thống để đăng nhập rồi chạy lại.",
    );
    return null;
  }
  // --bg: Funnel chạy nền và giữ qua khởi động lại máy. Lần đầu nó in link để cho phép Funnel.
  const r = spawnSync(bin, ["funnel", "--bg", String(PORT)], { stdio: "inherit", shell: WIN });
  if (r.status !== 0) {
    c.warn("Chưa bật được Funnel. Mở link Tailscale vừa in ở trên, bấm cho phép rồi chạy lại.");
    return null;
  }
  return `https://${st.dns}`;
}

function stopTailscale() {
  const bin = tailscalePath(false);
  if (bin) spawnSync(bin, ["funnel", "reset"], { stdio: "ignore", shell: WIN });
}

// ---------- Đăng nhập Google ----------
/** Hướng dẫn tạo mã ở Google Cloud, hỏi Client ID/Secret ngay tại cửa sổ này rồi ghi vào .env. */
async function setupGoogle(file, fixedUrl) {
  c.step("Đăng nhập bằng Google");
  const uris = [`http://localhost:${PORT}`, fixedUrl].filter(Boolean);
  console.log(`  1. Trình duyệt mở Google Cloud. Tạo project nếu chưa có, điền tên app KOTES, chọn External.
  2. Create client → Web application.
  3. Mục "Authorized redirect URIs", bấm Add URI và dán từng dòng dưới đây:`);
  for (const u of uris) console.log(`\x1b[1;36m       ${u}/api/auth/callback/google\x1b[0m`);
  console.log("  4. Bấm Create, chép Client ID và Client secret vào đây (Enter để bỏ qua).\n");
  if (!fixedUrl)
    c.warn("Chưa có địa chỉ cố định: trên iPhone chưa dùng được Google. Chọn T trước, rồi G lại.");
  if (!flag("no-open")) openBrowser("https://console.cloud.google.com/auth/clients");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const id = (await rl.question("  Client ID: ")).trim();
    if (!id) return c.skip("Bỏ qua, chưa đổi gì");
    if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(id))
      return c.warn(
        "Client ID phải kết thúc bằng .apps.googleusercontent.com; chưa lưu, chạy G lại",
      );
    const secret = (await rl.question("  Client secret: ")).trim();
    if (!/^[\w-]{10,}$/.test(secret))
      return c.warn("Client secret không đúng dạng; chưa lưu, chạy G lại");
    writeFileSync(
      file,
      setEnv(setEnv(readEnv(file), "AUTH_GOOGLE_ID", id), "AUTH_GOOGLE_SECRET", secret),
    );
    c.ok("Đã lưu vào .env. Trang đăng nhập sẽ có nút Google");
  } finally {
    rl.close();
  }
}

// ---------- Cloudflare Tunnel ----------
function cloudflaredPath() {
  if (has("cloudflared")) return "cloudflared";
  if (WIN) {
    for (const p of [
      `${process.env["ProgramFiles(x86)"]}\\cloudflared\\cloudflared.exe`,
      `${process.env.ProgramFiles}\\cloudflared\\cloudflared.exe`,
      `${process.env.LOCALAPPDATA}\\Microsoft\\WinGet\\Links\\cloudflared.exe`,
    ])
      if (existsSync(p)) return p;
    c.ok("Cài cloudflared bằng winget…");
    run(
      "winget",
      [
        "install",
        "--id",
        "Cloudflare.cloudflared",
        "-e",
        "--accept-source-agreements",
        "--accept-package-agreements",
      ],
      { allowFail: true },
    );
    for (const p of [
      `${process.env["ProgramFiles(x86)"]}\\cloudflared\\cloudflared.exe`,
      `${process.env.ProgramFiles}\\cloudflared\\cloudflared.exe`,
    ])
      if (existsSync(p)) return `"${p}"`;
  }
  return null;
}

function startTunnel(children) {
  return new Promise((resolve) => {
    const bin = cloudflaredPath();
    if (!bin) {
      c.warn(
        "Không có cloudflared. Cài ở https://github.com/cloudflare/cloudflared/releases rồi chạy lại.",
      );
      return resolve(null);
    }
    const p = spawn(bin, ["tunnel", "--no-autoupdate", "--url", `http://localhost:${PORT}`], {
      cwd: ROOT,
      shell: WIN,
    });
    children.push(p);
    let done = false;
    const timer = setTimeout(() => {
      if (!done) {
        done = true;
        c.warn("Đường hầm chưa sẵn sàng sau 60 giây; chạy tiếp không có đường hầm");
        resolve(null);
      }
    }, 60_000);
    const onData = (buf) => {
      const m = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/.exec(String(buf));
      if (m && !done) {
        done = true;
        clearTimeout(timer);
        resolve(m[0]);
      }
    };
    p.stdout.on("data", onData);
    p.stderr.on("data", onData);
  });
}

// ---------- chạy tiến trình ----------
function launch(name, color, args, children) {
  const p = spawn(PNPM, [...PNPM_PRE, ...args], {
    cwd: ROOT,
    shell: WIN,
    env: { ...process.env, PORT: String(PORT), FORCE_COLOR: "1" },
  });
  const tag = `\x1b[${color}m[${name}]\x1b[0m `;
  const pipe = (stream, out) => {
    let rest = "";
    stream.on("data", (d) => {
      const lines = (rest + d).split(/\r?\n/);
      rest = lines.pop();
      for (const l of lines) out.write(`${tag}${l}\n`);
    });
  };
  pipe(p.stdout, process.stdout);
  pipe(p.stderr, process.stderr);
  children.push(p);
  return p;
}

async function waitHealthy(url, ms = 120_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const r = await fetch(`${url}/api/health`);
      if (r.ok) return true;
    } catch {
      /* chưa lên */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

function openBrowser(url) {
  if (WIN) spawn("cmd", ["/c", "start", "", url], { stdio: "ignore", detached: true });
  else
    spawn(process.platform === "darwin" ? "open" : "xdg-open", [url], {
      stdio: "ignore",
      detached: true,
    }).on("error", () => {});
}

function copyToClipboard(text) {
  try {
    if (WIN) spawnSync("clip", [], { input: text, shell: true });
    else if (process.platform === "darwin") spawnSync("pbcopy", [], { input: text });
  } catch {
    /* không sao */
  }
}

function stopAll(children) {
  for (const p of children) {
    if (p.exitCode !== null || !p.pid) continue;
    if (WIN) spawnSync("taskkill", ["/pid", String(p.pid), "/T", "/F"], { stdio: "ignore" });
    else p.kill("SIGTERM");
  }
}

// ---------- chính ----------
async function main() {
  const major = Number(process.versions.node.split(".")[0]);
  if (major < 22)
    throw new Error(
      `Cần Node.js 22 trở lên (đang có ${process.versions.node}). Tải ở https://nodejs.org`,
    );
  console.log(`\x1b[1;35mKOTES\x1b[0m · chạy trên máy · Node ${process.versions.node}`);
  const state = readState();

  // 1. Kéo bản mới
  c.step("Bản mới từ git");
  if (flag("no-pull")) c.skip("Bỏ qua (--no-pull)");
  else if (!existsSync(path.join(ROOT, ".git")) || !has("git")) c.skip("Không phải thư mục git");
  else {
    const dirty = run("git", ["status", "--porcelain", "--untracked-files=no"], {
      quiet: true,
    }).stdout.trim();
    if (dirty) c.warn("Đang có thay đổi chưa commit, không kéo để khỏi đè code của m");
    else {
      const r = run("git", ["pull", "--ff-only"], { quiet: true, allowFail: true });
      if (r.status === 0)
        c.ok(r.stdout.includes("Already up to date") ? "Đã là bản mới nhất" : "Đã kéo bản mới");
      else c.warn("Không kéo được (mất mạng hoặc lịch sử khác nhau); chạy bản hiện có");
    }
  }

  // 2. Thư viện
  c.step("Thư viện");
  const lockHash = hashPaths(["pnpm-lock.yaml", "package.json", "packages/core/package.json"]);
  if (
    flag("reinstall") ||
    !existsSync(path.join(ROOT, "node_modules")) ||
    state.lockHash !== lockHash
  ) {
    c.ok("Cài thư viện (lần đầu hoặc lockfile đổi)…");
    pnpm(["install", "--frozen-lockfile", "--filter", "kotes..."]);
    state.lockHash = lockHash;
    state.buildHash = undefined;
    saveState(state);
  } else c.skip("Không đổi, bỏ qua");

  // 3. .env
  const env = ensureEnv();
  // Đã đặt địa chỉ cố định thì cài Google xong chạy luôn bằng địa chỉ đó.
  const tunnel = flag("tunnel") || (flag("setup-google") && state.tunnel === "tailscale");
  if (flag("setup-google")) {
    const bin = state.tunnel === "tailscale" ? tailscalePath(false) : null;
    const dns = bin ? tailscaleStatus(bin).dns : "";
    await setupGoogle(env, dns && `https://${dns}`);
  }

  // 4. CSDL
  c.step("Cơ sở dữ liệu");
  if (process.env.KOTES_SKIP_MIGRATE) c.skip("Bỏ qua (KOTES_SKIP_MIGRATE)");
  else {
    pnpm(["exec", "prisma", "migrate", "deploy"], { quiet: true });
    // Đổi cấu trúc bảng mà thư viện không đổi thì bước cài thư viện không chạy: phải tự tạo lại lớp truy cập.
    pnpm(["exec", "prisma", "generate"], { quiet: true });
    c.ok("Đã cập nhật");
  }

  // 5. Build
  const dev = flag("dev");
  c.step(dev ? "Chế độ phát triển (không build)" : "Build");
  if (!dev) {
    const buildHash = hashPaths([
      "src",
      "packages/core/src",
      "public",
      "prisma",
      "knowledge-packs",
      "divination-packs",
      "next.config.ts",
      "package.json",
      "pnpm-lock.yaml",
      "tsconfig.json",
      "postcss.config.mjs",
    ]);
    if (
      flag("rebuild") ||
      state.buildHash !== buildHash ||
      !existsSync(path.join(ROOT, ".next", "BUILD_ID"))
    ) {
      c.ok("Mã nguồn đổi, đang build (vài phút)…");
      pnpm(["build"]);
      state.buildHash = buildHash;
      saveState(state);
    } else c.skip("Mã nguồn không đổi, dùng bản build cũ");
  }

  // 6. Chạy
  const children = [];
  const shutdown = () => {
    console.log("\nĐang tắt KOTES…");
    stopAll(children);
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  const envFile = path.join(ROOT, ".env");
  let publicUrl = `http://localhost:${PORT}`;
  if (flag("no-fixed") && state.tunnel === "tailscale") {
    stopTailscale();
    state.tunnel = undefined;
    saveState(state);
    c.ok("Đã tắt địa chỉ cố định (Tailscale Funnel)");
  }
  if (flag("setup-fixed") || (state.tunnel === "tailscale" && tunnel)) {
    c.step("Địa chỉ cố định cho iPhone (Tailscale)");
    const url = startTailscale({ install: flag("setup-fixed") });
    if (url) {
      publicUrl = url;
      if (state.tunnel !== "tailscale") {
        state.tunnel = "tailscale";
        saveState(state);
      }
      c.ok(`${url}  (không đổi giữa các lần chạy)`);
    } else c.warn("Dùng tạm đường hầm Cloudflare (địa chỉ đổi mỗi lần chạy)");
  }
  if (tunnel && publicUrl.startsWith("http://localhost")) {
    c.step("Đường hầm HTTPS cho iPhone");
    const url = await startTunnel(children);
    if (url) {
      publicUrl = url;
      c.ok(`${url}  (đổi mỗi lần chạy; chọn T trong menu để có địa chỉ cố định)`);
    }
  }
  // Auth.js dùng AUTH_URL để tạo link đăng nhập: khớp với địa chỉ đang mở.
  writeFileSync(envFile, setEnv(readEnv(envFile), "AUTH_URL", publicUrl));

  c.step("Khởi động");
  launch("web", "36", dev ? ["dev", "-p", String(PORT)] : ["start", "-p", String(PORT)], children);
  if (!flag("no-worker")) launch("worker", "33", ["worker"], children);

  const local = `http://localhost:${PORT}`;
  if (await waitHealthy(local)) {
    // Địa chỉ trycloudflare mới cần vài giây tới cả phút mới tra được; đợi tới khi mở được
    // rồi mới báo, khỏi mở ra trang lỗi 1033.
    let publicReady = publicUrl === local;
    if (!publicReady) {
      c.ok("Đợi địa chỉ iPhone mở được (tối đa 90 giây)…");
      publicReady = await waitHealthy(publicUrl, 90_000);
      if (!publicReady) c.warn("Địa chỉ iPhone chưa mở được; đợi thêm một lúc rồi thử lại");
    }
    console.log(`\n\x1b[1;32m  KOTES đang chạy\x1b[0m`);
    console.log(`  Trên máy này:  ${local}`);
    if (publicUrl !== local) {
      console.log(`  Trên iPhone:   ${publicUrl}   (đã chép vào clipboard)`);
      console.log(
        "  Mở bằng Safari → Chia sẻ → Thêm vào Màn hình chính. Xem docs/INSTALL_IPHONE.md",
      );
      copyToClipboard(publicUrl);
    }
    console.log("  Tắt: Ctrl+C\n");
    // Trên máy tính luôn mở localhost: nhanh, không phụ thuộc đường hầm.
    if (!flag("no-open")) openBrowser(local);
  } else c.warn("Web chưa trả lời sau 2 phút; xem log ở trên");

  for (const p of children)
    p.on("exit", (code) => {
      if (code && code !== 0) c.warn(`Một tiến trình đã dừng (mã ${code}). Ctrl+C để thoát.`);
    });
}

main().catch((err) => {
  c.fail(err.message);
  process.exit(1);
});
