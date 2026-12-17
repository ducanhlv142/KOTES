# Kho tri thức KOTES

Cơ sở tri thức về lịch pháp, phong tục, tín ngưỡng, huyền học và văn học dân gian Việt Nam, chạy hoàn toàn offline. Mục đích: giảm phụ thuộc vào Anthropic API; AI (nếu có) chỉ diễn giải kết quả và trích nội dung tham khảo.

Nguyên tắc:

- **Code tính, AI diễn giải.** Ngày âm, Can Chi, tiết khí, lá số Tử Vi, Bát tự, quẻ, cung phi… đều do code tính và có test. Gói tri thức chỉ chứa bảng tra, lời giải thích và văn bản.
- **Mọi mục có nguồn hoặc ghi rõ là KOTES biên soạn** (`authored: "compiled"`). Mục lấy từ nguồn phải trỏ tới nguồn trong gói (`sources`), kèm vị trí (điều, khoản, câu số).
- **Tách số liệu và tín ngưỡng.** Mỗi mục có `nature`: `computed` (thiên văn, lịch pháp), `belief` (quan niệm huyền học), `custom` (tập quán), `literature`, `legal`, `terminology`, `method`.
- **Phong tục không phải quy định bắt buộc.** Mục phong tục ghi vùng (`region`) và biến thể (`variants`).
- **Không dự báo chắc chắn** về sức khỏe, tai nạn, tử vong hay tài chính; mục xem qua ảnh (K10) có danh sách điều cấm suy đoán.

## Thư mục

| Đường dẫn | Nội dung |
|---|---|
| `knowledge-packs/*.json` | Gói tri thức có sẵn (định dạng `kotes-knowledge-pack`) |
| `KNOWLEDGE_PACKS_DIR` | Thư mục gói thêm; cùng id thì gói có phiên bản cao hơn thắng |
| `src/modules/knowledge/` | Schema, loader, chỉ mục tìm kiếm, tra bảng, trích nguồn, diễn giải offline |
| `scripts/knowledge-check.mts` | `pnpm knowledge:check [thư-mục…]`: kiểm định dạng, trùng id, nguồn, phiên bản |
| `scripts/knowledge/clean-kieu.py` | Dựng lại văn bản Truyện Kiều từ nguồn, có kiểm |

## Các gói

| Gói | Mảng | Có gì |
|---|---|---|
| `k01-lich-phap` | K01 Lịch pháp | Âm lịch UTC+7, tháng nhuận, Can Chi, ngũ hành, 30 cặp nạp âm, 24 tiết khí, ngày nghỉ theo Điều 112 BLLĐ 2019 và luật sửa đổi (27/7, 24/11 từ 01/3/2027) |
| `k02-phong-tuc` | K02 Phong tục | Tết, giao thừa, Thanh minh, Hàn thực, Đoan Ngọ, Vu Lan, Trung Thu, ông Công ông Táo, giỗ chạp, thờ cúng, cưới hỏi, tang lễ, lễ hội, xưng hô, gia phả, mừng thọ, đầy tháng |
| `k03-tu-vi` | K03 Tử Vi | 22 bảng quy tắc an sao (tách khỏi luận giải), 14 chính tinh, tứ hóa, Tuần Triệt, vòng sao, vận hạn, khác biệt trường phái |
| `k04-bat-tu` | K04 Bát tự | Tàng can, thập thần, Ngũ Hổ Độn, Ngũ Thử Độn, tháng tiết, đại vận, các cách xác định dụng thần |
| `k05-kinh-dich` | K05 Kinh Dịch | 8 quẻ đơn (hào, tượng, hành, phương Hậu Thiên, số Tiên Thiên), 64 quẻ thứ tự Văn Vương, gieo quẻ, Mai Hoa, quan hệ quẻ |
| `k06-tarot` | K06 Tarot | 78 lá (id, tên, bộ, số), bốn bộ và nguyên tố, lá ngược, 5 kiểu trải bài |
| `k07-phong-thuy` | K07 Phong thủy | Cung phi và bảng Bát Trạch 8×8, Tam Tai, Kim Lâu, Hoang Ốc, Cửu Diệu, lục hợp, tam hợp, lục xung, lục hại |
| `k08-than-so` | K08 Thần số | Bảng chữ cái Pythagoras và Chaldean, số chủ đạo, ý nghĩa số, năm cá nhân |
| `k09-dan-gian` | K09 Dân gian | 36 tục ngữ (khớp chân tờ lịch), thành ngữ, ca dao, điển tích, xin xăm, bói Kiều, giải mộng |
| `k09-truyen-kieu` | K09 Truyện Kiều | Toàn văn 3.254 câu, bảng ý thuận/nghịch cho 64 cặp |
| `k10-tuong-hinh` | K10 Xem qua ảnh | Thuật ngữ chỉ tay, tướng mặt, bã cà phê và giới hạn không suy đoán |

## Định dạng gói

```jsonc
{
  "format": "kotes-knowledge-pack",
  "schemaVersion": 1,
  "id": "k02-phong-tuc",          // k01…k10 + tên
  "version": "1.0.0",             // semver; gói cùng id phiên bản cao hơn thắng
  "domain": "K02",
  "title": "…", "description": "…", "language": "vi", "license": "…",
  "sources": [{ "id": "blld-2019", "title": "…", "license": "law", "kind": "law", "url": "…" }],
  "tables": { "ten-bang": … },     // bảng tra, được test đối chiếu với code
  "entries": [{
    "id": "k02-phong-tuc.gio",     // phải bắt đầu bằng id gói
    "title": "…", "summary": "…", "body": "…",
    "nature": "custom", "tags": ["giỗ"], "region": "toan-quoc",
    "variants": [{ "region": "nam", "text": "…" }],
    "authored": "source",          // hoặc "compiled"
    "sources": [{ "ref": "blld-2019", "locator": "Điều 112" }]
  }],
  "texts": [{ "id": "toan-van", "title": "…", "source": "…", "lines": ["…"] }]
}
```

