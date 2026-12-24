import Link from "next/link";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { clientIp, SIGNIN_EMAIL, SIGNIN_IP, take } from "@/lib/rate-limit";
import { auth, signIn } from "@/auth";
import { db } from "@/lib/db";
import { emailConfigured, env } from "@/lib/env";
import { isGuestEmail } from "@/lib/guest";
import { safeNext } from "@/lib/safe-next";
import { cookieOptions, SESSION_COOKIE } from "@/lib/session-cookie";
import { CODE_MINUTES } from "@/modules/account/code";
import { startGuestAction } from "@/modules/guest/actions";
import { guestAllowed, rememberedGuest } from "@/modules/guest/cookies";
import { DeviceTimezone } from "@/components/device-timezone";
import { googleButton } from "@/lib/google-signin";
import { getDayInfo } from "@/core/lunar";
import { proverbOf } from "@/core/proverbs";
import { todayIn } from "@/lib/dates";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/format";
import { LanguagePicker } from "@/components/language-picker";
import { PasteSignInLink } from "@/components/paste-signin-link";
import { Moon, moonPhaseOn } from "@/components/moon";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/brand-mark";

/** Email vừa xin mã và nơi quay lại, giữ trong cookie để trang sau biết gửi tới đâu. */
const PENDING = "kotes-signin";

