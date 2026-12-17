# Từ điển dữ liệu

Định dạng `kotes-knowledge-pack`, `schemaVersion` 1. Schema chính thức: `src/modules/knowledge/schema.ts`.

## Đối chiếu với trường chuẩn KOLF

Chuẩn không ép mọi dữ liệu vào một cấu trúc; KOTES ánh xạ như sau.

| Trường chuẩn | Trong KOTES |
|---|---|
| id | `entries[].id`, dạng `<gói>.<tên>`; câu văn bản: `<gói>.<văn-bản>:<số câu>` |
| title | `entries[].title` |
| category | `domain` của gói (K01–K10) |
| subcategory | `entries[].nature` |
| language | `language` của gói (hiện chỉ `vi`) |
| content | `entries[].summary` + `entries[].body`; `texts[].lines` |
| structured_data | `entries[].data`, `tables` của gói |
| keywords | `entries[].tags` |
| aliases | `entries[].aliases` |
| source_id | `entries[].sources[].ref` |
| source_url | `sources[].url` |
| source_locator | `entries[].sources[].locator` (điều, khoản, câu số) |
| publisher | `sources[].publisher` |
| license | `sources[].license` (+ `licenseNote`); gói có `license` mô tả chung |
| jurisdiction | `entries[].jurisdiction`, `sources[].jurisdiction` |
| published_at | `sources[].publishedAt` |
| effective_at | `entries[].effectiveAt`, `sources[].effectiveAt` |
| retrieved_at | `sources[].retrievedAt` |
| last_verified_at | `sources[].lastVerifiedAt` |
| version | `version` của gói (semver) |
| confidence_status | `entries[].confidence` |
| review_status | `entries[].review` |
| checksum | `entries[].checksum`, `checksum` của gói (sha256) |

## Gói

| Trường | Bắt buộc | Ý nghĩa |
|---|---|---|
| `format` | có | Luôn `kotes-knowledge-pack` |
| `schemaVersion` | có | 1 |
| `id` | có | `k01`…`k10` + tên, vd `k02-phong-tuc` |
| `version` | có | semver; cùng id thì gói phiên bản cao hơn thắng |
| `domain` | có | K01–K10 |
| `title`, `description`, `language`, `license` | có | |
| `sources` | có | Danh sách nguồn (xem dưới) |
| `entries` | | Mục tri thức |
| `tables` | | Bảng tra, khóa là tên bảng |
| `texts` | | Văn bản dài, chia dòng (vd Truyện Kiều) |
| `updatedAt` | | Ngày nội dung đổi lần cuối, do `stamp` ghi |
| `checksum` | | sha256 toàn gói, do `stamp` ghi |

## Nguồn (`sources[]`)

| Trường | Bắt buộc | Ý nghĩa |
|---|---|---|
| `id`, `title` | có | |
| `license` | có | Một mã trong [LICENSES.md](LICENSES.md) |
| `kind` | có | `law`, `official`, `public-domain-text`, `dataset`, `reference`, `compiled` |
| `distributable` | có | Được phân phối nội dung lấy từ nguồn này không |
| `authority` | có | `primary` văn bản gốc, `secondary` bản sao hoặc tin bài, `compiled` tự tổng hợp |
| `status` | có | `verified`, `needs-verification`, `unreachable`, `not-applicable` |
| `lastVerifiedAt` | với `law`/`official` và `verified` | Ngày đối chiếu gần nhất |
| `author`, `publisher`, `year`, `url`, `jurisdiction`, `publishedAt`, `effectiveAt`, `retrievedAt`, `verificationNote`, `licenseNote`, `note` | | |

## Mục (`entries[]`)

| Trường | Bắt buộc | Ý nghĩa |
|---|---|---|
| `id`, `title`, `summary` | có | |
| `body` | | Nội dung chi tiết |
| `nature` | có | `computed`, `belief`, `custom`, `literature`, `legal`, `terminology`, `method` |
| `authored` | có | `source` lấy từ nguồn (phải có `sources`), `compiled` KOTES viết |
| `sources` | | `[{ ref, locator? }]` |
| `confidence` | có | `verified` có test đối chiếu; `sourced` có nguồn; `disputed` các phái khác nhau (phải có `school`); `unverified` tự soạn chưa xác minh |
| `review` | có | `expert-reviewed`, `machine-checked`, `unreviewed` |
| `region`, `variants` | | Vùng áp dụng và biến thể (phong tục) |
| `school` | | Trường phái (huyền học) |
| `jurisdiction`, `effectiveAt` | với `legal` | Phạm vi và ngày hiệu lực |
| `tags`, `aliases`, `data`, `checksum` | | |

## Ràng buộc được kiểm

- id mục bắt đầu bằng id gói, không trùng trong kho; tham chiếu nguồn phải tồn tại.
- Mục `authored: "source"` phải có nguồn; mục tự soạn không được ghi `sourced` hay `verified` (trừ mục tính toán có test).
- Văn bản chỉ lấy từ nguồn được phép phân phối.
- Checksum khớp nội dung; không có câu nhắm vào AI hay ký tự ẩn.
- Gói có sẵn khớp danh mục nguồn; file gốc khớp sha256.
