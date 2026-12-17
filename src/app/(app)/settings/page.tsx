import Link from "next/link";
import { db } from "@/lib/db";
import { aiConfigured, env, pushConfigured, telegramConfigured } from "@/lib/env";
import { makeLinkCode } from "@/modules/notifications/telegram-link";
import { currentUser } from "@/lib/session";
import { HOLIDAYS, type Holiday } from "@/core/holidays";
import { getHolidayPrefs } from "@/modules/events/service";
import { PushSetup } from "@/components/push-setup";
import { NotifySettings } from "@/components/notify-settings";
import { getNotifyPrefs } from "@/modules/reminders/prefs";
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
import { getI18n, titleOf } from "@/i18n/server";
import { holidayName } from "@/core/i18n";
import { fmt } from "@/i18n/format";
import { LanguagePicker } from "@/components/language-picker";

export const generateMetadata = titleOf("settings");

const CATEGORY_KEYS = {
  public: "catPublic",
  traditional: "catTraditional",
  observance: "catObservance",
  monthly: "catMonthly",
} as const satisfies Record<Holiday["category"], string>;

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
  const { t, locale } = await getI18n();
  const s = t.settings;
  const dateFmt = (d: Date) => d.toLocaleDateString(locale === "vi" ? "vi-VN" : locale);
  const [digest, holidayPrefs, icsTokens, telegram] = await Promise.all([
    db.digestPref.findUnique({ where: { userId: user.id } }),
    getHolidayPrefs(user.id),
    db.icsToken.findMany({ where: { userId: user.id } }),
    db.telegramLink.findUnique({ where: { userId: user.id } }),
  ]);
  const notifyPrefs = await getNotifyPrefs(user.id);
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
  const groups = Object.keys(CATEGORY_KEYS) as Holiday["category"][];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">{s.title}</h1>

      <Section title={s.language} description={s.languageDesc}>
        <LanguagePicker current={locale} label={s.language} />
      </Section>

      <Section title={s.pushTitle} description={s.pushDesc}>
        <PushSetup vapidPublicKey={pushConfigured ? env.VAPID_PUBLIC_KEY! : null} />
      </Section>

      <Section title={t.notify.title}>
        <NotifySettings initial={notifyPrefs} telegram={!!telegram} />
      </Section>

      <Section title={s.digestTitle} description={s.digestDesc}>
        <form action={saveDigestAction} className="space-y-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="daily" defaultChecked={digest?.daily ?? false} />
            {s.digestDaily}
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="weekly" defaultChecked={digest?.weekly ?? true} />
            {s.digestWeekly}
          </label>
          <fieldset className="flex gap-4 pt-1">
            <legend className="sr-only">{s.sendVia}</legend>
            <span className="text-muted">{s.sendVia}</span>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="channels"
                value="push"
                defaultChecked={digestChannels.includes("push")}
              />
              {s.viaPush}
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="channels"
                value="email"
                defaultChecked={digestChannels.includes("email")}
              />
              {s.viaEmail}
            </label>
          </fieldset>
          <button className="rounded-lg border border-line px-4 py-2 font-medium hover:border-ink/40">
            {s.saveDigest}
          </button>
        </form>
      </Section>

      <Section title={s.tzTitle} description={s.tzDesc}>
        <form action={saveTimezoneAction} className="flex flex-wrap gap-2 text-sm">
          <select
            name="timezone"
            defaultValue={user.timezone}
            className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2"
          >
            <optgroup label={s.tzCommon}>
              {COMMON_ZONES.map((z) => (
                <option key={`c-${z}`} value={z}>
                  {z === "Asia/Ho_Chi_Minh" ? s.tzVietnam : z}
                </option>
              ))}
            </optgroup>
            <optgroup label={s.tzAll}>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </optgroup>
          </select>
          <button className="rounded-lg border border-line px-4 py-2 font-medium hover:border-ink/40">
            {s.saveTz}
          </button>
        </form>
      </Section>

      <Section title={s.holidaysTitle} description={s.holidaysDesc}>
        <div className="space-y-4">
          {groups.map((cat) => (
            <div key={cat}>
              <p className="mb-2 text-sm font-medium text-muted">{s[CATEGORY_KEYS[cat]]}</p>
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
                        {holidayName(locale, h.key, h.name)}
                      </button>
                    </form>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title={s.tgTitle} description={s.tgDesc}>
        {!telegramConfigured ? (
          <p className="text-sm text-muted">{s.tgNotConfigured}</p>
        ) : telegram ? (
          <form
            action={unlinkTelegramAction}
            className="flex items-center justify-between gap-4 text-sm"
          >
            <span>{s.tgLinked}</span>
            <button className="rounded-lg border border-line px-4 py-2 font-medium hover:border-ink/40">
              {s.tgUnlink}
            </button>
          </form>
        ) : (
          <div className="space-y-2 text-sm">
            <a
              href={tgLink ?? "#"}
              target="_blank"
              rel="noreferrer"
              className="btn-primary inline-block rounded-lg px-4 py-2 font-semibold text-white"
            >
              {s.tgLink}
            </a>
            <p className="text-muted">{s.tgHint}</p>
          </div>
        )}
      </Section>

      <Section title={s.icsTitle} description={s.icsDesc}>
        <ul className="space-y-3 text-sm">
          {icsTokens.map((tok) => {
            const https = new URL(`/api/ics/${tok.token}.ics`, base).toString();
            return (
              <li key={tok.id} className="space-y-1">
                <code className="block rounded bg-paper p-2 text-xs break-all">{https}</code>
                <div className="flex gap-4">
                  <a
                    href={https.replace(/^https?:/, "webcal:")}
                    className="text-son underline underline-offset-4"
                  >
                    {s.icsOpen}
                  </a>
                  <form action={revokeIcsTokenAction.bind(null, tok.id)}>
                    <button className="text-muted hover:text-son">{s.icsRevoke}</button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
        <form action={createIcsTokenAction} className="mt-3">
          <button className="rounded-lg border border-line px-4 py-2 text-sm font-medium hover:border-ink/40">
            {icsTokens.length ? s.icsMore : s.icsCreate}
          </button>
        </form>
        <p className="mt-2 text-xs text-muted">{s.icsWarning}</p>
      </Section>

      <Section title={s.dataTitle} description={s.dataDesc}>
        <div className="flex flex-wrap gap-2 text-sm">
          <a
            href="/api/export?format=json"
            className="rounded-lg border border-line px-4 py-2 font-medium hover:border-ink/40"
          >
            {s.dataJson}
          </a>
          <a
            href="/api/export?format=csv"
            className="rounded-lg border border-line px-4 py-2 font-medium hover:border-ink/40"
          >
            {s.dataCsv}
          </a>
          <Link
            href="/events/import"
            className="rounded-lg border border-line px-4 py-2 font-medium hover:border-ink/40"
          >
            {s.dataImport}
          </Link>
        </div>
      </Section>

      <Section title={s.aiTitle} description={s.aiDesc}>
        {aiConfigured ? (
          <form action={toggleAiAction} className="flex items-center justify-between gap-4 text-sm">
            <span>{user.aiEnabled ? s.aiOn : s.aiOff}</span>
            <input type="hidden" name="enabled" value={user.aiEnabled ? "0" : "1"} />
            <button className="rounded-lg border border-line px-4 py-2 font-medium hover:border-ink/40">
              {user.aiEnabled ? s.aiTurnOff : s.aiTurnOn}
            </button>
          </form>
        ) : (
          <p className="text-sm text-muted">{s.aiNotConfigured}</p>
        )}
      </Section>

      <Section title={s.appsTitle} description={s.appsDesc}>
        {appTokens.length === 0 ? (
          <p className="text-sm text-muted">{s.appsNone}</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {appTokens.map((tok) => (
              <li key={tok.id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {tok.name}
                  <span className="block text-xs text-muted">
                    {fmt(s.appsConnected, { date: dateFmt(tok.createdAt) })}
                    {tok.lastUsedAt ? fmt(s.appsLastUsed, { date: dateFmt(tok.lastUsedAt) }) : ""}
                  </span>
                </span>
                <form action={revokeAppTokenAction.bind(null, tok.id)}>
                  <button className="text-son hover:underline">{s.appsRevoke}</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={s.accountTitle}>
        <div className="flex items-center justify-between text-sm">
          <span>{user.email}</span>
          <SignOutButton />
        </div>
      </Section>
    </div>
  );
}
