#!/usr/bin/env python3
"""Pipeline dựng kho tri thức KOTES, chạy lại được, có checkpoint.

    python3 scripts/knowledge/pipeline.py              # chạy các bước có đầu vào đổi
    python3 scripts/knowledge/pipeline.py --force      # chạy lại tất cả
    python3 scripts/knowledge/pipeline.py --resume     # tiếp từ bước lỗi lần trước
    python3 scripts/knowledge/pipeline.py --only build # một bước
    python3 scripts/knowledge/pipeline.py --verify-urls  # kiểm URL nguồn còn truy cập được

Các bước: acquire → clean → export → build → stamp → validate → eval → report.

- acquire: tải file gốc theo `acquire` trong knowledge/manifests/sources.json; file có sẵn
  khớp sha256 thì bỏ qua; thử lại có giãn cách; sai checksum thì dừng.
- clean: Truyện Kiều gốc → knowledge/processed/kieu-lines.json.
- export: tục ngữ từ packages/core → knowledge/processed/proverbs.json.
- build: chạy knowledge/build/k01.py … k10.py → knowledge-packs/*.json.
- stamp, validate, eval, report: gọi `pnpm knowledge …`.

Mỗi bước lưu hash đầu vào trong knowledge/.state/state.json; đầu vào không đổi thì bỏ qua.
Lỗi ghi vào knowledge/.state/pipeline.log. Không gọi dịch vụ trả phí nào.
"""
import argparse
import hashlib
import json
import subprocess
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
K = ROOT / "knowledge"
STATE_DIR = K / ".state"
STATE = STATE_DIR / "state.json"
LOG = STATE_DIR / "pipeline.log"
STAGES = ["acquire", "clean", "export", "build", "stamp", "validate", "eval", "report"]
RATE_LIMIT_S = 1.0


def log(msg):
    STATE_DIR.mkdir(exist_ok=True)
    line = f"{datetime.now(timezone.utc).isoformat(timespec='seconds')} {msg}"
    print(line)
    with LOG.open("a", encoding="utf-8") as f:
        f.write(line + "\n")


def sha256(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def hash_inputs(paths):
    h = hashlib.sha256()
    for p in sorted(str(x) for x in paths):
        path = Path(p)
        h.update(p.encode())
        h.update(sha256(path).encode() if path.exists() else b"missing")
    return h.hexdigest()


def files(*globs):
    out = []
    for g in globs:
        out += [p for p in ROOT.glob(g) if p.is_file() and "__pycache__" not in p.parts]
    return out


def manifest():
    return json.loads((K / "manifests" / "sources.json").read_text(encoding="utf-8"))["sources"]


def fetch(url, retries=3):
    for attempt in range(retries + 1):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return r.read()
        except Exception as err:  # mạng chập chờn: thử lại có giãn cách
            if attempt == retries:
                raise
            wait = RATE_LIMIT_S * 2 ** attempt
            log(f"acquire: lỗi {err}; thử lại sau {wait:.0f}s")
            time.sleep(wait)


def run(cmd):
    log("$ " + " ".join(cmd))
    subprocess.run(cmd, cwd=ROOT, check=True)


# Mỗi bước: (hàm chạy, danh sách file đầu vào để tính hash; None = luôn chạy)
def stage_acquire():
    for s in manifest():
        a = s.get("acquire")
        if not a:
            continue
        dest = K / a["path"]
        if dest.exists() and sha256(dest) == a["sha256"]:
            log(f"acquire: {a['path']} không đổi, bỏ qua")
            continue
        data = fetch(a["url"])
        got = hashlib.sha256(data).hexdigest()
        if got != a["sha256"]:
            raise RuntimeError(f"{a['url']}: sha256 {got} khác {a['sha256']} (nguồn đã đổi, cần xem lại)")
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        log(f"acquire: đã tải {a['path']}")
        time.sleep(RATE_LIMIT_S)


def stage_clean():
    out = K / "processed" / "kieu-lines.json"
    out.parent.mkdir(exist_ok=True)
    with out.open("w", encoding="utf-8") as f:
        subprocess.run([sys.executable, "-I", str(K / "build" / "clean_kieu.py"),
                        str(K / "raw" / "truyen-kieu" / "truyen_kieu_data.txt")], stdout=f, check=True)


def stage_export():
    run(["pnpm", "-s", "knowledge", "export-proverbs", "knowledge/processed/proverbs.json"])


def stage_build():
    for f in sorted((K / "build").glob("k[0-9][0-9]*.py")):
        run([sys.executable, str(f)])


STEPS = {
    "acquire": (stage_acquire, lambda: files("knowledge/manifests/sources.json", "knowledge/raw/**/*")),
    "clean": (stage_clean, lambda: files("knowledge/raw/**/*", "knowledge/build/clean_kieu.py")),
    "export": (stage_export, lambda: files("packages/core/src/proverbs.ts")),
    "build": (stage_build, lambda: files("knowledge/build/*.py", "knowledge/manifests/sources.json", "knowledge/raw/**/*",
                                         "knowledge/curated/*", "knowledge/processed/*")),
    "stamp": (lambda: run(["pnpm", "-s", "knowledge", "stamp"]), None),
    "validate": (lambda: run(["pnpm", "-s", "knowledge", "check"]), None),
    "eval": (lambda: run(["pnpm", "-s", "knowledge", "eval"]), None),
    "report": (lambda: run(["pnpm", "-s", "knowledge", "report"]), None),
}


def verify_urls():
    """Kiểm URL nguồn (HEAD, có giãn cách). Chỉ ghi kết quả; người kiểm cập nhật danh mục nguồn."""
    results = {}
    for s in manifest():
        url = s.get("url")
        if not url:
            continue
        try:
            req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "KOTES-knowledge"})
            with urllib.request.urlopen(req, timeout=30) as r:
                results[s["id"]] = {"url": url, "status": r.status}
        except Exception as err:
            results[s["id"]] = {"url": url, "error": str(err)}
        log(f"verify: {s['id']}: {results[s['id']]}")
        time.sleep(RATE_LIMIT_S)
    STATE_DIR.mkdir(exist_ok=True)
    (STATE_DIR / "verify.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--resume", action="store_true")
    ap.add_argument("--only", choices=STAGES)
    ap.add_argument("--verify-urls", action="store_true")
    args = ap.parse_args()
    if args.verify_urls:
        verify_urls()
        return
    state = json.loads(STATE.read_text()) if STATE.exists() else {}
    stages = [args.only] if args.only else STAGES
    if args.resume and state.get("failed") in STAGES:
        stages = STAGES[STAGES.index(state["failed"]):]
    for name in stages:
        fn, inputs = STEPS[name]
        digest = hash_inputs(inputs()) if inputs else None
        if digest and not args.force and state.get("stages", {}).get(name) == digest:
            log(f"{name}: đầu vào không đổi, bỏ qua")
            continue
        try:
            fn()
        except Exception as err:
            state["failed"] = name
            STATE_DIR.mkdir(exist_ok=True)
            STATE.write_text(json.dumps(state, indent=2))
            log(f"{name}: LỖI {err}")
            sys.exit(1)
        if inputs:  # hash lại sau khi chạy (bước có thể sinh chính file đầu vào)
            state.setdefault("stages", {})[name] = hash_inputs(inputs())
        state.pop("failed", None)
        STATE_DIR.mkdir(exist_ok=True)
        STATE.write_text(json.dumps(state, indent=2))
        log(f"{name}: xong")


if __name__ == "__main__":
    main()
