# KOTES

Web app (PWA) quản lý và nhắc lịch **giỗ, sinh nhật, lễ Tết theo Âm lịch Việt Nam và Dương lịch**, có tích hợp AI. Giao diện tiếng Việt mặc định.

> Trạng thái: đủ tính năng lõi, huyền học, kho tri thức offline, giao diện 4 ngôn ngữ, app iOS/Android (Expo) và Windows/macOS (Tauri). Có E2E, Docker, hướng dẫn triển khai ([DEPLOY.md](DEPLOY.md)) và [cài lên iPhone](docs/INSTALL_IPHONE.md). Xem lộ trình ở cuối.

## Công nghệ

Next.js (App Router) · TypeScript strict · Tailwind CSS · Prisma 7 (SQLite qua libSQL / PostgreSQL) · Auth.js (magic link + Google) · Zod · Vitest.

## Cài lên iPhone

Không cần máy Mac. Trên laptop Windows chạy `kotes.bat --tunnel`, mở địa chỉ nó in ra bằng Safari trên iPhone → Chia sẻ → **Thêm vào Màn hình chính**, đăng nhập bằng cách dán link trong email vào app, rồi bật thông báo. Muốn app iOS thật thì build bằng EAS (cần Apple Developer 99 USD/năm). Hướng dẫn từng bước, kể cả chạy máy chủ thử trên laptop Windows qua Cloudflare Tunnel: [docs/INSTALL_IPHONE.md](docs/INSTALL_IPHONE.md).

## Chạy trên máy (một chạm)

Windows: bấm đúp `kotes.bat`. macOS/Linux: `./kotes.sh`.

Mỗi lần chạy, script tự: kéo bản mới từ git (bỏ qua nếu đang sửa code dở), **chỉ cài lại thư viện khi `pnpm-lock.yaml` đổi**, tạo `.env` nếu chưa có (tự sinh `AUTH_SECRET` và khóa thông báo đẩy), cập nhật CSDL, **chỉ build lại khi mã nguồn đổi**, rồi chạy web + tiến trình gửi lời nhắc và mở trình duyệt. Lần đầu mất vài phút, các lần sau vài giây. Máy chưa có Node.js thì `kotes.bat` tự cài bằng winget.

| Tùy chọn | Tác dụng |
| --- | --- |
| `--tunnel` | Mở đường hầm Cloudflare (HTTPS) để cài lên iPhone; địa chỉ được chép vào clipboard |
| `--dev` | Chế độ phát triển (`pnpm dev`, không build) |
| `--port 3000` | Đổi cổng |
| `--no-pull`, `--rebuild`, `--reinstall`, `--no-worker`, `--no-open` | Không kéo git, build lại, cài lại thư viện, không chạy worker, không mở trình duyệt |

Ví dụ: `kotes.bat --tunnel`. Trạng thái lưu ở `.kotes-local/` (không commit).

## Chạy local (từng lệnh)

```bash
pnpm install
cp .env.example .env        # điền AUTH_SECRET (openssl rand -base64 32)
pnpm exec prisma migrate dev
pnpm db:seed                # dữ liệu mẫu, tài khoản demo@kotes.local
pnpm dev                    # http://localhost:3000
pnpm worker                 # tiến trình gửi nhắc nhở (terminal thứ hai)
```

Khi dev không cần SMTP: link đăng nhập được in ra console của server.

Lệnh hữu ích: `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm e2e` (sau `pnpm build`) · `pnpm format`. Triển khai: xem [DEPLOY.md](DEPLOY.md).

## Cấu trúc

```
packages/core   lõi dùng chung web/mobile/desktop: lịch âm, lặp sự kiện, ngày lễ, múi giờ, định dạng tiếng Việt
apps/mobile     app iOS/Android (Expo)
apps/desktop    app Windows/macOS (Tauri 2)
src/modules     events, people, families, reminders, notifications, ai, calendar-export
src/worker      scheduler nhắc nhở (tiến trình riêng)
src/app         routes & UI
prisma/         schema + migrations
```

