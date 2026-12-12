import { currentUser } from "@/lib/session";
import { AppShell } from "@/components/app-shell";
import { divinationEnabled } from "@/modules/divination/page-data";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await currentUser(); // chuyển sang /signin nếu chưa đăng nhập
  return (
    <AppShell user={user} divination={await divinationEnabled(user.id)}>
      {children}
    </AppShell>
  );
}
