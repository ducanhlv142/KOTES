import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import *
PID="k01-lich-phap"
CAN=[("Giáp","Mộc","dương"),("Ất","Mộc","âm"),("Bính","Hỏa","dương"),("Đinh","Hỏa","âm"),("Mậu","Thổ","dương"),("Kỷ","Thổ","âm"),("Canh","Kim","dương"),("Tân","Kim","âm"),("Nhâm","Thủy","dương"),("Quý","Thủy","âm")]
CHI=[("Tý","Thủy","dương","Chuột"),("Sửu","Thổ","âm","Trâu"),("Dần","Mộc","dương","Hổ"),("Mão","Mộc","âm","Mèo"),("Thìn","Thổ","dương","Rồng"),("Tỵ","Hỏa","âm","Rắn"),("Ngọ","Hỏa","dương","Ngựa"),("Mùi","Thổ","âm","Dê"),("Thân","Kim","dương","Khỉ"),("Dậu","Kim","âm","Gà"),("Tuất","Thổ","dương","Chó"),("Hợi","Thủy","âm","Lợn")]
NAP=["Hải Trung Kim","Lư Trung Hỏa","Đại Lâm Mộc","Lộ Bàng Thổ","Kiếm Phong Kim","Sơn Đầu Hỏa","Giản Hạ Thủy","Thành Đầu Thổ","Bạch Lạp Kim","Dương Liễu Mộc","Tuyền Trung Thủy","Ốc Thượng Thổ","Tích Lịch Hỏa","Tùng Bách Mộc","Trường Lưu Thủy","Sa Trung Kim","Sơn Hạ Hỏa","Bình Địa Mộc","Bích Thượng Thổ","Kim Bạch Kim","Phú Đăng Hỏa","Thiên Hà Thủy","Đại Trạch Thổ","Thoa Xuyến Kim","Tang Đố Mộc","Đại Khê Thủy","Sa Trung Thổ","Thiên Thượng Hỏa","Thạch Lựu Mộc","Đại Hải Thủy"]
GLOSS=["vàng trong biển","lửa trong lò","gỗ rừng lớn","đất ven đường","vàng mũi kiếm","lửa đỉnh núi","nước khe suối","đất trên thành","vàng chân đèn (sáp trắng)","gỗ cây dương liễu","nước trong giếng","đất trên mái nhà","lửa sấm sét","gỗ tùng bách","nước chảy dài","vàng trong cát","lửa dưới núi","gỗ đồng bằng","đất trên vách","vàng thếp","lửa ngọn đèn","nước sông trời (mưa)","đất đầm lớn","vàng trang sức (thoa xuyến)","gỗ cây dâu","nước khe lớn","đất trong cát","lửa trên trời","gỗ cây lựu","nước biển lớn"]
def cc(n): return f"{CAN[n%10][0]} {CHI[n%12][0]}"
nap=[{"pair":[cc(2*i),cc(2*i+1)],"name":NAP[i],"element":NAP[i].split()[-1],"gloss":GLOSS[i]} for i in range(30)]
TERMS=["Xuân phân","Thanh minh","Cốc vũ","Lập hạ","Tiểu mãn","Mang chủng","Hạ chí","Tiểu thử","Đại thử","Lập thu","Xử thử","Bạch lộ","Thu phân","Hàn lộ","Sương giáng","Lập đông","Tiểu tuyết","Đại tuyết","Đông chí","Tiểu hàn","Đại hàn","Lập xuân","Vũ thủy","Kinh trập"]
APPROX=["20–21/3","4–5/4","20–21/4","5–6/5","21–22/5","5–6/6","21–22/6","7–8/7","22–23/7","7–8/8","23–24/8","7–8/9","22–23/9","8–9/10","23–24/10","7–8/11","22–23/11","7–8/12","21–22/12","5–6/1","20–21/1","4–5/2","19–20/2","5–6/3"]
terms=[{"name":n,"longitude":i*15,"approxDate":APPROX[i],"kind":"trung khí" if i%2==0 else "tiết khí"} for i,n in enumerate(TERMS)]
LAW=src("blld-2019")
AMEND=src("luat-sua-doi-2026")
HND=src("ho-ngoc-duc")
holidays=[
 {"key":"tet-duong-lich","name":"Tết Dương lịch","calendar":"solar","date":"01/01","days":1,"locator":"Điều 112 khoản 1 điểm a","fromYear":2021},
 {"key":"tet-nguyen-dan","name":"Tết Âm lịch","calendar":"lunar","date":"quanh mùng 1 tháng Giêng","days":5,"locator":"Điều 112 khoản 1 điểm b","fromYear":2021,"note":"Thủ tướng quyết định cụ thể ngày nghỉ hằng năm (khoản 3)."},
 {"key":"giai-phong-mien-nam","name":"Ngày Chiến thắng","calendar":"solar","date":"30/04","days":1,"locator":"Điều 112 khoản 1 điểm c","fromYear":2021},
 {"key":"quoc-te-lao-dong","name":"Ngày Quốc tế lao động","calendar":"solar","date":"01/05","days":1,"locator":"Điều 112 khoản 1 điểm d","fromYear":2021},
 {"key":"quoc-khanh","name":"Quốc khánh","calendar":"solar","date":"02/09 và 01 ngày liền kề trước hoặc sau","days":2,"locator":"Điều 112 khoản 1 điểm đ","fromYear":2021},
 {"key":"gio-to-hung-vuong","name":"Ngày Giỗ Tổ Hùng Vương","calendar":"lunar","date":"10/03 âm lịch","days":1,"locator":"Điều 112 khoản 1 điểm e","fromYear":2021},
 {"key":"thuong-binh-liet-si","name":"Ngày Tổ quốc tri ân – Ngày Thương binh, liệt sĩ","calendar":"solar","date":"27/07","days":1,"source":"luat-sua-doi-2026","fromYear":2027},
 {"key":"van-hoa-viet-nam","name":"Ngày Văn hóa Việt Nam","calendar":"solar","date":"24/11","days":1,"source":"luat-sua-doi-2026","fromYear":2027},
]
E=lambda *a,**k: entry(PID,*a,**k)
entries=[
 E("am-lich-viet-nam","Âm lịch Việt Nam","Âm dương lịch: tháng bắt đầu từ ngày Sóc (trăng non), năm có 12 hoặc 13 tháng để khớp mùa. Ngày tháng tính bằng thiên văn theo giờ Việt Nam.","computed",["âm lịch","sóc","lịch pháp"],
   body="Mỗi tháng âm bắt đầu vào ngày có điểm Sóc (Mặt Trăng ở giữa Trái Đất và Mặt Trời). Tháng 11 âm luôn chứa ngày Đông chí. Năm âm có 12 tháng, hoặc 13 tháng khi giữa hai tháng 11 có 13 lần Sóc; khi đó tháng đầu tiên không chứa trung khí nào là tháng nhuận. KOTES tính toàn bộ bằng code (packages/core/src/lunar), có test hồi quy với các mốc đã biết.",sources=[{"ref":"ho-ngoc-duc"}]),
 E("mui-gio-utc7","Âm lịch Việt Nam tính theo UTC+7","Lịch Việt Nam lấy kinh tuyến 105° Đông (UTC+7), nên đôi khi lệch một ngày đầu tháng hoặc lệch cả Tết so với lịch Trung Quốc (UTC+8).","computed",["múi giờ","utc+7","tết lệch"],
   body="Thời điểm Sóc rơi sát nửa đêm thì ở UTC+7 và UTC+8 có thể khác ngày, kéo theo ngày mùng 1 khác nhau. Ví dụ hay được nhắc: miền Bắc dùng UTC+7 từ năm 1968 nên ăn Tết Mậu Thân ngày 29/1/1968, sớm hơn miền Nam (khi đó còn theo UTC+8) một ngày. Ngày âm trước năm 1968 có thể khác nhau tùy lịch đang dùng ở từng miền; KOTES dùng UTC+7 cho mọi năm.",sources=[{"ref":"ho-ngoc-duc"}]),
 E("thang-nhuan","Tháng nhuận","Năm âm có 13 tháng thì tháng đầu tiên sau tháng 11 năm trước không chứa trung khí là tháng nhuận, mang số của tháng liền trước.","computed",["nhuận","trung khí"],sources=[{"ref":"ho-ngoc-duc"}],
   body="Trung khí là 12 tiết khí có kinh độ Mặt Trời chia hết cho 30°. Một tháng âm thường chứa một trung khí; tháng không có trung khí được đặt là tháng nhuận. Ngày giỗ người mất trong tháng nhuận được cúng theo tập quán từng nhà (tháng thường, tháng nhuận nếu có, hoặc cả hai); KOTES để người dùng chọn."),
 E("can-chi","Thiên Can, Địa Chi và hoa giáp","Mười Can ghép với mười hai Chi thành chu kỳ 60 (lục thập hoa giáp), dùng để gọi tên năm, tháng, ngày, giờ.","computed",["can chi","hoa giáp","thiên can","địa chi"],
   body="Can và Chi cùng tiến một bước mỗi đơn vị nên chỉ ghép Can dương với Chi dương, Can âm với Chi âm, ra 60 cặp. Can Chi năm đổi vào Tết (theo lịch dân dụng Việt Nam) hoặc vào Lập xuân (trong Bát tự). Can Chi ngày nối tiếp liên tục, không phụ thuộc tháng. Đây là cách đánh số, không mang nghĩa tốt xấu tự thân."),
 E("ngu-hanh","Ngũ hành sinh khắc","Năm hành Kim, Mộc, Thủy, Hỏa, Thổ với vòng tương sinh (Mộc sinh Hỏa, Hỏa sinh Thổ, Thổ sinh Kim, Kim sinh Thủy, Thủy sinh Mộc) và tương khắc (Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim, Kim khắc Mộc).","belief",["ngũ hành","tương sinh","tương khắc"],
   body="Ngũ hành là hệ quan niệm triết học phương Đông dùng để phân loại và giải thích quan hệ giữa sự vật; không phải lý thuyết khoa học hiện đại. Trong KOTES, ngũ hành chỉ được dùng ở các mục huyền học và xem tuổi."),
 E("nap-am","Nạp âm lục thập hoa giáp","Mỗi hai năm liền nhau trong chu kỳ 60 có chung một 'mệnh' nạp âm như Hải Trung Kim, Lư Trung Hỏa… Đây là quan niệm dân gian, dùng khi xem tuổi.","belief",["nạp âm","mệnh","xem tuổi"],data={"note":"Xem bảng nap-am"}),
 E("tiet-khi","24 tiết khí","Năm thời tiết chia 24 phần theo kinh độ Mặt Trời, mỗi phần 15°. Đây là số liệu thiên văn; ngày dương gần như cố định, ngày âm thì thay đổi.","computed",["tiết khí","thời tiết","nông lịch"],
   body="Tiết khí xen kẽ tiết (kinh độ lẻ 15°) và trung khí (chia hết 30°). Lập xuân ở 315°, Xuân phân 0°, Hạ chí 90°, Thu phân 180°, Đông chí 270°. Tên tiết khí gốc từ vùng Hoàng Hà nên khí hậu thực tế ở Việt Nam, nhất là miền Nam, có thể không khớp tên gọi."),
 E("phan-biet","Phân biệt số liệu lịch pháp và tín ngưỡng","Ngày âm, tiết khí, Can Chi là kết quả tính toán; ngày tốt xấu, giờ hoàng đạo, sao hạn là quan niệm tín ngưỡng, các sách có thể khác nhau.","method",["phương pháp","nguồn"],
   body="KOTES tách hai loại: phần tính toán có test đối chiếu và có thể kiểm chứng; phần quan niệm được ghi rõ là quan niệm, nêu trường phái khi có khác biệt, không đưa ra kết luận chắc chắn về sức khỏe, tai nạn, tử vong hay tiền bạc."),
 E("nghi-le-luat","Ngày nghỉ lễ, Tết theo pháp luật","Người lao động được nghỉ hưởng nguyên lương 11 ngày lễ, Tết mỗi năm theo Điều 112 Bộ luật Lao động 2019; từ 01/3/2027 bổ sung ngày 27/7 và 24/11.","legal",["nghỉ lễ","luật lao động","ngày lễ"],
   body="Điều 112 khoản 1: Tết Dương lịch 01 ngày (01/01); Tết Âm lịch 05 ngày; Ngày Chiến thắng 01 ngày (30/4); Ngày Quốc tế lao động 01 ngày (01/5); Quốc khánh 02 ngày (02/9 và 01 ngày liền kề trước hoặc sau); Giỗ Tổ Hùng Vương 01 ngày (10/3 âm lịch). Khoản 3 giao Thủ tướng quyết định cụ thể ngày nghỉ Tết Âm lịch và Quốc khánh hằng năm. Theo luật sửa đổi thông qua ngày 21/11/2026 (hiệu lực 01/3/2027), bổ sung Ngày Tổ quốc tri ân – Ngày Thương binh, liệt sĩ (27/7) và Ngày Văn hóa Việt Nam (24/11). Lao động nước ngoài còn được nghỉ thêm 01 ngày Tết cổ truyền dân tộc và 01 ngày Quốc khánh của nước họ (khoản 2).",
   sources=[{"ref":"blld-2019","locator":"Điều 112"},{"ref":"luat-sua-doi-2026"}],jurisdiction="VN",effective_at="2021-01-01"),
 E("nghi-bu","Nghỉ bù khi trùng ngày nghỉ hằng tuần","Nếu ngày nghỉ hằng tuần trùng ngày lễ, Tết thì người lao động được nghỉ bù vào ngày làm việc kế tiếp.","legal",["nghỉ bù"],sources=[{"ref":"blld-2019","locator":"Điều 111 khoản 3"}],jurisdiction="VN",effective_at="2021-01-01"),
]
write({"id":PID,"version":"1.0.0","domain":"K01","title":"Lịch pháp Việt Nam","description":"Âm dương lịch Việt Nam (UTC+7), Can Chi, ngũ hành, nạp âm, 24 tiết khí, tháng nhuận và ngày nghỉ lễ theo pháp luật. Bảng ở đây được test đối chiếu với code tính lịch.","license":"Dữ liệu KOTES; văn bản luật thuộc phạm vi công cộng",
 "sources":[COMPILED,HND,LAW,AMEND],
 "tables":{"thien-can":[{"name":n,"element":e,"polarity":p} for n,e,p in CAN],"dia-chi":[{"name":n,"element":e,"polarity":p,"animal":a} for n,e,p,a in CHI],
   "nap-am":nap,"tiet-khi":terms,"nghi-le-luat":holidays,
   "tuong-sinh":{"Mộc":"Hỏa","Hỏa":"Thổ","Thổ":"Kim","Kim":"Thủy","Thủy":"Mộc"},"tuong-khac":{"Mộc":"Thổ","Thổ":"Thủy","Thủy":"Hỏa","Hỏa":"Kim","Kim":"Mộc"}},
 "entries":entries})