## Biến môi trường

Xem `.env.example` (database, auth, email, AI, VAPID, Telegram).

## Chuyển sang PostgreSQL

```bash
pnpm db:provider postgresql   # đổi provider trong schema
# đặt DATABASE_URL=postgresql://... rồi
pnpm exec prisma migrate deploy
```

## Lộ trình

1. Nền tảng ✅ · 2. `core/lunar` ✅ · 3. Events & recurrence ✅ · 4. UI lịch + PWA ✅ · 5. Reminders & worker ✅ · 6. AI ✅ · 7. Gia đình & gia phả ✅ · 8. AI ảnh, ICS, import/export, Telegram ✅ · 9. E2E, Docker, deploy ✅ · 10–13. Huyền học ✅ (gồm Tử Vi Đẩu Số, xin xăm, bói Kiều, Bát Trạch) · App iOS/Android, Windows/macOS ✅ · Giao diện mới, 4 ngôn ngữ ✅ · Kho tri thức offline theo KOLF Knowledge Engineering Standard ✅.

Tiếp theo: tích hợp vào Kuniveser; app điện thoại và máy tính đa ngôn ngữ; chuyên gia rà soát nội dung kho tri thức.

## Lịch âm (`packages/core/src/lunar`)

Thuật toán thiên văn của Hồ Ngọc Đức, tính theo **UTC+7** (khác lịch Trung Quốc UTC+8: Tết 1985, 2007, 2030… lệch ngày). Hỗ trợ 1900–2100: đổi âm↔dương, tháng nhuận, Can Chi (năm/tháng/ngày), con giáp, 24 tiết khí.

Test (`pnpm test`) gồm: các mốc Tết, round-trip mọi ngày 1900–2100, tính liên tục của tháng/năm âm, và đối chiếu độc lập với thư viện thiên văn `ephem` (fixture sinh bằng `python3 scripts/gen-lunar-fixture.py`).

## Sự kiện & lặp lại (`packages/core/src/recurrence`, `src/modules/events`)

- Lặp hằng năm / hằng tháng / một lần, theo âm hoặc dương; tính "giỗ lần thứ N", "N tuổi".
- Giỗ rơi vào **tháng nhuận**: cúng tháng thường (mặc định), tháng nhuận nếu năm đó có, hoặc cả hai.
- **Ngày 30 âm** gặp tháng thiếu: lùi về 29 (mặc định) hoặc sang mùng 1 tháng sau. **29/02**: 28/02 hoặc 01/03.
- Ngày lễ Việt Nam ở `packages/core/src/holidays/vn-holidays.json` (lễ nghỉ theo luật, lễ truyền thống, mùng 1/Rằm); người dùng bật/tắt từng ngày. Ngày 27/7 và 24/11 thành ngày nghỉ hưởng lương từ năm 2027 theo luật sửa đổi thông qua 21/11/2026 (hiệu lực 01/3/2027).

API (cần đăng nhập, trừ `GET /api/holidays`):

| Method | Đường dẫn | Mô tả |
| --- | --- | --- |
| GET / POST | `/api/events` | Danh sách / tạo sự kiện (kèm `reminders` nhắc trước 0–365 ngày với giờ riêng và `sound`; mặc định nhắc trước 3, 1 ngày và đúng ngày lúc 07:00) |
| GET / PATCH / DELETE | `/api/events/:id` | Xem / sửa một phần / xóa |
| GET | `/api/agenda?from=YYYY-MM-DD&days=30&holidays=1` | Sự kiện + ngày lễ sắp tới |
| GET | `/api/holidays?year=2026` | Danh mục ngày lễ và ngày dương của năm |
| PUT | `/api/holidays/prefs` | `{ key, enabled }` bật/tắt một ngày lễ |

Phân quyền: sự kiện cá nhân chỉ chủ sở hữu thấy; sự kiện nhóm gia đình theo vai trò owner / editor / viewer.

## Giao diện & PWA

