import Link from "next/link";
import { db } from "@/lib/db";
import { aiConfigured, env, pushConfigured, telegramConfigured } from "@/lib/env";
import { makeLinkCode } from "@/modules/notifications/telegram-link";
import { currentUser } from "@/lib/session";
import { HOLIDAYS, type Holiday } from "@/core/holidays";
import { getHolidayPrefs } from "@/modules/events/service";
import { PushSetup } from "@/components/push-setup";
import { SignOutButton } from "@/components/sign-out-button";
import { cn } from "@/lib/utils";
import {
  createIcsTokenAction,
  revokeAppTokenAction,
  revokeIcsTokenAction,
  saveDigestAction,
  saveTimezoneAction,
  toggleAiAction,
  toggleHolidayAction,
  unlinkTelegramAction,
} from "./actions";

export const metadata = { title: "Cài đặt" };

const CATEGORY_LABELS: Record<Holiday["category"], string> = {
  public: "Lễ nghỉ theo luật",
  traditional: "Lễ truyền thống",
  observance: "Ngày kỷ niệm",
  monthly: "Hằng tháng",
};

const COMMON_ZONES = [
  "Asia/Ho_Chi_Minh",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Asia/Taipei",
  "Europe/Berlin",
  "America/Los_Angeles",
];

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl bg-surface p-5">
      <h2 className="text-lg font-bold">{title}</h2>
      {description ? (
        <p className="mt-0.5 mb-4 text-sm text-muted">{description}</p>
      ) : (
        <div className="mb-4" />
      )}
      {children}
    </section>
  );
}

