import { useState } from "react";
import { View } from "react-native";
import { getDayInfo, isValidSolarDate, lunarToSolar, solarToJd } from "@kotes/core/lunar";
import { useI18n } from "@/lib/i18n";
import { Card, Chips, Field, Screen, T } from "@/ui/kit";
import { useTheme } from "@/ui/theme";

/** Tính hoàn toàn trên máy, không cần mạng hay đăng nhập. */
export default function Convert() {
  const t = useTheme();
  const { t: tx, cal } = useI18n();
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
    result = [
      cal.lunarLabeled(info.lunar),
      tx.convert.yearDay(cal.canChi(info.yearCanChi), cal.zodiac(info.yearCanChi.chi), cal.canChi(info.dayCanChi)),
      tx.convert.weekdayTerm(cal.weekdays[info.weekday], cal.solarTerm(info.solarTerm)),
    ];
  } else if (inRange && mode === "toSolar") {
    const s = lunarToSolar({ ...date, isLeap: leap });
    result = s ? [`${cal.weekdays[(solarToJd(s) + 1) % 7]}, ${cal.solar(s)}`] : [tx.convert.noDay(cal.lunarMonth(date.month, leap), date.year, date.day)];
  }
  return (
    <Screen>
      <T size={24} bold>
        {tx.convert.title}
      </T>
      <Chips
        value={mode}
        options={[
          { value: "toLunar", label: tx.convert.toLunar },
          { value: "toSolar", label: tx.convert.toSolar },
        ]}
        onChange={setMode}
      />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Field label={tx.common.day} value={d} onChangeText={setD} keyboardType="number-pad" maxLength={2} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label={tx.common.month} value={m} onChangeText={setM} keyboardType="number-pad" maxLength={2} />
        </View>
        <View style={{ flex: 1.3 }}>
          <Field label={tx.common.year} value={y} onChangeText={setY} keyboardType="number-pad" maxLength={4} />
        </View>
      </View>
      {mode === "toSolar" ? (
        <Chips
          value={leap ? "1" : "0"}
          options={[
            { value: "0", label: tx.convert.regular },
            { value: "1", label: tx.convert.leap },
          ]}
          onChange={(v) => setLeap(v === "1")}
        />
      ) : null}
      {!inRange ? <T color={t.son}>{tx.convert.range}</T> : null}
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
