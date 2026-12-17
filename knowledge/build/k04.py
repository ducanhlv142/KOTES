import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import *
PID="k04-bat-tu"
E=lambda *a,**k: entry(PID,*a,**k)
tables={
 "tang-can":{"note":"Can chính đứng đầu","Tý":["Quý"],"Sửu":["Kỷ","Quý","Tân"],"Dần":["Giáp","Bính","Mậu"],"Mão":["Ất"],"Thìn":["Mậu","Ất","Quý"],"Tỵ":["Bính","Mậu","Canh"],"Ngọ":["Đinh","Kỷ"],"Mùi":["Kỷ","Đinh","Ất"],"Thân":["Canh","Nhâm","Mậu"],"Dậu":["Tân"],"Tuất":["Mậu","Tân","Đinh"],"Hợi":["Nhâm","Giáp"]},
 "thap-than":{"note":"Quan hệ của can khác với nhật chủ: [cùng âm dương, khác âm dương]","cùng hành":["Tỷ Kiên","Kiếp Tài"],"ta sinh":["Thực Thần","Thương Quan"],"ta khắc":["Thiên Tài","Chính Tài"],"khắc ta":["Thất Sát","Chính Quan"],"sinh ta":["Thiên Ấn","Chính Ấn"]},
 "vi-du-thap-than":[{"day":"Giáp","other":"Giáp","god":"Tỷ Kiên"},{"day":"Giáp","other":"Ất","god":"Kiếp Tài"},{"day":"Giáp","other":"Bính","god":"Thực Thần"},{"day":"Giáp","other":"Đinh","god":"Thương Quan"},{"day":"Giáp","other":"Mậu","god":"Thiên Tài"},{"day":"Giáp","other":"Kỷ","god":"Chính Tài"},{"day":"Giáp","other":"Canh","god":"Thất Sát"},{"day":"Giáp","other":"Tân","god":"Chính Quan"},{"day":"Giáp","other":"Nhâm","god":"Thiên Ấn"},{"day":"Giáp","other":"Quý","god":"Chính Ấn"},{"day":"Quý","other":"Mậu","god":"Chính Quan"},{"day":"Bính","other":"Canh","god":"Thiên Tài"}],
 "ngu-ho-don":{"note":"Can tháng Dần theo can năm","Giáp":"Bính","Kỷ":"Bính","Ất":"Mậu","Canh":"Mậu","Bính":"Canh","Tân":"Canh","Đinh":"Nhâm","Nhâm":"Nhâm","Mậu":"Giáp","Quý":"Giáp"},
 "ngu-thu-don":{"note":"Can giờ Tý theo can ngày","Giáp":"Giáp","Kỷ":"Giáp","Ất":"Bính","Canh":"Bính","Bính":"Mậu","Tân":"Mậu","Đinh":"Canh","Nhâm":"Canh","Mậu":"Nhâm","Quý":"Nhâm"},
 "thang-tiet":{"note":"Tháng Bát tự bắt đầu ở tiết (kinh độ Mặt Trời)","Dần":315,"Mão":345,"Thìn":15,"Tỵ":45,"Ngọ":75,"Mùi":105,"Thân":135,"Dậu":165,"Tuất":195,"Hợi":225,"Tý":255,"Sửu":285},
}
GODS={"Tỷ Kiên":"Ngang hàng cùng tính: anh em, bạn bè, sự tự lập.","Kiếp Tài":"Ngang hàng khác tính: cạnh tranh, chia sẻ tài lộc.","Thực Thần":"Ta sinh cùng tính: hưởng thụ, sáng tạo, nói năng ôn hòa.","Thương Quan":"Ta sinh khác tính: tài năng bộc lộ, phá lệ.","Thiên Tài":"Ta khắc cùng tính: tiền bạc linh hoạt, cơ hội.","Chính Tài":"Ta khắc khác tính: tiền bạc ổn định, chăm chỉ.","Thất Sát":"Khắc ta cùng tính: áp lực, quyết đoán.","Chính Quan":"Khắc ta khác tính: kỷ luật, danh dự, chức vụ.","Thiên Ấn":"Sinh ta cùng tính: học thuật riêng, trực giác.","Chính Ấn":"Sinh ta khác tính: che chở, học vấn, mẹ."}
entries=[
 E("tu-tru","Tứ trụ","Bốn cặp Can Chi của năm, tháng, ngày, giờ sinh. Năm đổi ở Lập xuân, tháng theo tiết, ngày theo Can Chi liên tục, giờ chia 12 canh giờ.","method",["tứ trụ","bát tự"],body="Đây là phần tính toán (có thể kiểm chứng); luận đoán dựa trên tứ trụ là quan niệm huyền học."),
 E("nhat-chu","Nhật chủ","Can của trụ ngày, xem như 'bản thân' người đó; các can khác được gọi tên theo quan hệ với nhật chủ (thập thần).","belief",["nhật chủ"]),
 E("tang-can","Tàng can","Mỗi Địa Chi chứa một đến ba Thiên Can ẩn; can chính mạnh nhất. Dùng khi cân nhắc ngũ hành và thập thần.","method",["tàng can"],data=tables["tang-can"]),
 *[E("thap-than."+slug(k),k,v,"belief",["thập thần"]) for k,v in GODS.items()],
 E("dai-van","Đại vận Bát tự","Dương nam, âm nữ đi thuận từ trụ tháng; âm nam, dương nữ đi nghịch. Số ngày từ lúc sinh tới tiết kế tiếp (hoặc tiết trước) chia 3 ra tuổi khởi vận, mỗi vận 10 năm.","method",["đại vận"],body="Một số sách làm tròn tuổi khởi vận theo năm, KOTES giữ tới tháng."),
 E("dung-than","Dụng thần theo các trường phái","Dụng thần là hành cần bổ sung cho lá số cân bằng. Các cách thường nói: phù ức (nâng hành yếu, nén hành mạnh), điều hậu (điều hòa nóng lạnh theo mùa sinh), thông quan (hành trung gian khi hai hành đối khắc), tòng cách (thuận theo hành quá vượng).","belief",["dụng thần","trường phái"],body="Các phái kết luận khác nhau cho cùng một lá số, nên KOTES chưa tự xác định dụng thần; chỉ đếm ngũ hành và liệt kê thập thần."),
]
write({"id":PID,"version":"1.0.0","domain":"K04","title":"Bát Tự và Tứ Trụ","description":"Tứ trụ, nhật chủ, tàng can, thập thần, quy tắc can tháng và can giờ, đại vận và các cách xác định dụng thần.","license":"Nội dung KOTES biên soạn","sources":[COMPILED],"tables":tables,"entries":entries})