- **Hôm nay** (`/dashboard`): tờ lịch xé với ngày dương, âm, Can Chi, tiết khí; lật ngày trước/sau; danh sách 60 ngày tới.
- **Lịch tháng** (`/calendar`): ngày dương và âm song song, mùng 1/Rằm tô vàng, Chủ nhật và lễ nghỉ tô đỏ; bấm ngày để xem và thêm sự kiện.
- **Sự kiện** (`/events`): thêm/sửa/xóa, xem trước "lần tới" ngay khi nhập, tùy chọn tháng nhuận/ngày 30/29-02 chỉ hiện khi cần.
- **Đổi ngày** (`/convert`): tính hoàn toàn trên máy, dùng được khi offline, không cần đăng nhập.
- PWA: `manifest.webmanifest`, icon (sinh lại bằng `python3 scripts/gen-icons.py`), service worker `public/sw.js` (chỉ đăng ký ở bản production). Trang đã mở được lưu để xem lại khi mất mạng; đăng xuất sẽ xóa bản lưu.
- Font Be Vietnam Pro tự host qua `@fontsource`, không gọi Google Fonts.
- Giao diện "Đêm trăng KUVKO": nền đêm như logo, tím logo làm màu nhấn, đỏ son cho Chủ nhật và ngày lễ, vàng kim cho âm lịch. Trăng trên tờ lịch vẽ đúng pha của ngày (tính bằng `astronomy-engine`), lịch tháng có trăng ở ngày Rằm. App điện thoại (Expo) dùng cùng bảng màu, cùng cách tính pha trăng (`@kotes/core/moon`), vuốt tờ lịch để đổi ngày.
- Logo chung (chữ V tím giữa hai chevron) thay cho chữ KOTES; icon web, app điện thoại, app máy tính sinh lại bằng `python3 scripts/gen-icons.py`.
- Chuyển động: sang ngày sau thì tờ lịch bị xé bay khỏi gáy, lùi ngày thì tờ được đặt lại lên xấp; điện thoại vuốt trái/phải, máy tính dùng phím ←/→. Lịch tháng trượt theo chiều chuyển tháng, nền mục đang chọn ở thanh bên trượt theo. Máy bật "giảm chuyển động" thì tắt hết.

## Nhắc nhở (`src/worker`, `src/modules/reminders`, `src/modules/notifications`)

- `pnpm worker` chạy mỗi đầu phút: tìm lời nhắc đến hạn theo **múi giờ của từng người** (sự kiện nhóm thì nhắc mọi thành viên), gửi qua Web Push / email, ghi log vào `ReminderDispatch`.
- Không gửi trùng: khóa duy nhất (rule, người nhận, ngày xảy ra, kênh) và "nhận việc" bằng cập nhật có điều kiện, chạy nhiều worker cùng lúc vẫn an toàn. Worker tắt quá 6 giờ thì bỏ lời nhắc cũ thay vì nhắc muộn.
- Lỗi tạm thời thử lại sau 1, 5, 30, 120 phút; lỗi vĩnh viễn (chưa bật thông báo, chưa cấu hình) thì dừng.
- Thông báo có nút **Nhắc lại sau 1 giờ** và **Đã chuẩn bị xong** (dừng mọi lời nhắc còn lại của lần đó).
- **Lời nhắc tùy ý cho từng sự kiện:** tối đa 10 lời nhắc, mỗi lời nhắc chọn nhắc trước bao nhiêu ngày (0–365) hoặc chọn thẳng ngày trên lịch (hai ô tự đồng bộ theo lần xảy ra sắp tới), giờ nhắc riêng; có nút thêm nhanh (đúng ngày, 1 ngày, 3 ngày, 1–2 tuần, 30 ngày). Sửa được cả trên app điện thoại.
- **Nhắc mùng 1 và Rằm** không cần tạo sự kiện (Cài đặt → Âm thanh và nhắc mùng 1, Rằm): chọn mùng 1 và/hoặc Rằm, nhắc đúng ngày hoặc trước N ngày (nhiều lần), giờ, kênh, âm thanh. Rằm tháng Giêng, tháng Bảy, tháng Tám có tên riêng. Gửi một lần cho mỗi (ngày, mốc nhắc, kênh) qua `DigestDispatch` loại `lunar`.
- **Âm thanh thông báo trên app điện thoại:** chuông chùa, chiêng, mõ gỗ, chuông gió, đàn tranh, sáo trúc hoặc tiếng mặc định của máy; chọn mặc định trong Cài đặt hoặc riêng từng sự kiện, có nút nghe thử. Âm thanh do `scripts/gen-sounds.py` tổng hợp bằng code (không vướng bản quyền). iOS đọc tên file trong push, Android dùng kênh riêng cho từng âm thanh. Thông báo trên trình duyệt (kể cả web app trên Màn hình chính iPhone) không đổi được tiếng: trình duyệt và hệ điều hành tự quyết.
- Bản tin 7 giờ sáng: hằng ngày và/hoặc sáng thứ hai; không có gì thì không gửi.
- Bật Web Push: `npx web-push generate-vapid-keys`, điền `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` vào `.env`, chạy bản production (`pnpm build && pnpm start`), rồi vào **Cài đặt → Bật thông báo**. Trên iPhone phải "Thêm vào Màn hình chính" trước (iOS 16.4+), trang Cài đặt có hướng dẫn.
- Email: đặt `EMAIL_SERVER`; khi dev chưa đặt thì nội dung email in ra console của worker.

