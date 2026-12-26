# Cập nhật dữ liệu

## Dựng lại kho

```bash
pnpm knowledge:build                  # chỉ chạy bước có đầu vào đổi
python3 scripts/knowledge/pipeline.py --force       # chạy lại tất cả
python3 scripts/knowledge/pipeline.py --resume      # tiếp từ bước lỗi lần trước
python3 scripts/knowledge/pipeline.py --only build  # một bước: acquire|clean|export|build|stamp|validate|eval|report
python3 scripts/knowledge/pipeline.py --verify-urls # kiểm URL nguồn còn truy cập được (ghi knowledge/.state/verify.json)
```

Trạng thái và nhật ký lỗi ở `knowledge/.state/` (không commit). Cần Python 3.10+ và Node 22; không cần gói Python ngoài thư viện chuẩn. CI chạy lại toàn bộ pipeline và báo lỗi nếu kết quả khác bản đã commit.

## Sửa nội dung có sẵn

1. Sửa script trong `knowledge/build/kNN.py` (không sửa tay file JSON trong `knowledge-packs/`: checksum sẽ không khớp và gói bị từ chối).
2. Chạy `pnpm knowledge:build`. Bước stamp tự cập nhật checksum và `updatedAt` của gói đổi.
3. Nội dung đổi đáng kể thì tăng `version` của gói trong script.
4. Thêm hoặc sửa câu hỏi trong `knowledge/eval/questions.json` nếu cần, rồi `pnpm test`.

## Thêm hoặc xác minh lại nguồn

1. Thêm nguồn vào `knowledge/manifests/sources.json` với giấy phép, `distributable`, `authority`, `status`. Chỉ ghi URL, ngày công bố, ngày hiệu lực khi đã thấy tận mắt; không có thì để trống và đặt `status: "needs-verification"`.
2. File gốc tải về được: thêm `acquire: { url, path, sha256 }`. Pipeline tải, kiểm sha256 và từ chối nếu nguồn đã đổi.
3. Sau khi đối chiếu lại nguồn, cập nhật `lastVerifiedAt` và `verificationNote`. Nguồn luật quá 180 ngày chưa kiểm sẽ bị cảnh báo (`pnpm knowledge check --strict` coi là lỗi).
4. Gỡ mục tương ứng khỏi `knowledge/manifests/gaps.json` khi đã bổ sung.

## Khi luật thay đổi

Ngày nghỉ lễ nằm ở hai chỗ phải sửa cùng nhau: bảng `nghi-le-luat` trong `knowledge/build/k01.py` và dữ liệu ngày lễ `packages/core/src/holidays/vn-holidays.json` (trường `publicFromYear`). Test đối chiếu sẽ báo nếu hai bên lệch.

## Thêm gói ngoài

Đặt file JSON đúng định dạng vào một thư mục và trỏ `KNOWLEDGE_PACKS_DIR` tới đó. Kiểm trước bằng `pnpm knowledge check <thư-mục>`. Gói cùng id với gói có sẵn và phiên bản cao hơn sẽ thay gói có sẵn.

## Tìm kiếm ngữ nghĩa

Đặt `LOCAL_AI_URL` (vd `http://localhost:11434/v1`) và `LOCAL_EMBED_MODEL` (vd `bge-m3`). Lần đầu app nhúng toàn bộ mục và lưu vector ở `knowledge/indexes/`; lần sau chỉ nhúng mục có checksum đổi. Không đặt thì dùng BM25.
