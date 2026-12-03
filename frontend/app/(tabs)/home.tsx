// Home (Stitch screen 2): header, search, map, vehicle modes + schedule, nearby places, booking CTA.
import React, { useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { colors, radius, spacing } from "@/src/theme";
import { Button, Card, EmptyState, Icon, IconName, SectionTitle, shadow, styles, toast } from "@/src/ui";
import { AppHeader } from "@/src/components/AppHeader";
import RideMap from "@/src/components/RideMap";
import { VehicleTile } from "@/src/components/vehicles";
import { useCurrentLocation } from "@/src/hooks/useCurrentLocation";
import { useAuth } from "@/src/auth";
import { useBooking } from "@/src/booking";
import { useLang } from "@/src/lang";
import { api } from "@/src/services";
import { usesNativeTabs } from "@/src/navigation";
import type { Place, VehicleCategory } from "@/src/types";

export const placeIcon: Record<string, IconName> = {
  station: "train", college: "school", market: "storefront-outline", bus_stand: "bus-stop", hospital: "hospital-building", landmark: "map-marker-star", current: "crosshairs-gps",
};

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
  const { user } = useAuth();
  const { t } = useLang();
  const booking = useBooking();
  const loc = useCurrentLocation();
  const [cats, setCats] = useState<VehicleCategory[] | null>(null);
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setErr(null);
    try {
      const [c, p] = await Promise.all([api.catalog.vehicleCategories(), api.catalog.nearbyPlaces(loc.coords ?? undefined)]);
      setCats(c);
      setPlaces(p);
    } catch (e: any) {
      setErr(e.message);
    }
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.coords?.lat]);

  const start = (opts: { category?: VehicleCategory; drop?: Place; schedule?: boolean } = {}) => {
    booking.reset();
    booking.update({
      category: opts.category ?? null,
      mode: opts.category?.modes.find((m) => m.enabled)?.mode ?? "private",
      drop: opts.drop ?? null,
      pickup: loc.coords ? { id: "current", name: t("current_location"), kind: "current", ...loc.coords } : null,
    });
    router.push(`/ride/search${opts.schedule ? "?schedule=1" : ""}`);
  };

  return (
    <View style={styles.screen} testID="home-screen">
      <AppHeader />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: bottomChrome + spacing.lg, gap: spacing.lg }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
      >
        <Animated.View entering={FadeInDown.duration(400)}>
          <Text style={styles.muted}>{t("hello")}, {user?.name?.split(" ")[0] ?? ""} 👋</Text>
          <Pressable testID="search-destination" onPress={() => start()} style={{ marginTop: spacing.sm, flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 58, borderRadius: radius.pill, backgroundColor: colors.surfaceTertiary, paddingHorizontal: spacing.md }}>
            <Icon name="magnify" size={24} color={colors.brandPrimary} />
            <Text style={{ fontSize: 17, fontWeight: "700", color: colors.onSurfaceTertiary, flex: 1 }}>{t("where_to")}</Text>
            <View style={{ backgroundColor: colors.surfaceSecondary, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6, flexDirection: "row", gap: 4, alignItems: "center" }}>
              <Icon name="clock-outline" size={14} color={colors.brandPrimary} />
              <Text style={{ fontSize: 12, fontWeight: "700", color: colors.brandPrimary }}>{t("now")}</Text>
            </View>
          </Pressable>
        </Animated.View>

        <View>
          <RideMap height={190} user={loc.coords} testID="home-map" />
          {loc.state !== "granted" && loc.state !== "unknown" ? (
            <Card style={{ marginTop: -spacing.lg, marginHorizontal: spacing.sm }} testID="location-permission-card">
              <View style={{ flexDirection: "row", gap: spacing.sm, alignItems: "center" }}>
                <Icon name="crosshairs-gps" size={26} color={colors.brandSecondary} />
                <Text style={[styles.muted, { flex: 1 }]}>{t("location_why")}</Text>
              </View>
              <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
                <Button small testID="enable-location-button"
                  label={loc.state === "blocked" ? t("open_settings") : t("enable_location")}
                  onPress={loc.state === "blocked" ? loc.openSettings : loc.request} />
                <Button small variant="outline" testID="manual-pickup-button" label="Set pickup manually" onPress={() => router.push("/ride/search?field=pickup")} />
              </View>
            </Card>
          ) : null}
        </View>

        <View>
          <SectionTitle title={t("choose_mode")} />
          {err ? <EmptyState icon="wifi-off" title="Couldn't load rides" body={err} action={t("retry")} onAction={load} testID="home-error" /> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.md }}>
            {(cats ?? []).map((c, i) => (
              <VehicleTile key={c.id} testID={`home-vehicle-${c.code}`} code={c.code} label={c.name} enabled={c.enabled} delay={i * 200}
                badge={c.enabled ? undefined : t("coming_soon")}
                onPress={() => (c.enabled ? start({ category: c }) : toast(`${c.name} is ${t("coming_soon").toLowerCase()}`))} />
            ))}
            <VehicleTile testID="home-schedule" code="schedule" label={t("later")} enabled delay={900} onPress={() => start({ schedule: true })} />
          </ScrollView>
        </View>

        <View>
          <SectionTitle title={t("nearby_places")} />
          {places && places.length === 0 ? (
            <Card tone="lavender" testID="nearby-empty">
              <Text style={styles.muted}>
                {loc.coords ? "We couldn't find saved places around you yet. Search for your destination instead." : "Turn on location to see places around you, or search for a place."}
              </Text>
              <Button small variant="outline" style={{ marginTop: spacing.sm }} testID="nearby-search-button" icon="magnify" label={t("search_place")} onPress={() => start()} />
            </Card>
          ) : null}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
            {(places ?? []).map((p) => (
              <Pressable key={p.id} testID={`nearby-${p.id}`} onPress={() => start({ drop: p })}
                style={({ pressed }) => ({ width: "48%", flexGrow: 1, flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.sm, minHeight: 60, borderRadius: radius.md, backgroundColor: colors.surfaceSecondary, opacity: pressed ? 0.7 : 1, ...shadow })}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" }}>
                  <Icon name={placeIcon[p.kind ?? "landmark"]} size={20} color={colors.brandSecondary} />
                </View>
                <Text style={{ flex: 1, fontWeight: "700", color: colors.onSurface, fontSize: 13 }} numberOfLines={2}>{p.name}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <Card tone="lavender" style={{ flex: 1 }}>
            <Icon name="leaf" size={24} color={colors.success} />
            <Text style={{ fontWeight: "800", color: colors.onSurface, marginTop: 6 }}>Go Green</Text>
            <Text style={styles.muted}>Zero-emission Toto rides</Text>
          </Card>
          <Card tone="orange" style={{ flex: 1 }}>
            <Icon name="shield-check" size={24} color={colors.brandSecondary} />
            <Text style={{ fontWeight: "800", color: colors.onSurface, marginTop: 6 }}>Safety first</Text>
            <Text style={styles.muted}>Verified drivers & ride OTP</Text>
          </Card>
        </View>

        <Button testID="pick-your-ride-button" label={t("pick_your_ride")} icon="rickshaw-electric" onPress={() => start()} />
      </ScrollView>
    </View>
  );
}
