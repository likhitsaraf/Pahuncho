// Driver dashboard: online/offline, incoming requests (accept/reject), today summary, navigation.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Switch, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInUp } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { colors, radius, spacing } from "@/src/theme";
import { Button, Card, Icon, IconName, Logo, money, shadow, styles, toast } from "@/src/ui";
import { PulseRings } from "@/src/components/vehicles";
import { api, realtime } from "@/src/services";
import type { DriverProfile, Earnings, RideRequest } from "@/src/types";

export default function Dashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<DriverProfile | null>(null);
  const [req, setReq] = useState<RideRequest | null>(null);
  const [earn, setEarn] = useState<Earnings | null>(null);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(0);
  const chan = useRef<ReturnType<typeof realtime.driverLocationChannel> | null>(null);

  useFocusEffect(useCallback(() => {
    api.driver.profile().then((d) => {
      if (d.status !== "approved") router.replace("/driver");
      else setP(d);
    }).catch((e) => toast(e.message, "error"));
    api.driver.earnings().then(setEarn).catch(() => {});
    api.driver.activeRide().then((r) => r && router.replace("/driver/trip")).catch(() => {});
  }, [router]));

  // Poll ride requests while online (live backend may additionally push via WebSocket).
  useEffect(() => {
    if (!p?.is_online) return;
    const tick = async () => {
      try {
        const list = await api.driver.requests();
        setReq((prev) => {
          if (!prev && list[0]) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          return list[0] ?? null;
        });
      } catch {}
    };
    tick();
    const iv = setInterval(tick, 2500);
    return () => clearInterval(iv);
  }, [p?.is_online]);

  useEffect(() => {
    if (!req) return;
    const iv = setInterval(() => setLeft(Math.max(0, Math.round((new Date(req.expires_at).getTime() - Date.now()) / 1000))), 500);
    return () => clearInterval(iv);
  }, [req]);

  const toggle = async (online: boolean) => {
    setBusy(true);
    try {
      let loc: { lat: number; lng: number } | undefined;
      if (online) {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (!perm.granted) {
          toast("Location is needed to receive nearby rides", "error");
          if (!perm.canAskAgain) setTimeout(() => toast("Enable location for Pahuncho in Settings", "info"), 1200);
          return;
        }
        try {
          const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          chan.current = realtime.driverLocationChannel();
          chan.current.send(loc);
        } catch {}
      } else {
        chan.current?.close();
        setReq(null);
      }
      setP(await api.driver.setOnline(online, loc));
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const accept = async () => {
    if (!req) return;
    try {
      await api.driver.accept(req.id);
      setReq(null);
      router.push("/driver/trip");
    } catch (e: any) {
      toast(e.message, "error");
      setReq(null);
    }
  };

  const nav: { icon: IconName; label: string; href: string; id: string }[] = [
    { id: "history", icon: "history", label: "Ride history", href: "/driver/history" },
    { id: "earnings", icon: "wallet-outline", label: "Earnings", href: "/driver/earnings" },
    { id: "profile", icon: "account-circle-outline", label: "Profile", href: "/driver/profile" },
    { id: "help", icon: "lifebuoy", label: "Help", href: "/account/help" },
  ];
  const online = !!p?.is_online;
  return (
    <View style={styles.screen} testID="driver-dashboard-screen">
      <View style={{ paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.md, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Logo size={46} />
        <Text style={{ fontWeight: "800", color: colors.brandPrimary }}>Driver</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
        <Card style={{ backgroundColor: online ? colors.success : colors.surfaceInverse, flexDirection: "row", alignItems: "center", gap: spacing.md }} testID="online-card">
          <Icon name={online ? "access-point" : "sleep"} size={30} color="#FFFFFF" />
          <View style={{ flex: 1 }}>
            <Text style={{ color: "#FFFFFF", fontSize: 18, fontWeight: "900" }}>{online ? "You're online" : "You're offline"}</Text>
            <Text style={{ color: "#FFFFFF", opacity: 0.85 }}>{online ? "Waiting for ride requests" : "Go online to receive rides"}</Text>
          </View>
          <Switch testID="online-toggle" value={online} disabled={busy || !p} onValueChange={toggle} trackColor={{ true: colors.brandSecondary, false: colors.borderStrong }} thumbColor="#FFFFFF" />
        </Card>

        {online && !req ? (
          <View style={{ alignItems: "center", paddingVertical: spacing.md }} testID="waiting-requests">
            <PulseRings size={160}><Icon name="radar" size={36} color="#FFFFFF" /></PulseRings>
          </View>
        ) : null}

        {req ? (
          <Animated.View entering={FadeInUp.springify()}>
            <Card testID="ride-request-card" style={{ gap: spacing.sm, borderWidth: 2, borderColor: colors.brandSecondary }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={styles.h2}>New ride request</Text>
                <Text testID="request-countdown" style={{ fontWeight: "900", color: colors.brandSecondary }}>{left}s</Text>
              </View>
              <Text style={styles.muted}>{req.passenger_name} · {req.pickup_distance_km} km away</Text>
              <Text style={styles.body}>● {req.pickup.name}</Text>
              <Text style={[styles.body, { color: colors.brandSecondary }]}>● {req.drop.name}</Text>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={styles.muted}>{req.distance_km} km trip</Text>
                <Text style={{ fontWeight: "900", fontSize: 20, color: colors.brandPrimary }}>{money(req.estimated_fare)}</Text>
              </View>
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <Button small style={{ flex: 1 }} variant="danger" label="Reject" testID="reject-request-button" onPress={async () => { await api.driver.reject(req.id).catch(() => {}); setReq(null); }} />
                <Button small style={{ flex: 1 }} label="Accept" testID="accept-request-button" onPress={accept} />
              </View>
            </Card>
          </Animated.View>
        ) : null}

        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <Card style={{ flex: 1 }}><Text style={styles.muted}>Today</Text><Text testID="today-earnings" style={{ fontSize: 24, fontWeight: "900", color: colors.brandPrimary }}>{money(earn?.today)}</Text></Card>
          <Card style={{ flex: 1 }}><Text style={styles.muted}>Trips today</Text><Text style={{ fontSize: 24, fontWeight: "900", color: colors.brandSecondary }}>{earn?.trips_today ?? "—"}</Text></Card>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
          {nav.map((n) => (
            <Pressable key={n.id} testID={`driver-nav-${n.id}`} onPress={() => router.push(n.href as any)}
              style={({ pressed }) => ({ width: "48%", flexGrow: 1, minHeight: 84, borderRadius: radius.md, backgroundColor: colors.surfaceSecondary, padding: spacing.md, gap: 6, opacity: pressed ? 0.7 : 1, ...shadow })}>
              <Icon name={n.icon} size={26} color={colors.brandPrimary} />
              <Text style={{ fontWeight: "800", color: colors.onSurface }}>{n.label}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
