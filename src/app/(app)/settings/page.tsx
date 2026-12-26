import Link from "next/link";
import { db } from "@/lib/db";
import { env, pushConfigured, telegramConfigured } from "@/lib/env";
import { AiConnect } from "@/components/settings/ai-connect";
import { makeLinkCode } from "@/modules/notifications/telegram-link";
import { currentUser } from "@/lib/session";
import { HOLIDAYS, type Holiday } from "@/core/holidays";
import { getHolidayPrefs } from "@/modules/events/service";
import { PushSetup } from "@/components/push-setup";
import { ConfirmButton } from "@/components/confirm-button";
import { displayName } from "@/lib/guest";
import { exitGuestAction } from "@/modules/guest/actions";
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
  deleteAccountAction,
  saveNameAction,
  setEffectsAction,
  signOutOthersAction,
  setSeasonModeAction,
  toggleAiAction,
  toggleHolidayAction,
  toggleHolidayGroupAction,
  unlinkTelegramAction,
} from "./actions";
import { getI18n, titleOf } from "@/i18n/server";
import { holidayName } from "@/core/i18n";
import { fmt } from "@/i18n/format";
import { LanguagePicker } from "@/components/language-picker";
import { SettingRow, SettingsSection, SwitchForm, SwitchInput } from "@/components/settings/ui";
import { SEASON_MSG_KEY } from "@/components/season-banner";
import { getAppearance } from "@/lib/appearance";
import { SEASON_IDS, type SeasonId } from "@/core/seasons";
import {
  Bell,
  CalendarDays,
  Database,
  Download,
  Link2,
  Palette,
  Sparkles,
  Upload,
  UserRound,
} from "lucide-react";

export const generateMetadata = titleOf("settings");