## Trợ lý AI (`src/modules/ai`)

Bật bằng `ANTHROPIC_API_KEY` (mô hình đặt ở `AI_MODEL`), hoặc dùng mô hình cục bộ qua API kiểu OpenAI (`AI_PROVIDER=local`). Mọi lệnh gọi AI đi qua `AIProvider`. Không có AI thì huyền học dùng diễn giải soạn sẵn từ kho tri thức.

- **Nhập nhanh bằng câu** (trang Thêm sự kiện): AI chỉ hiểu câu và trả bản nháp; việc đổi âm ↔ dương luôn do `core/lunar` làm. Bản nháp được validate rồi điền vào form để người dùng xem lại.
- **Trợ lý** (`/assistant`): AI dùng công cụ `get_agenda`, `convert_date`, `day_info`, `list_events` để tra dữ liệu thật của người dùng thay vì tự đoán ngày.
- **Theo sự kiện**: checklist chuẩn bị (lưu theo năm), 3 lời nhắn theo giọng văn, gợi ý quà theo người nhận và ngân sách.
- An toàn: nội dung người dùng được bọc trong thẻ dữ liệu, chỉ gửi thông tin cần cho từng yêu cầu, giới hạn lượt theo giờ/ngày (`AI_LIMIT_HOUR`, `AI_LIMIT_DAY`), người dùng tắt được AI trong Cài đặt.

## Gia đình & gia phả (`src/modules/family`, `src/modules/people`)

- **Nhóm gia đình** (`/family`): tạo nhóm, mời bằng link chung hoặc email đích danh (hạn 7 ngày), vai trò chủ nhóm / được sửa / chỉ xem; nhóm luôn còn ít nhất một chủ nhóm.
- Sự kiện chọn "Thuộc về" một nhóm thì cả nhà cùng thấy và cùng được nhắc, mỗi người theo múi giờ riêng.
- **Phân công** trên trang sự kiện nhóm: giao việc cho từng người theo năm hoặc mọi năm; lời nhắc gửi cho người đó kèm "Phần việc của bạn".
- **Gia phả** (`/people`): người thân với ngày sinh/ngày mất (âm hoặc dương, có tháng nhuận), cha, mẹ, vợ/chồng; cây hiển thị theo thế hệ. KOTES tự tạo sinh nhật (người còn sống) hoặc ngày giỗ (người đã mất) và cập nhật khi sửa thông tin.

## Nhập/xuất & tích hợp (`src/modules/interop`, Telegram)

