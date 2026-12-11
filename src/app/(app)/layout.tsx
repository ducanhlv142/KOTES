import { currentUser } from "@/lib/session";
import { Shell } from "@/components/shell";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await currentUser(); // chuyển sang /signin nếu chưa đăng nhập
  return <Shell>{children}</Shell>;
}
