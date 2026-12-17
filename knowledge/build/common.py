"""Hàm dùng chung cho các script dựng gói tri thức (knowledge/build/k01.py … k10.py).

Script chỉ sinh nội dung. Checksum, updatedAt và kiểm định do `pnpm knowledge stamp|check`
làm sau đó (xem scripts/knowledge/pipeline.py).
"""
import json
import re as _re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "knowledge-packs"
PROCESSED = ROOT / "knowledge" / "processed"
_MANIFEST = json.loads((ROOT / "knowledge" / "manifests" / "sources.json").read_text(encoding="utf-8"))
_SOURCES = {s["id"]: s for s in _MANIFEST["sources"]}
# Trường chỉ dùng cho pipeline, không chép vào gói.
_PIPELINE_ONLY = {"acquire"}


def src(source_id):
    """Thông tin nguồn lấy từ danh mục nguồn (knowledge/manifests/sources.json)."""
    s = _SOURCES[source_id]
    return {k: v for k, v in s.items() if k not in _PIPELINE_ONLY}


COMPILED = src("kotes-bien-soan")


def entry(pid, slug, title, summary, nature, tags=(), body=None, region=None, variants=None,
          school=None, sources=None, data=None, aliases=None, confidence=None, review=None,
          jurisdiction=None, effective_at=None):
    e = {"id": f"{pid}.{slug}", "title": title, "summary": summary, "nature": nature, "tags": list(tags),
         "authored": "source" if sources else "compiled", "sources": sources or []}
    if body: e["body"] = body
    if region: e["region"] = region
    if variants: e["variants"] = [{"region": r, "text": t} for r, t in variants]
    if school: e["school"] = school
    if aliases: e["aliases"] = list(aliases)
    if jurisdiction: e["jurisdiction"] = jurisdiction
    if effective_at: e["effectiveAt"] = effective_at
    # Độ tin cậy: verified = có test đối chiếu với code hoặc văn bản gốc; sourced = lấy từ nguồn
    # nêu rõ nhưng chưa kiểm độc lập; unverified = KOTES biên soạn; disputed = các phái khác nhau.
    e["confidence"] = confidence or ("verified" if nature == "computed" else
                                     "disputed" if school else
                                     "sourced" if sources else "unverified")
    # Chưa có chuyên gia nào rà soát nội dung; mục tính toán thì đã được test máy kiểm.
    e["review"] = review or ("machine-checked" if nature == "computed" else "unreviewed")
    if data is not None: e["data"] = data
    return e


def write(pack):
    pack.setdefault("format", "kotes-knowledge-pack")
    pack.setdefault("schemaVersion", 1)
    pack.setdefault("language", "vi")
    ids = [e["id"] for e in pack.get("entries", [])]
    assert len(ids) == len(set(ids)), "trùng id"
    order = ["format", "schemaVersion", "id", "version", "domain", "title", "description", "language",
             "license", "sources", "tables", "entries", "texts"]
    p = {k: pack[k] for k in order if k in pack}
    old = OUT / f"{pack['id']}.json"
    # Giữ checksum và updatedAt cũ để bước stamp biết mục nào thật sự đổi.
    if old.exists():
        prev = json.loads(old.read_text(encoding="utf-8"))
        for k in ("updatedAt", "checksum"):
            if k in prev: p[k] = prev[k]
        prev_entries = {e["id"]: e for e in prev.get("entries", [])}
        for e in p.get("entries", []):
            if "checksum" in prev_entries.get(e["id"], {}):
                e["checksum"] = prev_entries[e["id"]]["checksum"]
    old.write_text(json.dumps(p, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(pack["id"], len(pack.get("entries", [])), "mục", list(pack.get("tables", {}).keys()))


def slug(s):
    s = unicodedata.normalize("NFD", s).replace("đ", "d").replace("Đ", "D")
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").lower()
    return _re.sub(r"[^a-z0-9]+", "-", s).strip("-")
