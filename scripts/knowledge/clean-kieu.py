#!/usr/bin/env python3
"""Làm sạch văn bản Truyện Kiều cho gói k09-truyen-kieu.

Nguồn: truyen_kieu_data.txt trong https://github.com/duyet/truyenkieu-word2vec
(commit dd56f6e8a4075dbc55715da03c59862b197d712e, MIT; văn bản thơ thuộc phạm vi công cộng).

Dùng: python3 scripts/knowledge/clean-kieu.py duong-dan/truyen_kieu_data.txt > kieu.json

Các bước (in thống kê ra stderr để kiểm):
1. Bỏ 4 câu bị lặp (dòng 491–494 của file lặp lại câu 485–488).
2. Bỏ số dòng đầu câu ("1..", "9,,", "36 ").
3. Tách dòng dính hai câu (14 chữ) thành câu lục và câu bát.
4. Sửa lỗi gõ đã xác định, viết hoa đầu câu, chuẩn hóa Unicode NFC.
5. Kiểm: đủ 3.254 câu, câu lẻ 6 chữ, câu chẵn 8 chữ; mốc số dòng trong file khớp thứ tự.
"""
import json
import re
import sys
import unicodedata

TOK = re.compile(r"[^\s,.;:!?\"“”‘’()]+")
FIXES = {"đầụ": "đầu.", "ngồị": "ngồi.", "nàọ": "nào.", "ngườị": "người.", "dờỉ": "dời.",
         "vừạ": "vừa.", "-dôi": "đôi", "\\?": "?", " ?'": " ?", "'": ""}

raw = open(sys.argv[1], encoding="utf-8").read().splitlines()
del raw[490:494]
out, marks = [], []
for r in raw:
    m = re.match(r"^\s*(\d+)\s*[.,:;]*\s*", r)
    s = (r[m.end():] if m else r).strip()
    for a, b in FIXES.items():
        s = s.replace(a, b)
    s = re.sub(r"\s+([,.;:!?])", r"\1", s)
    s = re.sub(r"\s+", " ", s)
    if not s:
        continue
    words = list(TOK.finditer(s))
    if len(words) == 14:
        cut = words[6].start()
        first = s[:cut].rstrip(" .")
        out.append(first if first.endswith(",") else first + ",")
        s = s[cut:]
    out.append(s)
    if m:
        marks.append((int(m.group(1)), len(out)))

out = [unicodedata.normalize("NFC", s[0].upper() + s[1:]) for s in out]
bad_meter = [(i + 1, l) for i, l in enumerate(out) if len(TOK.findall(l)) != (6 if i % 2 == 0 else 8)]
mismatch = [(a, b) for a, b in marks if a != b]
print(f"{len(out)} câu; sai luật {len(bad_meter)}; mốc số dòng lệch {len(mismatch)}/{len(marks)}: {mismatch}",
      file=sys.stderr)
assert len(out) == 3254 and not bad_meter
json.dump(out, sys.stdout, ensure_ascii=False, indent=0)
