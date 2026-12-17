import { Link } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { monthGrid, shiftMonth } from "@kotes/core/calendar";
import { formatLunar, lunarShort, WEEKDAY_SHORT, WEEKDAYS } from "@kotes/core/vi";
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
        <Pressable onPress={() => setYm(shiftMonth(ym.year, ym.month, -1))} hitSlop={12} accessibilityLabel="Tháng trước">
          <T size={24} muted>
            ‹
          </T>
        </Pressable>
        <T size={20} bold>
          Tháng {ym.month}, {ym.year}
        </T>
        <Pressable onPress={() => setYm(shiftMonth(ym.year, ym.month, 1))} hitSlop={12} accessibilityLabel="Tháng sau">
          <T size={24} muted>
            ›
          </T>
        </Pressable>
      </View>
      <View style={{ flexDirection: "row" }}>
        {WEEKDAY_SHORT.map((w, i) => (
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
                accessibilityLabel={`${c.solar.day}/${c.solar.month}, âm ${c.lunar.day}/${c.lunar.month}`}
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
          <T muted>{WEEKDAYS[sel.weekday]}</T>
          <T size={24} bold>
            {cell.solar.day}/{cell.solar.month}/{cell.solar.year}
          </T>
          <T color={t.kim}>
            {formatLunar(sel.lunar)}, năm {sel.yearCanChi.name}
          </T>
          {(byIso.get(cell.iso) ?? []).map((i) =>
            i.source === "event" ? (
              <Link key={i.ref} href={{ pathname: "/events/[id]", params: { id: i.ref } }}>
                <T bold>{i.title}</T>
              </Link>
            ) : (
              <T key={i.ref} bold color={i.category === "public" ? t.son : undefined}>
                {i.title}
              </T>
            ),
          )}
        </Card>
      ) : null}
    </Screen>
  );
}
