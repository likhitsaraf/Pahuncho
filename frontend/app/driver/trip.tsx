// Active trip: navigate to pickup → arrived → verify rider OTP → navigate to drop → complete.
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Platform, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { ZoomIn } from "react-native-reanimated";
import { colors, spacing } from "@/src/theme";
import { BackHeader, Badge, Button, Card, EmptyState, Icon, money, styles, toast } from "@/src/ui";
import RideMap from "@/src/components/RideMap";
import { ContactButtons } from "@/src/components/DriverCard";
import { OtpInput } from "@/src/components/OtpInput";
import { api } from "@/src/services";
import { config } from "@/src/config";
import type { DriverRide, Place } from "@/src/types";

const navigateTo = (p: Place) => {
  const url = Platform.select({
    ios: `http://maps.apple.com/?daddr=${p.lat},${p.lng}`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`,
  });
  Linking.openURL(url!).catch(() => toast("Couldn't open maps", "error"));
};

export default function Trip() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [ride, setRide] = useState<DriverRide | null | undefined>(undefined);
  const [otp, setOtp] = useState("");
  const [otpErr, setOtpErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<DriverRide | null>(null);

  useEffect(() => {
    api.driver.activeRide().then(setRide).catch((e) => { toast(e.message, "error"); setRide(null); });
  }, []);

  const run = async (fn: () => Promise<DriverRide>) => {
    setBusy(true);
    try {
      setRide(await fn());
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };
  const verify = async () => {
    if (!ride || otp.length !== 4) return;
    setBusy(true);
    setOtpErr(null);
    try {
      setRide(await api.driver.startWithOtp(ride.id, otp));
      toast("OTP verified · ride started", "success");
    } catch (e: any) {
      setOtpErr(e.message);
      setOtp("");
    } finally {
      setBusy(false);
    }
  };
  const complete = async () => {
    if (!ride) return;
    setBusy(true);
    try {
      setDone(await api.driver.complete(ride.id));
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  if (done) return (
    <View style={[styles.screen, { justifyContent: "center", padding: spacing.lg, gap: spacing.md }]} testID="driver-trip-complete">
      <Animated.View entering={ZoomIn} style={{ alignItems: "center", gap: spacing.sm }}>
        <Icon name="check-circle" size={80} color={colors.success} />
        <Text style={styles.h1}>Trip completed</Text>
        <Text style={styles.muted}>Collect the fare from the rider</Text>
        <Text testID="driver-final-fare" style={{ fontSize: 44, fontWeight: "900", color: colors.brandPrimary }}>{money(done.final_fare)}</Text>
      </Animated.View>
      <Button testID="back-to-dashboard-button" label="Back to dashboard" onPress={() => router.replace("/driver/dashboard")} />
    </View>
  );
  if (ride === undefined) return <View style={[styles.screen, { justifyContent: "center" }]}><ActivityIndicator color={colors.brandPrimary} /></View>;
  if (!ride) return <View style={styles.screen}><BackHeader title="Trip" /><EmptyState icon="rickshaw-electric" title="No active trip" action="Dashboard" onAction={() => router.replace("/driver/dashboard")} /></View>;

  const toPickup = ride.status === "driver_assigned" || ride.status === "driver_arriving";
  const atPickup = ride.status === "driver_arrived";
  const onTrip = ride.status === "in_progress";
  return (
    <View style={styles.screen} testID="driver-trip-screen">
      <BackHeader title={ride.booking_code} onBack={() => router.replace("/driver/dashboard")} right={<Badge label={onTrip ? "On trip" : atPickup ? "At pickup" : "To pickup"} tone="orange" />} />
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
        <RideMap height={220} pickup={ride.pickup} drop={ride.drop} testID="driver-trip-map" />
        <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
          <Icon name="account" size={30} color={colors.brandSecondary} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "800", color: colors.onSurface }} testID="passenger-name">{ride.passenger.name}</Text>
            <Text style={styles.muted}>Est. {money(ride.estimated_fare)} · {ride.distance_km} km</Text>
          </View>
          <ContactButtons phone={ride.passenger.phone} whatsapp={ride.passenger.whatsapp} testPrefix="passenger" />
        </Card>
        <Card>
          <Text style={styles.label}>{onTrip ? "DROP" : "PICKUP"}</Text>
          <Text style={[styles.body, { fontWeight: "800" }]}>{(onTrip ? ride.drop : ride.pickup).name}</Text>
          <Button small style={{ marginTop: spacing.sm }} variant="outline" icon="navigation-variant" label={onTrip ? "Navigate to drop" : "Navigate to pickup"} testID="navigate-button" onPress={() => navigateTo(onTrip ? ride.drop : ride.pickup)} />
        </Card>
        {toPickup ? <Button testID="arrived-button" icon="map-marker-check" label="I've arrived at pickup" loading={busy} onPress={() => run(() => api.driver.arrived(ride.id))} /> : null}
        {atPickup ? (
          <Card style={{ gap: spacing.md }} testID="ride-otp-card">
            <Text style={[styles.h2, { textAlign: "center" }]}>Ask the rider for their OTP</Text>
            <OtpInput length={4} value={otp} onChange={(v) => { setOtp(v); setOtpErr(null); }} error={!!otpErr} testID="ride-otp-input" />
            {otpErr ? <Text testID="ride-otp-error" style={{ color: colors.error, textAlign: "center" }}>{otpErr}</Text> : null}
            <Button testID="verify-ride-otp-button" label="Verify & start ride" loading={busy} disabled={otp.length !== 4} onPress={verify} />
            {config.demoMode ? <Text style={[styles.muted, { textAlign: "center" }]}>Demo rider OTP: 4821</Text> : null}
          </Card>
        ) : null}
        {onTrip ? <Button testID="complete-ride-button" variant="orange" icon="flag-checkered" label="Complete ride" loading={busy} onPress={complete} /> : null}
      </KeyboardAwareScrollView>
    </View>
  );
}

