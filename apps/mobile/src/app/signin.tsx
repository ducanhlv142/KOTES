import { useState } from "react";
import { Image, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { DEFAULT_SERVER, getServer, saveServer } from "@/lib/api";
import { Button, Field, Screen, T } from "@/ui/kit";
import { useTheme } from "@/ui/theme";

export default function SignIn() {
  const { signIn, error } = useAuth();
  const t = useTheme();
  const [server, setServer] = useState(getServer());
  const [busy, setBusy] = useState(false);
  return (
    <Screen>
      <View style={{ marginTop: 80, gap: 8 }}>
        <Image
          source={require("../../assets/images/icon.png")}
          accessibilityLabel="KOTES"
          style={{ width: 64, height: 64, borderRadius: 16 }}
        />
        <T muted>Nhắc giỗ, sinh nhật, lễ Tết theo Âm lịch Việt Nam và Dương lịch.</T>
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
