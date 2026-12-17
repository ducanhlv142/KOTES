// Ghép AI với dữ liệu người dùng (phía server).

import type { SolarDate } from "@/core/lunar";
import { getDayInfo } from "@/core/lunar";
import { nextOccurrence } from "@/core/recurrence";
import { formatLunar, formatSolar, WEEKDAYS } from "@/lib/vi";
import { anniversaryLabel } from "@/modules/events/agenda";
import {
  getAgenda,
  listEvents,
  toAgendaEvent,
  type EventWithRules,
} from "@/modules/events/service";
import type { ChatDeps } from "./chat";
import { getKnowledge, getSemanticIndex } from "@/modules/knowledge/loader";
import type { EventContext } from "./suggest";

export function chatDeps(userId: string, today: SolarDate): ChatDeps {
  return {
    today,
    agenda: (from, to) => getAgenda(userId, from, to),
    knowledge: getKnowledge,
    semantic: getSemanticIndex,
    events: async () =>
      (await listEvents(userId)).map((e) => ({
        title: e.title,
        kind: e.kind,
        calendar: e.calendar,
        day: e.day,
        month: e.month,
        year: e.year,
        isLeapMonth: e.isLeapMonth,
        recurrence: e.recurrence,
      })),
  };
}

export function eventContext(
  e: EventWithRules,
  today: SolarDate,
): EventContext & { occurrenceYear: number | null } {
  const next = nextOccurrence(toAgendaEvent(e), today);
  const when = next
    ? `${WEEKDAYS[getDayInfo(next.date).weekday]} ${formatSolar(next.date)} (${formatLunar(next.lunar)} âm lịch)`
    : "đã qua";
  return {
    title: e.title,
    kind: e.kind,
    when,
    label: next ? anniversaryLabel(e.kind, next.anniversary) : null,
    note: e.note,
    occurrenceYear: next?.date.year ?? null,
  };
}
