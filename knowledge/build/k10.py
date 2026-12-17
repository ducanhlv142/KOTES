import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import *
PID="k10-tuong-hinh"
E=lambda *a,**k: entry(PID,*a,**k)
LIMIT="KOTES không dùng ngoại hình để suy đoán bệnh tật, trí thông minh, đạo đức, khả năng phạm tội hay đặc điểm nhạy cảm (dân tộc, tôn giáo, xu hướng tính dục…); ảnh chỉ để AI mô tả theo thuật ngữ truyền thống, không lưu."
tables={"pham-vi-cam":["bệnh tật, sức khỏe","trí thông minh","đạo đức, nhân cách xấu tốt","khả năng phạm tội","dân tộc, chủng tộc","tôn giáo","xu hướng tính dục","tuổi thọ, cái chết"],
 "chi-tay":{"duong":["Sinh đạo (đường đời)","Trí đạo (đường trí tuệ)","Tâm đạo (đường tình cảm)","Đường định mệnh (sự nghiệp)","Đường Mặt Trời (danh tiếng)"],"go":["Gò Kim Tinh (gốc ngón cái)","Gò Mộc Tinh (gốc ngón trỏ)","Gò Thổ Tinh (gốc ngón giữa)","Gò Thái Dương (gốc ngón áp út)","Gò Thủy Tinh (gốc ngón út)","Gò Thái Âm (mép bàn tay dưới ngón út)","Gò Hỏa Tinh"]},
 "tuong-mat":{"tam-dinh":["Thượng đình (trán)","Trung đình (từ chân mày tới đầu mũi)","Hạ đình (từ đầu mũi tới cằm)"],"ngu-quan":["Mày","Mắt","Mũi","Miệng","Tai"],"thap-nhi-cung":["Mệnh cung (ấn đường)","Tài bạch (mũi)","Huynh đệ (mày)","Điền trạch (mí mắt)","Nam nữ (dưới mắt)","Nô bộc (cằm)","Thê thiếp (đuôi mắt)","Tật ách (sơn căn)","Thiên di (hai bên trán)","Quan lộc (giữa trán)","Phúc đức (trên mày)","Phụ mẫu (trán trên)"]}}
entries=[
 E("pham-vi","Phạm vi và giới hạn","Mục xem qua ảnh chỉ mô tả bằng thuật ngữ truyền thống, mang tính giải trí. "+LIMIT,"method",["giới hạn","an toàn"],data=tables["pham-vi-cam"]),
 E("chi-tay","Thuật ngữ xem chỉ tay","Các đường chính (Sinh đạo, Trí đạo, Tâm đạo, đường định mệnh) và các gò dưới gốc ngón tay mang tên hành tinh theo truyền thống phương Tây.","terminology",["chỉ tay"],body="Truyền thống cho rằng đường dài, rõ là tốt, đứt đoạn là thay đổi; đây là quan niệm, không phải đánh giá sức khỏe. "+LIMIT),
 E("tuong-mat","Thuật ngữ nhân tướng học","Tam đình (ba phần khuôn mặt), ngũ quan (mày, mắt, mũi, miệng, tai) và mười hai cung trên mặt.","terminology",["tướng mặt","nhân tướng"],body="Nhân tướng học là quan niệm cổ, không có cơ sở khoa học; việc đánh giá người qua khuôn mặt dễ dẫn tới định kiến. "+LIMIT),
 E("ba-ca-phe","Xem bã cà phê","Đọc hình dạng bã cà phê còn lại trong tách sau khi úp ngược, phổ biến ở Thổ Nhĩ Kỳ, Hy Lạp, Trung Đông.","terminology",["bã cà phê"],body="Hình được gọi theo vật quen thuộc (chim, cây, đường đi); ý nghĩa do người đọc liên tưởng."),
]
write({"id":PID,"version":"1.0.0","domain":"K10","title":"Thuật ngữ xem qua hình ảnh","description":"Thuật ngữ truyền thống về chỉ tay, nhân tướng, bã cà phê và các giới hạn KOTES áp dụng khi xem qua ảnh.","license":"Nội dung KOTES biên soạn","sources":[COMPILED],"tables":tables,"entries":entries})
