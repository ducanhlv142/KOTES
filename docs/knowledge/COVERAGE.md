# Báo cáo bao phủ kho tri thức

File này do `pnpm knowledge report` sinh ra; số liệu tính tới lần đổi dữ liệu ngày 2026-12-17. Đừng sửa tay.

Tổng: 11 gói, 168 mục, 62 bảng tra, 3254 câu văn bản, 331 KB.

## Theo gói

| Gói | Mảng | Mục | Có nguồn | Tự soạn | Đã kiểm bằng test | Có nguồn, chưa kiểm | Các phái khác nhau | Chưa xác minh | Bảng | Câu | Dung lượng |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| k01-lich-phap | K01 Lịch pháp | 10 | 5 | 5 | 5 | 2 | 0 | 3 | 7 | 0 | 25 KB |
| k02-phong-tuc | K02 Văn hóa và phong tục Việt Nam | 18 | 0 | 18 | 0 | 0 | 0 | 18 | 0 | 0 | 21 KB |
| k03-tu-vi | K03 Tử Vi Đẩu Số | 24 | 6 | 18 | 0 | 5 | 1 | 18 | 22 | 0 | 24 KB |
| k04-bat-tu | K04 Bát Tự và Tứ Trụ | 15 | 0 | 15 | 0 | 0 | 0 | 15 | 6 | 0 | 12 KB |
| k05-kinh-dich | K05 Kinh Dịch | 7 | 2 | 5 | 0 | 2 | 0 | 5 | 2 | 0 | 14 KB |
| k06-tarot | K06 Tarot | 11 | 1 | 10 | 0 | 1 | 0 | 10 | 2 | 0 | 18 KB |
| k07-phong-thuy | K07 Phong thủy và xem tuổi | 9 | 0 | 9 | 0 | 0 | 1 | 8 | 13 | 0 | 13 KB |
| k08-than-so | K08 Thần số học | 4 | 0 | 4 | 0 | 0 | 0 | 4 | 5 | 0 | 5 KB |
| k09-dan-gian | K09 Văn học và tri thức dân gian | 64 | 58 | 6 | 0 | 58 | 0 | 6 | 1 | 0 | 34 KB |
| k09-truyen-kieu | K09 Văn học và tri thức dân gian | 2 | 2 | 0 | 0 | 2 | 0 | 0 | 1 | 3254 | 160 KB |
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
| Nội dung KOTES biên soạn (`kotes-bien-soan`) | compiled-kotes | not-applicable | - | k01-lich-phap, k02-phong-tuc, k03-tu-vi, k04-bat-tu, k05-kinh-dich, k06-tarot, k07-phong-thuy, k08-than-so, k09-dan-gian, k09-truyen-kieu, k10-tuong-hinh |
| Thuật toán tính âm lịch Việt Nam (`ho-ngoc-duc`) | reference | unreachable | - | k01-lich-phap |
| Bộ luật Lao động, Luật số 45/2019/QH14 (`blld-2019`) | law | verified | 2026-12-17 | k01-lich-phap |
| Luật sửa đổi, bổ sung một số điều của Bộ luật Lao động và các luật liên quan (thông qua ngày 21/11/2026) (`luat-sua-doi-2026`) | law | verified | 2026-12-17 | k01-lich-phap |
| Quy tắc an sao Tử Vi phổ biến trong sách Tử Vi tiếng Việt (`tu-vi-quy-tac-pho-bien`) | reference | needs-verification | - | k03-tu-vi |
| Chu Dịch (kinh văn gốc) (`chu-dich`) | public-domain | not-applicable | - | k05-kinh-dich |
| Bộ bài Rider–Waite–Smith (1909), tranh của Pamela Colman Smith, hướng dẫn của A. E. Waite (`rws-1909`) | public-domain | not-applicable | - | k06-tarot |
| Văn học dân gian Việt Nam (tục ngữ, thành ngữ, ca dao truyền miệng) (`van-hoc-dan-gian`) | public-domain | not-applicable | - | k09-dan-gian |
| Đoạn trường tân thanh (Truyện Kiều) (`nguyen-du`) | public-domain | not-applicable | - | k09-truyen-kieu |
| Văn bản Truyện Kiều trong kho truyenkieu-word2vec (truyen_kieu_data.txt) (`truyenkieu-word2vec`) | MIT | verified | 2026-12-17 | k09-truyen-kieu |

