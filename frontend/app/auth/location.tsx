// Shown right after registration: explains why location is needed, then triggers the native permission dialog.
import React, { useEffect, useState } from "react";
import { Linking, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Location from "expo-location";
import Animated, { FadeIn } from "react-native-reanimated";
import { colors, spacing } from "@/src/theme";
import { Button, Card, Icon, IconName, styles } from "@/src/ui";

const reasons: { icon: IconName; text: string }[] = [
  { icon: "map-marker-radius", text: "Set your pickup location automatically" },
  { icon: "store-marker-outline", text: "Show places near you" },
  { icon: "rickshaw-electric", text: "Find Totos nearby and book your ride" },
];

export default function LocationPermission() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const goHome = () => router.replace("/(tabs)/home");
  const manual = () => router.replace("/ride/search?field=pickup");

  useEffect(() => {
    Location.getForegroundPermissionsAsync().then((p) => {
      if (p.granted) goHome();
      else if (p.status !== "undetermined" && !p.canAskAgain) setBlocked(true);
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allow = async () => {
    setBusy(true);
    try {
      const p = await Location.requestForegroundPermissionsAsync();
      if (p.granted) goHome();
      else if (!p.canAskAgain) setBlocked(true);
      else goHome();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.md, paddingHorizontal: spacing.lg, gap: spacing.lg }]} testID="location-permission-screen">
      <Animated.View entering={FadeIn.duration(400)} style={{ alignItems: "center" }}>
        <View style={{ width: 110, height: 110, borderRadius: 55, backgroundColor: colors.surfaceTertiary, alignItems: "center", justifyContent: "center" }}>
          <Icon name="map-marker-check" size={60} color={colors.brandPrimary} />
        </View>
      </Animated.View>
      <Animated.View entering={FadeIn.delay(150)} style={{ gap: spacing.sm }}>
        <Text style={[styles.h1, { textAlign: "center" }]}>Turn on location</Text>
        <Text style={[styles.muted, { textAlign: "center", fontSize: 15 }]}>Pahuncho uses your location only while you use the app to:</Text>
      </Animated.View>
      <Card style={{ gap: spacing.md }}>
        {reasons.map((r) => (
          <View key={r.text} style={{ flexDirection: "row", gap: spacing.md, alignItems: "center" }}>
            <Icon name={r.icon} size={24} color={colors.brandSecondary} />
            <Text style={[styles.body, { flex: 1 }]}>{r.text}</Text>
          </View>
        ))}
      </Card>
      <View style={{ flex: 1 }} />
      {blocked ? (
        <>
          <Text style={[styles.muted, { textAlign: "center" }]}>Location is turned off for Pahuncho. You can enable it in Settings.</Text>
          <Button testID="location-open-settings" label="Open Settings" onPress={() => Linking.openSettings()} />
        </>
      ) : (
        <Button testID="location-allow-button" icon="crosshairs-gps" label="Allow location access" loading={busy} onPress={allow} />
      )}
      <Button testID="location-manual-button" variant="ghost" label="Set pickup manually" onPress={manual} />
      <Button testID="location-skip-button" variant="ghost" label="Not now" onPress={goHome} small />
    </View>
  );
}
