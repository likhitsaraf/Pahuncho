// Pahuncho design-system primitives.
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator, Modal, Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle,
} from "react-native";
import { Image } from "expo-image";
import Icon from "@react-native-vector-icons/material-design-icons";
import Animated, { FadeInDown, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { colors, radius, spacing } from "./theme";
import { BRAND, config } from "./config";
import { LANG_LABELS, Lang, useLang } from "./lang";

export const shadow = {
  shadowColor: "#4A1D96",
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.1,
  shadowRadius: 18,
  elevation: 5,
};

export type IconName = React.ComponentProps<typeof Icon>["name"];
export { Icon };

export function Logo({ size = 56 }: { size?: number }) {
  return <Image source={BRAND.logo} style={{ width: size * 1.07, height: size }} contentFit="contain" testID="pahuncho-logo" />;
}

export function Button({
  label, onPress, variant = "primary", icon, loading, disabled, testID, style, small,
}: {
  label: string; onPress?: () => void; variant?: "primary" | "orange" | "outline" | "ghost" | "danger";
  icon?: IconName; loading?: boolean; disabled?: boolean; testID?: string; style?: ViewStyle; small?: boolean;
}) {
  const v = {
    primary: { bg: colors.brandPrimary, fg: colors.onBrandPrimary, bd: colors.brandPrimary },
    orange: { bg: colors.brandSecondary, fg: colors.onBrandSecondary, bd: colors.brandSecondary },
    outline: { bg: colors.surfaceSecondary, fg: colors.brandPrimary, bd: colors.brandPrimary },
    ghost: { bg: "transparent", fg: colors.brandPrimary, bd: "transparent" },
    danger: { bg: colors.surfaceSecondary, fg: colors.error, bd: colors.error },
  }[variant];
  const off = disabled || loading;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [
        {
          minHeight: small ? 44 : 56, paddingHorizontal: spacing.lg, borderRadius: radius.pill, backgroundColor: v.bg,
          borderWidth: 1.5, borderColor: v.bd, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
          opacity: off ? 0.5 : 1, transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        variant === "primary" || variant === "orange" ? shadow : null,
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={v.fg} /> : icon ? <Icon name={icon} size={20} color={v.fg} /> : null}
      <Text style={{ color: v.fg, fontSize: small ? 15 : 16, fontWeight: "700" }}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style, testID, tone = "white" }: {
  children: React.ReactNode; style?: ViewStyle | ViewStyle[]; testID?: string; tone?: "white" | "lavender" | "orange";
}) {
  const bg = { white: colors.surfaceSecondary, lavender: colors.surfaceTertiary, orange: colors.brandTertiary }[tone];
  return <View testID={testID} style={[{ backgroundColor: bg, borderRadius: radius.md, padding: spacing.md }, tone === "white" && shadow, style as any]}>{children}</View>;
}

export function Chip({ label, active, onPress, testID, icon, disabled }: {
  label: string; active?: boolean; onPress?: () => void; testID?: string; icon?: IconName; disabled?: boolean;
}) {
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      style={{
        height: 36, paddingHorizontal: 14, borderRadius: radius.pill, flexShrink: 0, flexDirection: "row", alignItems: "center", gap: 6,
        backgroundColor: active ? colors.brandPrimary : colors.surfaceSecondary, borderWidth: 1,
        borderColor: active ? colors.brandPrimary : colors.border, opacity: disabled ? 0.5 : 1,
      }}
    >
      {icon ? <Icon name={icon} size={16} color={active ? colors.onBrandPrimary : colors.brandPrimary} /> : null}
      <Text style={{ color: active ? colors.onBrandPrimary : colors.onSurface, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, tone = "purple", testID }: { label: string; tone?: "purple" | "orange" | "green" | "grey" | "red"; testID?: string }) {
  const m = {
    purple: [colors.surfaceTertiary, colors.brandPrimary], orange: [colors.brandTertiary, colors.onBrandTertiary],
    green: ["#DDF5EA", "#137A50"], grey: [colors.disabled, colors.onDisabled], red: ["#FBE1E1", colors.error],
  }[tone];
  return (
    <View testID={testID} style={{ backgroundColor: m[0], borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, alignSelf: "flex-start" }}>
      <Text style={{ color: m[1], fontSize: 12, fontWeight: "700" }}>{label}</Text>
    </View>
  );
}

export function Field({ label, error, left, style, ...p }: TextInputProps & { label?: string; error?: string | null; left?: React.ReactNode }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={{
          flexDirection: "row", alignItems: "center", minHeight: 54, borderRadius: radius.md, paddingHorizontal: spacing.md,
          backgroundColor: colors.surfaceSecondary, borderWidth: 1.5, borderColor: error ? colors.error : focus ? colors.brandPrimary : colors.border,
        }}
      >
        {left}
        <TextInput
          placeholderTextColor={colors.muted}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={[{ flex: 1, fontSize: 16, color: colors.onSurface, paddingVertical: 12 }, style]}
          {...p}
        />
      </View>
      {error ? <Text style={{ color: colors.error, fontSize: 13 }}>{error}</Text> : null}
    </View>
  );
}

export function BackHeader({ title, right, onBack }: { title: string; right?: React.ReactNode; onBack?: () => void }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <View style={{ paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.sm, flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.surface }}>
      <Pressable testID="back-button" onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace("/")))} style={styles.iconBtn}>
        <Icon name="arrow-left" size={22} color={colors.onSurface} />
      </Pressable>
      <Text style={{ flex: 1, fontSize: 20, fontWeight: "800", color: colors.onSurface }} numberOfLines={1}>{title}</Text>
      {right}
    </View>
  );
}

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <View style={{ flexDirection: "row", backgroundColor: colors.surfaceTertiary, borderRadius: radius.pill, padding: 3 }}>
      {(Object.keys(LANG_LABELS) as Lang[]).map((l) => (
        <Pressable key={l} testID={`lang-${l}`} onPress={() => setLang(l)}
          style={{ minWidth: 38, height: 32, paddingHorizontal: 8, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", backgroundColor: lang === l ? colors.brandPrimary : "transparent" }}>
          <Text style={{ color: lang === l ? colors.onBrandPrimary : colors.brandPrimary, fontWeight: "700", fontSize: 13 }}>{LANG_LABELS[l]}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function DemoBadge() {
  const insets = useSafeAreaInsets();
  if (!config.demoMode) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: Math.max(insets.top - 16, 0), right: 8, backgroundColor: colors.warning, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 1 }} testID="demo-badge">
      <Text style={{ fontSize: 10, fontWeight: "900", color: colors.onWarning, letterSpacing: 1 }}>DEMO · SAMPLE DATA</Text>
    </View>
  );
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.sm }}>
      <Text style={{ fontSize: 18, fontWeight: "800", color: colors.onSurface }}>{title}</Text>
      {action ? <Pressable onPress={onAction} hitSlop={10}><Text style={{ color: colors.brandSecondary, fontWeight: "700" }}>{action}</Text></Pressable> : null}
    </View>
  );
}

