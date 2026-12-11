// Seed demo: một người dùng với các sự kiện tiêu biểu (giỗ tháng nhuận, ngày 30 âm, 29/02…).
// Chạy lại được nhiều lần: xóa sự kiện cũ của tài khoản demo rồi tạo lại.
import { db } from "../src/lib/db";
import { DEFAULT_REMINDERS, eventInputSchema } from "../src/modules/events/schema";
import { DEMO_EMAIL, events } from "./seed-data";

async function main() {
  const user = await db.user.upsert({
    where: { email: DEMO_EMAIL },
    create: { email: DEMO_EMAIL, name: "Người dùng demo", emailVerified: new Date() },
    update: {},
  });
  await db.event.deleteMany({ where: { ownerId: user.id } });

  for (const raw of events) {
    const input = eventInputSchema.parse(raw);
    await db.event.create({
      data: {
        ownerId: user.id,
        title: input.title,
        kind: input.kind,
        calendar: input.calendar,
        day: input.day,
        month: input.month,
        year: input.year ?? null,
        isLeapMonth: input.isLeapMonth,
        recurrence: input.recurrence,
        leapMonthPolicy: input.leapMonthPolicy,
        day30Policy: input.day30Policy,
        feb29Policy: input.feb29Policy,
        note: input.note ?? null,
        priority: input.priority,
        rules: {
          create: (input.reminders ?? DEFAULT_REMINDERS).map((r) => ({
            ...r,
            channels: JSON.stringify(r.channels),
          })),
        },
      },
    });
  }
  console.log(`Seed: ${events.length} sự kiện cho ${DEMO_EMAIL}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
