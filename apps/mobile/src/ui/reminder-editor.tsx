// Lời nhắc của một sự kiện: mỗi dòng nhắc trước N ngày (− / + hoặc gõ số) và giờ riêng;
// hiện luôn ngày nhắc thật theo lần xảy ra sắp tới. Có nút thêm nhanh.

import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, TextInput, View } from "react-native";
import { jdToSolar, solarToJd, type SolarDate } from "@kotes/core/lunar";
import { MAX_DAYS_BEFORE } from "@kotes/core/events/schema";
import { useI18n } from "@/lib/i18n";
import { T } from "./kit";
import { useTheme } from "./theme";

export interface ReminderRow {
  daysBefore: number;
  time: string;
}

const QUICK = [0, 1, 3, 7, 14, 30];
const clamp = (n: number) => Math.max(0, Math.min(MAX_DAYS_BEFORE, Math.trunc(n) || 0));
const sorted = (r: ReminderRow[]) => [...r].sort((a, b) => b.daysBefore - a.daysBefore || a.time.localeCompare(b.time));
export const timeOk = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

export function ReminderEditor({
  rows,
  onChange,
  occurrence,
}: {
  rows: ReminderRow[];
  onChange: (rows: ReminderRow[]) => void;
  occurrence: SolarDate | null;
}) {
  const t = useTheme();
  const { t: m, cal } = useI18n();
  const update = (i: number, patch: Partial<ReminderRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const input = { borderWidth: 1, borderColor: t.line, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 8, color: t.ink, textAlign: "center" as const };
  const dateOf = (n: number) => {
    if (!occurrence) return null;
    const d = jdToSolar(solarToJd(occurrence) - n);
    return `${cal.weekdayShort[(solarToJd(d) + 6) % 7]}, ${cal.solar(d, false)}`;
  };
  return (
    <View style={{ gap: 8 }}>
      {rows.length === 0 ? <T muted size={13}>{m.reminders.none}</T> : null}
      {rows.map((r, i) => (
        <View
          key={i}
          style={{ flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: t.hairline, borderRadius: 12, padding: 8 }}
        >
          <Pressable onPress={() => update(i, { daysBefore: clamp(r.daysBefore - 1) })} hitSlop={6} accessibilityLabel={m.reminders.lessDay}>
            <Ionicons name="remove-circle-outline" size={24} color={t.muted} />
          </Pressable>
          <TextInput
            value={String(r.daysBefore)}
            onChangeText={(v) => update(i, { daysBefore: clamp(Number(v)) })}
            keyboardType="number-pad"
            keyboardAppearance="dark"
            maxLength={3}
            style={[input, { width: 48 }]}
            accessibilityLabel={m.reminders.daysLabel}
          />
          <Pressable onPress={() => update(i, { daysBefore: clamp(r.daysBefore + 1) })} hitSlop={6} accessibilityLabel={m.reminders.moreDay}>
            <Ionicons name="add-circle-outline" size={24} color={t.muted} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <T size={13} bold>
              {r.daysBefore === 0 ? m.reminders.onDay : m.reminders.daysBefore(r.daysBefore)}
            </T>
            {occurrence ? (
              <T size={12} muted>
                {dateOf(r.daysBefore)}
              </T>
            ) : null}
          </View>
          <TextInput
            value={r.time}
            onChangeText={(v) => update(i, { time: v })}
            keyboardType="numbers-and-punctuation"
            keyboardAppearance="dark"
            maxLength={5}
            style={[input, { width: 66, borderColor: timeOk(r.time) ? t.line : t.son }]}
            accessibilityLabel={m.reminders.time}
          />
          <Pressable onPress={() => onChange(rows.filter((_, j) => j !== i))} hitSlop={8} accessibilityLabel={m.reminders.remove}>
            <Ionicons name="close" size={20} color={t.muted} />
          </Pressable>
        </View>
      ))}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {QUICK.filter((n) => !rows.some((r) => r.daysBefore === n)).map((n) =>
          rows.length >= 10 ? null : (
            <Pressable
              key={n}
              onPress={() => onChange(sorted([...rows, { daysBefore: n, time: rows[0]?.time ?? "07:00" }]))}
              style={{ borderWidth: 1, borderColor: t.line, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}
            >
              <T size={13} muted>
                + {n === 0 ? m.reminders.onDay : n % 7 === 0 && n < 30 ? m.reminders.weeks(n / 7) : m.reminders.days(n)}
              </T>
            </Pressable>
          ),
        )}
      </View>
    </View>
  );
}
