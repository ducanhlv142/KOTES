import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import *
import json
PID="k09-dan-gian"
E=lambda *a,**k: entry(PID,*a,**k)
FOLK=src("van-hoc-dan-gian")
proverbs=json.load(open(PROCESSED/'proverbs.json'))
IDIOMS=[("Ăn cháo đá bát","Vô ơn với người đã giúp mình."),("Nước đổ đầu vịt","Nói mãi mà không vào."),("Đầu voi đuôi chuột","Khởi đầu to tát, kết thúc chẳng ra gì."),("Mò kim đáy bể","Việc tìm kiếm gần như không thể."),("Chó cắn áo rách","Đã khó lại gặp thêm khó."),("Một nắng hai sương","Vất vả, lam lũ."),("Thuận buồm xuôi gió","Mọi việc trôi chảy."),("Rút dây động rừng","Đụng một việc nhỏ ảnh hưởng nhiều việc lớn."),("Ếch ngồi đáy giếng","Hiểu biết hạn hẹp mà tưởng mình giỏi."),("Nước chảy đá mòn","Kiên trì thì việc khó cũng xong."),("Mẹ tròn con vuông","Sinh nở bình an."),("Ăn nên làm ra","Làm ăn phát đạt.")]
CADAO=["Công cha như núi Thái Sơn,\nNghĩa mẹ như nước trong nguồn chảy ra.\nMột lòng thờ mẹ kính cha,\nCho tròn chữ hiếu mới là đạo con.","Bầu ơi thương lấy bí cùng,\nTuy rằng khác giống nhưng chung một giàn.","Nhiễu điều phủ lấy giá gương,\nNgười trong một nước phải thương nhau cùng.","Ai ơi bưng bát cơm đầy,\nDẻo thơm một hạt, đắng cay muôn phần.","Tháng Giêng là tháng ăn chơi,\nTháng Hai trồng đậu, trồng khoai, trồng cà."]
STORIES=[("tai-ong-mat-ngua","Tái ông thất mã","Ông lão ở biên ải mất ngựa, ai cũng tiếc, ông bảo chưa biết là họa hay phúc; ngựa về dẫn theo ngựa tốt, rồi con trai ngã ngựa gãy chân nên thoát đi lính. Ý: họa phúc khó lường, chớ vội buồn vui."),("ngu-lang-chuc-nu","Ngưu Lang Chức Nữ","Chàng chăn trâu và nàng dệt vải bị ngăn cách bởi sông Ngân, mỗi năm gặp nhau vào đêm mùng 7 tháng 7 âm lịch; mưa ngâu tháng Bảy được coi là nước mắt của họ."),("con-rong-chau-tien","Con Rồng cháu Tiên","Lạc Long Quân và Âu Cơ sinh trăm trứng nở trăm con, năm mươi theo cha xuống biển, năm mươi theo mẹ lên núi; người Việt nhận mình là con Rồng cháu Tiên."),("banh-chung-banh-day","Sự tích bánh chưng bánh giầy","Lang Liêu làm bánh chưng vuông tượng đất, bánh giầy tròn tượng trời dâng vua cha và được truyền ngôi; giải thích tục gói bánh chưng ngày Tết."),("tao-quan","Sự tích Táo quân","Câu chuyện hai ông một bà gắn bó với bếp lửa, được Ngọc Hoàng phong làm Táo quân; gốc của lễ cúng 23 tháng Chạp.")]
DREAMS=[("ran","Mơ thấy rắn","Dân gian hay gắn với chuyện tình duyên hoặc người lạ; mỗi nơi giải một khác."),("rang-rung","Mơ rụng răng","Nhiều người coi là điềm liên quan người thân; tâm lý học thường giải là lo âu, sợ mất kiểm soát."),("nuoc","Mơ thấy nước","Nước trong được coi là tốt, nước đục là điềm lo; dân gian Việt hay gắn nước lớn với tiền bạc."),("nguoi-da-mat","Mơ thấy người đã mất","Thường được hiểu là nhớ thương, nhắc con cháu thắp hương hoặc sửa sang mộ phần.")]
entries=[
 *[E(f"tuc-ngu.{i+1}",p.rstrip("."),"Tục ngữ dân gian.","literature",["tục ngữ"],sources=[{"ref":"van-hoc-dan-gian"}]) for i,p in enumerate(proverbs)],
 *[E("thanh-ngu."+slug(a),a,b,"literature",["thành ngữ"],sources=[{"ref":"van-hoc-dan-gian"}]) for a,b in IDIOMS],
 *[E(f"ca-dao.{i+1}",c.split("\n")[0].rstrip(","),c,"literature",["ca dao"],sources=[{"ref":"van-hoc-dan-gian"}]) for i,c in enumerate(CADAO)],
 *[E("dien-tich."+k,t,s,"literature",["điển tích","sự tích"],sources=[{"ref":"van-hoc-dan-gian"}]) for k,t,s in STORIES],
 E("xin-xam","Văn hóa xin xăm","Người đi lễ chùa, đền khấn điều muốn hỏi, lắc ống thẻ cho một thẻ rơi ra rồi gieo keo âm dương xem thẻ có 'ứng' không; thẻ được đọc theo sách giải xăm của nơi đó.","custom",["xin xăm","gieo keo"],body="Mỗi đền chùa có bộ thẻ và sách giải riêng (phổ biến là xăm Quan Âm 100 thẻ). Bộ 36 thẻ trong KOTES là nội dung tự soạn, không thay cho thẻ của nơi thờ tự nào. Đây là sinh hoạt tín ngưỡng, kết quả chỉ để tham khảo."),
 E("boi-kieu","Bói Kiều","Thú chơi chữ của người xưa: khấn rồi giở ngẫu nhiên Truyện Kiều, lấy câu thơ gặp được để đoán việc. KOTES rút ngẫu nhiên một cặp lục bát trong toàn văn 3.254 câu.","custom",["bói kiều","truyện kiều"],body="Lời khấn quen thuộc nhắc tới Từ Hải, Giác Duyên và Thúy Kiều. Đây là trò chơi văn chương, không nên dùng để quyết định việc hệ trọng."),
 *[E("giai-mong."+k,t,s+" Đây là quan niệm dân gian, không phải chẩn đoán.","belief",["giải mộng","giấc mơ"]) for k,t,s in DREAMS],
]
write({"id":PID,"version":"1.0.0","domain":"K09","title":"Tri thức dân gian","description":"Tục ngữ (khớp với câu in ở chân tờ lịch), thành ngữ, ca dao, điển tích, văn hóa xin xăm, bói Kiều và giải mộng dân gian.","license":"Văn học dân gian thuộc phạm vi công cộng; lời giải thích do KOTES biên soạn","sources":[COMPILED,FOLK],"tables":{"tuc-ngu-chan-lich":proverbs},"entries":entries})

