import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Switch, View } from "react-native";
import { leapMonthOfYear, solarToLunar } from "@kotes/core/lunar";
import { fromIso, nextOccurrence } from "@kotes/core/recurrence";
import { eventInputSchema } from "@kotes/core/events/schema";
import { kindLabel, recurrenceLabel } from "@kotes/core/i18n";
import { translateMessage } from "@kotes/core/messages";
import { useI18n } from "@/lib/i18n";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { offerReminders } from "@/lib/notifications";
import type { ApiEvent } from "@/lib/types";
import { Button, Card, Chips, Field, Screen, T } from "@/ui/kit";
import { ReminderEditor, timeOk, type ReminderRow } from "@/ui/reminder-editor";
import { SoundPicker } from "@/ui/sound-picker";
import { isSoundId, type SoundId } from "@kotes/core/sounds";
import { useTheme } from "@/ui/theme";

const KINDS = ["memorial", "birthday", "wedding", "anniversary", "other"] as const;
const RECURRENCES = ["yearly", "monthly", "once"] as const;

export default function NewEvent() {
  const t = useTheme();
  const { me } = useAuth();
  const { locale, t: m, cal } = useI18n();
  const { date, id } = useLocalSearchParams<{ date?: string; id?: string }>();
  const start = useMemo(() => {
    try {
      const solar = fromIso(date ?? "");
      return { solar, lunar: solarToLunar(solar) };
    } catch {
      return null;
    }
  }, [date]);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("memorial");
  const [calendar, setCalendar] = useState<"lunar" | "solar">("lunar");
  const [day, setDay] = useState(String(start?.lunar.day ?? 1));
  const [month, setMonth] = useState(String(start?.lunar.month ?? 1));
  const [year, setYear] = useState("");
  const [leap, setLeap] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reminders, setReminders] = useState<ReminderRow[]>([3, 1, 0].map((daysBefore) => ({ daysBefore, time: "07:00" })));
  const [sound, setSound] = useState<SoundId | null>(null);

  const [note, setNote] = useState("");
  const [recurrence, setRecurrence] = useState<(typeof RECURRENCES)[number]>("yearly");
  const [original, setOriginal] = useState<ApiEvent | null>(null);

  // Sửa sự kiện có sẵn: đổ dữ liệu vào form.
  useEffect(() => {
    if (!id) return;
    api<{ event: ApiEvent }>(`/api/events/${encodeURIComponent(id)}`)
      .then(({ event: e }) => {
        setOriginal(e);
        setTitle(e.title);
        setKind(e.kind as (typeof KINDS)[number]);
        setCalendar(e.calendar);
        setDay(String(e.day));
        setMonth(String(e.month));
        setYear(e.year ? String(e.year) : "");
        setLeap(e.isLeapMonth);
        setNote(e.note ?? "");
        setRecurrence(e.recurrence);
        setSound(isSoundId(e.sound) ? e.sound : null);
        setReminders(e.rules.filter((r) => r.enabled).map((r) => ({ daysBefore: r.daysBefore, time: r.timeOfDay })));
      })
      .catch((err) => setError((err as Error).message));
  }, [id]);

  /** Đổi loại lịch: ngày lấy từ tờ lịch mà chưa sửa thì đổi theo, kẻo 16/11 âm thành 16/11 dương. */
  function switchCalendar(next: "lunar" | "solar") {
    if (start && next !== calendar) {
      const from = calendar === "lunar" ? start.lunar : start.solar;
      const to = next === "lunar" ? start.lunar : start.solar;
      if (Number(day) === from.day && Number(month) === from.month) {
        setDay(String(to.day));
        setMonth(String(to.month));
      }
    }
    setCalendar(next);
  }

  const channels = original?.rules.length
    ? [...new Set(original.rules.flatMap((r) => JSON.parse(r.channels) as string[]))]
    : ["push"];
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
    recurrence,
    note: note.trim() || null,
    reminders: reminders.map((r) => ({ daysBefore: r.daysBefore, timeOfDay: r.time, channels, enabled: true })),
    sound,
  };
  const check = eventInputSchema.safeParse(payload);
  const next = check.success && me ? nextOccurrence(check.data, me.today) : null;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ event: { id: string } }>(id ? `/api/events/${encodeURIComponent(id)}` : "/api/events", {
        method: id ? "PATCH" : "POST",
        json: payload,
      });
      void offerReminders();
      if (id) router.back();
      else router.replace({ pathname: "/events/[id]", params: { id: r.event.id } });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      {id ? <Stack.Screen options={{ title: m.detail.edit }} /> : null}
      <Field label={m.newEvent.titleLabel} value={title} onChangeText={setTitle} placeholder={m.newEvent.titlePlaceholder} />
      <Chips value={kind} options={KINDS.map((k) => ({ value: k, label: kindLabel(locale, k) }))} onChange={setKind} />
      <Chips
        value={calendar}
        options={[
          { value: "lunar", label: m.common.lunarCal },
          { value: "solar", label: m.common.solarCal },
        ]}
        onChange={switchCalendar}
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
      {!check.success && title ? <T color={t.son}>{translateMessage(locale, check.error.issues[0].message)}</T> : null}
      {next ? (
        <Card style={{ backgroundColor: t.kimSoft }}>
          <T>
            {m.newEvent.next(cal.solar(next.date), cal.lunarLabeled(next.lunar))}
          </T>
        </Card>
      ) : null}
      <Chips
        value={recurrence}
        options={RECURRENCES.map((r) => ({ value: r, label: recurrenceLabel(locale, r) }))}
        onChange={setRecurrence}
      />
      <T size={13} bold muted>
        {m.newEvent.remindHint}
      </T>
      <ReminderEditor rows={reminders} onChange={setReminders} occurrence={next?.date ?? null} />
      <T size={13} bold muted>
        {m.common.sound}
      </T>
      <SoundPicker value={sound} onChange={setSound} inherit onError={setError} />
      <Field label={m.newEvent.note} value={note} onChangeText={setNote} multiline />
      {error ? <T color={t.son}>{error}</T> : null}
      <Button title={id ? m.newEvent.save : m.newEvent.create} onPress={save} disabled={!check.success || !reminders.every((r) => timeOk(r.time))} loading={busy} />
    </Screen>
  );
}
