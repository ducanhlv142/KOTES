# Báo cáo bao phủ kho tri thức

File này do `pnpm knowledge report` sinh ra; số liệu tính tới lần đổi dữ liệu ngày 2026-12-26. Đừng sửa tay.

Tổng: 16 gói, 476 mục, 72 bảng tra, 3254 câu văn bản, 1015 KB.

## Theo gói

| Gói | Mảng | Mục | Có nguồn | Tự soạn | Đã kiểm bằng test | Có nguồn, chưa kiểm | Các phái khác nhau | Chưa xác minh | Bảng | Câu | Dung lượng |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| k01-lich-phap | K01 Lịch pháp | 10 | 5 | 5 | 5 | 2 | 0 | 3 | 7 | 0 | 25 KB |
| k01-lich-van-nien | K01 Lịch pháp | 7 | 2 | 5 | 0 | 2 | 0 | 5 | 6 | 0 | 141 KB |
| k02-phong-tuc | K02 Văn hóa và phong tục Việt Nam | 18 | 0 | 18 | 0 | 0 | 0 | 18 | 0 | 0 | 21 KB |
| k03-mieu-vuong | K03 Tử Vi Đẩu Số | 21 | 21 | 0 | 0 | 0 | 21 | 0 | 1 | 0 | 17 KB |
| k03-tu-vi | K03 Tử Vi Đẩu Số | 24 | 6 | 18 | 0 | 5 | 1 | 18 | 22 | 0 | 24 KB |
| k04-bat-tu | K04 Bát Tự và Tứ Trụ | 15 | 0 | 15 | 0 | 0 | 0 | 15 | 6 | 0 | 12 KB |
| k05-chu-dich | K05 Kinh Dịch | 65 | 64 | 1 | 0 | 64 | 0 | 1 | 1 | 0 | 305 KB |
| k05-kinh-dich | K05 Kinh Dịch | 7 | 2 | 5 | 0 | 2 | 0 | 5 | 2 | 0 | 14 KB |
| k06-tarot | K06 Tarot | 11 | 1 | 10 | 0 | 1 | 0 | 10 | 2 | 0 | 18 KB |
| k07-phong-thuy | K07 Phong thủy và xem tuổi | 9 | 0 | 9 | 0 | 0 | 1 | 8 | 13 | 0 | 13 KB |
| k08-than-so | K08 Thần số học | 4 | 0 | 4 | 0 | 0 | 0 | 4 | 5 | 0 | 5 KB |
| k09-dan-gian | K09 Văn học và tri thức dân gian | 64 | 58 | 6 | 0 | 58 | 0 | 6 | 1 | 0 | 34 KB |
| k09-giai-mong | K09 Văn học và tri thức dân gian | 114 | 0 | 114 | 0 | 0 | 0 | 114 | 1 | 0 | 95 KB |
| k09-truyen-kieu | K09 Văn học và tri thức dân gian | 2 | 2 | 0 | 0 | 2 | 0 | 0 | 1 | 3254 | 160 KB |
| k09-xam-quan-am | K09 Văn học và tri thức dân gian | 101 | 101 | 0 | 0 | 101 | 0 | 0 | 1 | 0 | 127 KB |
| k10-tuong-hinh | K10 Thuật ngữ xem qua hình ảnh | 4 | 0 | 4 | 0 | 0 | 0 | 4 | 3 | 0 | 6 KB |

Rà soát: chưa có mục nào được chuyên gia rà soát. 5 mục tính toán đã kiểm bằng test tự động; các bảng tra được test đối chiếu với code (src/modules/knowledge/crosscheck.test.ts).

Ý nghĩa độ tin cậy:

- `verified`: Có test đối chiếu với code tính toán hoặc văn bản gốc
- `sourced`: Lấy từ nguồn nêu rõ, chưa kiểm độc lập
- `disputed`: Các trường phái khác nhau; đã ghi trường phái
- `unverified`: KOTES biên soạn, chưa xác minh

Ý nghĩa rà soát:

- `expert-reviewed`: Đã có người có chuyên môn rà soát
- `machine-checked`: Đã kiểm bằng test tự động
- `unreviewed`: Chưa rà soát

## Nguồn

