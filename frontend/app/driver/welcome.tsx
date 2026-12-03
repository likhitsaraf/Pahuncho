// "Become a part of Pahuncho" — driver entry point.
import React from "react";
import { ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";
import { BackHeader, Button, Card, Icon, IconName, Logo, styles } from "@/src/ui";
import { HeroVehicle } from "@/src/components/vehicles";
import { useAuth } from "@/src/auth";

const perks: { icon: IconName; title: string; body: string }[] = [
  { icon: "cash-multiple", title: "Earn on your schedule", body: "Go online whenever you want to take rides." },
  { icon: "map-marker-radius", title: "Rides near you", body: "Get ride requests in your own town." },
  { icon: "shield-account", title: "Verified & safe", body: "Every rider and trip is protected with OTP." },
];

export default function DriverWelcome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const isDriver = user?.role === "driver";
  return (
    <View style={styles.screen} testID="driver-welcome-screen">
      <BackHeader title="Pahuncho Driver" />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
        <View style={{ alignItems: "center" }}><Logo size={90} /></View>
        <Text style={[styles.h1, { textAlign: "center" }]}>Become a part of Pahuncho</Text>
        <View style={{ alignItems: "center" }}><HeroVehicle size={190} testID="driver-hero-vehicle" /></View>
        {perks.map((p) => (
          <Card key={p.title} style={{ flexDirection: "row", gap: spacing.md, alignItems: "center" }}>
            <Icon name={p.icon} size={30} color={colors.brandSecondary} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "800", color: colors.onSurface }}>{p.title}</Text>
              <Text style={styles.muted}>{p.body}</Text>
            </View>
          </Card>
        ))}
        <Text style={styles.muted}>You&apos;ll need: Driving licence, Aadhaar, vehicle RC, insurance, permit and a photo. Your account is reviewed by the Pahuncho team before you can take rides.</Text>
        {isDriver ? (
          <Button testID="driver-continue-button" label="Open driver dashboard" onPress={() => router.replace("/driver")} />
        ) : (
          <>
            <Button testID="driver-register-button" label="Register as driver" icon="steering" onPress={() => router.push("/auth/login?role=driver")} />
            <Button testID="driver-login-button" variant="outline" label="I already drive with Pahuncho" onPress={() => router.push("/auth/login?role=driver")} />
            {user ? <Text style={[styles.muted, { textAlign: "center" }]}>Driver accounts use a separate login from your rider account.</Text> : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}
