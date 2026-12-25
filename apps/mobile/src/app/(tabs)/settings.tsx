import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, Switch, TextInput, View } from "react-native";
import type { SoundId } from "@kotes/core/sounds";
import { api, getServer } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { schedulesHere, syncLocalReminders } from "@/lib/local-reminders";
import { previewSound, registerForPush } from "@/lib/notifications";
import { useApi } from "@/lib/use-api";
import { useI18n } from "@/lib/i18n";
import { LanguagePicker } from "@/ui/language-picker";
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
  const { t: m } = useI18n();
  const s = m.settings;
  const local = me?.user.local === true;
  const here = schedulesHere();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { data } = useApi<NotifyPrefs>("/api/me/notify");
  const [prefs, setPrefs] = useState<NotifyPrefs | null>(null);
  const [custom, setCustom] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (data) setPrefs(data);
  }, [data]);

  const save = async (patch: Partial<NotifyPrefs>, ok = m.common.saved) => {
    setSaving(true);
    try {
      setPrefs(await api<NotifyPrefs>("/api/me/notify", { method: "PUT", json: patch }));
      void syncLocalReminders();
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
        {s.title}
      </T>
      <Card>
        <T bold>{s.language}</T>
        <LanguagePicker />
        <T muted size={13}>
          {s.languageHint}
        </T>
      </Card>
      <Card>
        <T bold>{s.account}</T>
        <T>{local ? s.localAccount : (me?.user.email ?? me?.user.name ?? s.guest)}</T>
        <T muted size={13}>
          {local ? s.localAccountHint : s.server(getServer())}
        </T>
        {local ? <Button title={s.signInKeep} variant="ghost" onPress={() => router.push("/signin")} /> : null}
      </Card>
      <Card>
        <T bold>{s.notifications}</T>
        <T muted size={13}>
          {local ? s.deviceHint : here ? s.localHint : s.notifyHint}
        </T>
        <Button
          title={s.enable}
          loading={busy}
          onPress={async () => {
            setBusy(true);
            const r = await registerForPush().catch((e: Error) => ({ ok: false as const, reason: e.message }));
            setMsg(!r.ok ? r.reason : r.local === undefined ? s.enabled : s.localEnabled(r.local));
            setBusy(false);
          }}
        />
        <Button
          title={here ? s.localTest : s.sendTest}
          variant="ghost"
          onPress={async () => {
            try {
              if (here) return await previewSound(prefs?.sound ?? "default");
              await api("/api/push/test", { method: "POST", json: { sound: prefs?.sound } });
              setMsg(s.sent);
            } catch (e) {
              setMsg((e as Error).message);
            }
          }}
        />
      </Card>

      {prefs && lunar ? (
        <>
          <Card>
            <T bold>{s.soundTitle}</T>
            <T muted size={13}>
              {s.soundHint}
            </T>
            <SoundPicker
              value={prefs.sound}
              onChange={(snd) => snd && save({ sound: snd }, s.soundChanged)}
              onError={setMsg}
            />
          </Card>

          <Card>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <T bold>{s.lunarTitle}</T>
              <Switch
                value={lunar.enabled}
                onValueChange={(v) => setLunar({ enabled: v })}
                trackColor={{ true: t.accent, false: t.line }}
              />
            </View>
            <T muted size={13}>
              {s.lunarHint}
            </T>
            {lunar.enabled ? (
              <View style={{ gap: 12, marginTop: 4 }}>
                <Toggles
                  value={lunar.days}
                  options={[
                    { value: 1 as const, label: s.mung1 },
                    { value: 15 as const, label: s.ram },
                  ]}
                  onChange={(days) => setLunar({ days })}
                />
                <T size={13} bold muted>
                  {s.remindOn}
                </T>
                <Toggles
                  value={lunar.daysBefore}
                  options={offsets.map((d) => ({ value: d, label: d === 0 ? m.reminders.onDay : s.before(d) }))}
                  onChange={(daysBefore) => setLunar({ daysBefore })}
                />
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <TextInput
                    value={custom}
                    onChangeText={setCustom}
                    keyboardType="number-pad"
                    placeholder={s.customPlaceholder}
                    placeholderTextColor={t.muted}
                    keyboardAppearance="dark"
                    style={{ flex: 1, borderWidth: 1, borderColor: t.line, borderRadius: 10, padding: 10, color: t.ink }}
                  />
                  <Button
                    title={m.common.add}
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
                  <T muted>{s.at}</T>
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
                {local ? null : (
                  <Toggles
                    value={lunar.channels}
                    options={[
                      { value: "push" as Channel, label: s.push },
                      { value: "email" as Channel, label: s.email },
                    ]}
                    onChange={(channels) => setLunar({ channels })}
                  />
                )}
                <T size={13} bold muted>
                  {m.common.sound}
                </T>
                <SoundPicker value={lunar.sound} onChange={(s) => setLunar({ sound: s })} inherit onError={setMsg} />
              </View>
            ) : null}
            <Button title={s.saveLunar} loading={saving} onPress={() => save({ lunar })} />
          </Card>
        </>
      ) : null}
      {msg ? <T color={t.muted}>{msg}</T> : null}
      <Button
        title={local ? s.exitLocal : s.signOut}
        variant="ghost"
        onPress={() =>
          local
            ? Alert.alert(s.exitLocal, s.exitBody, [
                { text: m.common.cancel, style: "cancel" },
                { text: m.common.delete, style: "destructive", onPress: () => void signOut() },
              ])
            : void signOut()
        }
      />
    </Screen>
  );
}