const CATEGORY_KEYS = {
  public: "catPublic",
  traditional: "catTraditional",
  observance: "catObservance",
  popular: "catPopular",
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

const SEASON_SWATCH: Record<SeasonId, [string, string]> = {
  christmas: ["#e23b4e", "#1f9d6b"],
  "new-year": ["#f7cf72", "#7357ff"],
  tet: ["#e53935", "#ffd54a"],
  valentine: ["#ff6fae", "#ffc2dc"],
  women: ["#c7a6ff", "#ff8fc0"],
  "trung-thu": ["#ffb347", "#fff1c9"],
  "vu-lan": ["#f48fb1", "#3c7a5a"],
  halloween: ["#ff7a1a", "#5b2a86"],
};

const chip = (on: boolean) =>
  cn(
    "rounded-full border px-3 py-1.5 text-sm transition-colors",
    on
      ? "border-accent/60 bg-accent/15 font-semibold text-accent-ink"
      : "border-line text-muted hover:border-ink/30 hover:text-ink",
  );

const ghostBtn =
  "rounded-lg border border-line px-4 py-2 text-sm font-medium transition-colors hover:border-ink/40";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ ai?: string }>;
}) {
  const user = await currentUser();
  const { t, locale } = await getI18n();
  const { ai } = await searchParams;
  const aiResult =
    ai && Object.hasOwn(t.aiAccount.result, ai) ? (ai as keyof typeof t.aiAccount.result) : null;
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

  const look = await getAppearance(user.timezone);
  const nav = t.settingsNav;
  const ap = t.appearance;
  const sections = [
    { id: "appearance", label: nav.appearance, icon: Palette },
    { id: "notifications", label: nav.notifications, icon: Bell },
    { id: "calendar", label: nav.calendar, icon: CalendarDays },
    { id: "connections", label: nav.connections, icon: Link2 },
    { id: "ai", label: nav.ai, icon: Sparkles },
    { id: "data", label: nav.data, icon: Database },
    { id: "account", label: nav.account, icon: UserRound },
  ];
  const seasonLabel = (id: SeasonId) => t.seasons[SEASON_MSG_KEY[id]].label;
  const enabledCount = HOLIDAYS.filter((h) => holidayPrefs[h.key] ?? h.defaultEnabled).length;
  const initial = displayName(user, "K").trim().charAt(0).toUpperCase();

  return (
    <div className="mx-auto max-w-5xl">
      <header className="season-card relative mb-6 overflow-hidden rounded-2xl p-5 sm:p-7">
        <div className="relative z-10 flex flex-wrap items-center gap-4">
          <span
            className="grid size-14 place-items-center rounded-2xl bg-[var(--season,var(--accent))] text-2xl font-bold text-black/80 shadow-[0_10px_30px_-12px_var(--season,var(--accent))]"
            aria-hidden
          >
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold sm:text-3xl">{s.title}</h1>
            <p className="mt-1 text-sm text-ink/75">{nav.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-black/25 px-3 py-1.5">
              {fmt(nav.holidaysOn, { on: enabledCount, total: HOLIDAYS.length })}
            </span>
            <span className="rounded-full bg-black/25 px-3 py-1.5">
              {look.season ? fmt(ap.now, { name: seasonLabel(look.season.id) }) : user.timezone}
            </span>
          </div>
        </div>
      </header>

      <div className="lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        <nav
          aria-label={s.title}
          className="glass glass-solid sticky top-[env(safe-area-inset-top)] z-10 -mx-4 mb-5 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 py-2.5 lg:top-6 lg:mx-0 lg:mb-0 lg:flex-col lg:gap-1 lg:rounded-2xl lg:p-2"
        >
          {sections.map(({ id, label, icon: Icon }) => (
            <a
              key={id}
              href={`#${id}`}
              className="flex shrink-0 items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm text-muted transition-colors hover:border-accent/50 hover:text-ink lg:rounded-xl lg:border-transparent lg:px-3 lg:py-2 lg:hover:bg-white/5"
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </a>
          ))}
        </nav>

        <div className="space-y-5">
          <SettingsSection
            id="appearance"
            icon={Palette}
            tone="#a78bfa"
            title={ap.title}
            description={ap.desc}
          >
            <SettingRow label={s.language} hint={s.languageDesc} stack>
              <LanguagePicker current={locale} label={s.language} />
            </SettingRow>
            <SettingRow label={ap.seasonTitle} hint={ap.seasonDesc} stack>
              <div className="flex flex-wrap gap-2">
                {(["auto", "off"] as const).map((m) => (
                  <form key={m} action={setSeasonModeAction}>
                    <input type="hidden" name="mode" value={m} />
                    <button aria-pressed={look.mode === m} className={chip(look.mode === m)}>
                      {m === "auto" ? ap.auto : ap.off}
                    </button>
                  </form>
                ))}
              </div>
              <p className="pt-1 text-xs text-muted">{ap.preview}</p>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2">
                {SEASON_IDS.map((id) => {
                  const [a, b] = SEASON_SWATCH[id];
                  const on = look.mode === id;
                  return (
                    <form key={id} action={setSeasonModeAction}>
                      <input type="hidden" name="mode" value={id} />
                      <button
                        aria-pressed={on}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-xl border p-2 text-left text-sm transition-colors",
                          on
                            ? "border-accent bg-accent/10 font-semibold"
                            : "border-line hover:border-ink/30",
                        )}
                      >
                        <span
                          className="size-8 shrink-0 rounded-lg"
                          style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
                          aria-hidden
                        />
                        <span className="min-w-0 leading-tight">{seasonLabel(id)}</span>
                      </button>
                    </form>
                  );
                })}
              </div>
              <p className="text-xs text-muted">
                {look.season ? fmt(ap.now, { name: seasonLabel(look.season.id) }) : ap.none}
              </p>
            </SettingRow>
            <SettingRow label={ap.fx} hint={ap.fxHint}>
              <SwitchForm action={setEffectsAction} on={look.fx} label={ap.fx} />
            </SettingRow>
          </SettingsSection>

          <SettingsSection
            id="notifications"
            icon={Bell}
            tone="#f7cf72"
            title={nav.notifications}
            description={s.pushDesc}
          >
            <SettingRow label={s.pushTitle} stack>
              <PushSetup vapidPublicKey={pushConfigured ? env.VAPID_PUBLIC_KEY! : null} />
            </SettingRow>
            <SettingRow label={t.notify.title} stack>
              <NotifySettings initial={notifyPrefs} telegram={!!telegram} email={user.canEmail} />
            </SettingRow>
            <SettingRow label={s.digestTitle} hint={s.digestDesc} stack>
              <form action={saveDigestAction} className="space-y-1">
                <SwitchInput name="daily" defaultChecked={digest?.daily ?? false}>
                  {s.digestDaily}
                </SwitchInput>
                <SwitchInput name="weekly" defaultChecked={digest?.weekly ?? true}>
                  {s.digestWeekly}
                </SwitchInput>
                <fieldset className="mt-2 rounded-xl bg-black/15 px-3 py-2">
                  <legend className="sr-only">{s.sendVia}</legend>
                  <p className="pt-1 text-xs text-muted">{s.sendVia}</p>
                  <SwitchInput
                    name="channels"
                    value="push"
                    defaultChecked={digestChannels.includes("push")}
                  >
                    {s.viaPush}
                  </SwitchInput>
                  {user.canEmail || digestChannels.includes("email") ? (
                    <SwitchInput
                      name="channels"
                      value="email"
                      defaultChecked={digestChannels.includes("email")}
                    >
                      {s.viaEmail}
                    </SwitchInput>
                  ) : null}
                </fieldset>
                <div className="pt-2">
                  <button className={ghostBtn}>{s.saveDigest}</button>
                </div>
              </form>
            </SettingRow>
          </SettingsSection>

          <SettingsSection
            id="calendar"
            icon={CalendarDays}
            tone="#ff6b6b"
            title={nav.calendar}
            description={s.holidaysDesc}
          >
            <SettingRow label={s.tzTitle} hint={s.tzDesc} stack>
              <form action={saveTimezoneAction} className="flex flex-wrap gap-2 text-sm">
                <select
                  name="timezone"
                  defaultValue={user.timezone}
                  className="min-w-0 grow basis-64 rounded-lg border border-line bg-surface-2 px-3 py-2"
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
                <button className={ghostBtn}>{s.saveTz}</button>
              </form>
            </SettingRow>
            {groups.map((cat) => {
              const list = HOLIDAYS.filter((h) => h.category === cat);
              const on = list.filter((h) => holidayPrefs[h.key] ?? h.defaultEnabled).length;
              return (
                <div key={cat} className="border-t border-line/60 pt-4">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold">
                      {s[CATEGORY_KEYS[cat]]}
                      <span className="ml-2 text-xs font-normal text-muted">
                        {fmt(nav.holidaysOn, { on, total: list.length })}
                      </span>
                    </p>
                    <form action={toggleHolidayGroupAction} className="flex gap-1">
                      <input type="hidden" name="category" value={cat} />
                      <button
                        name="enabled"
                        value="1"
                        className="tap rounded-md px-2 py-1 text-xs text-muted hover:bg-white/5 hover:text-ink"
                        disabled={on === list.length}
                      >
                        {nav.allOn}
                      </button>
                      <button
                        name="enabled"
                        value="0"
                        className="tap rounded-md px-2 py-1 text-xs text-muted hover:bg-white/5 hover:text-ink"
                        disabled={on === 0}
                      >
                        {nav.allOff}
                      </button>
                    </form>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {list.map((h) => {
                      const enabled = holidayPrefs[h.key] ?? h.defaultEnabled;
                      return (
                        <form key={h.key} action={toggleHolidayAction}>
                          <input type="hidden" name="key" value={h.key} />
                          <input type="hidden" name="enabled" value={enabled ? "0" : "1"} />
                          <button
                            aria-pressed={enabled}
                            className={cn(
                              "rounded-full border px-3 py-1.5 text-sm transition-colors",
                              enabled
                                ? cat === "public"
                                  ? "border-son/60 bg-son/15 font-medium"
                                  : cat === "popular"
                                    ? "border-pink-400/60 bg-pink-400/15 font-medium"
                                    : "border-kim bg-kim-soft font-medium"
                                : "border-line text-muted line-through decoration-muted/50 hover:text-ink",
                            )}
                          >
                            {holidayName(locale, h.key, h.name)}
                          </button>
                        </form>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </SettingsSection>

          <SettingsSection
            id="connections"
            icon={Link2}
            tone="#38bdf8"
            title={nav.connections}
            description={s.appsDesc}
          >
            <SettingRow label={s.tgTitle} hint={s.tgDesc} stack>
              {!telegramConfigured ? (
                <p className="text-sm text-muted">{s.tgNotConfigured}</p>
              ) : telegram ? (
                <form
                  action={unlinkTelegramAction}
                  className="flex items-center justify-between gap-4 text-sm"
                >
                  <span className="text-emerald-300">● {s.tgLinked}</span>
                  <button className={ghostBtn}>{s.tgUnlink}</button>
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
                  <p className="text-xs text-muted">{s.tgHint}</p>
                </div>
              )}
            </SettingRow>
            <SettingRow label={s.icsTitle} hint={s.icsDesc} stack>
              <ul className="space-y-3 text-sm">
                {icsTokens.map((tok) => {
                  const https = new URL(`/api/ics/${tok.token}.ics`, base).toString();
                  return (
                    <li key={tok.id} className="space-y-1.5 rounded-xl bg-black/20 p-3">
                      <code className="block text-xs break-all text-muted">{https}</code>
                      <div className="flex gap-4">
                        <a
                          href={https.replace(/^https?:/, "webcal:")}
                          className="tap text-accent-ink underline underline-offset-4"
                        >
                          {s.icsOpen}
                        </a>
                        <form action={revokeIcsTokenAction.bind(null, tok.id)}>
                          <button className="tap text-muted hover:text-son">{s.icsRevoke}</button>
                        </form>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <form action={createIcsTokenAction}>
                <button className={ghostBtn}>{icsTokens.length ? s.icsMore : s.icsCreate}</button>
              </form>
              <p className="text-xs text-muted">{s.icsWarning}</p>
            </SettingRow>
            <SettingRow label={s.appsTitle} stack>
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
                          {tok.lastUsedAt
                            ? fmt(s.appsLastUsed, { date: dateFmt(tok.lastUsedAt) })
                            : ""}
                        </span>
                      </span>
                      <form action={revokeAppTokenAction.bind(null, tok.id)}>
                        <button className="text-son hover:underline">{s.appsRevoke}</button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </SettingRow>
          </SettingsSection>

          <SettingsSection
            id="ai"
            icon={Sparkles}
            tone="#7357ff"
            title={s.aiTitle}
            description={s.aiDesc}
          >
            {aiResult ? (
              <p
                role={aiResult === "ok" ? "status" : "alert"}
                className={`text-sm ${aiResult === "ok" ? "text-accent-ink" : "text-son"}`}
              >
                {t.aiAccount.result[aiResult]}
              </p>
            ) : null}
            <SettingRow label={user.aiEnabled ? s.aiOn : s.aiOff}>
              <SwitchForm action={toggleAiAction} on={user.aiEnabled} label={s.aiTitle} />
            </SettingRow>
            {user.aiEnabled ? <AiConnect user={user} /> : null}
          </SettingsSection>

          <SettingsSection
            id="data"
            icon={Database}
            tone="#34d399"
            title={s.dataTitle}
            description={s.dataDesc}
          >
            <div className="grid gap-2 sm:grid-cols-3">
              <a href="/api/export?format=json" className={cn(ghostBtn, "flex items-center gap-2")}>
                <Download className="size-4" aria-hidden />
                {s.dataJson}
              </a>
              <a href="/api/export?format=csv" className={cn(ghostBtn, "flex items-center gap-2")}>
                <Download className="size-4" aria-hidden />
                {s.dataCsv}
              </a>
              <Link href="/events/import" className={cn(ghostBtn, "flex items-center gap-2")}>
                <Upload className="size-4" aria-hidden />
                {s.dataImport}
              </Link>
            </div>
          </SettingsSection>

          <SettingsSection id="account" icon={UserRound} tone="#94a3b8" title={s.accountTitle}>
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-3">
                <span
                  className="grid size-9 place-items-center rounded-full bg-surface-2 font-bold"
                  aria-hidden
                >
                  {initial}
                </span>
                {user.guest ? t.guest.status : user.email}
              </span>
              {user.guest ? null : <SignOutButton />}
            </div>
            {user.guest ? (
              <div className="space-y-3 text-sm">
                <p className="text-muted">{t.guest.statusHint}</p>
                <Link
                  href="/signin?next=/settings"
                  className="btn-primary inline-block rounded-lg px-4 py-2 font-semibold text-white"
                >
                  {t.guest.bannerCta}
                </Link>
              </div>
            ) : null}
            <SettingRow label={t.account.name} hint={t.account.nameHint} stack>
              <form action={saveNameAction} className="flex flex-wrap gap-2 text-sm">
                <input
                  name="name"
                  defaultValue={user.name ?? ""}
                  maxLength={60}
                  autoComplete="name"
                  aria-label={t.account.name}
                  placeholder={t.account.namePlaceholder}
                  className="min-w-0 grow basis-56 rounded-lg border border-line bg-surface-2 px-3 py-2"
                />
                <button className={ghostBtn}>{t.account.save}</button>
              </form>
            </SettingRow>
            {user.guest ? (
              <ConfirmButton
                action={exitGuestAction}
                message={t.guest.exitConfirm}
                label={t.guest.exit}
              />
            ) : (
              <>
                <SettingRow label={t.account.others} hint={t.account.othersHint}>
                  <ConfirmButton
                    action={signOutOthersAction}
                    message={t.account.othersConfirm}
                    label={t.account.othersButton}
                  />
                </SettingRow>
                <SettingRow label={t.account.remove} hint={t.account.removeHint}>
                  <ConfirmButton
                    action={deleteAccountAction}
                    message={t.account.removeConfirm}
                    label={t.account.removeButton}
                  />
                </SettingRow>
              </>
            )}
          </SettingsSection>
        </div>
      </div>
    </div>
  );
}
