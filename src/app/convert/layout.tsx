import { auth } from "@/auth";
import { currentUser } from "@/lib/session";
import { AppShell } from "@/components/app-shell";
import { divinationEnabled } from "@/modules/divination/page-data";

// Trang đổi ngày dùng được cả khi chưa đăng nhập.
export default async function ConvertLayout({ children }: LayoutProps<"/convert">) {
  const session = await auth();
  const user = session?.user?.id ? await currentUser() : null;
  return (
    <AppShell user={user} divination={user ? await divinationEnabled(user.id) : true}>
      {children}
    </AppShell>
  );
}