async function pendingSignin(): Promise<{ email: string; next: string } | null> {
  try {
    const v = JSON.parse((await cookies()).get(PENDING)?.value ?? "null");
    return typeof v?.email === "string" ? { email: v.email, next: safeNext(v.next) } : null;
  } catch {
    return null;
  }
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{
    sent?: string;
    type?: string;
    next?: string;
    wait?: string;
    error?: string;
  }>;
}) {
  const sp = await searchParams;
  const pending = await pendingSignin();
  const sent = (sp.sent === "1" || sp.type === "email") && pending !== null;
  const target = safeNext(sp.next ?? (sent ? pending?.next : undefined));
  const sessionId = (await auth())?.user?.id;
  const me = sessionId
    ? await db.user.findUnique({ where: { id: sessionId }, select: { email: true } })
    : null;
  if (me && !isGuestEmail(me.email)) redirect(target);
  /** Đang dùng không đăng nhập, mở trang này để gắn tài khoản. */
  const asGuest = me !== null;
  const canResume = !asGuest && guestAllowed && (await rememberedGuest()) !== null;
  const h = await headers();
  const google =
    env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET
      ? googleButton(h.get("x-forwarded-host") ?? h.get("host") ?? "", env.AUTH_URL)
      : "hidden";
  const googleClass =
    "press block w-full rounded-lg border border-line bg-surface px-3 py-3 text-center font-semibold hover:border-ink/40";
  const divider =
    "flex items-center gap-3 text-center text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line";
  const { t, cal, locale } = await getI18n();
  const errors: Record<string, string> = {
    Verification: t.signin.errVerification,
    OAuthAccountNotLinked: t.signin.errNotLinked,
    code: t.signin.errCode,
    "code-limit": t.signin.errCodeLimit,
    guest: t.guest.tooMany,
  };
  const info = getDayInfo(todayIn());
  const red = info.weekday === 0;

  return (
    <main className="safe-page mx-auto grid min-h-dvh w-full max-w-4xl grid-cols-[minmax(0,1fr)] items-center gap-10 p-6 md:grid-cols-[repeat(2,minmax(0,1fr))] md:gap-16">
      {/* Tờ lịch hôm nay, để người mới hiểu ngay app làm gì. */}
      <div className="sheet-stack mx-auto w-full max-w-xs pb-3" aria-hidden>
        <div className="sheet-enter relative overflow-hidden rounded-2xl bg-surface text-center shadow-[0_30px_60px_-30px_rgb(0_0_0/0.8),0_0_80px_-40px_rgb(115_87_255/0.5)]">
          <div className="binding h-2.5" />
          <Moon
            phase={moonPhaseOn(info.solar)}
            size={96}
            className="moon-float pointer-events-none absolute top-6 -right-5"
          />
          <p className="pt-3 text-sm font-semibold">
            {cal.monthTitle(info.solar.year, info.solar.month)}
          </p>
          <p
            className={cn(
              "text-[7.5rem] leading-[0.85] font-extrabold tracking-[-0.07em] tabular-nums",
              red ? "glow-son text-son" : "glow-ink text-ink",
            )}
          >
            {info.solar.day}
          </p>
          <p className="mt-1 text-lg font-bold">{cal.weekdays[info.weekday]}</p>
          <div className="tear-line mx-4 my-3" />
          <p className="font-semibold text-kim first-letter:uppercase">
            {cal.lunarLabeled(info.lunar)}
          </p>
          <p className="text-sm text-muted">
            {fmt(t.calendar.yearOf, { name: cal.canChi(info.yearCanChi) })}
          </p>
          {locale === "vi" ? (
            <p className="mx-5 mt-3 border-t border-line py-3 text-sm text-muted italic">
              {proverbOf(info.jd)}
            </p>
          ) : (
            <div className="h-4" />
          )}
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-sm flex-col gap-5">
        <h1 className="sr-only">KOTES</h1>
        <BrandLogo height={52} className="brand-in h-[52px] w-auto self-start" />
        <p className="text-lg leading-relaxed text-pretty text-muted">{t.signin.tagline}</p>
        {sp.error ? (
          <p role="alert" className="rounded-lg bg-son-soft p-3 text-sm text-son">
            {errors[sp.error] ?? t.signin.errGeneric}
          </p>
        ) : null}
        {sp.wait ? (
          <p role="alert" className="rounded-lg bg-son-soft p-3 text-sm text-son">
            {fmt(t.signin.limited, { minutes: Number(sp.wait) || 10 })}
          </p>
        ) : null}
        {sent && pending ? (
          <>
            <form action="/api/signin-code" method="post" className="flex flex-col gap-3">
              <div role="status">
                <h2 className="font-bold wrap-anywhere">
                  {fmt(t.signin.codeSent, { email: pending.email })}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {emailConfigured
                    ? fmt(t.signin.codeText, { minutes: CODE_MINUTES })
                    : t.signin.codeConsole}
                </p>
              </div>
              <input
                name="code"
                required
                autoFocus
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9 \-]{6,9}"
                maxLength={9}
                aria-label={t.signin.codeLabel}
                placeholder="000000"
                className="w-full min-w-0 rounded-lg border border-line bg-surface px-3 py-3 text-center text-2xl font-bold tracking-[0.35em] tabular-nums"
              />
              <button className="btn-primary rounded-lg px-3 py-3 font-semibold text-white hover:opacity-90">
                {t.signin.codeSubmit}
              </button>
            </form>
            <Link
              href={`/signin?next=${encodeURIComponent(target)}`}
              className="tap text-sm text-muted underline underline-offset-4 hover:text-ink"
            >
              {t.signin.otherEmail}
            </Link>
            <details className="text-sm">
              <summary className="cursor-pointer text-muted hover:text-ink">
                {t.signin.haveLink}
              </summary>
              <div className="mt-2">
                <PasteSignInLink />
              </div>
            </details>
          </>
        ) : null}
        {asGuest && !sent ? (
          <div className="rounded-lg bg-kim-soft p-3 text-sm">
            <p className="font-semibold">{t.guest.keepTitle}</p>
            <p className="mt-0.5">{t.guest.keepText}</p>
          </div>
        ) : null}
        {!asGuest && !sent && guestAllowed ? (
          <>
            <form action={startGuestAction} className="flex flex-col gap-2">
              <input type="hidden" name="next" value={target} />
              <button className="btn-primary rounded-lg px-3 py-3 font-semibold text-white hover:opacity-90">
                {canResume ? t.guest.resume : t.guest.start}
              </button>
              <p className="text-sm text-muted">{t.guest.startHint}</p>
            </form>
            <p className={divider}>{t.guest.orSignIn}</p>
          </>
        ) : null}
        {google !== "hidden" && !sent ? (
          <>
            {google === "button" ? (
              <form
                action={async () => {
                  "use server";
                  // Đang là khách: bỏ phiên khách trước, không thì Auth.js gắn Google vào tài khoản
                  // khách. Cookie nhớ khách vẫn còn để chuyển dữ liệu, hoặc dùng tiếp nếu hủy.
                  if (asGuest) (await cookies()).set(SESSION_COOKIE, "", cookieOptions(0));
                  await signIn("google", { redirectTo: target });
                }}
              >
                <button className={googleClass}>{t.signin.google}</button>
              </form>
            ) : (
              <a
                href={new URL(
                  `/signin?next=${encodeURIComponent(target)}`,
                  env.AUTH_URL,
                ).toString()}
                className={googleClass}
              >
                {t.signin.google}
              </a>
            )}
            <p className={divider}>{t.signin.orEmail}</p>
          </>
        ) : null}
        {sent ? null : (
          <form
            action={async (fd) => {
              "use server";
              const email = String(fd.get("email") ?? "")
                .trim()
                .toLowerCase();
              // Chặn spam link đăng nhập: giới hạn theo email và theo IP.
              const ip = clientIp(await headers());
              for (const [key, rules] of [
                [`signin:email:${email}`, SIGNIN_EMAIL],
                [`signin:ip:${ip}`, SIGNIN_IP],
              ] as const) {
                const r = take(key, rules);
                if (!r.ok) {
                  const q = new URLSearchParams({ wait: String(Math.ceil(r.retryAfter / 60)) });
                  q.set("next", target);
                  redirect(`/signin?${q}`);
                }
              }
              (await cookies()).set(
                PENDING,
                JSON.stringify({ email, next: target }),
                cookieOptions(CODE_MINUTES * 60),
              );
              await signIn("nodemailer", { email, redirectTo: target });
            }}
            className="flex flex-col gap-3"
          >
            <input
              name="email"
              type="email"
              required
              placeholder={t.signin.emailPlaceholder}
              aria-label={t.signin.email}
              className="rounded-lg border border-line bg-surface px-3 py-3 text-base"
            />
            <button
              className={
                asGuest || !guestAllowed
                  ? "btn-primary rounded-lg px-3 py-3 font-semibold text-white hover:opacity-90"
                  : googleClass
              }
            >
              {t.signin.sendLink}
            </button>
          </form>
        )}
        {asGuest ? (
          <Link
            href={target}
            className="tap text-sm text-muted underline underline-offset-4 hover:text-ink"
          >
            {t.guest.resume}
          </Link>
        ) : null}
        <a
          href="/convert"
          className="tap text-sm text-muted underline underline-offset-4 hover:text-ink"
        >
          {t.signin.convertNoLogin}
        </a>
        <DeviceTimezone />
        <LanguagePicker current={locale} label={t.signin.language} />
      </div>
    </main>
  );
}
