// Step 2 (Stitch screen 3): vehicle grid + ride mode. Disabled categories/modes can't be booked.
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { colors, radius, spacing } from "@/src/theme";
import { BackHeader, Badge, Button, Card, EmptyState, Icon, shadow, styles } from "@/src/ui";
import { FloatingArt, vehicleIcons } from "@/src/components/vehicles";
import { api } from "@/src/services";
import { useBooking } from "@/src/booking";
import { useLang } from "@/src/lang";
import type { RideMode, VehicleCategory } from "@/src/types";

export default function VehicleSelect() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { schedule } = useLocalSearchParams<{ schedule?: string }>();
  const b = useBooking();
  const [cats, setCats] = useState<VehicleCategory[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = () => {
    setErr(null);
    api.catalog.vehicleCategories().then((c) => {
      setCats(c);
      if (!b.category || !c.find((x) => x.id === b.category!.id && x.enabled)) {
        const first = c.find((x) => x.enabled);
        if (first) b.update({ category: first, mode: first.modes.find((m) => m.enabled)?.mode ?? "private" });
      }
    }).catch((e) => setErr(e.message));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, []);

  const sel = b.category;
  return (
    <View style={styles.screen} testID="vehicle-screen">
      <BackHeader title={t("pick_your_ride")} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + 110 }}>
        <Text style={styles.muted} numberOfLines={2}>{b.pickup?.name} → {b.drop?.name}</Text>
        {err ? <EmptyState icon="wifi-off" title="Couldn't load vehicles" body={err} action={t("retry")} onAction={load} /> : null}
        {!cats && !err ? <ActivityIndicator color={colors.brandPrimary} /> : null}
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: spacing.sm }}>
          {(cats ?? []).map((c, i) => {
            const active = sel?.id === c.id;
            return (
              <Animated.View key={c.id} entering={FadeInDown.delay(i * 70)} style={{ width: "48.5%" }}>
                <Pressable testID={`vehicle-option-${c.code}`} disabled={!c.enabled}
                  onPress={() => b.update({ category: c, mode: c.modes.find((m) => m.enabled)?.mode ?? "private", estimate: null })}
                  style={[{ borderRadius: radius.md, padding: spacing.md, minHeight: 150, gap: 6, borderWidth: 2,
                    backgroundColor: c.enabled ? (active ? colors.surfaceSecondary : colors.surfaceTertiary) : colors.disabled,
                    borderColor: active ? colors.brandPrimary : "transparent" }, active ? shadow : null]}>
                  <View style={{ aspectRatio: 1.25, width: "100%" }}>
                    <FloatingArt source={vehicleIcons[c.code]!} width={"100%"} height={"100%"} enabled={c.enabled} delay={i * 120} testID={`vehicle-image-${c.code}`} />
                  </View>
                  <Text style={{ fontWeight: "800", fontSize: 15, color: c.enabled ? colors.onSurface : colors.onDisabled }}>{c.name}</Text>
                  {c.code === "shared_auto" && c.description ? <Text testID="shared-description" style={[styles.muted, { lineHeight: 18 }]}>{c.description}</Text> : null}
                  {!c.enabled ? <Badge label={t("coming_soon")} tone="grey" /> : active ? <Badge label={t("selected")} tone="purple" testID="vehicle-selected-badge" /> : null}
                </Pressable>
              </Animated.View>
            );
          })}
        </View>

        {sel ? (
          <Card>
            <Text style={[styles.label, { marginBottom: spacing.sm }]}>Ride mode</Text>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              {(["private", "shared"] as RideMode[]).map((m) => {
                const conf = sel.modes.find((x) => x.mode === m);
                const enabled = !!conf?.enabled;
                const active = b.mode === m;
                return (
                  <Pressable key={m} testID={`mode-${m}`} disabled={!enabled} onPress={() => b.update({ mode: m, estimate: null })}
                    style={{ flex: 1, minHeight: 64, borderRadius: radius.md, padding: spacing.sm, alignItems: "center", justifyContent: "center", gap: 2,
                      backgroundColor: !enabled ? colors.disabled : active ? colors.brandSecondary : colors.brandTertiary }}>
                    <Icon name={m === "private" ? "account" : "account-group"} size={22} color={!enabled ? colors.onDisabled : active ? colors.onBrandSecondary : colors.onBrandTertiary} />
                    <Text style={{ fontWeight: "800", color: !enabled ? colors.onDisabled : active ? colors.onBrandSecondary : colors.onBrandTertiary }}>{t(m)}</Text>
                    {!enabled ? <Text style={{ fontSize: 10, color: colors.onDisabled, fontWeight: "700" }}>{t("coming_soon")}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          </Card>
        ) : null}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <Icon name="shield-check" size={16} color={colors.success} />
          <Text style={styles.muted}>Verified drivers · Ride OTP on every trip</Text>
        </View>
      </ScrollView>
      <View style={{ position: "absolute", left: spacing.md, right: spacing.md, bottom: insets.bottom + spacing.md }}>
        <Button testID="confirm-vehicle-button" label={t("confirm_vehicle")} disabled={!sel?.enabled} onPress={() => router.push(`/ride/fare${schedule ? "?schedule=1" : ""}`)} />
      </View>
    </View>
  );
}
