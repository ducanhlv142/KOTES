"""Chu Dịch: quái từ, Đại Tượng, 384 hào từ (Hán văn + bản dịch Ngô Tất Tố + lời bình Chu Hy)."""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import *
PID = "k05-chu-dich"
Q = json.loads((ROOT / "knowledge/raw/kinh-dich/ngo-tat-to.json").read_text(encoding="utf-8"))
OLD = json.loads((OUT / "k05-kinh-dich.json").read_text(encoding="utf-8"))["tables"]["64-que"]
POS = ["Sơ", "Nhị", "Tam", "Tứ", "Ngũ", "Thượng"]
def hao_name(i, yang):
    so = "Cửu" if yang else "Lục"
    return f"{POS[i]} {so.lower()}" if i in (0, 5) else f"{so} {POS[i].lower()}"
REFS = [{"ref": "ngo-tat-to-kinh-dich"}, {"ref": "chu-dich-vo-anh-dien"}, {"ref": "i-ching-hexagrams"}]
entries = [entry(PID, "chu-co", "Chữ cổ trong bản dịch Ngô Tất Tố", "Bản dịch năm 1944 dùng nhiều chữ nay ít gặp: thửa là “của nó”, chưng là “ở, tại”, bui là “chỉ”, xéo là “giẫm”, khá là “có thể”, chót là “cuối”, càn là “làm bừa”.", "terminology", ["chữ cổ", "ngô tất tố", "kinh dịch"], body="Hanh: hanh thông. Trinh: chính đáng và bền. Hối: ăn năn. Lận (dịch là đáng tiếc, thẹn tiếc): việc nhỏ không hay. Cữu: lỗi. Hung: xấu. Cát: tốt. Lợi có thửa đi (lợi hữu du vãng): nên đi, nên làm.")]
for q in Q:
    o = OLD[q["n"] - 1]
    lines = [f"{hao_name(i, q['lines'][i])}: {h['nghia']}" for i, h in enumerate(q["hao"])]
    entries.append(entry(PID, f"que-{q['n']:02d}", f"Quẻ {q['n']}: {o['name']}", f"{q['thoan']['nghia']} Đại Tượng: {q['tuong']['nghia']}", "literature", ["kinh dịch", "hào từ", o["name"].lower()], sources=REFS, body=f"{q['thoan']['han']}\n{q['tuong']['han']}\n\n" + "\n".join(lines), aliases=[f"quẻ {o['name']}", f"quẻ số {q['n']}"]))
write({"id": PID, "version": "1.0.0", "domain": "K05", "title": "Chu Dịch, bản dịch Ngô Tất Tố", "description": "Quái từ, Đại Tượng và 384 hào từ của 64 quẻ: nguyên văn chữ Hán, bản dịch Ngô Tất Tố và lời bình Bản nghĩa của Chu Hy.", "license": "Phạm vi công cộng; quái từ chữ Hán theo bộ i-ching-hexagrams (CC BY 4.0)", "sources": [src("ngo-tat-to-kinh-dich"), src("chu-dich-vo-anh-dien"), src("i-ching-hexagrams"), COMPILED], "tables": {"que": Q}, "entries": entries})
