import { Link } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { monthGrid, shiftMonth } from "@kotes/core/calendar";
import { lunarShort } from "@kotes/core/vi";
import { holidayName } from "@kotes/core/i18n";
import { useI18n } from "@/lib/i18n";
import { getDayInfo } from "@kotes/core/lunar";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/use-api";
import type { AgendaItem } from "@/lib/types";
import { Card, Screen, T } from "@/ui/kit";
import { useTheme } from "@/ui/theme";
import { moonPhase } from "@kotes/core/moon";
import { Moon } from "@/ui/moon";

export default function CalendarScreen() {
  const t = useTheme();
  const { me } = useAuth();
  const { locale, t: m, cal } = useI18n();
  const today = me?.today ?? { year: 2026, month: 1, day: 1 };
  const [ym, setYm] = useState({ year: today.year, month: today.month });
  const [selected, setSelected] = useState(`${today.year}-${String(today.month).padStart(2, "0")}-${String(today.day).padStart(2, "0")}`);
  const weeks = useMemo(() => monthGrid(ym.year, ym.month), [ym]);
  const first = weeks[0][0].iso;
  const days = weeks.length * 7;
  const { data } = useApi<{ items: AgendaItem[] }>(`/api/agenda?from=${first}&days=${days}`);
  const byIso = useMemo(() => {
    const m = new Map<string, AgendaItem[]>();
    for (const i of data?.items ?? []) m.set(i.iso, [...(m.get(i.iso) ?? []), i]);
    return m;
  }, [data]);
  const cell = weeks.flat().find((c) => c.iso === selected);
  const sel = cell ? getDayInfo(cell.solar) : null;

  return (
    <Screen>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Pressable onPress={() => setYm(shiftMonth(ym.year, ym.month, -1))} hitSlop={12} accessibilityLabel={m.calendar.prevMonth}>
          <T size={24} muted>
            ‹
          </T>
        </Pressable>
        <T size={20} bold>
          {cal.monthTitle(ym.year, ym.month)}
        </T>
        <Pressable onPress={() => setYm(shiftMonth(ym.year, ym.month, 1))} hitSlop={12} accessibilityLabel={m.calendar.nextMonth}>
          <T size={24} muted>
            ›
          </T>
        </Pressable>
      </View>
      <View style={{ flexDirection: "row" }}>
        {cal.weekdayShort.map((w, i) => (
          <T key={w} size={12} muted color={i === 6 ? t.son : undefined} style={{ flex: 1, textAlign: "center" }}>
            {w}
          </T>
        ))}
      </View>
      {weeks.map((w) => (
        <View key={w[0].iso} style={{ flexDirection: "row", gap: 3 }}>
          {w.map((c) => {
            const items = byIso.get(c.iso) ?? [];
            const red = c.weekday === 0 || items.some((i) => i.category === "public");
            const special = c.lunar.day === 1 || c.lunar.day === 15;
            const on = c.iso === selected;
            return (
              <Pressable
                key={c.iso}
                onPress={() => setSelected(c.iso)}
                accessibilityLabel={m.calendar.cellLabel(cal.solar(c.solar, false), cal.lunar(c.lunar))}
                style={{
                  flex: 1,
                  height: 58,
                  borderRadius: 10,
                  padding: 4,
                  backgroundColor: on ? t.accentSoft : c.inMonth ? t.surface : "transparent",
                  opacity: c.inMonth ? 1 : 0.4,
                  borderWidth: on ? 1.5 : 1,
                  borderColor: on ? t.accent : t.hairline,
                }}
              >
                <T bold color={red ? t.son : t.ink}>
                  {c.solar.day}
                </T>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
                  {c.lunar.day === 15 ? <Moon phase={moonPhase(c.solar)} size={14} /> : null}
                  <T size={11} bold={special} color={special ? t.kim : t.muted}>
                    {lunarShort(c.lunar)}
                  </T>
                </View>
                <View style={{ flexDirection: "row", gap: 2, marginTop: "auto" }}>
                  {items.filter((i) => i.source === "event").slice(0, 3).map((i) => (
                    <View key={i.ref} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: t.son }} />
                  ))}
                  {items.some((i) => i.source === "holiday" && i.category !== "monthly") ? <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: t.kim }} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
      {cell && sel ? (
        <Card>
          <T muted>{cal.weekdays[sel.weekday]}</T>
          <T size={24} bold>
            {cal.solar(cell.solar)}
          </T>
          <T color={t.kim}>
            {m.calendar.lunarYear(cal.lunar(sel.lunar), cal.canChi(sel.yearCanChi))}
          </T>
          {(byIso.get(cell.iso) ?? []).map((i) =>
            i.source === "event" ? (
              <Link key={i.ref} href={{ pathname: "/events/[id]", params: { id: i.ref } }}>
                <T bold>{i.title}</T>
              </Link>
            ) : (
              <T key={i.ref} bold color={i.category === "public" ? t.son : undefined}>
                {holidayName(locale, i.ref, i.title)}
              </T>
            ),
          )}
        </Card>
      ) : null}
    </Screen>
  );
}
