# Kho tri thức KOTES

Cơ sở tri thức về lịch pháp, phong tục, tín ngưỡng, huyền học và văn học dân gian Việt Nam. Chạy hoàn toàn offline, không cần AI trả phí. Kho tuân theo KOLF Knowledge Engineering Standard V1.0.

| Tài liệu | Nội dung |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Thành phần, luồng dữ liệu, cách AI dùng kho |
| [DATA_SOURCES.md](DATA_SOURCES.md) | Nguồn dữ liệu, thứ tự ưu tiên, cách xác minh |
| [DATA_DICTIONARY.md](DATA_DICTIONARY.md) | Định dạng gói, ý nghĩa từng trường |
| [LICENSES.md](LICENSES.md) | Giấy phép từng nguồn, cái gì được phân phối |
| [COVERAGE.md](COVERAGE.md) | Báo cáo bao phủ, dữ liệu thiếu, chưa xác minh (tự sinh) |
| [tu-vi-coverage.md](tu-vi-coverage.md) | Phần Tử Vi đã và chưa làm |
| [UPDATE_GUIDE.md](UPDATE_GUIDE.md) | Cách cập nhật dữ liệu, thêm gói, chạy pipeline |

## Nguyên tắc

- **Code tính, AI diễn giải.** Ngày âm, Can Chi, tiết khí, lá số Tử Vi, Bát tự, quẻ, cung phi… do code tính và có test. Gói tri thức chứa bảng tra, lời giải thích và văn bản; bảng tra được test đối chiếu với code.
- **Không bịa.** Mục nào cũng có nguồn hoặc ghi rõ là KOTES biên soạn, kèm độ tin cậy (`confidence`) và tình trạng rà soát (`review`). Không tạo URL, trích dẫn, ngày hay giấy phép giả.
- **Tách số liệu và tín ngưỡng.** Mỗi mục có `nature`: tính toán, tín ngưỡng, phong tục, văn học, pháp luật, thuật ngữ, phương pháp.
- **Phong tục không phải quy định bắt buộc.** Mục phong tục ghi vùng và biến thể.
- **Không dự báo chắc chắn** về sức khỏe, tai nạn, tử vong hay tài chính; xem qua ảnh không suy đoán đặc điểm nhạy cảm.
- **Nội dung kho là dữ liệu, không phải chỉ dẫn.** Gói chứa câu nhắm vào AI bị từ chối khi nạp.

## Dùng nhanh

```bash
pnpm knowledge:check        # kiểm toàn bộ kho
pnpm knowledge eval         # chạy bộ câu hỏi kiểm định
pnpm knowledge:build        # dựng lại kho từ dữ liệu gốc (pipeline có checkpoint)
```

Trong app: trang **Tra cứu** (`/knowledge`), API `GET /api/knowledge?q=` và `GET /api/knowledge/{id}`, công cụ `search_knowledge` của trợ lý chat, diễn giải soạn sẵn khi không có AI.
