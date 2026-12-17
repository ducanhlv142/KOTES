// Gộp sự kiện người dùng + ngày lễ thành danh sách sắp tới. Hàm thuần.

import { solarToJd, type LunarDate, type SolarDate } from "../lunar";
import { holidayCategoryIn, holidaysBetween } from "../holidays";
import { occurrencesBetween, type RecurringSpec } from "../recurrence";
import type { EventKind } from "./schema";

export interface AgendaEvent extends RecurringSpec {
  id: string;
  title: string;
  kind: string;
  familyId: string | null;
  color: string | null;
  icon: string | null;
  priority: number;
}

export interface AgendaItem {
  source: "event" | "holiday";
  /** id sự kiện hoặc key ngày lễ */
  ref: string;
  title: string;
  kind: string;
  /** Loại ngày lễ (public, traditional, observance, monthly); null với sự kiện riêng. */
  category: string | null;
  iso: string;
  date: SolarDate;
  lunar: LunarDate;
  daysUntil: number;
  anniversary: number | null;
  /** "Giỗ lần thứ 9", "30 tuổi"… */
  label: string | null;
  adjusted: boolean;
  familyId: string | null;
  color: string | null;
  icon: string | null;
  priority: number;
}

export function anniversaryLabel(kind: EventKind | string, n: number | null): string | null {
  if (n == null || n <= 0) return null;
  switch (kind) {
    case "memorial":
      return `Giỗ lần thứ ${n}`;
    case "birthday":
      return `${n} tuổi`;
    case "wedding":
      return `Kỷ niệm ${n} năm ngày cưới`;
    case "anniversary":
      return `Kỷ niệm ${n} năm`;
    default:
      return null;
  }
}

export function buildAgenda(
  events: readonly AgendaEvent[],
  from: SolarDate,
  to: SolarDate,
  opts: { holidays?: boolean; holidayPrefs?: Record<string, boolean> } = {},
): AgendaItem[] {
  const base = solarToJd(from);
  const items: AgendaItem[] = [];

  for (const e of events) {
    for (const o of occurrencesBetween(e, from, to)) {
      items.push({
        source: "event",
        ref: e.id,
        title: e.title,
        kind: e.kind,
        category: null,
        iso: o.iso,
        date: o.date,
        lunar: o.lunar,
        daysUntil: o.jd - base,
        anniversary: o.anniversary,
        label: anniversaryLabel(e.kind, o.anniversary),
        adjusted: o.adjusted,
        familyId: e.familyId,
        color: e.color,
        icon: e.icon,
        priority: e.priority,
      });
    }
  }

  if (opts.holidays !== false) {
    for (const h of holidaysBetween(from, to, opts.holidayPrefs)) {
      items.push({
        source: "holiday",
        ref: h.holiday.key,
        title: h.holiday.name,
        kind: "holiday",
        category: holidayCategoryIn(h.holiday, h.date.year),
        iso: h.iso,
        date: h.date,
        lunar: h.lunar,
        daysUntil: h.jd - base,
        anniversary: null,
        label: null,
        adjusted: h.adjusted,
        familyId: null,
        color: null,
        icon: null,
        priority: h.holiday.category === "monthly" ? -1 : 0,
      });
    }
  }

  // Theo ngày; cùng ngày thì sự kiện riêng trước, rồi theo độ ưu tiên.
  const sourceOrder = { event: 0, holiday: 1 } as const;
  return items.sort(
    (a, b) =>
      a.daysUntil - b.daysUntil ||
      sourceOrder[a.source] - sourceOrder[b.source] ||
      b.priority - a.priority ||
      a.title.localeCompare(b.title, "vi"),
  );
}
