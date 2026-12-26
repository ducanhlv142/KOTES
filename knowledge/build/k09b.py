"""Xăm Quan Âm 100 thẻ và từ điển biểu tượng giấc mơ."""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import *
def tsv(name): return [l.split("\t") for l in (ROOT / "knowledge/curated" / name).read_text(encoding="utf-8").splitlines() if l and not l.startswith("#")]
RAW = {x["n"]: x for x in json.loads((ROOT / "knowledge/raw/xam-quan-am/tho.json").read_text(encoding="utf-8"))}
HANG = {"上签": "Thượng", "中签": "Trung", "下签": "Hạ"}
the = [{"n": int(n), "hang": HANG[RAW[int(n)]["hang"]], "tich": t, "tichHan": RAW[int(n)]["tich"], "tho": RAW[int(n)]["tho"], "y": y, "khuyen": k} for n, t, y, k in tsv("xam-quan-am.tsv")]
assert [t["n"] for t in the] == list(range(1, 101)) and all(len(t["tho"]) == 4 for t in the)
PID = "k09-xam-quan-am"
write({"id": PID, "version": "1.0.0", "domain": "K09", "title": "Xăm Quan Âm, 100 thẻ", "description": "Một trăm thẻ xăm Quan Âm: thơ chữ Hán, tích xưa, ý thơ và lời khuyên bằng tiếng Việt.", "license": "Thơ thuộc phạm vi công cộng; lời Việt KOTES biên soạn", "sources": [src("xam-quan-am"), COMPILED], "tables": {"the": the}, "entries": [
    entry(PID, "gioi-thieu", "Xăm Quan Âm", "Bộ thẻ xin ở chùa phổ biến nhất của người Hoa và nhiều chùa ở Việt Nam: 100 thẻ, mỗi thẻ bốn câu thơ bảy chữ gắn với một tích xưa, chia ba hạng thượng, trung, hạ.", "custom", ["xin xăm", "xăm quan âm", "chùa"], sources=[{"ref": "xam-quan-am"}], data={"table": "the"}, aliases=["quan âm linh thiêm", "xin xăm chùa"])]
    + [entry(PID, f"the-{t['n']:03d}", f"Thẻ {t['n']}: {t['tich']}", f"Hạng {t['hang'].lower()}. {t['y']}", "belief", ["xăm quan âm"], sources=[{"ref": "xam-quan-am"}], body="，".join(t["tho"][:2]) + "。\n" + "，".join(t["tho"][2:]) + f"。\n\nLời khuyên (KOTES viết): {t['khuyen']}") for t in the]})
PID = "k09-giai-mong"
mo = [{"id": i, "ten": n, "tu": k.split(";"), "danGian": d, "tamLy": p} for i, n, k, d, p in tsv("giai-mong.tsv")]
write({"id": PID, "version": "1.0.0", "domain": "K09", "title": "Biểu tượng giấc mơ", "description": f"{len(mo)} biểu tượng hay gặp trong giấc mơ: cách hiểu dân gian và góc nhìn tâm lý. Không gắn với con số.", "license": "KOTES biên soạn", "sources": [COMPILED], "tables": {"bieu-tuong": mo}, "entries": [entry(PID, m["id"], f"Mơ thấy {m['ten'][0].lower() + m['ten'][1:]}", f"Dân gian: {m['danGian']} Tâm lý: {m['tamLy']}", "belief", ["giấc mơ", "giải mộng"], aliases=[f"mơ thấy {k}" for k in m["tu"][:4]]) for m in mo]})
