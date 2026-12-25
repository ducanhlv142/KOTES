import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import { LinearGradient } from "expo-linear-gradient";
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GRADIENTS, useTheme } from "./theme";

/** Quầng tím mờ ở đầu màn hình, như ánh logo trên nền đêm. */
function Sky() {
  return (
    <LinearGradient
      colors={GRADIENTS.sky}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={{ position: "absolute", top: 0, left: 0, right: 0, height: 420 }}
      pointerEvents="none"
    />
  );
}

/**
 * Android vẽ tràn viền nên bàn phím nằm đè lên màn hình: đo phần bị che để vùng cuộn thu lại, kẻo nút cuối
 * form và ô đang gõ nằm dưới bàn phím. iOS thì ScrollView tự lo (automaticallyAdjustKeyboardInsets).
 */
function useKeyboardCover(ref: RefObject<ComponentRef<typeof View> | null>): number {
  const [covered, setCovered] = useState(0);
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const show = Keyboard.addListener("keyboardDidShow", (e) =>
      ref.current?.measureInWindow((_x, y, _w, h) => setCovered(Math.max(0, y + h - e.endCoordinates.screenY))),
    );
    const hide = Keyboard.addListener("keyboardDidHide", () => setCovered(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [ref]);
  return covered;
}

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const style: ViewStyle = { flex: 1, backgroundColor: t.paper };
  const root = useRef<ComponentRef<typeof View>>(null);
  const covered = useKeyboardCover(root);
  const inner: ViewStyle = { padding: 16, paddingTop: insets.top + 12, paddingBottom: 32, gap: 16 };
  return (
    <View ref={root} style={style}>
      <Sky />
      {scroll ? (
        <ScrollView
          style={{ marginBottom: covered }}
          contentContainerStyle={inner}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, inner]}>{children}</View>
      )}
    </View>
  );
}

export function T({
  children,
  style,
  muted,
  bold,
  size = 15,
  color,
  numberOfLines,
}: {
  children: ReactNode;
  style?: TextStyle;
  muted?: boolean;
  bold?: boolean;
  size?: number;
  color?: string;
  numberOfLines?: number;
}) {
  const t = useTheme();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ color: color ?? (muted ? t.muted : t.ink), fontSize: size, fontWeight: bold ? "700" : "400" }, style]}
    >
      {children}
    </Text>
  );
}

/** Thẻ tối có viền mảnh để nổi trên nền đêm. */
export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  return (
    <View
      style={[
        { backgroundColor: t.surface, borderRadius: 16, padding: 16, gap: 8, borderWidth: 1, borderColor: t.hairline },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Button({
  title,
  onPress,
  disabled,
  variant = "primary",
  loading,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primary" | "ghost";
  loading?: boolean;
}) {
  const t = useTheme();
  const primary = variant === "primary";
  const label = loading ? (
    <ActivityIndicator color={primary ? "#fff" : t.ink} />
  ) : (
    <Text style={{ color: primary ? "#fff" : t.ink, fontWeight: "700", fontSize: 15 }}>{title}</Text>
  );
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        { borderRadius: 12, opacity: disabled ? 0.5 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
        primary && styles.glow,
      ]}
    >
      {primary ? (
        <LinearGradient colors={GRADIENTS.primary} style={styles.btn}>
          {label}
        </LinearGradient>
      ) : (
        <View style={[styles.btn, { borderWidth: 1, borderColor: t.line, backgroundColor: t.surface }]}>{label}</View>
      )}
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <T size={13} bold muted>
        {label}
      </T>
      <TextInput
        placeholderTextColor={t.muted}
        keyboardAppearance="dark"
        selectionColor={t.accent}
        {...props}
        style={[styles.input, { borderColor: t.line, color: t.ink, backgroundColor: t.surface }, props.style]}
      />
    </View>
  );
}

export function Chips<V extends string | number>({
  value,
  options,
  onChange,
}: {
  value: V;
  options: { value: V; label: string }[];
  onChange: (v: V) => void;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityState={{ selected: on }}
            style={({ pressed }) => [
              styles.chip,
              {
                borderColor: on ? "rgba(115,87,255,0.6)" : t.line,
                backgroundColor: on ? t.accentSoft : "transparent",
                transform: [{ scale: pressed ? 0.96 : 1 }],
              },
            ]}
          >
            <Text style={{ color: on ? t.accentInk : t.muted, fontWeight: on ? "700" : "400" }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  btn: { borderRadius: 12, paddingVertical: 13, paddingHorizontal: 16, alignItems: "center" },
  glow: {
    shadowColor: "#7357ff",
    shadowOpacity: 0.55,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 16 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
});
