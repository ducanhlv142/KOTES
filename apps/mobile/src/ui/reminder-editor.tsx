// Lời nhắc của một sự kiện: mỗi dòng nhắc trước N ngày (− / + hoặc gõ số) và giờ riêng;
// hiện luôn ngày nhắc thật theo lần xảy ra sắp tới. Có nút thêm nhanh.

import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, TextInput, View } from "react-native";
import { jdToSolar, solarToJd, type SolarDate } from "@kotes/core/lunar";
import { MAX_DAYS_BEFORE } from "@kotes/core/events/schema";
import { formatSolar, WEEKDAY_SHORT } from "@kotes/core/vi";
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
  const update = (i: number, patch: Partial<ReminderRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const input = { borderWidth: 1, borderColor: t.line, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 8, color: t.ink, textAlign: "center" as const };
  const dateOf = (n: number) => {
    if (!occurrence) return null;
    const d = jdToSolar(solarToJd(occurrence) - n);
    return `${WEEKDAY_SHORT[(solarToJd(d) + 6) % 7]}, ${formatSolar(d, false)}`;
  };
  return (
    <View style={{ gap: 8 }}>
      {rows.length === 0 ? <T muted size={13}>Sự kiện này không có lời nhắc.</T> : null}
      {rows.map((r, i) => (
        <View
          key={i}
          style={{ flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: t.hairline, borderRadius: 12, padding: 8 }}
        >
          <Pressable onPress={() => update(i, { daysBefore: clamp(r.daysBefore - 1) })} hitSlop={6} accessibilityLabel="Bớt một ngày">
            <Ionicons name="remove-circle-outline" size={24} color={t.muted} />
          </Pressable>
          <TextInput
            value={String(r.daysBefore)}
            onChangeText={(v) => update(i, { daysBefore: clamp(Number(v)) })}
            keyboardType="number-pad"
            keyboardAppearance="dark"
            maxLength={3}
            style={[input, { width: 48 }]}
            accessibilityLabel="Số ngày nhắc trước"
          />
          <Pressable onPress={() => update(i, { daysBefore: clamp(r.daysBefore + 1) })} hitSlop={6} accessibilityLabel="Thêm một ngày">
            <Ionicons name="add-circle-outline" size={24} color={t.muted} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <T size={13} bold>
              {r.daysBefore === 0 ? "Đúng ngày" : `${r.daysBefore} ngày trước`}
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
            accessibilityLabel="Giờ nhắc"
          />
          <Pressable onPress={() => onChange(rows.filter((_, j) => j !== i))} hitSlop={8} accessibilityLabel="Xóa lời nhắc">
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
                + {n === 0 ? "Đúng ngày" : n % 7 === 0 && n < 30 ? `${n / 7} tuần` : `${n} ngày`}
              </T>
            </Pressable>
          ),
        )}
      </View>
    </View>
  );
}
