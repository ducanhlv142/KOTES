import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Switch, View } from "react-native";
import { leapMonthOfYear, solarToLunar } from "@kotes/core/lunar";
import { fromIso, nextOccurrence } from "@kotes/core/recurrence";
import { eventInputSchema } from "@kotes/core/events/schema";
import { kindLabel } from "@kotes/core/i18n";
import { useI18n } from "@/lib/i18n";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { syncLocalReminders } from "@/lib/local-reminders";
import { Button, Card, Chips, Field, Screen, T } from "@/ui/kit";
import { ReminderEditor, timeOk, type ReminderRow } from "@/ui/reminder-editor";
import { SoundPicker } from "@/ui/sound-picker";
import type { SoundId } from "@kotes/core/sounds";
import { useTheme } from "@/ui/theme";

const KINDS = ["memorial", "birthday", "wedding", "anniversary", "other"] as const;

export default function NewEvent() {
  const t = useTheme();
  const { me } = useAuth();
  const { locale, t: m, cal } = useI18n();
  const { date } = useLocalSearchParams<{ date?: string }>();
  const start = useMemo(() => {
    try {
      return solarToLunar(fromIso(date ?? ""));
    } catch {
      return null;
    }
  }, [date]);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("memorial");
  const [calendar, setCalendar] = useState<"lunar" | "solar">("lunar");
  const [day, setDay] = useState(String(start?.day ?? 1));
  const [month, setMonth] = useState(String(start?.month ?? 1));
  const [year, setYear] = useState("");
  const [leap, setLeap] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reminders, setReminders] = useState<ReminderRow[]>([3, 1, 0].map((daysBefore) => ({ daysBefore, time: "07:00" })));
  const [sound, setSound] = useState<SoundId | null>(null);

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
    reminders: reminders.map((r) => ({ daysBefore: r.daysBefore, timeOfDay: r.time, channels: ["push" as const], enabled: true })),
    sound,
  };
  const check = eventInputSchema.safeParse(payload);
  const next = check.success && me ? nextOccurrence(check.data, me.today) : null;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ event: { id: string } }>("/api/events", { method: "POST", json: payload });
      void syncLocalReminders();
      router.replace({ pathname: "/events/[id]", params: { id: r.event.id } });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Field label={m.newEvent.titleLabel} value={title} onChangeText={setTitle} placeholder={m.newEvent.titlePlaceholder} />
      <Chips value={kind} options={KINDS.map((k) => ({ value: k, label: kindLabel(locale, k) }))} onChange={setKind} />
      <Chips
        value={calendar}
        options={[
          { value: "lunar", label: m.common.lunarCal },
          { value: "solar", label: m.common.solarCal },
        ]}
        onChange={setCalendar}
      />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Field label={m.common.day} value={day} onChangeText={setDay} keyboardType="number-pad" maxLength={2} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label={m.common.month} value={month} onChangeText={setMonth} keyboardType="number-pad" maxLength={2} />
        </View>
        <View style={{ flex: 1.3 }}>
          <Field label={m.newEvent.yearOptional} value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} />
        </View>
      </View>
      {calendar === "lunar" ? <T muted size={13}>{cal.lunarMonth(Number(month) || 1)}</T> : null}
      {leapMonth === Number(month) ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Switch value={leap} onValueChange={setLeap} />
          <T>{m.newEvent.leapToggle(month, year)}</T>
        </View>
      ) : null}
      {!check.success && title ? <T color={t.son}>{locale === "vi" ? check.error.issues[0].message : m.common.invalid}</T> : null}
      {next ? (
        <Card style={{ backgroundColor: t.kimSoft }}>
          <T>
            {m.newEvent.next(cal.solar(next.date), cal.lunarLabeled(next.lunar))}
          </T>
        </Card>
      ) : null}
      {error ? <T color={t.son}>{error}</T> : null}
      <T size={13} bold muted>
        {m.newEvent.remindHint}
      </T>
      <ReminderEditor rows={reminders} onChange={setReminders} occurrence={next?.date ?? null} />
      <T size={13} bold muted>
        {m.common.sound}
      </T>
      <SoundPicker value={sound} onChange={setSound} inherit onError={setError} />
      <Button title={m.newEvent.create} onPress={save} disabled={!check.success || !reminders.every((r) => timeOk(r.time))} loading={busy} />
    </Screen>
  );
}
