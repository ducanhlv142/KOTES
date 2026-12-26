"""Độ sáng (miếu, vượng, đắc, lợi, bình, bất, hãm) của sao Tử Vi theo cung."""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import *
PID = "k03-mieu-vuong"
RAW = json.loads((ROOT / "knowledge/raw/iztro/brightness.json").read_text(encoding="utf-8"))["stars"]
NAME = {"ziweiMaj": "Tử Vi", "tianjiMaj": "Thiên Cơ", "taiyangMaj": "Thái Dương", "wuquMaj": "Vũ Khúc", "tiantongMaj": "Thiên Đồng", "lianzhenMaj": "Liêm Trinh", "tianfuMaj": "Thiên Phủ", "taiyinMaj": "Thái Âm", "tanlangMaj": "Tham Lang", "jumenMaj": "Cự Môn", "tianxiangMaj": "Thiên Tướng", "tianliangMaj": "Thiên Lương", "qishaMaj": "Thất Sát", "pojunMaj": "Phá Quân", "wenchangMin": "Văn Xương", "wenquMin": "Văn Khúc", "huoxingMin": "Hỏa Tinh", "lingxingMin": "Linh Tinh", "qingyangMin": "Kình Dương", "tuoluoMin": "Đà La"}
LEVEL = {"miao": "Miếu", "wang": "Vượng", "de": "Đắc", "li": "Lợi", "ping": "Bình", "bu": "Bất", "xian": "Hãm", "": ""}
# Bảng gốc bắt đầu từ Dần; KOTES xếp theo chi 0 = Tý.
table = {NAME[k]: [LEVEL[v[(c - 2) % 12]] for c in range(12)] for k, v in RAW.items()}
IZ = [{"ref": "iztro"}]
CHI = "Tý Sửu Dần Mão Thìn Tỵ Ngọ Mùi Thân Dậu Tuất Hợi".split()
def where(star, level): return ", ".join(CHI[i] for i, x in enumerate(table[star]) if x == level) or "không có"
entries = [entry(PID, "do-sang", "Miếu, vượng, đắc, hãm là gì", "Cùng một sao nhưng đóng ở cung khác nhau thì sức mạnh khác nhau: miếu là sáng nhất, rồi vượng, đắc, lợi, bình, bất, và hãm là mờ nhất.", "belief", ["miếu vượng", "đắc hãm", "độ sáng"], sources=IZ, school="Bảng bảy bậc theo lối Trung Hoa; sách Việt thường gom còn bốn, năm bậc và có chỗ xếp khác", data={"table": "do-sang"}, aliases=["miếu vượng đắc hãm", "sao sáng sao tối"])]
for s in table:
    entries.append(entry(PID, slug(s), f"{s}: sáng ở đâu, mờ ở đâu", f"{s} miếu ở {where(s, 'Miếu')}; vượng ở {where(s, 'Vượng')}; hãm ở {where(s, 'Hãm')}.", "belief", ["miếu vượng", s.lower()], sources=IZ, school="Bảng bảy bậc theo lối Trung Hoa"))
write({"id": PID, "version": "1.0.0", "domain": "K03", "title": "Tử Vi: miếu vượng đắc hãm", "description": "Độ sáng của 14 chính tinh và 6 phụ tinh ở 12 cung.", "license": "MIT (iztro)", "sources": [src("iztro")], "tables": {"do-sang": table}, "entries": entries})
