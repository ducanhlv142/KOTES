# Nguồn dữ liệu

Danh mục nguồn duy nhất là `knowledge/manifests/sources.json`. Gói tri thức chép thông tin nguồn từ đó khi build; `pnpm knowledge:check` báo lỗi nếu gói lệch danh mục. Báo cáo trạng thái hiện tại: [COVERAGE.md](COVERAGE.md#nguồn).

## Thứ tự ưu tiên

1. Cơ quan nhà nước (văn bản luật, trang của bộ, ngành, địa phương).
2. Tổ chức quốc tế có thẩm quyền.
3. Tiêu chuẩn, tài liệu chính thức.
4. Nhà phát hành dữ liệu.
5. Nghiên cứu khoa học đã công bố.
6. Bộ dữ liệu mở có giấy phép rõ ràng.
7. Tài liệu cộng đồng đáng tin cậy.

Nội dung do AI tự viết không được coi là kiến thức thực tế: phần KOTES biên soạn luôn mang `authored: "compiled"` và `confidence: "unverified"` cho tới khi có nguồn hoặc chuyên gia rà soát.

## Các nguồn đang dùng

| Nguồn | Loại | Dùng cho | Cách xác minh |
|---|---|---|---|
| Bộ luật Lao động 45/2019/QH14, Điều 111, 112 | Luật (cấp 1) | Ngày nghỉ lễ, nghỉ bù | Đối chiếu Điều 112 khoản 1 trên trang phổ biến pháp luật TP Cần Thơ, ngày 2026-12-17 |
| Luật sửa đổi Bộ luật Lao động… (thông qua 21/11/2026) | Tin của Bộ Tư pháp (cấp 1, bản thứ cấp) | Ngày 27/7 và 24/11, hiệu lực 01/3/2027 | Đối chiếu tin Bộ Tư pháp ngày 2026-12-17; chưa có số hiệu và bản Công báo |
| Thuật toán âm lịch của Hồ Ngọc Đức | Tham khảo (cấp 7) | Cách tính lịch, cài đặt lại trong code | Trang không truy cập được ngày 2026-12-17; kết quả lịch kiểm bằng test hồi quy |
| Kho `duyet/truyenkieu-word2vec` (commit dd56f6e) | Dữ liệu mở MIT (cấp 6) | Toàn văn Truyện Kiều | Ghim commit, sha256 file gốc khớp; kiểm đủ 3.254 câu đúng luật lục bát |
| Truyện Kiều (Nguyễn Du), Chu Dịch, Rider–Waite–Smith 1909, văn học dân gian | Tác phẩm phạm vi công cộng | Văn bản, cấu trúc quẻ và lá bài, tục ngữ, ca dao | Không có tài liệu trực tuyến cụ thể; cấu trúc được test đối chiếu với code |
| Quy tắc an sao Tử Vi phổ biến | Tổng hợp | Bảng an sao | Chưa đối chiếu một cuốn sách cụ thể; kiểm nhất quán bằng test trên 100 lá số |
| KOTES biên soạn | Tự viết | Lời giải thích phong tục, huyền học | Chưa có chuyên gia rà soát |

## Nguồn không dùng được và lý do

| Cần | Vì sao chưa có |
|---|---|
| Hào từ Kinh Dịch tiếng Việt | Chưa tìm được bản dịch đã hết bảo hộ hoặc có giấy phép mở |
| Lời giải 100 thẻ xăm Quan Âm | Chưa tìm được bản đã hết bảo hộ |
| Hình 78 lá Tarot | Chưa có bản scan tranh 1909 với giấy phép phân phối rõ |
| Bảng miếu vượng Tử Vi | Các sách khác nhau, cần chọn một nguồn có quyền dùng |

Danh sách đầy đủ ở `knowledge/manifests/gaps.json`.

## Không làm

- Không vượt paywall, CAPTCHA, giới hạn truy cập hay điều khoản sử dụng.
- Không chép nguyên văn tài liệu có bản quyền; chỉ ghi metadata, URL và đánh dấu cần bổ sung.
- Không dùng dịch vụ trả phí khi chưa được chủ dự án duyệt.
