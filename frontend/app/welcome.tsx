// Welcome (Stitch screen 4): logo, tagline, Toto, Get Started / Login, language, driver entry.
import React from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { colors, spacing } from "@/src/theme";
import { Button, Icon, IconName, LangToggle, Logo, styles } from "@/src/ui";
import { HeroVehicle } from "@/src/components/vehicles";
import { useLang } from "@/src/lang";

export default function Welcome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { width } = useWindowDimensions();
  const hero = Math.min(width - spacing.lg * 2, 260);
  const trust: { icon: IconName; label: string }[] = [
    { icon: "shield-check", label: t("safe") },
    { icon: "leaf", label: t("eco") },
    { icon: "handshake", label: t("trusted") },
  ];
  return (
    <View style={styles.screen} testID="welcome-screen">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg, paddingHorizontal: spacing.lg, gap: spacing.md, flexGrow: 1 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={styles.label}>{t("choose_language")}</Text>
          <LangToggle />
        </View>
        <Animated.View entering={FadeInDown.duration(600)} style={{ alignItems: "center", marginTop: spacing.md }}>
          <Logo size={150} />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(200)} style={{ alignItems: "center" }}>
          <HeroVehicle size={hero} testID="welcome-hero-vehicle" />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(350)} style={{ gap: spacing.sm }}>
          <Button testID="get-started-button" label={t("get_started")} icon="arrow-right" onPress={() => router.push("/auth/login?role=passenger&intent=register")} />
          <Text testID="get-started-hint" style={{ textAlign: "center", color: colors.muted, fontSize: 13 }}>New to Pahuncho? Get started here.</Text>
          <Text style={{ textAlign: "center", color: colors.muted, marginVertical: 2 }}>{t("or")}</Text>
          <Button testID="login-button" label={t("login")} variant="outline" onPress={() => router.push("/auth/login?role=passenger")} />
          <Text testID="login-hint" style={{ textAlign: "center", color: colors.muted, fontSize: 13 }}>Already have an account? Just log in.</Text>
        </Animated.View>
        <View style={{ flexDirection: "row", justifyContent: "space-around", marginTop: spacing.md }}>
          {trust.map((x) => (
            <View key={x.label} style={{ alignItems: "center", gap: 4 }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceTertiary, alignItems: "center", justifyContent: "center" }}>
                <Icon name={x.icon} size={22} color={colors.brandPrimary} />
              </View>
              <Text style={{ fontSize: 11, fontWeight: "800", color: colors.muted, letterSpacing: 1 }}>{x.label.toUpperCase()}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
