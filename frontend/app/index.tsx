// Animated splash → routes by session role.
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import Animated, { FadeIn, FadeInUp, ZoomIn } from "react-native-reanimated";
import { colors, spacing } from "@/src/theme";
import { Logo, styles } from "@/src/ui";
import { BRAND } from "@/src/config";
import { useAuth } from "@/src/auth";

export default function Splash() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [minDone, setMinDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinDone(true), 1800);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!minDone || loading) return;
    if (!user) router.replace("/welcome");
    else if (user.role === "driver") router.replace("/driver");
    else if (!user.name) router.replace("/auth/register?role=passenger");
    else router.replace("/(tabs)/home");
  }, [minDone, loading, user, router]);
  return (
    <View style={[styles.screen, { alignItems: "center", justifyContent: "center", gap: spacing.md }]} testID="splash-screen">
      <Animated.View entering={ZoomIn.duration(700).springify()}>
        <Logo size={220} />
      </Animated.View>
      <Animated.View entering={FadeInUp.delay(500)}>
        <View style={{ height: 4, width: 60, borderRadius: 2, backgroundColor: colors.brandSecondary, alignSelf: "center" }} />
      </Animated.View>
      <Animated.Text entering={FadeIn.delay(800)} style={{ color: colors.muted, fontSize: 13 }}>
        <Text>{BRAND.tagline}</Text>
      </Animated.Text>
    </View>
  );
}
