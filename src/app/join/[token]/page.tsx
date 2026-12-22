import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { inviteProblem } from "@/modules/family/rules";
import { getInvite } from "@/modules/family/service";
import { acceptInviteAction } from "@/app/(app)/family/actions";
import type { FamilyRole } from "@/modules/events/access";
import { getI18n, titleOf } from "@/i18n/server";
import { fmt } from "@/i18n/format";
import { BrandMark } from "@/components/brand-mark";

export const generateMetadata = titleOf("join");

export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  const { t } = await getI18n();
  const { token } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect(`/signin?next=${encodeURIComponent(`/join/${token}`)}`);
  const [invite, user] = await Promise.all([
    getInvite(token),
    db.user.findUnique({ where: { id: session.user.id }, select: { email: true } }),
  ]);
  const problem = !invite ? t.join.invalid : inviteProblem(invite, user?.email ?? "");

  return (
    <main className="safe-page mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-4 p-6">
      <BrandMark size={52} className="h-[52px] w-auto self-start" />
      {problem || !invite ? (
        <p className="rounded-lg bg-son-soft p-4 text-sm text-son">{problem}</p>
      ) : (
        <>
          <h1 className="text-xl font-bold">{fmt(t.join.title, { name: invite.family.name })}</h1>
          <p className="text-sm text-muted">
            {fmt(t.join.text, { role: t.family[invite.role as FamilyRole] })}
          </p>
          <form action={acceptInviteAction.bind(null, token)}>
            <button className="btn-primary w-full rounded-lg py-2.5 font-semibold text-white">
              {t.join.accept}
            </button>
          </form>
        </>
      )}
    </main>
  );
}
