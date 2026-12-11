// Quy đổi giờ địa phương (múi IANA) ↔ UTC bằng Intl, không cần thư viện.

import type { SolarDate } from "@/core/lunar";

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    formatters.set(timeZone, f);
  }
  return f;
}

export interface LocalDateTime extends SolarDate {
  hour: number;
  minute: number;
}

/** Ngày giờ địa phương tại múi `timeZone` của thời điểm `instant`. */
export function localDateTime(instant: Date, timeZone: string): LocalDateTime {
  const parts = Object.fromEntries(
    formatter(timeZone)
      .formatToParts(instant)
      .filter((p) => p.type !== "literal")
      .map((p) => [p.type, Number(p.value)]),
  );
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
  };
}

/** Độ lệch (ms) của múi giờ so với UTC tại thời điểm `instant`. */
export function zoneOffsetMs(instant: Date, timeZone: string): number {
  const l = localDateTime(instant, timeZone);
  const asUtc = Date.UTC(l.year, l.month - 1, l.day, l.hour, l.minute);
  return asUtc - Math.floor(instant.getTime() / 60_000) * 60_000;
}

/** Giờ "HH:MM" của ngày `date` tại múi `timeZone` → thời điểm UTC. */
export function zonedToUtc(date: SolarDate, time: string, timeZone: string): Date {
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(date.year, date.month - 1, date.day, hh, mm);
  // Hai lần để đúng cả quanh thời điểm đổi giờ mùa hè.
  let result = guess - zoneOffsetMs(new Date(guess), timeZone);
  result = guess - zoneOffsetMs(new Date(result), timeZone);
  return new Date(result);
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}
