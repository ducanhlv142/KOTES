import { Link } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, PanResponder, Pressable, View } from "react-native";
import { moonIllumination, moonName, moonPhase } from "@kotes/core/moon";
import { getDayInfo, solarToJd } from "@kotes/core/lunar";
import { proverbOf } from "@kotes/core/proverbs";
import { addDays, toIso } from "@kotes/core/recurrence";
import { anniversaryText, holidayName } from "@kotes/core/i18n";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import type { AgendaItem } from "@/lib/types";
import { Screen, T } from "@/ui/kit";
import { Moon } from "@/ui/moon";
import { GRADIENTS, useTheme, type Theme } from "@/ui/theme";

/** Gáy lịch: dải tím sang son như logo, với hàng lỗ ghim. */
function Binding({ t }: { t: Theme }) {
  return (
    <LinearGradient
      colors={GRADIENTS.binding}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={{ height: 10, flexDirection: "row", justifyContent: "space-evenly", alignItems: "center" }}
    >
      {Array.from({ length: 14 }, (_, i) => (
        <View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.paper }} />
      ))}
    </LinearGradient>
  );
}

/**
 * Đổi ngày như lật tờ lịch: tờ mới trượt vào theo chiều vuốt và hơi nghiêng.
 * Vuốt ngang trên tờ lịch để sang ngày sau/ngày trước. Máy bật giảm chuyển động thì không trượt.
 */
function useSheetMotion(onNext: () => void, onPrev: () => void) {
  const x = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const reduce = useRef(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((v) => (reduce.current = v));
  }, []);
  const flip = (dir: 1 | -1) => {
    if (dir === 1) onNext();
    else onPrev();
    if (reduce.current) return;
    x.setValue(dir * 60);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(x, { toValue: 0, useNativeDriver: true, speed: 16, bounciness: 6 }),
      Animated.timing(opacity, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4,
        onPanResponderMove: (_, g) => x.setValue(g.dx * 0.35),
        onPanResponderRelease: (_, g) => {
          if (g.dx < -64) flip(1);
          else if (g.dx > 64) flip(-1);
          else Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
        },
        onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: true }).start(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const rotate = x.interpolate({ inputRange: [-200, 0, 200], outputRange: ["-3deg", "0deg", "3deg"] });
  return { pan, flip, style: { opacity, transform: [{ translateX: x }, { rotate }] } };
}

function kindColor(i: AgendaItem, t: Theme) {
  if (i.source === "holiday") return t.kim;
  if (i.kind === "memorial") return t.moon;
  if (["birthday", "wedding", "anniversary"].includes(i.kind)) return t.son;
  return t.muted;
}

