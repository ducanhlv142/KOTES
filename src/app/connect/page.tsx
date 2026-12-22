import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { allowedRedirect, issueToken } from "@/modules/apps/tokens";
import { getI18n, titleOf } from "@/i18n/server";
import { fmt } from "@/i18n/format";
import { BrandMark } from "@/components/brand-mark";

export const generateMetadata = titleOf("connect");

/**
 * App mobile/desktop mở trang này trong trình duyệt:
 * /connect?redirect=kotes://auth&state=…&name=iPhone → đăng nhập web → bấm Cho phép → quay về app kèm token.
 */
export default async function ConnectPage({ searchParams }: PageProps<"/connect">) {
  const { t } = await getI18n();
  const sp = await searchParams;
  const target = typeof sp.redirect === "string" ? sp.redirect : "";
  const state = typeof sp.state === "string" ? sp.state.slice(0, 100) : "";
  const name =
    typeof sp.name === "string" && sp.name.trim() ? sp.name.slice(0, 60) : t.connect.defaultName;
  if (!allowedRedirect(target)) {
    return <main className="mx-auto max-w-sm p-6 text-sm text-son">{t.connect.badRedirect}</main>;
  }
  const session = await auth();
  if (!session?.user?.id) {
    const self = `/connect?${new URLSearchParams({ redirect: target, state, name })}`;
    redirect(`/signin?next=${encodeURIComponent(self)}`);
  }
  const userId = session.user.id;

  async function allow() {
    "use server";
    const token = await issueToken(userId, name);
    const u = new URL(target);
    u.searchParams.set("token", token);
    if (state) u.searchParams.set("state", state);
    redirect(u.toString());
  }

  return (
    <main className="safe-page mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-4 p-6">
      <BrandMark size={52} className="h-[52px] w-auto self-start" />
      <h1 className="text-xl font-bold">{fmt(t.connect.title, { name })}</h1>
      <p className="text-sm text-muted">{t.connect.text}</p>
      <form action={allow}>
        <button className="btn-primary w-full rounded-lg py-2.5 font-semibold text-white">
          {t.connect.allow}
        </button>
      </form>
    </main>
  );
}
