import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "./theme";

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const style: ViewStyle = { flex: 1, backgroundColor: t.paper };
  const inner: ViewStyle = { padding: 16, paddingTop: insets.top + 12, paddingBottom: 32, gap: 16 };
  return scroll ? (
    <ScrollView style={style} contentContainerStyle={inner} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={[style, inner]}>{children}</View>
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

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  return <View style={[{ backgroundColor: t.surface, borderRadius: 14, padding: 16, gap: 8 }, style]}>{children}</View>;
}

export function Button({ title, onPress, disabled, variant = "primary", loading }: { title: string; onPress: () => void; disabled?: boolean; variant?: "primary" | "ghost"; loading?: boolean }) {
  const t = useTheme();
  const primary = variant === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: primary ? t.son : "transparent", borderColor: primary ? t.son : t.line, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
      ]}
    >
      {loading ? <ActivityIndicator color={primary ? "#fff" : t.ink} /> : <Text style={{ color: primary ? "#fff" : t.ink, fontWeight: "700", fontSize: 15 }}>{title}</Text>}
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: 4 }}>
      <T size={13} bold>
        {label}
      </T>
      <TextInput placeholderTextColor={t.muted} {...props} style={[styles.input, { borderColor: t.line, color: t.ink, backgroundColor: t.surface }, props.style]} />
    </View>
  );
}

export function Chips<V extends string | number>({ value, options, onChange }: { value: V; options: { value: V; label: string }[]; onChange: (v: V) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={String(o.value)} onPress={() => onChange(o.value)} accessibilityState={{ selected: on }} style={[styles.chip, { borderColor: on ? t.son : t.line, backgroundColor: on ? t.sonSoft : "transparent" }]}>
            <Text style={{ color: on ? t.son : t.muted, fontWeight: on ? "700" : "400" }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  btn: { borderRadius: 10, borderWidth: 1, paddingVertical: 12, paddingHorizontal: 16, alignItems: "center" },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
});
