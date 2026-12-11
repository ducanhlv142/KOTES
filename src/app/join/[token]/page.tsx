import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { inviteProblem, ROLE_LABELS } from "@/modules/family/rules";
import { getInvite } from "@/modules/family/service";
import { acceptInviteAction } from "@/app/(app)/family/actions";
import type { FamilyRole } from "@/modules/events/access";

export const metadata = { title: "Lời mời vào nhóm" };

export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  const { token } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect(`/signin?next=${encodeURIComponent(`/join/${token}`)}`);
  const [invite, user] = await Promise.all([
    getInvite(token),
    db.user.findUnique({ where: { id: session.user.id }, select: { email: true } }),
  ]);
  const problem = !invite
    ? "Link mời không còn hiệu lực."
    : inviteProblem(invite, user?.email ?? "");

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <p className="text-3xl font-extrabold text-son">KOTES</p>
      {problem || !invite ? (
        <p className="rounded-lg bg-son-soft p-4 text-sm text-son">{problem}</p>
      ) : (
        <>
          <h1 className="text-xl font-bold">
            Bạn được mời vào nhóm &ldquo;{invite.family.name}&rdquo;
          </h1>
          <p className="text-sm text-muted">
            Quyền: {ROLE_LABELS[invite.role as FamilyRole]}. Bạn sẽ thấy ngày giỗ, sinh nhật chung
            của nhóm và nhận lời nhắc.
          </p>
          <form action={acceptInviteAction.bind(null, token)}>
            <button className="w-full rounded-lg bg-son py-2.5 font-semibold text-white">
              Vào nhóm
            </button>
          </form>
        </>
      )}
    </main>
  );
}
