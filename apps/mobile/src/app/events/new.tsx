import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Switch, View } from "react-native";
import { leapMonthOfYear, solarToLunar } from "@kotes/core/lunar";
import { fromIso, nextOccurrence } from "@kotes/core/recurrence";
import { eventInputSchema } from "@kotes/core/events/schema";
import { formatLunar, formatSolar, lunarMonthName } from "@kotes/core/vi";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Card, Chips, Field, Screen, T } from "@/ui/kit";
import { useTheme } from "@/ui/theme";

const KINDS = [
  { value: "memorial", label: "Giỗ" },
  { value: "birthday", label: "Sinh nhật" },
  { value: "wedding", label: "Ngày cưới" },
  { value: "anniversary", label: "Kỷ niệm" },
  { value: "other", label: "Khác" },
] as const;

export default function NewEvent() {
  const t = useTheme();
  const { me } = useAuth();
  const { date } = useLocalSearchParams<{ date?: string }>();
  const start = useMemo(() => {
    try {
      return solarToLunar(fromIso(date ?? ""));
    } catch {
      return null;
    }
  }, [date]);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]["value"]>("memorial");
  const [calendar, setCalendar] = useState<"lunar" | "solar">("lunar");
  const [day, setDay] = useState(String(start?.day ?? 1));
  const [month, setMonth] = useState(String(start?.month ?? 1));
  const [year, setYear] = useState("");
  const [leap, setLeap] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const y = Number(year) || null;
  const leapMonth = calendar === "lunar" && y && y >= 1900 && y <= 2100 ? leapMonthOfYear(y) : null;
  const payload = {
    title,
    kind,
    calendar,
    day: Number(day),
    month: Number(month),
    year: y,
    isLeapMonth: calendar === "lunar" && leap && leapMonth === Number(month),
  };
  const check = eventInputSchema.safeParse(payload);
  const next = check.success && me ? nextOccurrence(check.data, me.today) : null;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ event: { id: string } }>("/api/events", { method: "POST", json: payload });
      router.replace({ pathname: "/events/[id]", params: { id: r.event.id } });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Field label="Tên sự kiện" value={title} onChangeText={setTitle} placeholder="Giỗ ông nội" />
      <Chips value={kind} options={[...KINDS]} onChange={setKind} />
      <Chips
        value={calendar}
        options={[
          { value: "lunar", label: "Âm lịch" },
          { value: "solar", label: "Dương lịch" },
        ]}
        onChange={setCalendar}
      />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Field label="Ngày" value={day} onChangeText={setDay} keyboardType="number-pad" maxLength={2} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Tháng" value={month} onChangeText={setMonth} keyboardType="number-pad" maxLength={2} />
        </View>
        <View style={{ flex: 1.3 }}>
          <Field label="Năm (tùy chọn)" value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} />
        </View>
      </View>
      {calendar === "lunar" ? <T muted size={13}>{lunarMonthName(Number(month) || 1)}</T> : null}
      {leapMonth === Number(month) ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Switch value={leap} onValueChange={setLeap} />
          <T>Tháng {month} nhuận năm {year}</T>
        </View>
      ) : null}
      {!check.success && title ? <T color={t.son}>{check.error.issues[0].message}</T> : null}
      {next ? (
        <Card style={{ backgroundColor: t.kimSoft }}>
          <T>
            Lần tới: {formatSolar(next.date)} ({formatLunar(next.lunar)} âm lịch)
          </T>
        </Card>
      ) : null}
      {error ? <T color={t.son}>{error}</T> : null}
      <Button title="Tạo sự kiện" onPress={save} disabled={!check.success} loading={busy} />
      <T muted size={13}>
        Mặc định nhắc trước 3 ngày, 1 ngày và đúng ngày lúc 7 giờ sáng.
      </T>
    </Screen>
  );
}
