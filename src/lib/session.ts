import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { todayIn } from "@/lib/dates";
import { aiConfigured, emailConfigured, guestAi } from "@/lib/env";
import { isGuestEmail } from "@/lib/guest";

/** Người dùng hiện tại cho Server Components; chưa đăng nhập thì chuyển sang /signin. */
export const currentUser = cache(async () => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) redirect("/signin");
  const user = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      timezone: true,
      aiEnabled: true,
      telegram: { select: { userId: true } },
    },
  });
  if (!user) redirect("/signin");
  const guest = isGuestEmail(user.email);
  return {
    ...user,
    /** Đang dùng không đăng nhập: chưa có email, dữ liệu gắn với trình duyệt này. */
    guest,
    email: guest ? null : user.email,
    /** Nhận được email nhắc: có địa chỉ thật và máy chủ gửi được mail. */
    canEmail: !guest && emailConfigured,
    today: todayIn(user.timezone),
    ai: aiConfigured && user.aiEnabled && (!guest || guestAi),
    telegramLinked: Boolean(user.telegram),
  };
});
