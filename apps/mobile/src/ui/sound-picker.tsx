// Chọn âm thanh thông báo: danh sách có dấu chọn và nút nghe thử (phát bằng thông báo thật trên máy).

import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, View } from "react-native";
import { SOUND_IDS, type SoundId } from "@kotes/core/sounds";
import { useI18n } from "@/lib/i18n";
import { previewSound } from "@/lib/notifications";
import { T } from "./kit";
import { useTheme } from "./theme";

export function SoundPicker({
  value,
  onChange,
  inherit,
  onError,
}: {
  value: SoundId | null;
  onChange: (v: SoundId | null) => void;
  /** Có dòng "Theo cài đặt chung" (null). */
  inherit?: boolean;
  onError?: (msg: string) => void;
}) {
  const t = useTheme();
  const { t: m } = useI18n();
  const rows: (SoundId | null)[] = inherit ? [null, ...SOUND_IDS] : [...SOUND_IDS];
  return (
    <View style={{ borderRadius: 12, borderWidth: 1, borderColor: t.hairline, overflow: "hidden" }}>
      {rows.map((id, i) => {
        const on = id === value;
        return (
          <View
            key={id ?? "inherit"}
            style={{
              flexDirection: "row",
              alignItems: "center",
              borderTopWidth: i ? 1 : 0,
              borderColor: t.hairline,
              backgroundColor: on ? t.accentSoft : "transparent",
            }}
          >
            <Pressable
              onPress={() => onChange(id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11, paddingHorizontal: 12 }}
            >
              <Ionicons name={on ? "radio-button-on" : "radio-button-off"} size={18} color={on ? t.accentInk : t.muted} />
              <T bold={on} color={on ? t.accentInk : t.ink}>
                {id ? m.sounds.names[id] : m.sounds.inherit}
              </T>
            </Pressable>
            {id && id !== "default" ? (
              <Pressable
                onPress={() => previewSound(id).catch((e: Error) => onError?.(e.message))}
                accessibilityLabel={m.sounds.play(m.sounds.names[id])}
                hitSlop={8}
                style={{ paddingHorizontal: 14, paddingVertical: 11 }}
              >
                <Ionicons name="play-circle-outline" size={22} color={t.accentInk} />
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
