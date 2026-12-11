import Link from "next/link";
import { solarToLunar } from "@/core/lunar";
import { currentUser } from "@/lib/session";
import { writableFamilies } from "@/modules/family/queries";
import { parseDayParam } from "@/lib/params";
import { NewEventClient } from "@/components/new-event-client";

import { emptyFormValues } from "@/modules/events/form-values";
import { saveEventAction } from "../actions";

export const metadata = { title: "Thêm sự kiện" };

export default async function NewEventPage({ searchParams }: PageProps<"/events/new">) {
  const user = await currentUser();
  const { date } = await searchParams;
  const initial = emptyFormValues();
  // Mở từ một ngày trên lịch: điền sẵn ngày âm tương ứng (giỗ thường tính theo âm).
  const day = parseDayParam(date, user.today);
  const lunar = solarToLunar(day);
  initial.day = lunar.day;
  initial.month = lunar.month;

  return (
    <div className="mx-auto max-w-xl">
      <Link href="/events" className="text-sm text-muted hover:text-ink">
        ‹ Sự kiện
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-bold">Thêm sự kiện</h1>
      <NewEventClient
        action={saveEventAction}
        initial={initial}
        today={user.today}
        families={await writableFamilies(user.id)}
        telegram={user.telegramLinked}
        aiEnabled={user.ai}
      />
    </div>
  );
}
