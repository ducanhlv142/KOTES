import { router } from "expo-router";
import { useState } from "react";
import { Image, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { LanguagePicker } from "@/ui/language-picker";
import { useI18n } from "@/lib/i18n";
import { getServer, normalizeServer, saveServer, serverAlive } from "@/lib/api";
import { Button, Field, Screen, T } from "@/ui/kit";
import { useTheme } from "@/ui/theme";
import { Moon } from "@/ui/moon";
import { moonPhase } from "@kotes/core/moon";

/** Ngày hôm nay theo đồng hồ máy (chỉ để vẽ trăng trước khi đăng nhập). */
function todayLocal() {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
}

export default function SignIn() {
  const { me, signIn, startLocal, error } = useAuth();
  const t = useTheme();
  const { t: m } = useI18n();
  const [server, setServer] = useState(getServer());
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  return (
    <Screen>
      <View style={{ marginTop: 48, gap: 14 }}>
        <View style={{ position: "absolute", top: -30, right: -20 }} pointerEvents="none">
          <Moon phase={moonPhase(todayLocal())} size={170} />
        </View>
        {/* Logo KUVKO chính thức (kuvko-brand v1.0.0), giữ tỉ lệ 1200×351. */}
        <Image
          source={require("../../assets/brand/kuvko-logo-horizontal-on-dark-1200w.png")}
          accessibilityLabel="KUVKO"
          resizeMode="contain"
          style={{ width: 164, height: 48 }}
        />
        <T size={30} bold style={{ lineHeight: 36, marginTop: 24 }}>
          {m.signin.headline}
          <T size={30} bold color={t.kim}>
            {m.signin.headlineAccent}
          </T>
        </T>
        <T muted>{m.signin.tagline}</T>
      </View>
      <Button
        title={me ? m.signin.resume : m.signin.start}
        loading={starting}
        onPress={async () => {
          setStarting(true);
          try {
            if (!me) await startLocal();
            router.replace("/");
          } catch (e) {
            setServerError((e as Error).message);
          } finally {
            setStarting(false);
          }
        }}
      />
      <T muted size={13}>
        {me ? m.signin.keepHint : m.signin.startHint}
      </T>
      <T bold style={{ marginTop: 12 }}>
        {m.signin.haveServer}
      </T>
      <Field label={m.signin.server} value={server} onChangeText={setServer} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://ten-may.xxx.ts.net" />
      <T muted size={13}>
        {m.signin.serverHint}
      </T>
      <Button
        title={m.signin.signIn}
        variant="ghost"
        loading={busy}
        onPress={async () => {
          const url = normalizeServer(server);
          if (!url) return setServerError(m.signin.serverInvalid);
          setServerError(null);
          setBusy(true);
          try {
            if (!(await serverAlive(url))) return setServerError(m.signin.serverDown);
            setServer(url);
            await saveServer(url);
            if (await signIn()) router.replace("/");
          } finally {
            setBusy(false);
          }
        }}
      />
      <T muted size={13}>
        {m.signin.hint}
      </T>
      {(serverError ?? error) ? <T color={t.son}>{serverError ?? error}</T> : null}
      <LanguagePicker />
    </Screen>
  );
}