export default function Today() {
  const t = useTheme();
  const { me } = useAuth();
  const { locale, t: m, cal } = useI18n();
  // Tên ngày lễ và nhãn "giỗ lần thứ N" theo ngôn ngữ đang chọn (máy chủ trả tiếng Việt).
  const titleOf = (i: AgendaItem) => (i.source === "holiday" ? holidayName(locale, i.ref, i.title) : i.title);
  const labelOf = (i: AgendaItem) => (locale === "vi" ? i.label : anniversaryText(locale, i.kind, i.anniversary));
  const today = me?.today ?? { year: 2026, month: 1, day: 1 };
  const [offset, setOffset] = useState(0);
  const offsetRef = useRef(0);
  offsetRef.current = offset;
  const motion = useSheetMotion(
    () => setOffset(offsetRef.current + 1),
    () => setOffset(offsetRef.current - 1),
  );
  const day = addDays(today, offset);
  const info = getDayInfo(day);
  const { data, error, stale } = useApi<{ items: AgendaItem[] }>(`/api/agenda?days=60&from=${toIso(today)}`);
  const items = data?.items ?? [];
  const dayItems = items.filter((i) => i.iso === toIso(day));
  const red = info.weekday === 0 || dayItems.some((i) => i.category === "public");
  const highlight = info.lunar.day === 1 || info.lunar.day === 15;
  const phase = moonPhase(day);
  const soon = items.filter((i) => i.category !== "monthly").slice(0, 12);

  const groups: { key: string; title: string; items: AgendaItem[] }[] = [];
  for (const i of soon) {
    const key = `${i.date.year}-${i.date.month}`;
    const last = groups.at(-1);
    if (last?.key === key) last.items.push(i);
    else groups.push({ key, title: cal.monthTitle(i.date.year, i.date.month), items: [i] });
  }

  return (
    <Screen>
      {stale ? <T muted size={13}>{m.system.savedCopy}</T> : null}
      {/* Tờ lịch bloc */}
      <Animated.View style={[{ paddingBottom: 10 }, motion.style]} {...motion.pan.panHandlers}>
        <View
          style={{
            backgroundColor: t.surface,
            borderRadius: 20,
            overflow: "hidden",
            borderWidth: 1,
            borderColor: t.hairline,
            shadowColor: "#7357ff",
            shadowOpacity: 0.35,
            shadowRadius: 30,
            shadowOffset: { width: 0, height: 16 },
            elevation: 8,
          }}
        >
          <Binding t={t} />
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 14, paddingTop: 8 }}>
            <Pressable onPress={() => motion.flip(-1)} accessibilityLabel={m.today.prevDay} hitSlop={12}>
              <T size={24} muted>
                ‹
              </T>
            </Pressable>
            <T bold size={15}>
              {m.today.monthYear(day.month, day.year)}
            </T>
            <Pressable onPress={() => motion.flip(1)} accessibilityLabel={m.today.nextDay} hitSlop={12}>
              <T size={24} muted>
                ›
              </T>
            </Pressable>
          </View>
          <View style={{ paddingHorizontal: 22, paddingBottom: 18 }}>
            {/* Trăng đúng pha, phát sáng ở góc phải. */}
            <View style={{ position: "absolute", top: -4, right: -16 }} pointerEvents="none">
              <Moon phase={phase} size={150} />
            </View>
            <T
              size={140}
              bold
              color={red ? t.son : t.ink}
              style={{
                lineHeight: 140,
                letterSpacing: -8,
                textShadowColor: red ? "rgba(255,92,112,0.45)" : "rgba(115,87,255,0.45)",
                textShadowRadius: 28,
              }}
            >
              {day.day}
            </T>
            <T size={24} bold color={red ? t.son : t.ink}>
              {cal.weekdays[info.weekday]}
            </T>
            <T size={14} muted style={{ marginTop: 4 }}>
              <T size={14} color={t.moon}>
                {m.moon[moonName(phase)]}
              </T>
              {` · ${m.today.lit(Math.round(moonIllumination(phase) * 100))}`}
            </T>
            {offset !== 0 ? (
              <Pressable
                onPress={() => setOffset(0)}
                hitSlop={8}
                style={{
                  alignSelf: "flex-start",
                  marginTop: 10,
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.1)",
                  borderRadius: 999,
                  paddingHorizontal: 12,
                  paddingVertical: 4,
                }}
              >
                <T size={13} color={t.accentInk}>
                  {m.today.backToday}
                </T>
              </Pressable>
            ) : null}
            {dayItems.map((i) => (
              <T key={`${i.source}-${i.ref}`} bold color={red ? t.son : t.ink} style={{ marginTop: 8 }}>
                {titleOf(i)}
                {labelOf(i) ? <T muted>, {labelOf(i)}</T> : null}
              </T>
            ))}
          </View>
          <View style={{ borderTopWidth: 1.5, borderStyle: "dotted", borderColor: t.line, marginHorizontal: 16 }} />
          <View style={{ flexDirection: "row", padding: 16, gap: 16, alignItems: "center" }}>
            <View
              style={{
                width: 116,
                alignItems: "center",
                borderRadius: 12,
                paddingVertical: 12,
                backgroundColor: highlight ? t.kimSoft : t.surface2,
              }}
            >
              <T size={52} bold color={t.kim} style={{ lineHeight: 56 }}>
                {info.lunar.day}
              </T>
              <T size={13} bold color={t.kim}>
                {cal.lunarMonth(info.lunar.month, info.lunar.isLeap).replace(/^t/, "T").replace(/^m/, "M").replace(/^l/, "L")}
              </T>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              {[
                [m.common.year, `${cal.canChi(info.yearCanChi)} (${cal.zodiac(info.yearCanChi.chi)})`],
                [m.common.month, cal.canChi(info.monthCanChi)],
                [m.common.day, cal.canChi(info.dayCanChi)],
                [m.today.term, cal.solarTerm(info.solarTerm)],
              ].map(([k, v]) => (
                <T key={k} size={15}>
                  <T size={15} muted>
                    {k}{"  "}
                  </T>
                  {v}
                </T>
              ))}
            </View>
          </View>
          <View style={{ borderTopWidth: 1, borderColor: t.hairline, paddingVertical: 14, paddingHorizontal: 20 }}>
            <T muted style={{ fontStyle: "italic", textAlign: "center" }}>
              {proverbOf(info.jd)}
            </T>
          </View>
        </View>
      </Animated.View>

      <Link href={{ pathname: "/events/new", params: { date: toIso(day) } }} asChild>
        <Pressable style={{ borderWidth: 1, borderStyle: "dashed", borderColor: t.line, borderRadius: 12, padding: 13, alignItems: "center" }}>
          <T muted>{m.today.addOn(day.day, day.month)}</T>
        </Pressable>
      </Link>

      <T size={24} bold style={{ marginTop: 8 }}>
        {m.today.upcoming}
      </T>
      {error ? <T color={t.son}>{error}</T> : null}
      {soon.length === 0 && !error ? <T muted>{m.today.empty}</T> : null}
      {groups.map((g) => (
        <View key={g.key} style={{ gap: 6 }}>
          <T size={13} bold muted>
            {g.title}
          </T>
          <View
            style={{ backgroundColor: t.surface, borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: t.hairline }}
          >
            {g.items.map((i, idx) => {
              const days = solarToJd(i.date) - solarToJd(today);
              const wd = (solarToJd(i.date) + 1) % 7;
              const isRed = wd === 0 || i.category === "public";
              const row = (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    borderTopWidth: idx ? 1 : 0,
                    borderColor: t.line,
                  }}
                >
                  <View
                    style={{
                      width: 46,
                      alignItems: "center",
                      borderRadius: 8,
                      paddingVertical: 5,
                      backgroundColor: days === 0 ? t.accent : t.surface2,
                    }}
                  >
                    <T size={11} color={days === 0 ? "#fff" : isRed ? t.son : t.muted}>
                      {cal.weekdayShort[(wd + 6) % 7]}
                    </T>
                    <T size={19} bold color={days === 0 ? "#fff" : isRed ? t.son : t.ink}>
                      {i.date.day}
                    </T>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: kindColor(i, t) }} />
                      <T bold numberOfLines={1} style={{ flex: 1 }}>
                        {titleOf(i)}
                      </T>
                    </View>
                    <T size={13} color={t.kim} numberOfLines={1}>
                      {cal.lunarCompact(i.lunar)}
                      {labelOf(i) ? <T size={13} muted>, {locale === "en" ? labelOf(i) : labelOf(i)!.toLowerCase()}</T> : null}
                    </T>
                  </View>
                  <T size={13} bold={days <= 2} color={days <= 2 ? t.accentInk : t.muted}>
                    {cal.countdown(days)}
                  </T>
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
          </View>
        </View>
      ))}
    </Screen>
  );
}
