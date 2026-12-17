import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import *
PID="k03-tu-vi"
E=lambda *a,**k: entry(PID,*a,**k)
CHI=["Tý","Sửu","Dần","Mão","Thìn","Tỵ","Ngọ","Mùi","Thân","Dậu","Tuất","Hợi"]
CAN=["Giáp","Ất","Bính","Đinh","Mậu","Kỷ","Canh","Tân","Nhâm","Quý"]
REF=src("tu-vi-quy-tac-pho-bien")
tables={
 "cung-thu-tu":{"note":"Từ cung Mệnh đi ngược chiều kim đồng hồ","list":["Mệnh","Huynh Đệ","Phu Thê","Tử Tức","Tài Bạch","Tật Ách","Thiên Di","Nô Bộc","Quan Lộc","Điền Trạch","Phúc Đức","Phụ Mẫu"]},
 "an-menh-than":{"rule":"Khởi tháng Giêng tại Dần, đếm thuận tới tháng sinh; từ đó khởi giờ Tý, đếm nghịch tới giờ sinh là Mệnh, đếm thuận là Thân.","monthStart":"Dần"},
 "ngu-ho-don":{"note":"Can của cung Dần theo can năm","Giáp":"Bính","Kỷ":"Bính","Ất":"Mậu","Canh":"Mậu","Bính":"Canh","Tân":"Canh","Đinh":"Nhâm","Nhâm":"Nhâm","Mậu":"Giáp","Quý":"Giáp"},
 "cuc":{"note":"Theo hành nạp âm của Can Chi cung Mệnh","Thủy":2,"Mộc":3,"Kim":4,"Thổ":5,"Hỏa":6},
 "an-tu-vi":{"rule":"Tìm số x nhỏ nhất để (ngày sinh + x) chia hết cho cục; thương số q. Từ Dần (đếm là 1) đi thuận q − 1 cung; x lẻ thì lùi x cung, x chẵn thì tiến x cung.","examples":[{"cuc":2,"day":1,"cung":"Sửu"},{"cuc":2,"day":2,"cung":"Dần"},{"cuc":3,"day":1,"cung":"Thìn"},{"cuc":3,"day":2,"cung":"Sửu"},{"cuc":4,"day":1,"cung":"Hợi"},{"cuc":6,"day":1,"cung":"Dậu"}]},
 "chinh-tinh-tu-vi":{"note":"Độ lệch so với cung Tử Vi, đi ngược chiều","Tử Vi":0,"Thiên Cơ":-1,"Thái Dương":-3,"Vũ Khúc":-4,"Thiên Đồng":-5,"Liêm Trinh":-8},
 "chinh-tinh-thien-phu":{"note":"Thiên Phủ đối xứng Tử Vi qua trục Dần–Thân (vị trí Phủ = 4 − Tử, mod 12); các sao sau đi thuận","Thiên Phủ":0,"Thái Âm":1,"Tham Lang":2,"Cự Môn":3,"Thiên Tướng":4,"Thiên Lương":5,"Thất Sát":6,"Phá Quân":10},
 "loc-ton":{"Giáp":"Dần","Ất":"Mão","Bính":"Tỵ","Mậu":"Tỵ","Đinh":"Ngọ","Kỷ":"Ngọ","Canh":"Thân","Tân":"Dậu","Nhâm":"Hợi","Quý":"Tý","note":"Kình Dương đứng trước Lộc Tồn một cung, Đà La đứng sau một cung"},
 "khoi-viet":{"school":"Cách phổ biến trong sách Việt","Giáp":["Sửu","Mùi"],"Mậu":["Sửu","Mùi"],"Ất":["Tý","Thân"],"Kỷ":["Tý","Thân"],"Bính":["Hợi","Dậu"],"Đinh":["Hợi","Dậu"],"Canh":["Ngọ","Dần"],"Tân":["Ngọ","Dần"],"Nhâm":["Mão","Tỵ"],"Quý":["Mão","Tỵ"]},
 "theo-thang":{"Tả Phù":{"start":"Thìn","dir":1},"Hữu Bật":{"start":"Tuất","dir":-1}},
 "theo-gio":{"Văn Xương":{"start":"Tuất","dir":-1},"Văn Khúc":{"start":"Thìn","dir":1},"Địa Kiếp":{"start":"Hợi","dir":1},"Địa Không":{"start":"Hợi","dir":-1}},
 "tu-hoa":{"order":["Hóa Lộc","Hóa Quyền","Hóa Khoa","Hóa Kỵ"],"school":"Cách phổ biến; can Nhâm có sách cho Thiên Phủ hóa Khoa thay Tả Phù, can Canh có sách khác ở Hóa Khoa và Hóa Kỵ",
   "Giáp":["Liêm Trinh","Phá Quân","Vũ Khúc","Thái Dương"],"Ất":["Thiên Cơ","Thiên Lương","Tử Vi","Thái Âm"],"Bính":["Thiên Đồng","Thiên Cơ","Văn Xương","Liêm Trinh"],"Đinh":["Thái Âm","Thiên Đồng","Thiên Cơ","Cự Môn"],"Mậu":["Tham Lang","Thái Âm","Hữu Bật","Thiên Cơ"],"Kỷ":["Vũ Khúc","Tham Lang","Thiên Lương","Văn Khúc"],"Canh":["Thái Dương","Vũ Khúc","Thái Âm","Thiên Đồng"],"Tân":["Cự Môn","Thái Dương","Văn Khúc","Văn Xương"],"Nhâm":["Thiên Lương","Tử Vi","Tả Phù","Vũ Khúc"],"Quý":["Phá Quân","Cự Môn","Thái Âm","Tham Lang"]},
 "triet":{"Giáp":["Thân","Dậu"],"Kỷ":["Thân","Dậu"],"Ất":["Ngọ","Mùi"],"Canh":["Ngọ","Mùi"],"Bính":["Thìn","Tỵ"],"Tân":["Thìn","Tỵ"],"Đinh":["Dần","Mão"],"Nhâm":["Dần","Mão"],"Mậu":["Tý","Sửu"],"Quý":["Tý","Sửu"]},
 "tuan":{"rule":"Hai cung đứng ngay sau tuần giáp chứa năm sinh: tuần Giáp Tý không vong ở Tuất Hợi, Giáp Tuất ở Thân Dậu, Giáp Thân ở Ngọ Mùi, Giáp Ngọ ở Thìn Tỵ, Giáp Thìn ở Dần Mão, Giáp Dần ở Tý Sửu.","Giáp Tý":["Tuất","Hợi"],"Giáp Tuất":["Thân","Dậu"],"Giáp Thân":["Ngọ","Mùi"],"Giáp Ngọ":["Thìn","Tỵ"],"Giáp Thìn":["Dần","Mão"],"Giáp Dần":["Tý","Sửu"]},
 "trang-sinh":{"order":["Tràng Sinh","Mộc Dục","Quan Đới","Lâm Quan","Đế Vượng","Suy","Bệnh","Tử","Mộ","Tuyệt","Thai","Dưỡng"],"start":{"Thủy":"Thân","Thổ":"Thân","Mộc":"Hợi","Kim":"Tỵ","Hỏa":"Dần"},"direction":"Dương nam, âm nữ đi thuận; âm nam, dương nữ đi nghịch"},
 "bac-si":{"order":["Bác Sĩ","Lực Sĩ","Thanh Long","Tiểu Hao","Tướng Quân","Tấu Thư","Phi Liêm","Hỷ Thần","Bệnh Phù","Đại Hao","Phục Binh","Quan Phủ"],"start":"Lộc Tồn","direction":"Cùng chiều đại vận"},
 "thai-tue":{"order":["Thái Tuế","Thiếu Dương","Tang Môn","Thiếu Âm","Quan Phù","Tử Phù","Tuế Phá","Long Đức","Bạch Hổ","Phúc Đức","Điếu Khách","Trực Phù"],"start":"Chi năm sinh","direction":"Luôn đi thuận"},
 "theo-tam-hop":{"note":"Theo nhóm tam hợp của chi năm sinh",
   "Thân Tý Thìn":{"Thiên Mã":"Dần","Đào Hoa":"Dậu","Hỏa Tinh khởi":"Dần","Linh Tinh khởi":"Tuất","Tiểu vận khởi":"Tuất"},
   "Tỵ Dậu Sửu":{"Thiên Mã":"Hợi","Đào Hoa":"Ngọ","Hỏa Tinh khởi":"Mão","Linh Tinh khởi":"Tuất","Tiểu vận khởi":"Mùi"},
   "Dần Ngọ Tuất":{"Thiên Mã":"Thân","Đào Hoa":"Mão","Hỏa Tinh khởi":"Sửu","Linh Tinh khởi":"Mão","Tiểu vận khởi":"Thìn"},
   "Hợi Mão Mùi":{"Thiên Mã":"Tỵ","Đào Hoa":"Tý","Hỏa Tinh khởi":"Dậu","Linh Tinh khởi":"Tuất","Tiểu vận khởi":"Sửu"}},
 "hoa-linh":{"school":"Cách thường gặp trong sách Tử Vi tiếng Việt; sách Trung Hoa phổ biến cho cả Hỏa và Linh đi thuận với bảng khởi khác","rule":"Khởi giờ Tý tại cung theo nhóm tam hợp; dương nam, âm nữ: Hỏa Tinh thuận, Linh Tinh nghịch; âm nam, dương nữ: Hỏa nghịch, Linh thuận."},
 "hong-loan":{"rule":"Khởi Tý tại Mão, đếm nghịch tới chi năm sinh; Thiên Hỷ ở cung xung chiếu."},
 "dai-van":{"rule":"Khởi từ cung Mệnh với số cục làm tuổi đầu; dương nam, âm nữ đi thuận, âm nam, dương nữ đi nghịch; mỗi cung 10 năm."},
 "tieu-van":{"rule":"Một tuổi khởi tại cung theo nhóm tam hợp (bảng theo-tam-hop), nam đi thuận, nữ đi nghịch, mỗi năm một cung."},
}
MAIN={"Tử Vi":"Đế tinh, tượng người đứng đầu, ưa được phù tá.","Thiên Cơ":"Mưu trí, linh hoạt, hay suy tính.","Thái Dương":"Mặt Trời, tượng sự rộng rãi, danh tiếng, người cha.","Vũ Khúc":"Tài tinh, cương quyết, thiên về tiền bạc và hành động.","Thiên Đồng":"Phúc tinh, hiền hòa, thích an nhàn.","Liêm Trinh":"Mạnh mẽ, thẳng, có khi nóng nảy.","Thiên Phủ":"Kho lẫm, tượng sự ổn định, giữ của.","Thái Âm":"Mặt Trăng, tượng sự dịu dàng, điền sản, người mẹ.","Tham Lang":"Ham muốn, giao tế rộng, đa tài.","Cự Môn":"Ám tinh, chủ lời nói, thị phi, tranh luận.","Thiên Tướng":"Ấn tinh, chính trực, hay giúp người.","Thiên Lương":"Ấm tinh, che chở, tượng người lớn tuổi, thầy thuốc.","Thất Sát":"Tướng tinh, quyết đoán, ưa thay đổi.","Phá Quân":"Hao tinh, phá cũ dựng mới, mạo hiểm."}
entries=[
 E("tong-quan","Tử Vi Đẩu Số là gì","Môn lập lá số 12 cung theo năm, tháng, ngày, giờ sinh âm lịch và giới tính, rồi an hơn một trăm sao vào các cung để luận tính cách và vận hạn. Đây là quan niệm huyền học, không có cơ sở khoa học.","belief",["tử vi","lá số"],body="KOTES chỉ dùng phần an sao làm dữ liệu; lời luận do AI hoặc mẫu soạn sẵn diễn đạt mềm, không phán chắc chuyện sức khỏe, tai nạn, tử vong hay tiền bạc."),
 E("quy-tac-an-sao","Quy tắc lập lá số","An Mệnh, Thân; định cục theo nạp âm cung Mệnh; an Tử Vi theo cục và ngày sinh; an chòm Tử Vi, chòm Thiên Phủ; rồi các phụ tinh theo can năm, chi năm, tháng, giờ.","method",["an sao","quy tắc"],sources=[{"ref":"tu-vi-quy-tac-pho-bien"}],body="Bảng chi tiết nằm trong phần tables của gói này và được test đối chiếu với code buildChart."),
 E("12-cung","Mười hai cung","Mệnh, Huynh Đệ, Phu Thê, Tử Tức, Tài Bạch, Tật Ách, Thiên Di, Nô Bộc, Quan Lộc, Điền Trạch, Phúc Đức, Phụ Mẫu; mỗi cung tượng một mặt đời sống.","belief",["cung"],data=tables["cung-thu-tu"]["list"]),
 *[E("chinh-tinh."+slug(k),k,v+" Đây là ý tượng truyền thống, tốt xấu còn tùy vị trí và sao đi kèm.","belief",["chính tinh"]) for k,v in MAIN.items()],
 E("tu-hoa","Tứ hóa","Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ gắn vào bốn sao theo can năm sinh; tượng sự thuận lợi, quyền lực, danh tiếng và trở ngại.","belief",["tứ hóa"],school="Một số can có dị bản giữa các sách",sources=[{"ref":"tu-vi-quy-tac-pho-bien"}]),
 E("tuan-triet","Tuần, Triệt","Tuần không và Triệt không là hai cặp cung 'trống' theo can chi năm sinh; theo sách, sao ở đó bị giảm tác dụng.","belief",["tuần","triệt"],sources=[{"ref":"tu-vi-quy-tac-pho-bien"}]),
 E("van-han","Đại vận và tiểu vận","Đại vận mỗi cung 10 năm, khởi từ cung Mệnh với tuổi bằng số cục; tiểu vận mỗi năm một cung.","method",["đại vận","tiểu vận"],sources=[{"ref":"tu-vi-quy-tac-pho-bien"}]),
 E("vong-sao","Các vòng sao","Vòng Tràng Sinh (12 sao theo cục), vòng Bác Sĩ (theo Lộc Tồn), vòng Thái Tuế (theo chi năm) đi qua đủ 12 cung.","method",["tràng sinh","thái tuế","bác sĩ"],sources=[{"ref":"tu-vi-quy-tac-pho-bien"}]),
 E("to-hop-sao","Một số tổ hợp sao hay được nhắc","Tử Phủ (Tử Vi, Thiên Phủ), Sát Phá Tham (Thất Sát, Phá Quân, Tham Lang), Cơ Nguyệt Đồng Lương (Thiên Cơ, Thái Âm, Thiên Đồng, Thiên Lương), Cự Nhật (Cự Môn, Thái Dương), Nhật Nguyệt.","belief",["tổ hợp","cách cục"],body="Mỗi tổ hợp được sách mô tả như một khuynh hướng (ổn định, biến động, nghiên cứu, ăn nói…). Ý nghĩa thay đổi theo cung, theo độ sáng và sao đi kèm; KOTES chưa tự động nhận diện cách cục."),
 E("truong-phai","Khác biệt giữa các trường phái","Sách Tử Vi Việt và Trung Hoa khác nhau ở cách an một số sao (Hỏa Linh, Khôi Việt, Tứ Hóa can Canh và Nhâm), cách xử lý tháng nhuận, giờ Tý và bảng độ sáng.","method",["trường phái"],sources=[{"ref":"tu-vi-quy-tac-pho-bien"}],body="KOTES ghi trường phái đang dùng ở từng bảng (trường school) và không trộn hai cách trong cùng một lá số."),
 E("bao-phu","Phần Tử Vi KOTES chưa bao phủ","Chưa có độ sáng miếu, vượng, đắc, hãm; chưa có nhóm sao nhỏ (Thiên Khốc, Thiên Hư, Long Trì, Phượng Các, Tam Thai, Bát Tọa, Ân Quang, Thiên Quý, Cô Thần, Quả Tú…), lưu niên, Mệnh chủ, Thân chủ, nhận diện cách cục.","method",["bao phủ","giới hạn"],body="Chi tiết trong docs/knowledge/tu-vi-coverage.md. Độ sáng sao khác nhau nhiều giữa các sách nên cần chọn một nguồn cụ thể có quyền dùng trước khi đưa vào."),
]
write({"id":PID,"version":"1.0.0","domain":"K03","title":"Tử Vi Đẩu Số","description":"Bảng quy tắc an sao (tách khỏi luận giải), ý tượng chính tinh, tứ hóa, Tuần Triệt, các vòng sao, vận hạn, khác biệt trường phái và báo cáo phần chưa bao phủ.","license":"Nội dung KOTES biên soạn; quy tắc tổng hợp",
 "sources":[COMPILED,REF],"tables":tables,"entries":entries})
