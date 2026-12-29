<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/kuvko-logo-horizontal-on-dark.svg" />
    <img src="public/brand/kuvko-logo-horizontal-color.svg" alt="KUVKO" height="64" />
  </picture>
</p>

# KOTES

**Tiếng Việt** · [English](README.en.md)

Lịch âm dương và trợ lý nhắc ngày cho gia đình Việt: **giỗ, sinh nhật, ngày cưới, lễ Tết, mùng 1 và Rằm**. KOTES tự tính ngày âm ra ngày dương mỗi năm và nhắc cả nhà trước khi tới, kèm huyền học, kho tri thức offline và trợ lý AI.

Có bản web (cài được thành app trên Màn hình chính), app iOS/Android và app Windows/macOS. Web, app điện thoại và app máy tính đều có tiếng Việt, Anh, Trung, Nhật, Hàn; lời nhắc, bản tin và email đăng nhập gửi theo ngôn ngữ của từng người.

## Mục lục

- [Chạy nhanh trên máy](#chạy-nhanh-trên-máy)
- [Cài lên iPhone](#cài-lên-iphone)
- [Tính năng](#tính-năng)
- [Cho lập trình viên](#cho-lập-trình-viên)
- [Tài liệu khác](#tài-liệu-khác)

## Chạy nhanh trên máy

**Windows:** bấm đúp `kotes.bat`. **macOS/Linux:** `./kotes.sh`.

`kotes.bat` dùng được ở 2 chỗ: để trong thư mục code thì chạy code ở đó; chép riêng ra Desktop thì lần đầu nó tự tải code về `%USERPROFILE%\KOTES`. Trước khi chạy, nó kiểm tra và tự cài Git, Node.js 22 trở lên bằng winget, rồi hiện menu:

| Số  | Việc                                                        |
| --- | ----------------------------------------------------------- |
| 1   | Chạy KOTES trên máy này (thường dùng)                       |
| 2   | Chạy và mở cho iPhone qua mạng (HTTPS)                      |
| 3   | Chạy, không cập nhật bản mới từ GitHub                      |
| 4   | Build lại rồi chạy (khi giao diện lỗi lạ)                   |
| 5   | Cài lại thư viện, build lại rồi chạy (khi báo lỗi thư viện) |
| 6   | Chế độ phát triển (sửa code thấy ngay)                      |
| 7   | Sửa cấu hình `.env` (email, AI, Telegram…)                  |
| 8   | Tạo lối tắt KOTES có icon trên Desktop                      |
| 9   | Mở thư mục KOTES                                            |

Gọi kèm tham số (vd `kotes.bat --tunnel`) thì chạy thẳng, không hiện menu. CI chạy thử file này trên Windows mỗi khi nó đổi.

Lần đầu mất vài phút, các lần sau vài giây. Mỗi lần chạy, script tự:

1. Kéo bản mới từ git (bỏ qua nếu bạn đang sửa code dở).
2. Cài thư viện, **chỉ khi `pnpm-lock.yaml` đổi**.
3. Tạo `.env` nếu chưa có, tự sinh `AUTH_SECRET` và khóa thông báo đẩy.
4. Cập nhật cơ sở dữ liệu.
5. Build, **chỉ khi mã nguồn đổi**.
6. Chạy web và tiến trình gửi lời nhắc, rồi mở trình duyệt.

Ctrl+C để tắt.

| Tùy chọn                                  | Tác dụng                                                                    |
| ----------------------------------------- | --------------------------------------------------------------------------- |
| `--tunnel`                                | Mở đường hầm Cloudflare (HTTPS) cho iPhone; địa chỉ được chép vào clipboard |
| `--dev`                                   | Chế độ phát triển (`pnpm dev`, không build)                                 |
| `--port 3000`                             | Đổi cổng                                                                    |
| `--no-pull` · `--rebuild` · `--reinstall` | Không kéo git · build lại · cài lại thư viện                                |
| `--no-worker` · `--no-open`               | Không chạy tiến trình nhắc · không mở trình duyệt                           |

Không cần tài khoản: trang đăng nhập có nút **Dùng luôn, không cần đăng nhập**, dữ liệu gắn với trình duyệt đó và chuyển được vào tài khoản sau này. Muốn đăng nhập mà chưa cấu hình email thì mã 6 số và link in ra ngay trong cửa sổ đang chạy. Trạng thái của script lưu ở `.kotes-local/` (không commit).

## Đưa lên mạng cho cả nhà dùng

`kotes.bat` chỉ chạy khi máy đang bật. Muốn có link `https://` chạy cả khi tắt máy: thuê một VPS Ubuntu, rồi bấm đúp **`Phat-hanh.bat`**. Nó hỏi IP, tên miền (chưa mua cũng được), chép dữ liệu đang có lên, tự cài và hiện link. Có bản mới thì bấm đúp lại. Chi tiết: [DEPLOY.md](DEPLOY.md).

## Cài lên iPhone

Không cần máy Mac.

1. Trên laptop chạy `kotes.bat --tunnel`, chép địa chỉ `https://….trycloudflare.com` nó in ra.
2. Mở địa chỉ đó bằng **Safari** trên iPhone → Chia sẻ → **Thêm vào Màn hình chính**.
3. Mở KOTES từ Màn hình chính, bấm **Dùng luôn, không cần đăng nhập**, hoặc nhập email rồi gõ mã 6 số nhận được.
4. Cài đặt → **Bật thông báo**.

Muốn địa chỉ cố định thì triển khai lên VPS ([DEPLOY.md](DEPLOY.md)). Muốn app iOS thật (có âm thanh thông báo riêng) thì build bằng EAS, cần tài khoản Apple Developer. Hướng dẫn đầy đủ và cách xử lý lỗi: [docs/INSTALL_IPHONE.md](docs/INSTALL_IPHONE.md).

## Tính năng

### Lịch

- **Hôm nay:** tờ lịch với ngày dương, âm, Can Chi, tiết khí, giờ hoàng đạo; trăng vẽ đúng pha của ngày. Sang ngày sau thì tờ lịch bị xé bay, lùi ngày thì tờ được đặt lại; điện thoại vuốt trái/phải, máy tính dùng phím ←/→. Bên dưới là danh sách 60 ngày tới.
- **Lịch tháng:** ngày dương và âm song song, mùng 1 và Rằm tô vàng (Rằm có trăng), Chủ nhật và ngày nghỉ lễ tô đỏ. Vạch vàng là ngày đẹp, vạch xám là ngày nên tránh việc lớn; chọn một ngày để xem nên làm gì, kiêng gì, xung tuổi nào.
- **Ngày tốt:** chọn việc (cưới hỏi, động thổ, về nhà mới, khai trương, ký hợp đồng, mua xe, đi xa, cúng lễ, cải táng), chọn người trong gia phả; KOTES gợi ý những ngày hợp nhất kèm lý do, bấm một cái là thành sự kiện có nhắc.
- **Đổi ngày âm ↔ dương:** tính hoàn toàn trên máy, không cần mạng, không cần đăng nhập.
- **Âm lịch Việt Nam chuẩn:** thuật toán thiên văn của Hồ Ngọc Đức theo múi giờ UTC+7 (khác lịch Trung Quốc UTC+8, nên Tết 1985, 2007, 2030… lệch ngày), hỗ trợ 1900–2100, có tháng nhuận, Can Chi, 24 tiết khí.
- **Ngày lễ Việt Nam:** lễ nghỉ theo luật, lễ truyền thống, mùng 1/Rằm; bật/tắt từng ngày. Từ năm 2027 có thêm ngày nghỉ 27/7 và 24/11 theo luật sửa đổi thông qua ngày 21/11/2026.

### Sự kiện

- Giỗ, sinh nhật, ngày cưới, kỷ niệm, theo âm hoặc dương; lặp hằng năm, hằng tháng hoặc một lần. Tự tính "giỗ lần thứ N", "N tuổi", xem trước lần tới ngay khi nhập.
- Xử lý các trường hợp khó: giỗ rơi vào **tháng nhuận** (cúng tháng thường, tháng nhuận hoặc cả hai), **ngày 30 âm** gặp tháng thiếu (lùi về 29 hoặc sang mùng 1), **29/02**.
- **Nhập nhanh bằng câu** (AI hiểu câu, còn việc tính ngày luôn do code làm), **nhập từ ảnh** sổ ghi ngày giỗ (ảnh không được lưu), nhập/xuất CSV và JSON.

### Nhắc nhở

- **Lời nhắc tùy ý cho từng sự kiện:** tối đa 10 lời nhắc. Mỗi lời nhắc chọn nhắc trước bao nhiêu ngày (0–365) hoặc chọn thẳng ngày trên lịch, giờ nhắc riêng. Mặc định nhắc trước 3 ngày, 1 ngày và đúng ngày lúc 07:00.
- **Nhắc mùng 1 và Rằm** không cần tạo sự kiện: chọn ngày, nhắc đúng ngày hoặc trước nhiều mốc, chọn giờ, kênh, âm thanh. Rằm tháng Giêng, tháng Bảy, tháng Tám có tên riêng.
- **Kênh nhận:** thông báo trên máy (web và app), email, Telegram. Bản tin buổi sáng hằng ngày hoặc hằng tuần.
- Thông báo có nút **Nhắc lại sau 1 giờ** và **Đã chuẩn bị xong**.
- **Âm thanh trên app điện thoại:** chuông chùa, chiêng, mõ gỗ, chuông gió, đàn tranh, sáo trúc hoặc tiếng mặc định; chọn chung hoặc riêng từng sự kiện, có nút nghe thử. Thông báo trên trình duyệt (kể cả bản trên Màn hình chính iPhone) không đổi được tiếng vì trình duyệt không cho phép.
- Nhắc đúng **múi giờ của từng người**; không gửi trùng; tiến trình nhắc tắt quá 6 giờ thì bỏ lời nhắc cũ thay vì nhắc muộn.

### Gia đình

- **Nhóm gia đình:** mời bằng link hoặc email, vai trò chủ nhóm / được sửa / chỉ xem. Sự kiện của nhóm thì cả nhà cùng thấy, cùng được nhắc.
- **Phân công** việc chuẩn bị cho từng người, theo từng năm hoặc mọi năm.
- **Gia phả:** cây kéo, phóng to được, có cả bên nội và bên ngoại; dưới tên là tuổi hưởng thọ hoặc hưởng dương, bấm vào xem ngày mất, giỗ tới và họ hàng. Chưa rõ ngày thì hiện `?`. Bắt đầu từ đời nào cũng được, thêm đời trên sau vẫn nối đúng chỗ. Có 5 kiểu cây để chọn (Sơn son thếp vàng, Giấy dó, Đầm sen, Cội đa, Đêm trăng) và đặt được tên dòng họ ghi trên cây. KOTES tự tạo sinh nhật cho người còn sống và ngày giỗ cho người đã mất.
- **Đồng bộ lịch (ICS)** sang Google Calendar hoặc lịch iPhone, giỗ âm lịch được quy ra ngày dương.

### Huyền học

Tính toán do code làm, có test; AI (hoặc lời giải soạn sẵn khi không có AI) chỉ diễn giải. Luôn gắn nhãn giải trí/tham khảo, không phán bệnh tật hay tai nạn, không khuyên đầu tư, **không bao giờ đưa số lô đề, xổ số**.

| Nhóm     | Hệ                                                                                                                                                                                                                                          |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Việt Nam | Ngày giờ tốt xấu (nên/kiêng, 28 sao, Tam Nương, Nguyệt Kỵ), Tuổi và hạn (Tam Tai, Kim Lâu, Hoang Ốc, Cửu Diệu), Xem tuổi hợp, Tử Vi Đẩu Số, Bát Trạch, Xin xăm (100 thẻ Quan Âm), Bói Kiều (toàn văn 3.254 câu), Giải mộng (114 biểu tượng) |
| Quốc tế  | Tarot (tranh gốc 1909), Kinh Dịch (xu, Mai Hoa; 384 hào từ bản Ngô Tất Tố), Thần số học, Chiêm tinh phương Tây, Bát tự/Saju, Cửu Tinh, Jyotish, Maya Tzolk'in, Chaldean, Lenormand, Rune, Omikuji                                           |
| Qua ảnh  | Chỉ tay, bã trà/cà phê, tướng mặt (phải đồng ý riêng; ảnh không được lưu)                                                                                                                                                                   |
| Gói JSON | Thả file vào `divination-packs/`, app tự nạp, không cần build                                                                                                                                                                               |

Nơi sinh tìm trong 54.000 địa danh của GeoNames (mọi nơi từ 5.000 dân và mọi thị xã, thị trấn ở Việt Nam), gõ có dấu, không dấu, tên cũ (Sài Gòn) hay chữ Hán đều ra; không thấy thì máy chủ tra thêm OpenStreetMap. Ngày, giờ chọn trên lịch có ngày âm và bảng 12 canh giờ, hoặc gõ tay.

Kết quả bói tải được thành ảnh để chia sẻ (không kèm câu hỏi hay dữ liệu cá nhân). Phần Tử Vi đã và chưa làm: [docs/knowledge/tu-vi-coverage.md](docs/knowledge/tu-vi-coverage.md).

### Kho tri thức offline

16 gói tri thức, 476 mục về lịch pháp, lịch vạn niên, phong tục, Tử Vi, Bát tự, Kinh Dịch, Tarot, phong thủy, thần số học, văn học dân gian, toàn văn Truyện Kiều, thuật ngữ xem qua ảnh. Làm theo KOLF Knowledge Engineering Standard V1.0:

- Mỗi mục có nguồn hoặc ghi rõ là KOTES biên soạn, kèm nhãn độ tin cậy. Bảng tra được test đối chiếu với code.
- Tra ở trang **Tra cứu**. Trợ lý chat tra kho này, nêu nguồn và báo thiếu dữ liệu thay vì bịa.
- Gói bị sửa sau khi đóng dấu hoặc chứa câu nhắm vào AI thì không được nạp.

Chi tiết: [docs/knowledge/](docs/knowledge/README.md).

### Trợ lý AI

- **Đăng nhập AI của bạn** ngay trong Cài đặt → AI, không phải sửa file nào: OpenRouter (Claude, GPT, Gemini, DeepSeek… và mô hình miễn phí), ChatGPT Plus/Pro (khi mở KOTES trên chính máy đang chạy nó), hoặc dán khoá Gemini, Claude, OpenAI. Người dùng không đăng nhập KOTES cũng nối được. Khoá mã hoá bằng `AUTH_SECRET` trước khi lưu.
- Chủ máy chủ cũng có thể đặt AI chung bằng Claude (`ANTHROPIC_API_KEY`) hoặc mô hình chạy trên máy như Ollama (`AI_PROVIDER=local`). Không có AI thì mọi tính năng chính vẫn chạy.
- **Trợ lý chat** tra dữ liệu thật của người dùng (lịch, sự kiện, đổi ngày, kho tri thức) thay vì tự đoán.
- Theo từng sự kiện: checklist chuẩn bị, lời nhắn, gợi ý quà.
- Giới hạn lượt dùng theo giờ/ngày; người dùng tắt được AI trong Cài đặt.

### Giao diện

- Giao diện tối "Đêm trăng KUVKO": nền đêm như logo, tím logo làm màu nhấn, đỏ son cho Chủ nhật và ngày lễ, vàng kim cho âm lịch. Web và app điện thoại dùng chung bảng màu và cách tính pha trăng.
- Logo chung của KUVKO thay cho chữ KOTES ở mọi nơi.
- Máy bật "giảm chuyển động" thì tắt hết hiệu ứng.
- Cài được thành app (PWA); trang đã mở xem lại được khi mất mạng.

## Cho lập trình viên

### Công nghệ

Next.js 16 (App Router) · TypeScript strict · Tailwind CSS 4 · Prisma 7 (SQLite qua libSQL, hoặc PostgreSQL) · Auth.js (magic link + Google) · Zod · Vitest · Playwright. App điện thoại: Expo (React Native). App máy tính: Tauri 2.

### Chạy từng lệnh

```bash
pnpm install
cp .env.example .env          # điền AUTH_SECRET (openssl rand -base64 32)
pnpm exec prisma migrate dev
pnpm db:seed                  # dữ liệu mẫu, tài khoản demo@kotes.local
pnpm dev                      # http://localhost:3000
pnpm worker                   # tiến trình gửi lời nhắc (cửa sổ thứ hai)
```

| Lệnh                                                                    | Việc                                                       |
| ----------------------------------------------------------------------- | ---------------------------------------------------------- |
| `pnpm lint` · `pnpm typecheck` · `pnpm format`                          | Kiểm và định dạng code                                     |
| `pnpm test`                                                             | Unit test (Vitest)                                         |
| `pnpm e2e`                                                              | E2E (Playwright), chạy sau `pnpm build`                    |
| `pnpm knowledge:check` · `pnpm knowledge eval` · `pnpm knowledge:build` | Kiểm kho tri thức, chạy bộ câu hỏi kiểm định, dựng lại kho |
| `python3 scripts/gen-icons.py` · `python3 scripts/gen-sounds.py`        | Sinh lại icon từ logo, sinh lại âm thanh thông báo         |
| `pnpm telegram:webhook`                                                 | Đăng ký webhook cho bot Telegram                           |

### Cấu trúc

```
src/app              trang và API (Next.js App Router)
src/modules          events, people, family, reminders, notifications, ai,
                     divination, knowledge, interop, apps
src/worker           tiến trình gửi lời nhắc (chạy riêng)
src/i18n             chữ giao diện (vi là gốc; en, zh, ja, ko phải đủ khóa như vi)
packages/core        lõi dùng chung web/app: âm lịch, lặp sự kiện, ngày lễ,
                     múi giờ, pha trăng, âm thanh, chữ tiếng Việt
apps/mobile          app iOS/Android (Expo)
apps/desktop         app Windows/macOS (Tauri 2)
knowledge-packs/     gói tri thức (sinh từ knowledge/ bằng pipeline)
knowledge/           dữ liệu gốc, script dựng gói, danh mục nguồn, bộ câu hỏi kiểm định
divination-packs/    gói huyền học JSON nạp thêm
public/brand/         logo KUVKO chính thức (kuvko-brand v1.0.0), không sửa tay
data/places.tsv.gz   54.000 địa danh cho nơi sinh (GeoNames, sinh bằng scripts/gen-places.mjs)
prisma/              schema và migration
scripts/             kotes.mjs (chạy một chạm), sinh icon, âm thanh, fixture âm lịch
e2e/                 test E2E
```

### Thêm ngôn ngữ

1. Thêm mã vào `LOCALES` trong `packages/core/src/i18n.ts`, rồi thêm chữ cho lịch (thứ, tháng, tiết khí, tên ngày lễ, loại sự kiện).
2. Chép `src/i18n/messages/en.ts` ra file mới, dịch, rồi khai báo trong `src/i18n/messages/index.ts`.
3. `pnpm test` báo lỗi nếu thiếu khóa hoặc thiếu `{chỗ điền}`.

Rồi thêm chữ cho các phần còn lại:

- Lời nhắc và bản tin: `NOTIFY_TEXT` trong `src/modules/notifications/message.ts`, tên mùng 1/Rằm trong `src/modules/reminders/lunar.ts`.
- Email đăng nhập: `src/modules/notifications/signin-email.ts`.
- App điện thoại: `apps/mobile/src/lib/i18n.tsx` (TypeScript báo lỗi nếu thiếu khóa).
- App máy tính: `apps/desktop/src/launcher.js`, `desktop-notify.js` và menu khay trong `src-tauri/src/lib.rs`.

### Biến môi trường

Xem `.env.example`. Các nhóm chính:

| Biến                                                                       | Dùng cho                                                                 |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `DATABASE_URL`                                                             | CSDL (mặc định SQLite `file:./dev.db`)                                   |
| `AUTH_SECRET`, `AUTH_URL`, `AUTH_TRUST_HOST`                               | Đăng nhập                                                                |
| `EMAIL_SERVER`, `EMAIL_FROM`                                               | Gửi link đăng nhập và lời nhắc qua email                                 |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`                   | Thông báo trên trình duyệt (tạo bằng `npx web-push generate-vapid-keys`) |
| `EXPO_ACCESS_TOKEN`                                                        | Thông báo cho app iOS/Android (khi bật bảo mật push của Expo)            |
| `ANTHROPIC_API_KEY`, `AI_MODEL`, `AI_LIMIT_HOUR`, `AI_LIMIT_DAY`           | AI bằng Claude                                                           |
| `AI_PROVIDER=local`, `LOCAL_AI_URL`, `LOCAL_AI_MODEL`, `LOCAL_EMBED_MODEL` | AI và tìm kiếm ngữ nghĩa bằng mô hình chạy trên máy                      |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`   | Bot Telegram                                                             |
| `PLACES_ONLINE`                                                            | Đặt `0` để tìm nơi sinh chỉ trong kho offline, không tra OpenStreetMap   |
| `KNOWLEDGE_PACKS_DIR`, `DIVINATION_PACKS_DIR`                              | Thư mục gói tri thức / huyền học nạp thêm                                |

### API chính

Cần đăng nhập (cookie, hoặc `Authorization: Bearer kt_…` cho app), trừ `GET /api/holidays` và link ICS.

| Method               | Đường dẫn                                        | Mô tả                                                  |
| -------------------- | ------------------------------------------------ | ------------------------------------------------------ |
| GET / POST           | `/api/events`                                    | Danh sách / tạo sự kiện (kèm `reminders`, `sound`)     |
| GET / PATCH / DELETE | `/api/events/:id`                                | Xem / sửa / xóa                                        |
| GET                  | `/api/agenda?from=YYYY-MM-DD&days=30&holidays=1` | Sự kiện và ngày lễ sắp tới                             |
| GET                  | `/api/holidays?year=2026`                        | Ngày lễ và ngày dương của năm                          |
| PUT                  | `/api/holidays/prefs`                            | Bật/tắt một ngày lễ                                    |
| GET / PUT            | `/api/me/notify`                                 | Âm thanh mặc định, nhắc mùng 1/Rằm                     |
| POST                 | `/api/push/test`                                 | Gửi thông báo thử (kèm âm thanh)                       |
| GET                  | `/api/me` · POST/DELETE `/api/devices`           | Thông tin người dùng, đăng ký máy nhận thông báo (app) |
| GET                  | `/api/knowledge?q=…` · `/api/knowledge/:id`      | Tra kho tri thức                                       |
| GET                  | `/api/ics/<token>.ics`                           | Lịch ICS để đồng bộ                                    |

Phân quyền: sự kiện cá nhân chỉ chủ sở hữu thấy; sự kiện nhóm theo vai trò chủ nhóm / được sửa / chỉ xem.

### App điện thoại và máy tính

Repo là pnpm workspace: web ở gốc, `packages/core` dùng chung, `apps/mobile` và `apps/desktop` có README riêng.

- App chạy được không cần máy chủ: `packages/core/src/local/book.ts` trả lời đúng các đường dẫn API mà app gọi, dữ liệu lưu trong file trên điện thoại (`apps/mobile/src/lib/book.ts`). Máy chủ tắt thì app xem bằng bản lưu (`snapshot.ts`).
- App đăng nhập qua trang `/connect` của máy chủ; máy chủ cấp token `kt_…` (chỉ lưu bản băm), thu hồi được ở Cài đặt → Ứng dụng đã kết nối.
- Thông báo cho app đi qua Expo push. iOS phát âm thanh theo tên file trong push, Android dùng kênh riêng cho từng âm thanh.
- GitHub Actions: **CI** (lint, typecheck, test, build, E2E, Docker, dựng lại kho tri thức), **Mobile (Expo)** (typecheck, đóng gói; build EAS khi chạy tay), **VPS** (thử `Phat-hanh.bat` và cài thật lên Ubuntu khi các file đó đổi), **Desktop (Tauri)** (build Windows và macOS khi chạy tay hoặc đẩy tag `v*`).

### Bảo mật

- **Header:** CSP có nonce cho từng lượt tải trang (`src/proxy.ts`), chặn nhúng khung (clickjacking), `nosniff`, HSTS, giới hạn quyền camera/micro/vị trí (`next.config.ts`).
- **Khách (không đăng nhập):** mỗi trình duyệt một tài khoản ẩn riêng, giới hạn lượt tạo theo IP, tự dọn khi bỏ trống lâu. Tắt bằng `GUEST_MODE=0`; AI mặc định chỉ dành cho người đăng nhập (`GUEST_AI=1` để mở).
- **Đăng nhập:** mã 6 số hoặc link email dùng một lần; mỗi email xin tối đa 3 link/10 phút, 10 link/ngày, mỗi IP 10 lần/10 phút (`src/lib/rate-limit.ts`). Token app chỉ lưu bản băm.
- **Dữ liệu:** phân quyền theo chủ sở hữu và vai trò nhóm, kiểm tra dữ liệu gửi lên bằng Zod, ảnh gửi AI không lưu.
- **Thư viện:** `pnpm audit --prod` sạch; bản vá cho thư viện phụ nằm ở mục `overrides` trong `pnpm-workspace.yaml`.

### Đổi sang PostgreSQL

```bash
pnpm db:provider postgresql   # đổi provider trong schema
# đặt DATABASE_URL=postgresql://… rồi
pnpm exec prisma db push
```

Bản Docker trong [DEPLOY.md](DEPLOY.md) dùng sẵn PostgreSQL.

### Kiểm thử

- Âm lịch: các mốc Tết, đổi qua lại mọi ngày 1900–2100, đối chiếu độc lập với thư viện thiên văn `ephem`.
- Pha trăng tính trong `packages/core` lệch thư viện `astronomy-engine` dưới 0,5° suốt 10 năm.
- Kho tri thức: bảng tra đối chiếu với code, bộ câu hỏi kiểm định có nguồn tham chiếu, chống chèn chỉ thị, chạy offline.
- E2E chạy trên cả khung điện thoại và máy tính, bằng tiếng Việt và tiếng Anh.

## Tài liệu khác

- [DEPLOY.md](DEPLOY.md): đưa lên VPS bằng `Phat-hanh.bat` hoặc Docker Compose, có HTTPS.
- [docs/INSTALL_IPHONE.md](docs/INSTALL_IPHONE.md): cài lên iPhone (web app, EAS, Expo Go).
- [docs/knowledge/](docs/knowledge/README.md): kiến trúc, nguồn, giấy phép, báo cáo bao phủ, cách cập nhật kho tri thức.

## Lộ trình

Đã xong: lịch âm, sự kiện và lặp, giao diện và PWA, nhắc nhở và worker, AI, gia đình và gia phả, nhập/xuất, Telegram, ICS, E2E, Docker, huyền học, app iOS/Android và Windows/macOS, 5 ngôn ngữ trên web, app và lời nhắc, kho tri thức offline, giao diện Đêm trăng, lời nhắc tùy ý, nhắc mùng 1/Rằm, âm thanh thông báo.

Tiếp theo: tích hợp vào Kuniveser, chuyên gia rà soát nội dung phong tục và huyền học.