- **Nhập từ ảnh** (`/events/import`): chụp sổ ghi ngày giỗ, AI đọc thành danh sách để duyệt từng dòng; ảnh không được lưu.
- **CSV/JSON**: tải về ở Cài đặt → Dữ liệu; nhập lại qua `/events/import`. CSV có BOM cho Excel, chặn công thức; cột `title, kind, calendar, day, month, year, isLeapMonth, recurrence, note`, chấp nhận chữ Việt (giỗ, âm, hằng năm…).
- **Đồng bộ lịch (ICS)**: Cài đặt → tạo link `/api/ics/<token>.ics`, dán vào Google Calendar / lịch iPhone. Mỗi lần xảy ra của giỗ âm lịch được quy ra ngày dương (30 ngày trước → 2 năm tới); thêm `?holidays=1` để kèm ngày lễ. Thu hồi link bất cứ lúc nào.
- **Telegram**: tạo bot với @BotFather, đặt `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`, `AUTH_URL` (https) rồi `pnpm telegram:webhook`. Người dùng bấm "Kết nối Telegram" trong Cài đặt (link ký HMAC, hạn 30 phút). Lệnh: `/homnay`, `/saptoi`, `/huy`. Chỉ trả lời chat riêng.

## Huyền học (`src/modules/divination`)

Mỗi hệ là một plugin `DivinationSystem` (khai báo field, `compute`, nguồn dữ liệu). Phần tính (rút bài, gieo quẻ, lập lá số, tra bảng) do code làm, có test và seed để xem lại; AI chỉ diễn giải kết quả đã tính, theo quy tắc an toàn chung (`safety.ts`): nhãn giải trí/tham khảo, không phán bệnh tật/tai nạn, không khuyên đầu tư, **không bao giờ đưa số lô đề/xổ số** (chặn cả trước khi gọi AI).

| Đợt | Hệ |
| --- | --- |
| Việt Nam | Ngày giờ tốt xấu (12 thần hoàng/hắc đạo, 12 trực, giờ hoàng đạo, Lý Thuần Phong), Tuổi & hạn (nạp âm, Cửu Diệu, Tam Tai, Kim Lâu, Hoang Ốc), Xem tuổi hợp, Thần số học, Tarot, Kinh Dịch (xu, Mai Hoa), Giải mộng |
| Quốc tế | Chiêm tinh phương Tây (hành tinh, cung Mọc), Bát tự/Saju, Cửu Tinh, Jyotish (cung Trăng, nakshatra), Maya Tzolk'in, Chaldean, Lenormand, Rune, Omikuji |
| Qua ảnh (AI) | Chỉ tay, bã trà/cà phê, tướng mặt (phải bật đồng ý riêng); ảnh không được lưu |
| Gói JSON | Thả file vào `divination-packs/` (hoặc `DIVINATION_PACKS_DIR`), app tự nạp trong 1 phút, không cần build. Hai kiểu: `draw` (rút thẻ) và `dateTable` (tra theo ngày sinh). Xem 2 gói mẫu. |

Vị trí thiên thể tính bằng `astronomy-engine` (MIT), không dùng Swiss Ephemeris (AGPL). Hồ sơ ngày sinh nhập một lần ở `/divination/profile`, có nút tắt cả mục. Kết quả rút bài tải được thành ảnh 1080×1350 để chia sẻ (không kèm câu hỏi hay dữ liệu cá nhân).

Tử Vi Đẩu Số an Mệnh, Thân, cục, 14 chính tinh, phụ tinh chính, tứ hóa, Tuần Triệt, Hỏa Linh, vòng Tràng Sinh, Bác Sĩ, Thái Tuế, đại vận và tiểu vận; chưa có miếu vượng và nhóm sao nhỏ ([chi tiết](docs/knowledge/tu-vi-coverage.md)). Bát tự có thập thần, tàng can, đại vận. Bát Trạch tính cung phi và 8 hướng. Xin xăm dùng 36 thẻ KOTES tự soạn (không chép thẻ Quan Âm), kèm xin keo. Bói Kiều rút ngẫu nhiên trong toàn văn 3.254 câu Truyện Kiều. Không có AI thì có diễn giải soạn sẵn từ kho tri thức.

