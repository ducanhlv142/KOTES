import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import *
PID="k07-phong-thuy"
E=lambda *a,**k: entry(PID,*a,**k)
NOTE="Đây là hệ thống quan niệm văn hóa, không phải kết luận khoa học; dùng để tham khảo."
# Bảng Bát Trạch viết tay theo số quái (độc lập với code, test đối chiếu)
BT={
 "1":{"Sinh Khí":"Đông Nam","Thiên Y":"Đông","Diên Niên":"Nam","Phục Vị":"Bắc","Họa Hại":"Tây","Ngũ Quỷ":"Đông Bắc","Lục Sát":"Tây Bắc","Tuyệt Mệnh":"Tây Nam"},
 "2":{"Sinh Khí":"Đông Bắc","Thiên Y":"Tây","Diên Niên":"Tây Bắc","Phục Vị":"Tây Nam","Họa Hại":"Đông","Ngũ Quỷ":"Đông Nam","Lục Sát":"Nam","Tuyệt Mệnh":"Bắc"},
 "3":{"Sinh Khí":"Nam","Thiên Y":"Bắc","Diên Niên":"Đông Nam","Phục Vị":"Đông","Họa Hại":"Tây Nam","Ngũ Quỷ":"Tây Bắc","Lục Sát":"Đông Bắc","Tuyệt Mệnh":"Tây"},
 "4":{"Sinh Khí":"Bắc","Thiên Y":"Nam","Diên Niên":"Đông","Phục Vị":"Đông Nam","Họa Hại":"Tây Bắc","Ngũ Quỷ":"Tây Nam","Lục Sát":"Tây","Tuyệt Mệnh":"Đông Bắc"},
 "6":{"Sinh Khí":"Tây","Thiên Y":"Đông Bắc","Diên Niên":"Tây Nam","Phục Vị":"Tây Bắc","Họa Hại":"Đông Nam","Ngũ Quỷ":"Đông","Lục Sát":"Bắc","Tuyệt Mệnh":"Nam"},
 "7":{"Sinh Khí":"Tây Bắc","Thiên Y":"Tây Nam","Diên Niên":"Đông Bắc","Phục Vị":"Tây","Họa Hại":"Bắc","Ngũ Quỷ":"Nam","Lục Sát":"Đông Nam","Tuyệt Mệnh":"Đông"},
 "8":{"Sinh Khí":"Tây Nam","Thiên Y":"Tây Bắc","Diên Niên":"Tây","Phục Vị":"Đông Bắc","Họa Hại":"Nam","Ngũ Quỷ":"Bắc","Lục Sát":"Đông","Tuyệt Mệnh":"Đông Nam"},
 "9":{"Sinh Khí":"Đông","Thiên Y":"Đông Nam","Diên Niên":"Bắc","Phục Vị":"Nam","Họa Hại":"Đông Bắc","Ngũ Quỷ":"Tây","Lục Sát":"Tây Nam","Tuyệt Mệnh":"Tây Bắc"},
}
KUA_EX=[{"year":1990,"gender":"male","kua":1,"cung":"Khảm"},{"year":1990,"gender":"female","kua":8,"cung":"Cấn"},{"year":2000,"gender":"male","kua":9,"cung":"Ly"},{"year":2000,"gender":"female","kua":6,"cung":"Càn"},{"year":1986,"gender":"male","kua":5,"note":"số 5 nam về Khôn (2)","cung":"Khôn"},{"year":1995,"gender":"male","kua":5,"cung":"Khôn"}]
tables={
 "cung-phi-cong-thuc":{"male":"11 − (năm âm lịch mod 9), quy về 1–9; 5 thành 2 (Khôn)","female":"(năm âm lịch mod 9) + 4, quy về 1–9; 5 thành 8 (Cấn)","examples":KUA_EX},
 "so-quai":{"1":"Khảm","2":"Khôn","3":"Chấn","4":"Tốn","6":"Càn","7":"Đoài","8":"Cấn","9":"Ly"},
 "dong-tay-tu":{"Đông tứ":[1,3,4,9],"Tây tứ":[2,6,7,8]},
 "bat-trach":BT,
 "du-nien":{"order":["Sinh Khí","Ngũ Quỷ","Diên Niên","Lục Sát","Họa Hại","Thiên Y","Tuyệt Mệnh","Phục Vị"],"flip":["trên","giữa","dưới","giữa","trên","giữa","dưới","giữa"],"good":["Sinh Khí","Thiên Y","Diên Niên","Phục Vị"]},
 "tam-tai":{"Thân Tý Thìn":["Dần","Mão","Thìn"],"Dần Ngọ Tuất":["Thân","Dậu","Tuất"],"Tỵ Dậu Sửu":["Hợi","Tý","Sửu"],"Hợi Mão Mùi":["Tỵ","Ngọ","Mùi"]},
 "kim-lau":{"rule":"Tuổi mụ chia 9","1":"Kim Lâu Thân","3":"Kim Lâu Thê","6":"Kim Lâu Tử","8":"Kim Lâu Lục Súc"},
 "hoang-oc":{"order":["Nhất Cát","Nhì Nghi","Tam Địa Sát","Tứ Tấn Tài","Ngũ Thọ Tử","Lục Hoang Ốc"],"good":["Nhất Cát","Nhì Nghi","Tứ Tấn Tài"],"examples":[{"age":10,"cung":"Nhất Cát"},{"age":20,"cung":"Nhì Nghi"},{"age":35,"cung":"Nhì Nghi"},{"age":41,"cung":"Ngũ Thọ Tử"},{"age":60,"cung":"Lục Hoang Ốc"}]},
 "cuu-dieu":{"male":["La Hầu","Thổ Tú","Thủy Diệu","Thái Bạch","Thái Dương","Vân Hớn","Kế Đô","Thái Âm","Mộc Đức"],"female":["Kế Đô","Vân Hớn","Mộc Đức","Thái Âm","Thổ Tú","La Hầu","Thái Dương","Thái Bạch","Thủy Diệu"],"rule":"Tuổi mụ 10 ứng sao đầu danh sách, mỗi năm một sao, vòng 9"},
 "luc-hop":[["Tý","Sửu"],["Dần","Hợi"],["Mão","Tuất"],["Thìn","Dậu"],["Tỵ","Thân"],["Ngọ","Mùi"]],
 "tam-hop":[["Thân","Tý","Thìn"],["Dần","Ngọ","Tuất"],["Tỵ","Dậu","Sửu"],["Hợi","Mão","Mùi"]],
 "luc-xung":[["Tý","Ngọ"],["Sửu","Mùi"],["Dần","Thân"],["Mão","Dậu"],["Thìn","Tuất"],["Tỵ","Hợi"]],
 "luc-hai":[["Tý","Mùi"],["Sửu","Ngọ"],["Dần","Tỵ"],["Mão","Thìn"],["Thân","Hợi"],["Dậu","Tuất"]],
}
entries=[
 E("bat-trach","Bát Trạch","Chia người theo cung phi (số quái) thành Đông tứ mệnh và Tây tứ mệnh, mỗi người có bốn hướng tốt (Sinh Khí, Thiên Y, Diên Niên, Phục Vị) và bốn hướng xấu (Tuyệt Mệnh, Ngũ Quỷ, Lục Sát, Họa Hại).","belief",["bát trạch","hướng nhà"],body=NOTE+" Sách khác nhau ở mốc đổi năm (Tết hay Lập xuân); KOTES dùng năm âm lịch.",school="Bát Trạch Minh Cảnh"),
 E("cung-phi","Cung phi","Số quái tính từ năm sinh âm lịch và giới tính, ứng với một trong tám quẻ; dùng trong Bát Trạch và xem hợp tuổi vợ chồng.","method",["cung phi","số quái"]),
 E("phuong-huong","Phương hướng trong phong thủy","Tám hướng theo phương vị Hậu Thiên: Khảm Bắc, Ly Nam, Chấn Đông, Đoài Tây, Càn Tây Bắc, Khôn Tây Nam, Cấn Đông Bắc, Tốn Đông Nam. Hướng nhà thường đo theo hướng cửa chính nhìn ra.","method",["phương hướng"]),
 E("tam-tai","Tam Tai","Ba năm liên tiếp được cho là kém thuận theo nhóm tam hợp của tuổi; nhiều người tránh làm việc lớn trong các năm này.","belief",["tam tai","hạn"],body=NOTE),
 E("kim-lau","Kim Lâu","Tuổi mụ chia 9 dư 1, 3, 6, 8 được cho là phạm Kim Lâu, thường xét khi cưới hỏi (tuổi cô dâu) và làm nhà.","belief",["kim lâu","cưới hỏi"],body=NOTE+" Một số nơi chỉ xét Kim Lâu cho cô dâu, nơi khác xét cả hai."),
 E("hoang-oc","Hoang Ốc","Vòng sáu cung (Nhất Cát, Nhì Nghi, Tam Địa Sát, Tứ Tấn Tài, Ngũ Thọ Tử, Lục Hoang Ốc) theo tuổi mụ, dùng khi xem tuổi làm nhà.","belief",["hoang ốc","làm nhà"],body=NOTE),
 E("cuu-dieu","Cửu Diệu (sao hạn)","Chín sao luân phiên chiếu mệnh mỗi năm theo tuổi mụ và giới tính; La Hầu, Kế Đô, Thái Bạch thường bị coi là xấu, Thái Dương, Thái Âm, Mộc Đức là tốt.","belief",["sao hạn","cửu diệu"],body=NOTE+" KOTES không khuyến khích chi tiền cúng giải hạn."),
 E("hop-xung","Lục hợp, tam hợp, xung, hại","Quan hệ giữa các Địa Chi dùng khi xem tuổi hợp: tam hợp và lục hợp được coi là tốt; lục xung và lục hại là kém.","belief",["hợp tuổi","xung"],body=NOTE),
 E("xem-ngay","Các phương pháp xem ngày giờ","Ngày hoàng đạo/hắc đạo theo 12 thần, 12 trực, giờ hoàng đạo, Lục Diệu (Khổng Minh), ngày kỵ như Tam Nương, Nguyệt Kỵ, Dương Công Kỵ Nhật.","belief",["xem ngày","hoàng đạo"],body=NOTE+" Các sách đôi khi cho kết quả trái nhau cho cùng một ngày."),
]
write({"id":PID,"version":"1.0.0","domain":"K07","title":"Phong thủy và xem tuổi","description":"Bát Trạch và cung phi, phương hướng, Tam Tai, Kim Lâu, Hoang Ốc, Cửu Diệu, hợp xung Địa Chi, xem ngày giờ. Tất cả là quan niệm văn hóa, không phải kết luận khoa học.","license":"Nội dung KOTES biên soạn","sources":[COMPILED],"tables":tables,"entries":entries})
