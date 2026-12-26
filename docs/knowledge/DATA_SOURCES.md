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

| Nguồn                                                                       | Loại                                    | Dùng cho                                                       | Cách xác minh                                                                                         |
| --------------------------------------------------------------------------- | --------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Bộ luật Lao động 45/2019/QH14, Điều 111, 112                                | Luật (cấp 1)                            | Ngày nghỉ lễ, nghỉ bù                                          | Đối chiếu Điều 112 khoản 1 trên trang phổ biến pháp luật TP Cần Thơ, ngày 2026-12-17                  |
| Luật sửa đổi Bộ luật Lao động… (thông qua 21/11/2026)                       | Tin của Bộ Tư pháp (cấp 1, bản thứ cấp) | Ngày 27/7 và 24/11, hiệu lực 01/3/2027                         | Đối chiếu tin Bộ Tư pháp ngày 2026-12-17; chưa có số hiệu và bản Công báo                             |
| Thuật toán âm lịch của Hồ Ngọc Đức                                          | Tham khảo (cấp 7)                       | Cách tính lịch, cài đặt lại trong code                         | Trang không truy cập được ngày 2026-12-17; kết quả lịch kiểm bằng test hồi quy                        |
| Kho `duyet/truyenkieu-word2vec` (commit dd56f6e)                            | Dữ liệu mở MIT (cấp 6)                  | Toàn văn Truyện Kiều                                           | Ghim commit, sha256 file gốc khớp; kiểm đủ 3.254 câu đúng luật lục bát                                |
| Truyện Kiều (Nguyễn Du), Chu Dịch, Rider–Waite–Smith 1909, văn học dân gian | Tác phẩm phạm vi công cộng              | Văn bản, cấu trúc quẻ và lá bài, tục ngữ, ca dao               | Không có tài liệu trực tuyến cụ thể; cấu trúc được test đối chiếu với code                            |
| Quy tắc an sao Tử Vi phổ biến                                               | Tổng hợp                                | Bảng an sao                                                    | Chưa đối chiếu một cuốn sách cụ thể; kiểm nhất quán bằng test trên 100 lá số                          |
| Gói npm `lunar-javascript` 1.7.9                                            | Dữ liệu mở MIT (cấp 6)                  | Việc nên làm, nên tránh theo ngày (720 tổ hợp); cát hung 28 tú | 28 tú khớp thư viện trên 400 ngày; bỏ các việc chữa bệnh                                              |
| Kinh Dịch, Ngô Tất Tố dịch (1944)                                           | Tác phẩm hết bảo hộ ở Việt Nam          | Quái từ, Đại Tượng, 384 hào từ, lời bình Chu Hy                | Bản số hóa ở kho `VuThanhLam124/KinhDich`; sửa khoảng 100 lỗi nhận dạng; cửu/lục khớp cấu trúc 64 quẻ |
| Ngự toản Chu Dịch chiết trung (1715), kho `yigua-wuyingdian-lines`          | Kinh văn cổ, phạm vi công cộng          | Hào từ chữ Hán                                                 | Dự án gốc soát theo ảnh bản khắc                                                                      |
| Kho `i-ching-hexagrams`                                                     | CC BY 4.0                               | Quái từ, Đại Tượng chữ Hán                                     | Đủ 64 quẻ                                                                                             |
| Quan Âm linh thiêm, kho `guanyin-lingqian-100`                              | Thơ truyền thống, phạm vi công cộng     | 100 thẻ xăm (chỉ lấy thơ, hạng, tên tích)                      | Chưa đối chiếu bản in; lời Việt do KOTES viết                                                         |
| Ảnh quét Rider–Waite–Smith 1909, kho `tarot-card-data`                      | Tranh phạm vi công cộng                 | Tranh 78 lá Tarot ở `public/tarot`                             | Đủ 78 lá, khớp tên                                                                                    |
| Gói npm `iztro` 2.7.1                                                       | Dữ liệu mở MIT (cấp 6)                  | Miếu, vượng, đắc, hãm; 60 lá số mẫu cho test                   | 14 chính tinh khớp ở mọi lá số có cùng ngày âm                                                        |
| KOTES biên soạn                                                             | Tự viết                                 | Lời giải thích phong tục, huyền học                            | Chưa có chuyên gia rà soát                                                                            |

## Nguồn không dùng được và lý do

| Cần                                                | Vì sao chưa có                                                                                                  |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Lịch vạn niên của một nhà xuất bản Việt Nam        | Còn bản quyền; đang dùng bảng hoàng lịch có giấy phép MIT                                                       |
| Từ điển giấc mơ tiếng Trung, tiếng Anh trên GitHub | Phần lớn chép lại từ web không rõ quyền, hoặc có nội dung phán bệnh tật, cái chết; KOTES tự soạn 114 biểu tượng |
| Bản dịch Kinh Dịch Wilhelm/Baynes                  | Còn bản quyền dù kho GitHub ghi MIT                                                                             |
| Bộ "观音灵签" ở kho `AvalokitaOracle`              | Thơ đã bị viết lại, không phải bản truyền thống                                                                 |

Danh sách đầy đủ ở `knowledge/manifests/gaps.json`.

## Không làm

- Không vượt paywall, CAPTCHA, giới hạn truy cập hay điều khoản sử dụng.
- Không chép nguyên văn tài liệu có bản quyền; chỉ ghi metadata, URL và đánh dấu cần bổ sung.
- Không dùng dịch vụ trả phí khi chưa được chủ dự án duyệt.