# Truyện Kiều toàn văn
lines=json.load(open(PROCESSED/'kieu-lines.json'))
tones=json.load(open(ROOT/'knowledge/curated/kieu-tones.json'))
ND=src("nguyen-du")
DS=src("truyenkieu-word2vec")
EK=lambda *a,**k: entry("k09-truyen-kieu",*a,**k)
write({"id":"k09-truyen-kieu","version":"1.0.0","domain":"K09","title":"Truyện Kiều (toàn văn)","description":"Toàn văn 3.254 câu lục bát Truyện Kiều của Nguyễn Du, dùng cho tra cứu và bói Kiều. Kèm bảng ý thuận/nghịch KOTES đánh dấu cho một số cặp câu.","license":"Văn bản thuộc phạm vi công cộng",
 "sources":[COMPILED,ND,DS],
 "tables":{"y-cau":{"note":"Số câu lục (lẻ) → ý KOTES đánh dấu: good thuận, neutral lưng chừng, bad buồn. Các cặp khác chưa đánh dấu.","tones":tones}},
 "entries":[EK("tac-pham","Truyện Kiều","Truyện thơ lục bát 3.254 câu của Nguyễn Du, kể đời Thúy Kiều qua mười lăm năm lưu lạc; dựa trên cốt truyện Kim Vân Kiều truyện của Thanh Tâm Tài Nhân.","literature",["truyện kiều","nguyễn du"],sources=[{"ref":"nguyen-du"}]),
            EK("van-ban","Văn bản dùng trong KOTES","Bản quốc ngữ lấy từ kho dữ liệu mở, đã làm sạch và kiểm đủ 3.254 câu, câu lục 6 chữ, câu bát 8 chữ. Có thể khác một vài chữ so với bản in bạn đang đọc.","method",["văn bản","dị bản"],sources=[{"ref":"truyenkieu-word2vec"}])],
 "texts":[{"id":"toan-van","title":"Truyện Kiều","source":"truyenkieu-word2vec","lines":lines}]})
