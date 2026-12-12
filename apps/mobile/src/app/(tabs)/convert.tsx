import { useState } from "react";
import { View } from "react-native";
import { getDayInfo, isValidSolarDate, lunarToSolar, solarToJd } from "@kotes/core/lunar";
import { formatLunar, formatSolar, lunarMonthName, WEEKDAYS } from "@kotes/core/vi";
import { Card, Chips, Field, Screen, T } from "@/ui/kit";
import { useTheme } from "@/ui/theme";

/** Tính hoàn toàn trên máy, không cần mạng hay đăng nhập. */
export default function Convert() {
  const t = useTheme();
  const now = new Date();
  const [mode, setMode] = useState<"toLunar" | "toSolar">("toLunar");
  const [d, setD] = useState(String(now.getDate()));
  const [m, setM] = useState(String(now.getMonth() + 1));
  const [y, setY] = useState(String(now.getFullYear()));
  const [leap, setLeap] = useState(false);
  const date = { year: Number(y), month: Number(m), day: Number(d) };
  const inRange = date.year >= 1900 && date.year <= 2100;
  let result: string[] | null = null;
  if (inRange && mode === "toLunar" && isValidSolarDate(date)) {
    const info = getDayInfo(date);
    result = [`${formatLunar(info.lunar)} âm lịch`, `Năm ${info.yearCanChi.name} (${info.zodiac}), ngày ${info.dayCanChi.name}`, `${WEEKDAYS[info.weekday]}, tiết ${info.solarTerm}`];
  } else if (inRange && mode === "toSolar") {
    const s = lunarToSolar({ ...date, isLeap: leap });
    result = s ? [`${WEEKDAYS[(solarToJd(s) + 1) % 7]}, ${formatSolar(s)}`] : [`${lunarMonthName(date.month, leap)} năm ${date.year} không có ngày ${date.day}`];
  }
  return (
    <Screen>
      <T size={24} bold>
        Đổi ngày âm dương
      </T>
      <Chips
        value={mode}
        options={[
          { value: "toLunar", label: "Dương sang âm" },
          { value: "toSolar", label: "Âm sang dương" },
        ]}
        onChange={setMode}
      />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Field label="Ngày" value={d} onChangeText={setD} keyboardType="number-pad" maxLength={2} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Tháng" value={m} onChangeText={setM} keyboardType="number-pad" maxLength={2} />
        </View>
        <View style={{ flex: 1.3 }}>
          <Field label="Năm" value={y} onChangeText={setY} keyboardType="number-pad" maxLength={4} />
        </View>
      </View>
      {mode === "toSolar" ? (
        <Chips
          value={leap ? "1" : "0"}
          options={[
            { value: "0", label: "Tháng thường" },
            { value: "1", label: "Tháng nhuận" },
          ]}
          onChange={(v) => setLeap(v === "1")}
        />
      ) : null}
      {!inRange ? <T color={t.son}>Hỗ trợ năm 1900–2100.</T> : null}
      {result ? (
        <Card>
          <T size={22} bold>
            {result[0]}
          </T>
          {result.slice(1).map((l) => (
            <T key={l} muted>
              {l}
            </T>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
