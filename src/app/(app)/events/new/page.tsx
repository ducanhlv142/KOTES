import Link from "next/link";
import { solarToLunar } from "@/core/lunar";
import { currentUser } from "@/lib/session";
import { writableFamilies } from "@/modules/family/queries";
import { parseDayParam } from "@/lib/params";
import { NewEventClient } from "@/components/new-event-client";

import { emptyFormValues } from "@/modules/events/form-values";
import { saveEventAction } from "../actions";
import { getI18n, titleOf } from "@/i18n/server";

export const generateMetadata = titleOf("newEvent");

export default async function NewEventPage({ searchParams }: PageProps<"/events/new">) {
  const user = await currentUser();
  const { t } = await getI18n();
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
        {t.events.back}
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-bold">{t.meta.newEvent}</h1>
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
