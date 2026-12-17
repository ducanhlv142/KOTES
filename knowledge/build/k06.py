import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import *
PID="k06-tarot"
E=lambda *a,**k: entry(PID,*a,**k)
MAJOR=["The Fool","The Magician","The High Priestess","The Empress","The Emperor","The Hierophant","The Lovers","The Chariot","Strength","The Hermit","Wheel of Fortune","Justice","The Hanged Man","Death","Temperance","The Devil","The Tower","The Star","The Moon","The Sun","Judgement","The World"]
SUITS=[("wands","Wands","Gậy","Lửa","hành động, đam mê, công việc"),("cups","Cups","Cốc","Nước","cảm xúc, tình cảm, quan hệ"),("swords","Swords","Kiếm","Khí","suy nghĩ, xung đột, sự thật"),("pentacles","Pentacles","Tiền","Đất","tiền bạc, vật chất, sức bền")]
RANKS=["Ace","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Page","Knight","Queen","King"]
cards=[{"id":f"major-{i}","nameEn":n,"arcana":"major","number":i} for i,n in enumerate(MAJOR)]
cards+=[{"id":f"{s}-{r+1}","nameEn":f"{rk} of {en}","arcana":"minor","suit":s,"number":r+1} for s,en,_,_,_ in SUITS for r,rk in enumerate(RANKS)]
SP=[{"id":"one","name":"Một lá","positions":["Thông điệp"]},{"id":"three","name":"Ba lá theo thời gian","positions":["Quá khứ","Hiện tại","Xu hướng tới"]},{"id":"love","name":"Ba lá tình cảm","positions":["Bạn","Người kia","Mối quan hệ"]},{"id":"choice","name":"Chọn giữa hai hướng","positions":["Hiện trạng","Hướng A","Hướng B","Lời khuyên"]},{"id":"celtic","name":"Celtic Cross","positions":["Hiện tại","Thử thách","Gốc rễ","Quá khứ gần","Mục tiêu","Tương lai gần","Bản thân","Môi trường","Hy vọng và nỗi sợ","Kết quả có thể"]}]
RWS=src("rws-1909")
entries=[
 E("cau-truc","Cấu trúc bộ Tarot 78 lá","22 lá Ẩn chính (Major Arcana) đánh số 0–21 và 56 lá Ẩn phụ (Minor Arcana) chia bốn bộ, mỗi bộ 14 lá: Át đến 10 và bốn lá hoàng gia.","method",["tarot","78 lá"],sources=[{"ref":"rws-1909"}]),
 E("an-chinh","Ẩn chính (Major Arcana)","Hai mươi hai lá từ The Fool đến The World, thường được đọc như các chặng lớn của một hành trình đời người.","belief",["major arcana"]),
 *[E("bo."+s,f"Bộ {vi} ({en})",f"Gắn với nguyên tố {el}: {th}.","belief",["minor arcana",vi.lower()]) for s,en,vi,el,th in SUITS],
 E("la-hoang-gia","Lá hoàng gia","Page (Tiểu Đồng), Knight (Hiệp Sĩ), Queen (Nữ Hoàng), King (Vua): thường đọc như người, vai trò hoặc mức trưởng thành của năng lượng bộ đó.","belief",["court cards"]),
 E("xuoi-nguoc","Lá xuôi và lá ngược","Nhiều người đọc lá ngược là năng lượng bị chặn, đảo chiều hoặc hướng vào trong; một số người không dùng lá ngược. KOTES ghi cả hai nghĩa.","method",["lá ngược"]),
 E("trai-bai","Các kiểu trải bài","Một lá cho thông điệp nhanh, ba lá cho dòng thời gian hoặc quan hệ, bốn lá chọn hướng, Celtic Cross mười lá cho tổng quan.","method",["trải bài","spread"],data=SP),
 E("to-hop","Đọc tổ hợp lá","Khi nhiều lá cùng bộ xuất hiện, chủ đề của bộ đó nổi lên; nhiều Ẩn chính thường được hiểu là việc lớn; nhiều lá hoàng gia gợi tới nhiều người liên quan.","belief",["tổ hợp"]),
 E("ban-quyen","Hình ảnh và nội dung","Ý nghĩa ngắn trong KOTES do KOTES tự viết; KOTES không dùng hình lá bài. Muốn thêm hình cần bộ tranh đã hết bản quyền hoặc có giấy phép.","method",["bản quyền"]),
]
write({"id":PID,"version":"1.0.0","domain":"K06","title":"Tarot","description":"Cấu trúc 78 lá (Rider–Waite–Smith), bốn bộ và nguyên tố, lá hoàng gia, lá ngược, các kiểu trải bài và cách đọc tổ hợp.","license":"Nội dung KOTES biên soạn","sources":[COMPILED,RWS],"tables":{"cards":cards,"spreads":SP},"entries":entries})