export function EmptyState({ icon = "map-search-outline", title, body, action, onAction, testID }: {
  icon?: IconName; title: string; body?: string; action?: string; onAction?: () => void; testID?: string;
}) {
  return (
    <View testID={testID} style={{ alignItems: "center", padding: spacing.xl, gap: spacing.sm }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.surfaceTertiary, alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={34} color={colors.brandPrimary} />
      </View>
      <Text style={{ fontSize: 17, fontWeight: "800", color: colors.onSurface, textAlign: "center" }}>{title}</Text>
      {body ? <Text style={{ color: colors.muted, textAlign: "center" }}>{body}</Text> : null}
      {action ? <Button small label={action} onPress={onAction} variant="outline" style={{ marginTop: spacing.sm }} /> : null}
    </View>
  );
}

export function ListItem({ icon, label, sub, onPress, testID, danger, right }: {
  icon: IconName; label: string; sub?: string; onPress?: () => void; testID?: string; danger?: boolean; right?: React.ReactNode;
}) {
  return (
    <Pressable testID={testID} onPress={onPress} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 56, paddingVertical: 10, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: danger ? "#FBE1E1" : colors.surfaceTertiary, alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={20} color={danger ? colors.error : colors.brandPrimary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: "600", color: danger ? colors.error : colors.onSurface }}>{label}</Text>
        {sub ? <Text style={{ color: colors.muted, fontSize: 13 }} numberOfLines={1}>{sub}</Text> : null}
      </View>
      {right ?? <Icon name="chevron-right" size={22} color={colors.muted} />}
    </Pressable>
  );
}

export function Sheet({ visible, onClose, children, title, testID }: {
  visible: boolean; onClose: () => void; children: React.ReactNode; title?: string; testID?: string;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: "rgba(31,22,48,0.45)" }} onPress={onClose} testID={`${testID}-backdrop`} />
      <View testID={testID} style={{ backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg, paddingBottom: insets.bottom + spacing.md, gap: spacing.md, maxHeight: "85%" }}>
        <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong, alignSelf: "center" }} />
        {title ? <Text style={{ fontSize: 20, fontWeight: "800", color: colors.onSurface }}>{title}</Text> : null}
        {children}
      </View>
    </Modal>
  );
}

// Lightweight toast (no Alert dialogs).
type ToastMsg = { id: number; text: string; tone: "info" | "error" | "success" };
let pushToast: (m: ToastMsg) => void = () => {};
export const toast = (text: string, tone: ToastMsg["tone"] = "info") => pushToast({ id: Date.now(), text, tone });

export function ToastHost() {
  const [msg, setMsg] = useState<ToastMsg | null>(null);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    pushToast = setMsg;
  }, []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3200);
    return () => clearTimeout(t);
  }, [msg]);
  if (!msg) return null;
  const bg = msg.tone === "error" ? colors.error : msg.tone === "success" ? colors.success : colors.surfaceInverse;
  return (
    <Animated.View entering={FadeInDown} exiting={FadeOutUp} pointerEvents="none" testID="toast"
      style={{ position: "absolute", top: insets.top + 24, left: spacing.md, right: spacing.md, backgroundColor: bg, borderRadius: radius.md, padding: spacing.md, ...shadow }}>
      <Text style={{ color: "#FFFFFF", fontWeight: "600" }}>{msg.text}</Text>
    </Animated.View>
  );
}

export const money = (n?: number | null) => (n === undefined || n === null ? "—" : `₹${Math.round(n)}`);
export const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—";

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  label: { fontSize: 13, fontWeight: "700", color: colors.muted },
  h1: { fontSize: 28, fontWeight: "900", color: colors.onSurface },
  h2: { fontSize: 20, fontWeight: "800", color: colors.onSurface },
  body: { fontSize: 15, color: colors.onSurface },
  muted: { fontSize: 13, color: colors.muted },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center", ...shadow },
});