## Chưa xác minh hoặc cần kiểm lại

- `ho-ngoc-duc` (k01-lich-phap): Không truy cập được nguồn
- `tu-vi-quy-tac-pho-bien` (k03-tu-vi): Chưa đối chiếu với nguồn cụ thể

## Nội dung có khác biệt trường phái

- `k03-tu-vi.tu-hoa`: Một số can có dị bản giữa các sách
- `k07-phong-thuy.bat-trach`: Bát Trạch Minh Cảnh

## Dữ liệu còn thiếu

| Mảng | Thiếu | Vì sao | Loại vướng mắc |
|---|---|---|---|
| K01 | Số hiệu và nguyên văn luật sửa đổi 2026 (ngày 27/7, 24/11) | Mới có tin của Bộ Tư pháp; chưa có bản Công báo để đối chiếu | nguồn |
| K02 | Nguồn học thuật cho từng phong tục | Toàn bộ mục phong tục do KOTES biên soạn từ hiểu biết phổ thông, chưa đối chiếu sách nghiên cứu văn hóa | rà soát |
| K03 | Bảng miếu, vượng, đắc, bình, hãm của các sao | Các sách khác nhau; cần chọn một nguồn cụ thể có quyền dùng | nguồn |
| K03 | Nhóm sao nhỏ (Thiên Khốc, Thiên Hư, Long Trì, Phượng Các, Tam Thai, Bát Tọa…) | Chưa cài đặt và chưa có lá số mẫu có nguồn để test | công việc |
| K03 | Lưu niên, Mệnh chủ, Thân chủ, nhận diện cách cục | Chưa cài đặt | công việc |
| K03 | Bộ lá số mẫu từ nguồn độc lập cho test hồi quy | Chưa có bộ lá số công khai ghi rõ ngày giờ sinh và cách an sao | nguồn |
| K05 | Quái từ, hào từ 64 quẻ bằng tiếng Việt | Chưa có bản dịch tiếng Việt đã hết bảo hộ hoặc có giấy phép mở để đối chiếu từng câu | giấy phép |
| K06 | Hình 78 lá Tarot | Chưa có bản scan tranh gốc 1909 với giấy phép phân phối rõ ràng | giấy phép |
| K07 | Huyền Không phi tinh, Loan đầu | Chưa cài đặt; chỉ có Bát Trạch | công việc |
| K09 | Lời giải 100 thẻ xăm Quan Âm | Chưa có bản đã hết bảo hộ; xin xăm dùng 36 thẻ KOTES tự soạn | giấy phép |
| K09 | Đối chiếu Truyện Kiều với một bản khảo đính | Văn bản lấy từ kho dữ liệu mở, chưa rõ bản gốc; một số chữ khác bản in quen thuộc | nguồn |
| K01–K10 | Nội dung tiếng Anh | Gói hiện chỉ có tiếng Việt (Tarot có tên lá tiếng Anh) | công việc |
| K01–K10 | Chuyên gia rà soát | Chưa mục nào được người có chuyên môn rà soát | rà soát |

## Kiểm định truy xuất

Bộ câu hỏi `knowledge/eval/questions.json`: 34 câu, recall@1 97.1%, recall@5 100.0%, MRR 0.985, đáp án đúng 100.0%. Kết quả: đạt (đo bằng BM25 offline).

Chi tiết phần Tử Vi: [tu-vi-coverage.md](tu-vi-coverage.md).
