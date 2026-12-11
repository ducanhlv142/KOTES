// Xuất lịch iCalendar (RFC 5545). Lịch âm không có RRULE nên mỗi lần xảy ra là một VEVENT riêng.

import type { AgendaItem } from "@/modules/events/agenda";
import { formatLunar } from "@/lib/vi";

/** Escape TEXT theo RFC 5545 §3.3.11. */
export function icsEscape(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Gập dòng dài hơn 75 octet (UTF-8), không cắt giữa ký tự nhiều byte. */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let cur = "";
  let curBytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74; // dòng tiếp theo bắt đầu bằng 1 dấu cách
    if (curBytes + b > limit) {
      parts.push(cur);
      cur = "";
      curBytes = 0;
    }
    cur += ch;
    curBytes += b;
  }
  parts.push(cur);
  return parts.join("\r\n ");
}

const ymd = (iso: string) => iso.replaceAll("-", "");

function nextDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10).replaceAll("-", "");
}

function stamp(now: Date): string {
  return now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

export function buildIcs(
  items: AgendaItem[],
  opts: { name: string; now?: Date; host?: string },
): string {
  const now = opts.now ?? new Date();
  const host = opts.host ?? "kotes.local";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//KOTES//Lich am duong//VI",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsEscape(opts.name)}`,
    "X-WR-TIMEZONE:Asia/Ho_Chi_Minh",
    "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
    "X-PUBLISHED-TTL:PT12H",
  ];
  for (const i of items) {
    const summary = i.label ? `${i.title} (${i.label})` : i.title;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${i.source}-${i.ref}-${i.iso}@${host}`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART;VALUE=DATE:${ymd(i.iso)}`,
      `DTEND;VALUE=DATE:${nextDay(i.iso)}`,
      `SUMMARY:${icsEscape(summary)}`,
      `DESCRIPTION:${icsEscape(`${formatLunar(i.lunar)} âm lịch`)}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
