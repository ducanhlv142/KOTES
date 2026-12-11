import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { todayIn } from "@/lib/dates";

/** Người dùng hiện tại cho Server Components; chưa đăng nhập thì chuyển sang /signin. */
export const currentUser = cache(async () => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) redirect("/signin");
  const user = await db.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, timezone: true },
  });
  if (!user) redirect("/signin");
  return { ...user, today: todayIn(user.timezone) };
});