| Nguồn | Giấy phép | Trạng thái | Kiểm lần cuối | Dùng ở |
|---|---|---|---|---|
| Nội dung KOTES biên soạn (`kotes-bien-soan`) | compiled-kotes | not-applicable | - | k01-lich-phap, k01-lich-van-nien, k02-phong-tuc, k03-tu-vi, k04-bat-tu, k05-chu-dich, k05-kinh-dich, k06-tarot, k07-phong-thuy, k08-than-so, k09-dan-gian, k09-giai-mong, k09-truyen-kieu, k09-xam-quan-am, k10-tuong-hinh |
| Thuật toán tính âm lịch Việt Nam (`ho-ngoc-duc`) | reference | unreachable | - | k01-lich-phap |
| Bộ luật Lao động, Luật số 45/2019/QH14 (`blld-2019`) | law | verified | 2026-12-17 | k01-lich-phap |
| Luật sửa đổi, bổ sung một số điều của Bộ luật Lao động và các luật liên quan (thông qua ngày 21/11/2026) (`luat-sua-doi-2026`) | law | verified | 2026-12-17 | k01-lich-phap |
| lunar-javascript 1.7.9: bảng việc nên làm, việc nên tránh theo can chi ngày và chi tháng, cát hung 28 tú (`lunar-javascript`) | MIT | verified | 2026-12-26 | k01-lich-van-nien |
| iztro 2.7.1: bảng độ sáng sao Tử Vi (`iztro`) | MIT | verified | 2026-12-26 | k03-mieu-vuong |
| Quy tắc an sao Tử Vi phổ biến trong sách Tử Vi tiếng Việt (`tu-vi-quy-tac-pho-bien`) | reference | needs-verification | - | k03-tu-vi |
| Kinh Dịch (Chu Dịch), Ngô Tất Tố dịch và chú giải (`ngo-tat-to-kinh-dich`) | public-domain | verified | 2026-12-26 | k05-chu-dich |
| Ngự toản Chu Dịch chiết trung (御纂周易折中), bản Vũ Anh điện 1715: hào từ (`chu-dich-vo-anh-dien`) | public-domain | verified | 2026-12-26 | k05-chu-dich |
| i-ching-hexagrams: quái từ và Đại Tượng 64 quẻ (`i-ching-hexagrams`) | CC-BY-4.0 | verified | 2026-12-26 | k05-chu-dich |
| Chu Dịch (kinh văn gốc) (`chu-dich`) | public-domain | not-applicable | - | k05-kinh-dich |
| Bộ bài Rider–Waite–Smith (1909), tranh của Pamela Colman Smith, hướng dẫn của A. E. Waite (`rws-1909`) | public-domain | not-applicable | - | k06-tarot |
| Văn học dân gian Việt Nam (tục ngữ, thành ngữ, ca dao truyền miệng) (`van-hoc-dan-gian`) | public-domain | not-applicable | - | k09-dan-gian |
| Đoạn trường tân thanh (Truyện Kiều) (`nguyen-du`) | public-domain | not-applicable | - | k09-truyen-kieu |
| Văn bản Truyện Kiều trong kho truyenkieu-word2vec (truyen_kieu_data.txt) (`truyenkieu-word2vec`) | MIT | verified | 2026-12-17 | k09-truyen-kieu |
| Quan Âm linh thiêm (觀音靈籤), 100 thẻ (`xam-quan-am`) | public-domain | needs-verification | - | k09-xam-quan-am |

## Chưa xác minh hoặc cần kiểm lại

- `ho-ngoc-duc` (k01-lich-phap): Không truy cập được nguồn
- `tu-vi-quy-tac-pho-bien` (k03-tu-vi): Chưa đối chiếu với nguồn cụ thể
- `xam-quan-am` (k09-xam-quan-am): Chưa đối chiếu với nguồn cụ thể

## Nội dung có khác biệt trường phái

- `k03-mieu-vuong.do-sang`: Bảng bảy bậc theo lối Trung Hoa; sách Việt thường gom còn bốn, năm bậc và có chỗ xếp khác
- `k03-mieu-vuong.tu-vi`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.thien-co`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.thai-duong`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.vu-khuc`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.thien-dong`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.liem-trinh`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.thien-phu`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.thai-am`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.tham-lang`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.cu-mon`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.thien-tuong`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.thien-luong`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.that-sat`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.pha-quan`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.van-xuong`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.van-khuc`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.hoa-tinh`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.linh-tinh`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.kinh-duong`: Bảng bảy bậc theo lối Trung Hoa
- `k03-mieu-vuong.da-la`: Bảng bảy bậc theo lối Trung Hoa
- `k03-tu-vi.tu-hoa`: Một số can có dị bản giữa các sách
- `k07-phong-thuy.bat-trach`: Bát Trạch Minh Cảnh

## Dữ liệu còn thiếu

| Mảng | Thiếu | Vì sao | Loại vướng mắc |
|---|---|---|---|
| K01 | Số hiệu và nguyên văn luật sửa đổi 2026 (ngày 27/7, 24/11) | Mới có tin của Bộ Tư pháp; chưa có bản Công báo để đối chiếu | nguồn |
| K02 | Nguồn học thuật cho từng phong tục | Toàn bộ mục phong tục do KOTES biên soạn từ hiểu biết phổ thông, chưa đối chiếu sách nghiên cứu văn hóa | rà soát |
| K03 | Nhóm sao nhỏ (Thiên Khốc, Thiên Hư, Long Trì, Phượng Các, Tam Thai, Bát Tọa…) | Chưa cài đặt và chưa có lá số mẫu có nguồn để test | công việc |
| K03 | Lưu niên, Mệnh chủ, Thân chủ, nhận diện cách cục | Chưa cài đặt | công việc |
| K07 | Huyền Không phi tinh, Loan đầu | Chưa cài đặt; chỉ có Bát Trạch | công việc |
| K09 | Đối chiếu Truyện Kiều với một bản khảo đính | Văn bản lấy từ kho dữ liệu mở, chưa rõ bản gốc; một số chữ khác bản in quen thuộc | nguồn |
| K01–K10 | Nội dung tiếng Anh | Gói hiện chỉ có tiếng Việt (Tarot có tên lá tiếng Anh) | công việc |
| K01–K10 | Chuyên gia rà soát | Chưa mục nào được người có chuyên môn rà soát | rà soát |
| K05 | Soát bản dịch Ngô Tất Tố với bản in | Bản số hóa nhận dạng chữ tự động; đã sửa các lỗi rõ ràng, lời bình của Chu Hy còn vài chỗ sai chữ, 16 hào chưa có lời bình | rà soát |
| K01 | Bảng nên/kiêng theo một cuốn lịch Việt cụ thể | Bảng hiện dùng theo hoàng lịch Trung Hoa; lịch bloc Việt Nam có chỗ khác | nguồn |

## Kiểm định truy xuất

Bộ câu hỏi `knowledge/eval/questions.json`: 37 câu, recall@1 94.6%, recall@5 100.0%, MRR 0.973, đáp án đúng 100.0%. Kết quả: đạt (đo bằng BM25 offline).

Chi tiết phần Tử Vi: [tu-vi-coverage.md](tu-vi-coverage.md).
