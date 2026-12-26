# Giấy phép

Mỗi nguồn trong `knowledge/manifests/sources.json` có `license` thuộc danh sách dưới đây; giấy phép khác bị từ chối khi kiểm. `distributable` cho biết KOTES có được phân phối nội dung lấy từ nguồn đó hay không. Văn bản (`texts`) chỉ được lấy từ nguồn `distributable: true`.

| Mã                     | Ý nghĩa                                                                                              | Phân phối                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------ |
| `public-domain`        | Phạm vi công cộng (tác phẩm cổ, văn học dân gian)                                                    | Được                           |
| `law`                  | Văn bản quy phạm pháp luật, không thuộc đối tượng bảo hộ quyền tác giả (Điều 15 Luật Sở hữu trí tuệ) | Được                           |
| `MIT`                  | Giấy phép MIT; giữ thông báo bản quyền                                                               | Được, kèm file LICENSE         |
| `CC0-1.0`, `CC-BY-4.0` | Creative Commons                                                                                     | Được (CC BY cần ghi công)      |
| `compiled-kotes`       | KOTES tự viết                                                                                        | Được (theo giấy phép của repo) |
| `reference`            | Chỉ tham khảo phương pháp hoặc sự kiện                                                               | Không chép nội dung nguồn      |

## Theo nguồn

| Nguồn                                    | Giấy phép        | Ghi chú                                                                                                                                                    |
| ---------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bộ luật Lao động 2019, luật sửa đổi 2026 | `law`            | Văn bản luật                                                                                                                                               |
| Kho `duyet/truyenkieu-word2vec`          | `MIT`            | File gốc và LICENSE ở `knowledge/raw/truyen-kieu/`; thơ Nguyễn Du thuộc phạm vi công cộng                                                                  |
| Truyện Kiều, Chu Dịch, văn học dân gian  | `public-domain`  |                                                                                                                                                            |
| Rider–Waite–Smith 1909                   | `public-domain`  | Tranh gốc 1909 hết bảo hộ tại Hoa Kỳ; KOTES kèm ảnh quét bản 1909 ở `public/tarot` (ảnh qua Taro's Tarot). Bản in lại và tranh vẽ mới có thể còn bản quyền |
| Hồ Ngọc Đức, quy tắc an sao Tử Vi        | `reference`      | Cài đặt lại phương pháp, không chép mã hay lời văn                                                                                                         |
| `lunar-javascript`, `iztro`              | `MIT`            | LICENSE ở `knowledge/raw/lunar-javascript/` và `knowledge/raw/iztro/`                                                                                      |
| Kinh Dịch, Ngô Tất Tố dịch               | `public-domain`  | Dịch giả mất 1954, hết 50 năm bảo hộ ở Việt Nam từ 2005; phát hành ở nước khác thì kiểm lại thời hạn nơi đó                                                |
| Quái từ chữ Hán, `i-ching-hexagrams`     | `CC-BY-4.0`      | Ghi công shengyustudio                                                                                                                                     |
| Xăm Quan Âm (thơ)                        | `public-domain`  | Thơ truyền thống, không rõ tác giả                                                                                                                         |
| KOTES biên soạn                          | `compiled-kotes` |                                                                                                                                                            |

## Không commit

Dữ liệu cá nhân, tài liệu mật, khóa API, trọng số mô hình, chỉ mục vector (`knowledge/indexes/`, trong `.gitignore`) và dữ liệu không được phép phân phối.

Đây không phải tư vấn pháp lý; trước khi phát hành thương mại nên nhờ người có chuyên môn xem lại.
