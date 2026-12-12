import { Link } from "expo-router";
import { Pressable, View } from "react-native";
import { solarToJd } from "@kotes/core/lunar";
import { nextOccurrence } from "@kotes/core/recurrence";
import { anniversaryLabel } from "@kotes/core/events/agenda";
import { countdownText, formatSolar, KIND_LABELS, lunarDayName, lunarMonthName } from "@kotes/core/vi";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/use-api";
import type { ApiEvent } from "@/lib/types";
import { Button, Screen, T } from "@/ui/kit";
import { useTheme } from "@/ui/theme";
import { router } from "expo-router";

export default function Events() {
  const t = useTheme();
  const { me } = useAuth();
  const today = me?.today ?? { year: 2026, month: 1, day: 1 };
  const { data, error } = useApi<{ events: ApiEvent[] }>("/api/events");
  const rows = (data?.events ?? [])
    .map((e) => ({ e, next: nextOccurrence(e, today) }))
    .sort((a, b) => (a.next?.jd ?? Infinity) - (b.next?.jd ?? Infinity));
  return (
    <Screen>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <T size={24} bold>
          Sự kiện
        </T>
        <View style={{ width: 110 }}>
          <Button title="+ Thêm" onPress={() => router.push("/events/new")} />
        </View>
      </View>
      {error ? <T color={t.son}>{error}</T> : null}
      {data && rows.length === 0 ? <T muted>Chưa có sự kiện. Thêm ngày giỗ, sinh nhật để KOTES nhắc bạn.</T> : null}
      {rows.map(({ e, next }) => {
        const origin =
          e.calendar === "lunar"
            ? `${lunarDayName(e.day)} ${lunarMonthName(e.month, e.isLeapMonth)} âm lịch`
            : `${e.day}/${e.month} dương lịch`;
        const days = next ? solarToJd(next.date) - solarToJd(today) : null;
        const label = next ? anniversaryLabel(e.kind, next.anniversary) : null;
        return (
          <Link key={e.id} href={{ pathname: "/events/[id]", params: { id: e.id } }} asChild>
            <Pressable style={{ backgroundColor: t.surface, borderRadius: 12, padding: 14, flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <T bold>{e.title}</T>
                <T size={13} muted>
                  {KIND_LABELS[e.kind] ?? e.kind}, {origin}
                </T>
                {next ? (
                  <T size={13}>
                    Lần tới {formatSolar(next.date)}
                    {label ? `. ${label}` : ""}
                  </T>
                ) : (
                  <T size={13} muted>
                    Đã qua
                  </T>
                )}
              </View>
              {days !== null ? (
                <T bold color={days === 0 ? t.son : t.ink}>
                  {countdownText(days)}
                </T>
              ) : null}
            </Pressable>
          </Link>
        );
      })}
    </Screen>
  );
}
