import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import *
PID="k08-than-so"
E=lambda *a,**k: entry(PID,*a,**k)
pyth={chr(65+i):(i%9)+1 for i in range(26)}
chal={"A":1,"I":1,"J":1,"Q":1,"Y":1,"B":2,"K":2,"R":2,"C":3,"G":3,"L":3,"S":3,"D":4,"M":4,"T":4,"E":5,"H":5,"N":5,"X":5,"U":6,"V":6,"W":6,"O":7,"Z":7,"F":8,"P":8}
MEAN={"1":"Tự lập, khởi xướng, dẫn đầu.","2":"Hợp tác, nhạy cảm, hòa giải.","3":"Biểu đạt, sáng tạo, vui vẻ.","4":"Ổn định, kỷ luật, xây nền.","5":"Tự do, thay đổi, trải nghiệm.","6":"Trách nhiệm, chăm sóc, gia đình.","7":"Suy ngẫm, tìm hiểu, nội tâm.","8":"Thành tựu, quản lý, vật chất.","9":"Bao dung, phụng sự, khép chu kỳ.","11":"Trực giác, truyền cảm hứng (số chủ đạo).","22":"Kiến tạo lớn (số chủ đạo).","33":"Chữa lành, dạy dỗ (số chủ đạo)."}
tables={"pythagoras":pyth,"chaldean":chal,"so-chu-dao":[11,22,33],"y-nghia":MEAN,
 "vi-du-duong-doi":[{"date":"1996-02-29","lifePath":2,"note":"29 rút gọn giữ 11; 11 + 2 + 7 (1996 → 25 → 7) = 20 → 2"},{"date":"2000-01-01","lifePath":4}]}
entries=[
 E("pythagoras","Thần số học Pythagoras","Gán chữ cái A–Z cho số 1–9 theo vòng, rút gọn tổng về một chữ số, giữ số chủ đạo 11, 22, 33. Ngày sinh cho Số đường đời.","method",["pythagoras","đường đời"],body="Tên tiếng Việt được bỏ dấu trước khi tính. Có nhiều cách cộng (cộng từng phần ngày, tháng, năm hay cộng hết chữ số) nên kết quả có khi khác nhau giữa các trang."),
 E("chaldean","Thần số học Chaldean","Hệ cổ hơn, gán số 1–8 theo âm (không dùng 9 cho chữ cái), xét cả tổng ghép trước khi rút gọn.","method",["chaldean"]),
 E("y-nghia-so","Ý nghĩa các con số","Mỗi số 1–9 và số chủ đạo được gán một khuynh hướng tính cách; đây là quan niệm, không có cơ sở khoa học.","belief",["ý nghĩa số"],data=MEAN),
 E("nam-ca-nhan","Năm cá nhân","Cộng ngày, tháng sinh với năm đang xét rồi rút gọn; chu kỳ 9 năm từ khởi đầu (1) đến kết thúc (9).","method",["năm cá nhân","chu kỳ"]),
]
write({"id":PID,"version":"1.0.0","domain":"K08","title":"Thần số học","description":"Hai hệ Pythagoras và Chaldean, bảng chữ cái, số chủ đạo, ý nghĩa các con số và chu kỳ năm cá nhân.","license":"Nội dung KOTES biên soạn","sources":[COMPILED],"tables":tables,"entries":entries})
