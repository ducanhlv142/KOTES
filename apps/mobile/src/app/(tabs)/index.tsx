import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { getDayInfo, solarToJd } from "@kotes/core/lunar";
import { addDays, toIso } from "@kotes/core/recurrence";
import { countdownText, formatLunar, formatSolar, lunarMonthName, WEEKDAYS } from "@kotes/core/vi";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/use-api";
import type { AgendaItem } from "@/lib/types";
import { Card, Screen, T } from "@/ui/kit";
import { useTheme } from "@/ui/theme";

export default function Today() {
  const t = useTheme();
  const { me } = useAuth();
  const today = me?.today ?? { year: 2026, month: 1, day: 1 };
  const [offset, setOffset] = useState(0);
  const day = addDays(today, offset);
  const info = getDayInfo(day);
  const { data, error } = useApi<{ items: AgendaItem[] }>(`/api/agenda?days=60&from=${toIso(today)}`);
  const items = data?.items ?? [];
  const dayItems = items.filter((i) => i.iso === toIso(day));
  const red = info.weekday === 0 || dayItems.some((i) => i.category === "public");
  const soon = items.filter((i) => i.category !== "monthly").slice(0, 12);

  return (
    <Screen>
      <Card style={{ padding: 0, overflow: "hidden" }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 12 }}>
          <Pressable onPress={() => setOffset(offset - 1)} accessibilityLabel="Ngày trước" hitSlop={12}>
            <T size={22} muted>
              ‹
            </T>
          </Pressable>
          <T muted>
            Tháng {day.month}, {day.year}
          </T>
          <Pressable onPress={() => setOffset(offset + 1)} accessibilityLabel="Ngày sau" hitSlop={12}>
            <T size={22} muted>
              ›
            </T>
          </Pressable>
        </View>
        <View style={{ alignItems: "center", paddingBottom: 16 }}>
          <T size={120} bold color={red ? t.son : t.ink} style={{ lineHeight: 124, letterSpacing: -6 }}>
            {day.day}
          </T>
          <T size={20} bold color={red ? t.son : t.ink}>
            {WEEKDAYS[info.weekday]}
          </T>
          {offset !== 0 ? (
            <Pressable onPress={() => setOffset(0)}>
              <T muted style={{ textDecorationLine: "underline", marginTop: 4 }}>
                Về hôm nay
              </T>
            </Pressable>
          ) : null}
        </View>
        <View style={{ borderTopWidth: 1, borderStyle: "dashed", borderColor: t.line, flexDirection: "row", padding: 16, gap: 20 }}>
          <View style={{ alignItems: "center" }}>
            <T size={12} muted>
              Âm lịch
            </T>
            <T size={44} bold color={info.lunar.day === 1 || info.lunar.day === 15 ? t.kim : t.ink}>
              {info.lunar.day}
            </T>
            <T size={13}>{lunarMonthName(info.lunar.month, info.lunar.isLeap)}</T>
          </View>
          <View style={{ flex: 1, justifyContent: "center", gap: 2 }}>
            <T size={14}>Năm {info.yearCanChi.name} ({info.zodiac})</T>
            <T size={14}>Tháng {info.monthCanChi.name}</T>
            <T size={14}>Ngày {info.dayCanChi.name}</T>
            <T size={14}>Tiết {info.solarTerm}</T>
          </View>
        </View>
        {dayItems.length ? (
          <View style={{ backgroundColor: red ? t.sonSoft : t.kimSoft, padding: 16, gap: 4 }}>
            {dayItems.map((i) => (
              <T key={`${i.source}-${i.ref}`} bold>
                {i.title}
                {i.label ? <T muted> {i.label}</T> : null}
              </T>
            ))}
          </View>
        ) : null}
      </Card>

      <Link href={{ pathname: "/events/new", params: { date: toIso(day) } }} asChild>
        <Pressable style={{ borderWidth: 1, borderStyle: "dashed", borderColor: t.line, borderRadius: 12, padding: 12, alignItems: "center" }}>
          <T muted>+ Thêm sự kiện vào ngày {day.day}/{day.month}</T>
        </Pressable>
      </Link>

      <T size={20} bold>
        Sắp tới
      </T>
      {error ? <T color={t.son}>{error}</T> : null}
      {soon.length === 0 && !error ? <T muted>Chưa có gì trong 60 ngày tới.</T> : null}
      {soon.map((i) => {
        const days = solarToJd(i.date) - solarToJd(today);
        const row = (
          <View style={{ flexDirection: "row", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: t.line }}>
            <View style={{ width: 64, alignItems: "center" }}>
              {days <= 2 ? (
                <T bold color={days === 0 ? t.son : t.ink}>
                  {countdownText(days)}
                </T>
              ) : (
                <>
                  <T size={28} bold>
                    {days}
                  </T>
                  <T size={11} muted>
                    ngày nữa
                  </T>
                </>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <T bold>
                {i.title}
                {i.label ? <T muted> — {i.label}</T> : null}
              </T>
              <T size={13} muted>
                {formatSolar(i.date)}, <T size={13} color={t.kim}>{formatLunar(i.lunar)} âm lịch</T>
              </T>
            </View>
          </View>
        );
        return i.source === "event" ? (
          <Link key={`${i.ref}-${i.iso}`} href={{ pathname: "/events/[id]", params: { id: i.ref } }} asChild>
            <Pressable>{row}</Pressable>
          </Link>
        ) : (
          <View key={`${i.ref}-${i.iso}`}>{row}</View>
        );
      })}
    </Screen>
  );
}
