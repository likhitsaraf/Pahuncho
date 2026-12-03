// Live ride: searching → driver assigned/arriving → arrived (pickup OTP) → in progress → completed.
import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { colors, radius, spacing } from "@/src/theme";
import { Badge, Button, Card, EmptyState, Icon, money, styles } from "@/src/ui";
import RideMap from "@/src/components/RideMap";
import { DriverCard } from "@/src/components/DriverCard";
import { CancelSheet } from "@/src/components/CancelSheet";
import { PulseRings } from "@/src/components/vehicles";
import { api, realtime } from "@/src/services";
import { useLang } from "@/src/lang";
import { statusLabel } from "../(tabs)/rides";
import type { LatLng, Ride } from "@/src/types";

export default function LiveRide() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ride, setRide] = useState<Ride | null>(null);
  const [driverLoc, setDriverLoc] = useState<LatLng | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [cancel, setCancel] = useState(false);

  useEffect(() => {
    api.rides.get(id).then((r) => { setRide(r); if (r.driver?.location) setDriverLoc(r.driver.location); }).catch((e) => setErr(e.message));
    return realtime.subscribeRide(id, (e) => {
      if (e.type === "ride.status") {
        setRide((prev) => {
          if (prev?.status !== e.ride.status) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          return e.ride;
        });
        if (e.ride.driver?.location) setDriverLoc(e.ride.driver.location);
      } else setDriverLoc(e.location);
    });
  }, [id]);

  useEffect(() => {
    if (ride?.status === "completed") router.replace(`/ride/complete?id=${ride.id}`);
  }, [ride?.status, ride?.id, router]);

  if (err) return <View style={[styles.screen, { justifyContent: "center" }]}><EmptyState icon="alert-circle-outline" title="Couldn't load ride" body={err} action="Go home" onAction={() => router.replace("/(tabs)/home")} /></View>;
  if (!ride) return <View style={[styles.screen, { justifyContent: "center" }]}><ActivityIndicator color={colors.brandPrimary} /></View>;

  const s = ride.status;
  const onTrip = s === "in_progress";
  const canCancel = ["searching", "driver_assigned", "driver_arriving", "driver_arrived"].includes(s);

  return (
    <View style={styles.screen} testID="live-ride-screen">
      <View style={{ paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.md, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Button small variant="outline" icon="home-variant" label={t("home")} testID="live-home-button" onPress={() => router.replace("/(tabs)/home")} />
        <Badge label={statusLabel[s].text} tone={statusLabel[s].tone} testID="ride-status-badge" />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
        {s === "searching" ? (
          <Animated.View entering={FadeIn} style={{ alignItems: "center", gap: spacing.md, paddingVertical: spacing.xl }} testID="searching-state">
            <PulseRings size={220}><Icon name="rickshaw-electric" size={48} color="#FFFFFF" /></PulseRings>
            <Text style={styles.h2}>{t("finding_driver")}</Text>
            <Text style={styles.muted}>We&apos;ll connect you to the nearest available Toto.</Text>
          </Animated.View>
        ) : s === "no_driver_found" || s === "cancelled" ? (
          <EmptyState icon={s === "cancelled" ? "close-circle-outline" : "account-search-outline"} title={s === "cancelled" ? "Ride cancelled" : "No drivers available right now"}
            body={s === "cancelled" ? ride.cancel_reason ?? undefined : "Please try again in a few minutes."} action={t("book_now")} onAction={() => router.replace("/ride/search")} testID="ride-ended-state" />
        ) : (
          <>
            <RideMap height={260} pickup={onTrip ? null : ride.pickup} drop={onTrip ? ride.drop : null} driver={driverLoc} testID="live-map" />
            <Text style={styles.h2} testID="live-headline">
              {s === "driver_arrived" ? t("driver_arrived") : onTrip ? t("ride_started") : t("driver_on_way")}
            </Text>
            {ride.driver ? (
              <DriverCard name={ride.driver.name} vehicle={ride.driver.vehicle_number} eta={onTrip || s === "driver_arrived" ? undefined : ride.driver.eta_min}
                rating={ride.driver.rating} phone={ride.driver.phone} whatsapp={ride.driver.whatsapp} />
            ) : null}
            {s === "driver_arrived" && ride.pickup_otp ? (
              <Animated.View entering={ZoomIn}>
                <Card tone="lavender" testID="pickup-otp-card" style={{ alignItems: "center", gap: spacing.sm }}>
                  <Text style={styles.label}>{t("share_otp").toUpperCase()}</Text>
                  <View style={{ flexDirection: "row", gap: spacing.sm }}>
                    {ride.pickup_otp.split("").map((d, i) => (
                      <View key={i} style={{ width: 54, height: 62, borderRadius: radius.sm, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center" }}>
                        <Text testID={`pickup-otp-digit-${i}`} style={{ fontSize: 30, fontWeight: "900", color: colors.brandPrimary }}>{d}</Text>
                      </View>
                    ))}
                  </View>
                  <Text style={styles.muted}>Your ride starts after the driver verifies this code.</Text>
                </Card>
              </Animated.View>
            ) : null}
            {onTrip ? (
              <Card testID="trip-progress-card" style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                <Icon name="map-marker-check" size={30} color={colors.success} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "800", color: colors.onSurface }}>Heading to {ride.drop.name}</Text>
                  <Text style={styles.muted}>Estimated fare {money(ride.estimated_fare)}</Text>
                </View>
              </Card>
            ) : null}
          </>
        )}
        <Card>
          <Text style={styles.muted}>Booking ID <Text style={{ fontWeight: "800", color: colors.onSurface }} testID="live-booking-code">{ride.booking_code}</Text></Text>
          <Text style={[styles.body, { marginTop: 6 }]} numberOfLines={1}>● {ride.pickup.name}</Text>
          <Text style={[styles.body, { color: colors.brandSecondary }]} numberOfLines={1}>● {ride.drop.name}</Text>
        </Card>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <Button small style={{ flex: 1 }} variant="outline" label={t("ride_details")} testID="live-details-button" onPress={() => router.push(`/ride/${ride.id}`)} />
          {canCancel ? <Button small style={{ flex: 1 }} variant="danger" label={t("cancel_ride")} testID="live-cancel-button" onPress={() => setCancel(true)} /> : null}
        </View>
      </ScrollView>
      <CancelSheet ride={ride} visible={cancel} onClose={() => setCancel(false)} onCancelled={setRide} />
    </View>
  );
}