## App điện thoại & máy tính

Repo là pnpm workspace: web ở gốc, `packages/core` dùng chung, `apps/mobile` (Expo, iOS + Android) và `apps/desktop` (Tauri 2, Windows + macOS). Xem README trong từng thư mục.

- App đăng nhập qua trang `/connect` của máy chủ (người dùng đăng nhập web rồi bấm "Cho phép"); máy chủ cấp token `kt_…` (chỉ lưu bản băm), app gửi `Authorization: Bearer`. Thu hồi ở Cài đặt → Ứng dụng đã kết nối.
- Thông báo cho app iOS/Android đi qua Expo push (cùng kênh "Thông báo trên máy" với Web Push). Đặt `EXPO_ACCESS_TOKEN` nếu bật bảo mật push của Expo.
- API cho app: `GET /api/me`, `POST/DELETE /api/devices`, `POST /api/app-logout`, cùng các API sự kiện/agenda sẵn có.
- GitHub Actions: workflow **Mobile (Expo)** (typecheck, bundle; build EAS khi chạy tay) và **Desktop (Tauri)** (build Windows + macOS khi chạy tay hoặc đẩy tag `v*`).

## Ngôn ngữ

Giao diện web có tiếng Việt, tiếng Trung (giản thể), tiếng Nhật và tiếng Hàn. Người dùng chọn ở Cài đặt hoặc trang đăng nhập (lưu cookie và tài khoản); chưa chọn thì theo `Accept-Language`.

- Chuỗi giao diện: `src/i18n/messages/{vi,zh,ja,ko}.ts`, cùng khóa với bản tiếng Việt (test kiểm đủ khóa và chỗ điền `{...}`).
- Ngày âm, Can Chi, con giáp, tiết khí, giờ hoàng đạo, tên ngày lễ, loại sự kiện: `packages/core/src/i18n.ts` (dùng được cho app).
- Vẫn bằng tiếng Việt: nội dung Huyền học, tục ngữ (ẩn khi không phải tiếng Việt), lời báo lỗi từ máy chủ, gợi ý AI (trợ lý chat trả lời theo ngôn ngữ người hỏi), app điện thoại và máy tính.

## Kho tri thức offline

`knowledge-packs/` chứa 11 gói tri thức (K01–K10): lịch pháp, phong tục, Tử Vi, Bát tự, Kinh Dịch, Tarot, phong thủy, thần số học, tri thức dân gian, toàn văn Truyện Kiều, thuật ngữ xem qua ảnh. Làm theo KOLF Knowledge Engineering Standard V1.0:

- Mỗi mục có nguồn hoặc ghi rõ là KOTES biên soạn, kèm độ tin cậy và tình trạng rà soát (trang tra cứu hiện nhãn này). Bảng tra được test đối chiếu với code tính toán.
- Dựng lại từ dữ liệu gốc bằng pipeline có checkpoint: `pnpm knowledge:build`. Kiểm bằng `pnpm knowledge:check`, chạy bộ câu hỏi kiểm định bằng `pnpm knowledge eval`. CI dựng lại kho và so với bản đã commit.
- Gói bị sửa sau khi đóng dấu checksum, hoặc chứa câu nhắm vào AI, thì không được nạp.
- Tra ở trang **Tra cứu** (`/knowledge`); trợ lý chat dùng công cụ `search_knowledge` và báo thiếu dữ liệu thay vì bịa. Bật tìm kiếm ngữ nghĩa bằng mô hình embedding cục bộ (`LOCAL_EMBED_MODEL`).

Tài liệu: [docs/knowledge/](docs/knowledge/README.md) (kiến trúc, nguồn, từ điển dữ liệu, giấy phép, báo cáo bao phủ, hướng dẫn cập nhật).