export default async function SettingsPage() {
  const user = await currentUser();
  const [digest, holidayPrefs, icsTokens, telegram] = await Promise.all([
    db.digestPref.findUnique({ where: { userId: user.id } }),
    getHolidayPrefs(user.id),
    db.icsToken.findMany({ where: { userId: user.id } }),
    db.telegramLink.findUnique({ where: { userId: user.id } }),
  ]);
  const appTokens = await db.apiToken.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  const base = new URL(env.AUTH_URL);
  const tgLink =
    telegramConfigured && env.AUTH_SECRET && !telegram
      ? `https://t.me/${env.TELEGRAM_BOT_USERNAME}?start=${makeLinkCode(user.id, env.AUTH_SECRET)}`
      : null;
  const digestChannels: string[] = digest ? JSON.parse(digest.channels) : ["push"];
  const zones = Intl.supportedValuesOf("timeZone");
  const groups = Object.keys(CATEGORY_LABELS) as Holiday["category"][];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">Cài đặt</h1>

      <Section
        title="Thông báo trên thiết bị này"
        description="Bật trên từng máy bạn muốn nhận lời nhắc."
      >
        <PushSetup vapidPublicKey={pushConfigured ? env.VAPID_PUBLIC_KEY! : null} />
      </Section>

      <Section
        title="Bản tin"
        description="Tóm tắt các ngày cần nhớ, gửi lúc 7 giờ sáng. Không có gì thì không gửi."
      >
        <form action={saveDigestAction} className="space-y-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="daily" defaultChecked={digest?.daily ?? false} />
            Mỗi sáng: hôm nay có gì
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="weekly" defaultChecked={digest?.weekly ?? true} />
            Sáng thứ hai: 7 ngày tới có gì
          </label>
          <fieldset className="flex gap-4 pt-1">
            <legend className="sr-only">Gửi qua</legend>
            <span className="text-muted">Gửi qua</span>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="channels"
                value="push"
                defaultChecked={digestChannels.includes("push")}
              />
              Thông báo
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="channels"
                value="email"
                defaultChecked={digestChannels.includes("email")}
              />
              Email
            </label>
          </fieldset>
          <button className="rounded-lg border border-line px-4 py-2 font-medium hover:border-ink/40">
            Lưu bản tin
          </button>
        </form>
      </Section>

      <Section title="Múi giờ" description="Dùng để tính 'hôm nay' và giờ nhắc.">
        <form action={saveTimezoneAction} className="flex flex-wrap gap-2 text-sm">
          <select
            name="timezone"
            defaultValue={user.timezone}
            className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2"
          >
            <optgroup label="Hay dùng">
              {COMMON_ZONES.map((z) => (
                <option key={`c-${z}`} value={z}>
                  {z === "Asia/Ho_Chi_Minh" ? "Việt Nam (Asia/Ho_Chi_Minh)" : z}
                </option>
              ))}
            </optgroup>
            <optgroup label="Tất cả">
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </optgroup>
          </select>
          <button className="rounded-lg border border-line px-4 py-2 font-medium hover:border-ink/40">
            Lưu múi giờ
          </button>
        </form>
      </Section>

      <Section
        title="Ngày lễ hiển thị"
        description="Bấm để bật hoặc tắt từng ngày trên lịch và trong bản tin."
      >
        <div className="space-y-4">
          {groups.map((cat) => (
            <div key={cat}>
              <p className="mb-2 text-sm font-medium text-muted">{CATEGORY_LABELS[cat]}</p>
              <div className="flex flex-wrap gap-2">
                {HOLIDAYS.filter((h) => h.category === cat).map((h) => {
                  const on = holidayPrefs[h.key] ?? h.defaultEnabled;
                  return (
                    <form key={h.key} action={toggleHolidayAction}>
                      <input type="hidden" name="key" value={h.key} />
                      <input type="hidden" name="enabled" value={on ? "0" : "1"} />
                      <button
                        aria-pressed={on}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-sm",
                          on
                            ? "border-kim bg-kim-soft font-medium"
                            : "border-line text-muted line-through decoration-muted/50",
                        )}
                      >
                        {h.name}
                      </button>
                    </form>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Telegram"
        description="Nhận lời nhắc qua bot Telegram, tra nhanh /homnay, /saptoi."
      >
        {!telegramConfigured ? (
          <p className="text-sm text-muted">
            Máy chủ chưa cấu hình bot (TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME,
            TELEGRAM_WEBHOOK_SECRET).
          </p>
        ) : telegram ? (
          <form
            action={unlinkTelegramAction}
            className="flex items-center justify-between gap-4 text-sm"
          >
            <span>Đã kết nối. Chọn kênh Telegram trong phần nhắc của từng sự kiện.</span>
            <button className="rounded-lg border border-line px-4 py-2 font-medium hover:border-ink/40">
              Ngắt kết nối
            </button>
          </form>
        ) : (
          <div className="space-y-2 text-sm">
            <a
              href={tgLink ?? "#"}
              target="_blank"
              rel="noreferrer"
              className="inline-block rounded-lg bg-son px-4 py-2 font-semibold text-white"
            >
              Kết nối Telegram
            </a>
            <p className="text-muted">
              Mở bot rồi bấm Start. Link có hạn 30 phút; tải lại trang để lấy link mới.
            </p>
          </div>
        )}
      </Section>

      <Section
        title="Đồng bộ sang lịch khác"
        description="Dán link vào Google Calendar (Thêm lịch → Từ URL) hoặc lịch iPhone (Thêm lịch đăng ký). Giỗ âm lịch được quy ra ngày dương cho 2 năm tới."
      >
        <ul className="space-y-3 text-sm">
          {icsTokens.map((t) => {
            const https = new URL(`/api/ics/${t.token}.ics`, base).toString();
            return (
              <li key={t.id} className="space-y-1">
                <code className="block rounded bg-paper p-2 text-xs break-all">{https}</code>
                <div className="flex gap-4">
                  <a
                    href={https.replace(/^https?:/, "webcal:")}
                    className="text-son underline underline-offset-4"
                  >
                    Mở bằng ứng dụng Lịch
                  </a>
                  <form action={revokeIcsTokenAction.bind(null, t.id)}>
                    <button className="text-muted hover:text-son">Thu hồi link</button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
        <form action={createIcsTokenAction} className="mt-3">
          <button className="rounded-lg border border-line px-4 py-2 text-sm font-medium hover:border-ink/40">
            {icsTokens.length ? "Tạo thêm link" : "Tạo link đồng bộ"}
          </button>
        </form>
        <p className="mt-2 text-xs text-muted">
          Ai có link đều xem được lịch của bạn. Lộ link thì thu hồi và tạo link mới.
        </p>
      </Section>

      <Section title="Dữ liệu" description="Tải toàn bộ sự kiện về máy hoặc nhập từ file, từ ảnh.">
        <div className="flex flex-wrap gap-2 text-sm">
          <a
            href="/api/export?format=json"
            className="rounded-lg border border-line px-4 py-2 font-medium hover:border-ink/40"
          >
            Tải JSON
          </a>
          <a
            href="/api/export?format=csv"
            className="rounded-lg border border-line px-4 py-2 font-medium hover:border-ink/40"
          >
            Tải CSV (Excel)
          </a>
          <Link
            href="/events/import"
            className="rounded-lg border border-line px-4 py-2 font-medium hover:border-ink/40"
          >
            Nhập sự kiện
          </Link>
        </div>
      </Section>

      <Section
        title="Trợ lý AI"
        description="Nhập sự kiện bằng câu nói, hỏi lịch, gợi ý chuẩn bị và lời nhắn. Chỉ gửi cho AI phần thông tin cần cho từng yêu cầu."
      >
        {aiConfigured ? (
          <form action={toggleAiAction} className="flex items-center justify-between gap-4 text-sm">
            <span>{user.aiEnabled ? "Đang bật" : "Đang tắt"}</span>
            <input type="hidden" name="enabled" value={user.aiEnabled ? "0" : "1"} />
            <button className="rounded-lg border border-line px-4 py-2 font-medium hover:border-ink/40">
              {user.aiEnabled ? "Tắt AI" : "Bật AI"}
            </button>
          </form>
        ) : (
          <p className="text-sm text-muted">
            Máy chủ chưa cấu hình AI. Đặt <code>ANTHROPIC_API_KEY</code> trong <code>.env</code>.
          </p>
        )}
      </Section>

      <Section
        title="Ứng dụng đã kết nối"
        description="App KOTES trên điện thoại và máy tính. Thu hồi nếu mất máy hoặc không dùng nữa."
      >
        {appTokens.length === 0 ? (
          <p className="text-sm text-muted">Chưa có app nào.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {appTokens.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {t.name}
                  <span className="block text-xs text-muted">
                    Kết nối {t.createdAt.toLocaleDateString("vi-VN")}
                    {t.lastUsedAt
                      ? `, dùng gần nhất ${t.lastUsedAt.toLocaleDateString("vi-VN")}`
                      : ""}
                  </span>
                </span>
                <form action={revokeAppTokenAction.bind(null, t.id)}>
                  <button className="text-son hover:underline">Thu hồi</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Tài khoản">
        <div className="flex items-center justify-between text-sm">
          <span>{user.email}</span>
          <SignOutButton />
        </div>
      </Section>
    </div>
  );
}
