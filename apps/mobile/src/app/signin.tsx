import { useState } from "react";
import { Image, View } from "react-native";
import { useAuth } from "@/lib/auth";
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
  const [server, setServer] = useState(getServer());
  const [busy, setBusy] = useState(false);
  return (
    <Screen>
      <View style={{ marginTop: 48, gap: 14 }}>
        <View style={{ position: "absolute", top: -30, right: -20 }} pointerEvents="none">
          <Moon phase={moonPhase(todayLocal())} size={170} />
        </View>
        <Image
          source={require("../../assets/images/icon.png")}
          accessibilityLabel="KOTES"
          style={{ width: 64, height: 64, borderRadius: 16, borderWidth: 1, borderColor: t.hairline }}
        />
        <T size={30} bold style={{ lineHeight: 36, marginTop: 24 }}>
          Ngày giỗ, sinh nhật,{"\n"}lễ Tết theo{" "}
          <T size={30} bold color={t.kim}>
            âm lịch
          </T>
        </T>
        <T muted>KOTES tự tính ngày mỗi năm và nhắc cả nhà trước khi tới.</T>
      </View>
      <Field label="Địa chỉ máy chủ" value={server} onChangeText={setServer} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder={DEFAULT_SERVER} />
      <Button
        title="Đăng nhập"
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
        App mở trang đăng nhập của KOTES trong trình duyệt. Đăng nhập xong bấm &quot;Cho phép&quot; để quay lại app.
      </T>
      {error ? <T color={t.son}>{error}</T> : null}
    </Screen>
  );
}
