import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { inviteProblem } from "@/modules/family/rules";
import { getInvite } from "@/modules/family/service";
import { acceptInviteAction } from "@/app/(app)/family/actions";
import type { FamilyRole } from "@/modules/events/access";
import { translateMessage } from "@/i18n/server-messages";
import { getI18n, titleOf } from "@/i18n/server";
import { fmt } from "@/i18n/format";
import { DeviceTimezone } from "@/components/device-timezone";
import { isGuestEmail } from "@/lib/guest";
import { joinAsGuestAction } from "@/modules/guest/actions";
import { guestAllowed } from "@/modules/guest/cookies";
import { BrandMark } from "@/components/brand-mark";

export const generateMetadata = titleOf("join");

export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  const { t, locale } = await getI18n();
  const { token } = await params;
  const session = await auth();
  const signinHref = `/signin?next=${encodeURIComponent(`/join/${token}`)}`;
  const [invite, user] = await Promise.all([
    getInvite(token),
    session?.user?.id
      ? db.user.findUnique({
          where: { id: session.user.id },
          select: { email: true, name: true },
        })
      : null,
  ]);
  // Lời mời gửi đích danh qua email: phải đăng nhập bằng email đó.
  if (!user && (invite?.email || !guestAllowed)) redirect(signinHref);
  const guest = !user || isGuestEmail(user.email);
  const problem = !invite ? t.join.invalid : inviteProblem(invite, user?.email ?? "");

  return (
    <main className="safe-page mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-4 p-6">
      <BrandMark size={52} className="h-[52px] w-auto self-start" />
      {problem || !invite ? (
        <>
          <p className="rounded-lg bg-son-soft p-4 text-sm text-son">
            {problem && translateMessage(locale, problem)}
          </p>
          {invite?.email && guest ? (
            <Link
              href={signinHref}
              className="btn-primary rounded-lg py-2.5 text-center font-semibold text-white"
            >
              {t.common.signIn}
            </Link>
          ) : null}
        </>
      ) : (
        <>
          <h1 className="text-xl font-bold">{fmt(t.join.title, { name: invite.family.name })}</h1>
          <p className="text-sm text-muted">
            {fmt(t.join.text, { role: t.family[invite.role as FamilyRole] })}
          </p>
          {guest && !user?.name ? (
            <form action={joinAsGuestAction.bind(null, token)} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {t.join.guestName}
                <input
                  name="name"
                  required
                  maxLength={60}
                  autoComplete="name"
                  placeholder={t.join.guestNamePlaceholder}
                  className="rounded-lg border border-line bg-surface px-3 py-3 text-base font-normal"
                />
              </label>
              <button className="btn-primary w-full rounded-lg py-3 font-semibold text-white">
                {user ? t.join.accept : t.join.guestJoin}
              </button>
              {user ? null : (
                <Link
                  href={signinHref}
                  className="tap text-center text-sm text-muted underline underline-offset-4"
                >
                  {t.join.signIn}
                </Link>
              )}
              <DeviceTimezone />
            </form>
          ) : (
            <form action={acceptInviteAction.bind(null, token)}>
              <button className="btn-primary w-full rounded-lg py-2.5 font-semibold text-white">
                {t.join.accept}
              </button>
            </form>
          )}
        </>
      )}
    </main>
  );
}
