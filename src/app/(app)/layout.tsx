import { currentUser } from "@/lib/session";
import { Shell } from "@/components/shell";
import { divinationEnabled } from "@/modules/divination/page-data";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await currentUser(); // chuyển sang /signin nếu chưa đăng nhập
  return <Shell divination={await divinationEnabled(user.id)}>{children}</Shell>;
}
