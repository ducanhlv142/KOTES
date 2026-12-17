import { useEffect, useState } from "react";
import { Pressable, Switch, TextInput, View } from "react-native";
import type { SoundId } from "@kotes/core/sounds";
import { api, getServer } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { registerForPush } from "@/lib/notifications";
import { useApi } from "@/lib/use-api";
import { Button, Card, Screen, T } from "@/ui/kit";
import { SoundPicker } from "@/ui/sound-picker";
import { useTheme } from "@/ui/theme";

type Channel = "push" | "email" | "telegram";
interface NotifyPrefs {
  sound: SoundId;
  lunar: {
    enabled: boolean;
    days: (1 | 15)[];
    daysBefore: number[];
    timeOfDay: string;
    channels: Channel[];
    sound: SoundId | null;
  };
}

const toggle = <V,>(arr: V[], v: V) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

/** Nút bật/tắt dạng viên thuốc, chọn được nhiều cái. */
function Toggles<V extends string | number>({
  value,
  options,
  onChange,
}: {
  value: V[];
  options: { value: V; label: string }[];
  onChange: (v: V[]) => void;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(toggle(value, o.value))}
            accessibilityState={{ selected: on }}
            style={({ pressed }) => ({
              borderWidth: 1,
              borderRadius: 999,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderColor: on ? "rgba(115,87,255,0.6)" : t.line,
              backgroundColor: on ? t.accentSoft : "transparent",
              transform: [{ scale: pressed ? 0.96 : 1 }],
            })}
          >
            <T bold={on} color={on ? t.accentInk : t.muted}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Settings() {
  const t = useTheme();
  const { me, signOut } = useAuth();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { data } = useApi<NotifyPrefs>("/api/me/notify");
  const [prefs, setPrefs] = useState<NotifyPrefs | null>(null);
  const [custom, setCustom] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (data) setPrefs(data);
  }, [data]);

  const save = async (patch: Partial<NotifyPrefs>, ok = "Đã lưu.") => {
    setSaving(true);
    try {
      setPrefs(await api<NotifyPrefs>("/api/me/notify", { method: "PUT", json: patch }));
      setMsg(ok);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const lunar = prefs?.lunar;
  const setLunar = (l: Partial<NotifyPrefs["lunar"]>) => {
    if (prefs) setPrefs({ ...prefs, lunar: { ...prefs.lunar, ...l } });
  };
  const offsets = lunar ? [...new Set([0, 1, 2, 3, 7, ...lunar.daysBefore])].sort((a, b) => a - b) : [];

  return (
    <Screen>
      <T size={24} bold>
        Cài đặt
      </T>
      <Card>
        <T bold>Tài khoản</T>
        <T>{me?.user.email}</T>
        <T muted size={13}>
          Máy chủ: {getServer()}
        </T>
      </Card>
      <Card>
        <T bold>Thông báo</T>
        <T muted size={13}>
          Nhận lời nhắc giỗ, sinh nhật ngay trên điện thoại, có nút &quot;Nhắc lại sau 1 giờ&quot; và &quot;Đã chuẩn bị xong&quot;.
        </T>
        <Button
          title="Bật thông báo"
          loading={busy}
          onPress={async () => {
            setBusy(true);
            const r = await registerForPush().catch((e: Error) => ({ ok: false as const, reason: e.message }));
            setMsg(r.ok ? "Đã bật thông báo cho máy này." : r.reason);
            setBusy(false);
          }}
        />
        <Button
          title="Gửi thông báo thử từ máy chủ"
          variant="ghost"
          onPress={async () => {
            try {
              await api("/api/push/test", { method: "POST", json: { sound: prefs?.sound } });
              setMsg("Đã gửi, chờ vài giây.");
            } catch (e) {
              setMsg((e as Error).message);
            }
          }}
        />
      </Card>

      {prefs && lunar ? (
        <>
          <Card>
            <T bold>Âm thanh mặc định</T>
            <T muted size={13}>
              Dùng cho mọi lời nhắc, trừ sự kiện đã chọn âm thanh riêng. Bấm ▷ để nghe thử.
            </T>
            <SoundPicker
              value={prefs.sound}
              onChange={(s) => s && save({ sound: s }, "Đã đổi âm thanh.")}
              onError={setMsg}
            />
          </Card>

          <Card>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <T bold>Nhắc mùng 1 và Rằm</T>
              <Switch
                value={lunar.enabled}
                onValueChange={(v) => setLunar({ enabled: v })}
                trackColor={{ true: t.accent, false: t.line }}
              />
            </View>
            <T muted size={13}>
              Không cần tạo sự kiện. Hợp với ai thắp hương, ăn chay hay đi chùa vào mùng 1, ngày Rằm.
            </T>
            {lunar.enabled ? (
              <View style={{ gap: 12, marginTop: 4 }}>
                <Toggles
                  value={lunar.days}
                  options={[
                    { value: 1 as const, label: "Mùng 1" },
                    { value: 15 as const, label: "Rằm (ngày 15)" },
                  ]}
                  onChange={(days) => setLunar({ days })}
                />
                <T size={13} bold muted>
                  Nhắc vào
                </T>
                <Toggles
                  value={lunar.daysBefore}
                  options={offsets.map((d) => ({ value: d, label: d === 0 ? "Đúng ngày" : `Trước ${d} ngày` }))}
                  onChange={(daysBefore) => setLunar({ daysBefore })}
                />
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <TextInput
                    value={custom}
                    onChangeText={setCustom}
                    keyboardType="number-pad"
                    placeholder="Số ngày khác (0–30)"
                    placeholderTextColor={t.muted}
                    keyboardAppearance="dark"
                    style={{ flex: 1, borderWidth: 1, borderColor: t.line, borderRadius: 10, padding: 10, color: t.ink }}
                  />
                  <Button
                    title="Thêm"
                    variant="ghost"
                    onPress={() => {
                      const v = Math.trunc(Number(custom));
                      if (custom !== "" && v >= 0 && v <= 30 && !lunar.daysBefore.includes(v)) {
                        setLunar({ daysBefore: [...lunar.daysBefore, v] });
                        setCustom("");
                      }
                    }}
                  />
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <T muted>Lúc</T>
                  <TextInput
                    value={lunar.timeOfDay}
                    onChangeText={(v) => setLunar({ timeOfDay: v })}
                    placeholder="06:00"
                    placeholderTextColor={t.muted}
                    keyboardType="numbers-and-punctuation"
                    keyboardAppearance="dark"
                    maxLength={5}
                    style={{ width: 90, borderWidth: 1, borderColor: t.line, borderRadius: 10, padding: 10, color: t.ink }}
                  />
                </View>
                <Toggles
                  value={lunar.channels}
                  options={[
                    { value: "push" as Channel, label: "Thông báo" },
                    { value: "email" as Channel, label: "Email" },
                  ]}
                  onChange={(channels) => setLunar({ channels })}
                />
                <T size={13} bold muted>
                  Âm thanh
                </T>
                <SoundPicker value={lunar.sound} onChange={(s) => setLunar({ sound: s })} inherit onError={setMsg} />
              </View>
            ) : null}
            <Button title="Lưu nhắc mùng 1, Rằm" loading={saving} onPress={() => save({ lunar })} />
          </Card>
        </>
      ) : null}
      {msg ? <T color={t.muted}>{msg}</T> : null}
      <Button title="Đăng xuất" variant="ghost" onPress={signOut} />
    </Screen>
  );
}
