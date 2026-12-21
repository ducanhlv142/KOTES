import { useState } from "react";
import { Image, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { LanguagePicker } from "@/ui/language-picker";
import { useI18n } from "@/lib/i18n";
import { DEFAULT_SERVER, getServer, saveServer } from "@/lib/api";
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
  const { signIn, error } = useAuth();
  const t = useTheme();
  const { t: m } = useI18n();
  const [server, setServer] = useState(getServer());
  const [busy, setBusy] = useState(false);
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
      <Field label={m.signin.server} value={server} onChangeText={setServer} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder={DEFAULT_SERVER} />
      <Button
        title={m.signin.signIn}
        loading={busy}
        onPress={async () => {
          setBusy(true);
          try {
            await saveServer(server.trim() || DEFAULT_SERVER);
            await signIn();
          } finally {
            setBusy(false);
          }
        }}
      />
      <T muted size={13}>
        {m.signin.hint}
      </T>
      {error ? <T color={t.son}>{error}</T> : null}
      <LanguagePicker />
    </Screen>
  );
}
