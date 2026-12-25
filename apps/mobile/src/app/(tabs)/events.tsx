import { Link } from "expo-router";
import { Pressable, View } from "react-native";
import { solarToJd } from "@kotes/core/lunar";
import { nextOccurrence } from "@kotes/core/recurrence";
import { anniversaryText, kindLabel } from "@kotes/core/i18n";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/use-api";
import type { ApiEvent } from "@/lib/types";
import { Button, Screen, T } from "@/ui/kit";
import { useTheme } from "@/ui/theme";
import { router } from "expo-router";

export default function Events() {
  const t = useTheme();
  const { me } = useAuth();
  const { locale, t: m, cal } = useI18n();
  const today = me?.today ?? { year: 2026, month: 1, day: 1 };
  const { data, error, stale } = useApi<{ events: ApiEvent[] }>("/api/events");
  const rows = (data?.events ?? [])
    .map((e) => ({ e, next: nextOccurrence(e, today) }))
    .sort((a, b) => (a.next?.jd ?? Infinity) - (b.next?.jd ?? Infinity));
  return (
    <Screen>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <T size={24} bold>
          {m.events.title}
        </T>
        <View style={{ width: 110 }}>
          <Button title={m.events.add} onPress={() => router.push("/events/new")} />
        </View>
      </View>
      {error ? <T color={t.son}>{error}</T> : null}
      {stale ? <T muted size={13}>{m.system.savedCopy}</T> : null}
      {data && rows.length === 0 ? <T muted>{m.events.empty}</T> : null}
      {rows.map(({ e, next }) => {
        const origin =
          e.calendar === "lunar"
            ? cal.lunarLabeled({ day: e.day, month: e.month, year: 0, isLeap: e.isLeapMonth })
            : m.events.solarDate(e.day, e.month);
        const days = next ? solarToJd(next.date) - solarToJd(today) : null;
        const label = next ? anniversaryText(locale, e.kind, next.anniversary) : null;
        return (
          <Link key={e.id} href={{ pathname: "/events/[id]", params: { id: e.id } }} asChild>
            <Pressable style={{ backgroundColor: t.surface, borderRadius: 12, padding: 14, flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <T bold>{e.title}</T>
                <T size={13} muted>
                  {kindLabel(locale, e.kind)}, {origin}
                </T>
                {next ? (
                  <T size={13}>
                    {m.events.next(cal.solar(next.date))}
                    {label ? `. ${label}` : ""}
                  </T>
                ) : (
                  <T size={13} muted>
                    {m.events.past}
                  </T>
                )}
              </View>
              {days !== null ? (
                <T bold color={days === 0 ? t.son : t.ink}>
                  {cal.countdown(days)}
                </T>
              ) : null}
            </Pressable>
          </Link>
        );
      })}
    </Screen>
  );
}
