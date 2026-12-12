import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { allowedRedirect, issueToken } from "@/modules/apps/tokens";

export const metadata = { title: "Kết nối ứng dụng" };

/**
 * App mobile/desktop mở trang này trong trình duyệt:
 * /connect?redirect=kotes://auth&state=…&name=iPhone → đăng nhập web → bấm Cho phép → quay về app kèm token.
 */
export default async function ConnectPage({ searchParams }: PageProps<"/connect">) {
  const sp = await searchParams;
  const target = typeof sp.redirect === "string" ? sp.redirect : "";
  const state = typeof sp.state === "string" ? sp.state.slice(0, 100) : "";
  const name =
    typeof sp.name === "string" && sp.name.trim() ? sp.name.slice(0, 60) : "Ứng dụng KOTES";
  if (!allowedRedirect(target)) {
    return (
      <main className="mx-auto max-w-sm p-6 text-sm text-son">
        Địa chỉ quay về ứng dụng không hợp lệ.
      </main>
    );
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
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <p className="text-4xl font-extrabold text-son">KOTES</p>
      <h1 className="text-xl font-bold">Cho phép {name} dùng tài khoản của bạn?</h1>
      <p className="text-sm text-muted">
        Ứng dụng sẽ xem và sửa sự kiện, nhận lời nhắc như trên web. Bạn thu hồi được bất cứ lúc nào
        trong Cài đặt.
      </p>
      <form action={allow}>
        <button className="w-full rounded-lg bg-son py-2.5 font-semibold text-white">
          Cho phép
        </button>
      </form>
    </main>
  );
}
