import { useState } from "react";
import { api, getServer } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { registerForPush } from "@/lib/notifications";
import { Button, Card, Screen, T } from "@/ui/kit";
import { useTheme } from "@/ui/theme";

export default function Settings() {
  const t = useTheme();
  const { me, signOut } = useAuth();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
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
          title="Gửi thông báo thử"
          variant="ghost"
          onPress={async () => {
            try {
              await api("/api/push/test", { method: "POST" });
              setMsg("Đã gửi, chờ vài giây.");
            } catch (e) {
              setMsg((e as Error).message);
            }
          }}
        />
        {msg ? <T color={t.muted}>{msg}</T> : null}
      </Card>
      <Button title="Đăng xuất" variant="ghost" onPress={signOut} />
    </Screen>
  );
}