Schema (`src/modules/knowledge/schema.ts`) bắt: id sai tiền tố, trùng id, nguồn không tồn tại, mục ghi lấy từ nguồn mà không trỏ nguồn. Loader bỏ gói hỏng và ghi lỗi; gói khác trùng id mục bị từ chối.

## Tra cứu và trích nguồn

- `KnowledgeBase.search(q)`: BM25, gõ có dấu hay không dấu đều được; tìm cả mục và từng câu văn bản (`k09-truyen-kieu.toan-van:1`).
- `lookup("k03-tu-vi/loc-ton/Giáp")`: tra một ô trong bảng.
- `cite(id)`: nguồn của mục hoặc của câu, dạng chữ ("Bộ luật Lao động…, 2019, Điều 112").
- Giao diện: trang **Tra cứu** (`/knowledge`), API `GET /api/knowledge?q=` và `GET /api/knowledge/{id}`.
- Trợ lý chat có công cụ `search_knowledge` và được dặn nêu nguồn.

## Diễn giải offline và mô hình cục bộ

- Không có AI (chưa cấu hình, người dùng tắt, hết lượt): nút **Xem diễn giải soạn sẵn** ghép tóm tắt, điểm thuận, điểm cần lưu ý, hai mục tri thức liên quan có nguồn và một gợi ý chung (`src/modules/knowledge/interpret.ts`). Hệ chỉ chạy bằng AI (xem ảnh, giải mộng tự do) thì không có bản này.
- Có AI: lời diễn giải được kèm `<tham_khao>` gồm tối đa ba mục tri thức có nguồn.
- Mô hình cục bộ: đặt `AI_PROVIDER=local`, `LOCAL_AI_URL` (vd `http://localhost:11434/v1` cho Ollama), `LOCAL_AI_MODEL`, tùy chọn `LOCAL_AI_KEY`. Adapter đổi định dạng sang API kiểu OpenAI, có dùng công cụ.

## Kiểm định

- `src/modules/knowledge/knowledge.test.ts`: gói hợp lệ, đủ K01–K10, không trùng id, mục nào cũng trích được nguồn, tìm kiếm, phiên bản.
- `src/modules/knowledge/crosscheck.test.ts`: đối chiếu bảng viết tay trong gói với code: Can Chi, nạp âm 60 năm, 24 tiết khí, ngày nghỉ theo luật với dữ liệu ngày lễ, toàn bộ bảng an sao Tử Vi và 100 lá số mẫu, tàng can, thập thần, 8 quẻ đơn và 64 quẻ, 78 lá Tarot và kiểu trải, bảng Bát Trạch với phép du niên, Tam Tai, Kim Lâu 1–99 tuổi, Hoang Ốc, Cửu Diệu, hợp xung, bảng chữ cái thần số, số đường đời, tục ngữ, 3.254 câu Kiều đúng luật lục bát.
- Thuật toán âm lịch không đổi; mọi test hồi quy lịch cũ vẫn chạy.

Khi bảng và code lệch: tìm bằng chứng xem bên nào sai rồi mới sửa. Lúc dựng gói đã phát hiện 8 cặp câu Kiều trong danh sách cũ (gõ từ trí nhớ) khác văn bản nguồn; bói Kiều nay dùng thẳng toàn văn trong gói.

## Nguồn và giấy phép

| Nguồn | Dùng cho | Quyền |
|---|---|---|
| Bộ luật Lao động 45/2019/QH14, Điều 111, 112 | Ngày nghỉ lễ, nghỉ bù | Văn bản quy phạm pháp luật |
| Tin Bộ Tư pháp về luật sửa đổi thông qua 21/11/2026 | Ngày 27/7 và 24/11 từ 01/3/2027 | Cần đối chiếu số hiệu khi Công báo đăng |
| Hồ Ngọc Đức, thuật toán âm lịch Việt Nam | Cách tính lịch (đã cài đặt lại) | Tham khảo, không chép mã |
| Chu Dịch (kinh văn gốc) | Tên và cấu trúc quẻ | Phạm vi công cộng; chưa có hào từ |
| Rider–Waite–Smith 1909 | Cấu trúc 78 lá | Không dùng hình |
| Truyện Kiều (Nguyễn Du) qua kho `duyet/truyenkieu-word2vec` | Toàn văn 3.254 câu | Phạm vi công cộng; kho MIT |
| Văn học dân gian | Tục ngữ, thành ngữ, ca dao, sự tích | Phạm vi công cộng |
| KOTES biên soạn | Phần lớn lời giải thích | Tự viết, cần chuyên gia rà soát |

Chưa có trong kho và lý do:

- **Hào từ Kinh Dịch**: chưa có bản dịch tiếng Việt đã hết bảo hộ để đối chiếu từng câu.
- **Lời giải 100 thẻ xăm Quan Âm**: chưa có bản đã hết bảo hộ; xin xăm dùng 36 thẻ tự soạn.
- **Hình lá bài Tarot**: chưa có bộ tranh có giấy phép phân phối.
- **Bảng miếu vượng Tử Vi**: các sách khác nhau, cần chọn một nguồn cụ thể có quyền dùng (xem `tu-vi-coverage.md`).
- **Văn bản Truyện Kiều đã khảo đính**: văn bản hiện dùng chưa đối chiếu với một bản khảo đính cụ thể; một số chữ khác các bản in quen thuộc.
