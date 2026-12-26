"""Lịch vạn niên: việc nên làm, nên tránh theo ngày; 28 tú; ngày kiêng dân gian; Bành Tổ bách kỵ."""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import *
PID = "k01-lich-van-nien"
E = lambda *a, **k: entry(PID, *a, **k)
RAW = json.loads((ROOT / "knowledge/raw/lunar-javascript/day-yi-ji.json").read_text(encoding="utf-8"))
terms = []
for line in (ROOT / "knowledge/curated/viec-ngay.tsv").read_text(encoding="utf-8").splitlines():
    if line and not line.startswith("#"):
        zh, vi, en, ja, ko = line.split("\t")
        terms.append({"zh": zh, "vi": vi, "en": en, "ja": ja, "ko": ko})
idx = {t["zh"]: i for i, t in enumerate(terms)}
SKIP = {"求医", "探病", "针灸", "治病", "无"}
used = {x for k in ("yi", "ji") for m in RAW[k] for r in m for x in r}
terms_used = [t for t in terms if t["zh"] in used]
idx = {t["zh"]: i for i, t in enumerate(terms_used)}
assert used - set(idx) == SKIP, used - set(idx)
table = lambda k: [[[idx[x] for x in r if x not in SKIP] for r in m] for m in RAW[k]]

STARS = "角:Giác 亢:Cang 氐:Đê 房:Phòng 心:Tâm 尾:Vĩ 箕:Cơ 斗:Đẩu 牛:Ngưu 女:Nữ 虚:Hư 危:Nguy 室:Thất 壁:Bích 奎:Khuê 娄:Lâu 胃:Vị 昴:Mão 毕:Tất 觜:Chủy 参:Sâm 井:Tỉnh 鬼:Quỷ 柳:Liễu 星:Tinh 张:Trương 翼:Dực 轸:Chẩn"
stars = [{"zh": z, "vi": v, "good": RAW["xiuLuck"][z] == "吉"} for z, v in (s.split(":") for s in STARS.split())]
assert len(stars) == 28
PENGZU_CAN = ["Giáp: không mở kho, hao của", "Ất: không gieo trồng, khó bén rễ", "Bính: không sửa bếp, dễ gặp họa", "Đinh: không cắt tóc", "Mậu: không nhận ruộng đất, chủ không yên", "Kỷ: không phá khế ước, đôi bên thiệt", "Canh: không dệt vải, công cốc", "Tân: không ủ tương, chủ không được nếm", "Nhâm: không tháo nước, khó ngăn", "Quý: không kiện tụng, lý yếu gặp người mạnh"]
PENGZU_CHI = ["Tý: không gieo quẻ hỏi việc", "Sửu: không nhận chức xa", "Dần: không cúng tế ồn ào", "Mão: không đào giếng", "Thìn: không khóc lóc", "Tỵ: không đi xa", "Ngọ: không lợp mái", "Mùi: sách cũ ghi kiêng uống thuốc; KOTES không theo điều này, thuốc men nghe bác sĩ", "Thân: không kê giường", "Dậu: không tụ họp say sưa", "Tuất: không nuôi thêm chó", "Hợi: không cưới gả"]
DUONG_CONG = [[1, 13], [2, 11], [3, 9], [4, 7], [5, 5], [6, 3], [7, 8], [7, 29], [8, 27], [9, 25], [10, 23], [11, 21], [12, 19]]
LJ = [{"ref": "lunar-javascript"}]
entries = [
 E("nen-kieng", "Việc nên làm và nên tránh trong ngày", "Lịch vạn niên ghi cho mỗi ngày một danh sách việc nên làm (nghi) và nên tránh (kỵ), tra theo can chi của ngày và chi của tháng tính theo tiết khí.", "belief", ["nên kiêng", "ngày tốt", "hoàng lịch"], sources=LJ, data={"table": "nen"}, aliases=["nghi kỵ", "việc nên làm hôm nay", "việc kiêng hôm nay"], body="Có 12 tháng × 60 can chi = 720 tổ hợp. Các sách lịch chép không hoàn toàn giống nhau, nên coi là tục lệ để tham khảo. KOTES bỏ các mục chữa bệnh, thăm bệnh: việc khám chữa nên theo lịch hẹn của bác sĩ."),
 E("28-tu", "Nhị thập bát tú (28 sao)", "Mỗi ngày do một trong 28 sao trực, xoay vòng 28 ngày; dân gian coi 14 sao là tốt, 14 sao là xấu cho việc lớn.", "belief", ["28 tú", "nhị thập bát tú", "sao"], sources=LJ, data={"table": "28-tu"}, aliases=["nhị thập bát tú", "sao tốt sao xấu"]),
 E("tam-nuong", "Ngày Tam Nương", "Các ngày mùng 3, mùng 7, 13, 18, 22 và 27 âm lịch; nhiều nhà kiêng cưới hỏi, khai trương, động thổ.", "belief", ["tam nương", "ngày kiêng"], aliases=["tam nương sát"]),
 E("nguyet-ky", "Ngày Nguyệt Kỵ", "Mùng 5, 14 và 23 âm lịch. Câu quen: “Mùng năm, mười bốn, hai ba, đi chơi còn lỗ nữa là đi buôn”.", "belief", ["nguyệt kỵ", "ngày kiêng"], aliases=["mùng năm mười bốn hai ba"]),
 E("duong-cong", "Dương Công kỵ nhật", "Mười ba ngày trong năm âm lịch mà sách chọn ngày khuyên tránh việc lớn, bắt đầu từ 13 tháng Giêng rồi mỗi tháng lùi hai ngày.", "belief", ["dương công kỵ", "ngày kiêng"], data={"table": "duong-cong"}, aliases=["dương công kỵ nhật", "13 ngày dương công"]),
 E("xung-tuoi", "Ngày xung tuổi", "Ngày có địa chi đối với địa chi năm sinh, cách nhau sáu chi: Tý–Ngọ, Sửu–Mùi, Dần–Thân, Mão–Dậu, Thìn–Tuất, Tỵ–Hợi. Người mang tuổi đó thường tránh làm việc lớn trong ngày.", "belief", ["xung tuổi", "lục xung"], aliases=["ngày kỵ tuổi", "lục xung"]),
 E("banh-to", "Bành Tổ bách kỵ", "Mỗi can và mỗi chi của ngày có một điều kiêng theo lối cũ, phần lớn là việc nhà nông ngày trước.", "belief", ["bành tổ", "bách kỵ"], data={"table": "banh-to"}, aliases=["bành tổ bách kỵ nhật"]),
]
write({"id": PID, "version": "1.0.0", "domain": "K01", "title": "Lịch vạn niên: chọn ngày", "description": "Việc nên làm, nên tránh cho từng ngày (720 tổ hợp), 28 tú, Tam Nương, Nguyệt Kỵ, Dương Công kỵ nhật, Bành Tổ bách kỵ, ngày xung tuổi. Tục lệ để tham khảo.", "license": "MIT (bảng nên/kiêng, 28 tú); phần còn lại KOTES biên soạn", "sources": [COMPILED, src("lunar-javascript")],
 "tables": {"viec": terms_used, "nen": table("yi"), "kieng": table("ji"), "28-tu": stars, "duong-cong": DUONG_CONG, "banh-to": {"can": PENGZU_CAN, "chi": PENGZU_CHI}}, "entries": entries})
