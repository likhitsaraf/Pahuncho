// Step 1: pickup + destination with place search, nearby suggestions and service-area validation.
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/src/theme";
import { BackHeader, Button, Card, Field, Icon, SectionTitle, styles } from "@/src/ui";
import { api } from "@/src/services";
import { useBooking } from "@/src/booking";
import { useLang } from "@/src/lang";
import { useCurrentLocation } from "@/src/hooks/useCurrentLocation";
import { config } from "@/src/config";
import VoiceButton from "@/src/voice";
import RideMap from "@/src/components/RideMap";
import { placeIcon } from "../(tabs)/home";
import type { Place } from "@/src/types";

export default function SearchPlaces() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, lang } = useLang();
  const { schedule, field: fieldParam, category: catParam } = useLocalSearchParams<{ schedule?: string; field?: "pickup" | "drop"; category?: string }>();
  const b = useBooking();
  const loc = useCurrentLocation();
  const [field, setField] = useState<"pickup" | "drop">(fieldParam ?? (b.drop ? "pickup" : "drop"));
  const [showMap, setShowMap] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [nearby, setNearby] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);
  const [areaErr, setAreaErr] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const deb = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!catParam) return;
    api.catalog.vehicleCategories().then((cs) => {
      const c = cs.find((x) => x.id === catParam && x.enabled);
      if (c) b.update({ category: c, mode: c.modes.find((m) => m.enabled)?.mode ?? "private" });
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catParam]);

  useEffect(() => {
    api.catalog.nearbyPlaces(loc.coords ?? undefined).then(setNearby).catch(() => {});
    if (!b.pickup && loc.coords) b.update({ pickup: { id: "current", name: t("current_location"), kind: "current", ...loc.coords } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.coords?.lat]);

  useEffect(() => {
    if (deb.current) clearTimeout(deb.current);
    if (q.trim().length < 2) return setResults([]);
    deb.current = setTimeout(async () => {
      setBusy(true);
      try {
        setResults(await api.catalog.searchPlaces(q.trim(), loc.coords ?? undefined));
      } catch {
        setResults([]);
      } finally {
        setBusy(false);
      }
    }, 350);
  }, [q, loc.coords]);

  const choose = async (p: Place) => {
    setChecking(true);
    setAreaErr(null);
    try {
      const r = await api.catalog.checkServiceArea({ lat: p.lat, lng: p.lng });
      if (!r.serviceable) {
        setAreaErr(r.message ?? "This location is outside Pahuncho's service area.");
        return;
      }
      b.update(field === "pickup" ? { pickup: p, estimate: null } : { drop: p, estimate: null });
      setQ("");
      setResults([]);
      if (field === "drop" && !b.pickup) setField("pickup");
    } catch (e: any) {
      setAreaErr(e.message);
    } finally {
      setChecking(false);
    }
  };

  const list = q.trim().length >= 2 ? results : nearby;
  const ready = !!b.pickup && !!b.drop;
  return (
    <View style={styles.screen} testID="search-screen">
      <BackHeader title={schedule ? t("schedule_later") : t("where_to")} />
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + 100 }}>
        <Card style={{ gap: spacing.sm }}>
          {(["pickup", "drop"] as const).map((f) => {
            const val = f === "pickup" ? b.pickup : b.drop;
            const active = field === f;
            return (
              <Pressable key={f} testID={`${f}-field`} onPress={() => setField(f)}
                style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 52, borderRadius: radius.sm, paddingHorizontal: spacing.sm, backgroundColor: active ? colors.surfaceTertiary : "transparent" }}>
                <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: f === "pickup" ? colors.accentMint : colors.brandSecondary }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>{f === "pickup" ? t("pickup") : t("destination")}</Text>
                  <Text testID={`${f}-value`} style={{ fontSize: 15, fontWeight: "700", color: val ? colors.onSurface : colors.muted }} numberOfLines={1}>{val?.name ?? "Choose location"}</Text>
                </View>
                {config.voiceEnabled ? <VoiceButton field={f === "pickup" ? "pickup" : "dropoff"} language={lang} onText={(s) => { setField(f); setQ(s); }} /> : null}
              </Pressable>
            );
          })}
        </Card>

        <Button small variant="outline" testID="toggle-map-button" icon={showMap ? "format-list-bulleted" : "map-outline"} label={showMap ? "Hide map" : "Choose on map"} onPress={() => setShowMap(!showMap)} />
        {showMap ? (
          <View style={{ gap: 6 }} testID="search-map-panel">
            <RideMap height={240} pickup={b.pickup} drop={b.drop} user={loc.coords}
              onPickPoint={(pt) => choose({ id: `pin-${pt.lat.toFixed(5)},${pt.lng.toFixed(5)}`, name: `Pinned location (${pt.lat.toFixed(4)}, ${pt.lng.toFixed(4)})`, ...pt })} />
            <Text style={styles.muted}>
              {Platform.OS === "web" ? "Map selection works in the mobile app. " : `Tap the map to set your ${field === "pickup" ? "pickup" : "destination"}. `}
              {config.googleMapsKey ? "" : "Address search uses Google Places once the Maps key is added."}
            </Text>
          </View>
        ) : null}

        <Field testID="place-search-input" value={q} onChangeText={setQ} placeholder={`${t("search_place")} · ${field === "pickup" ? t("pickup") : t("destination")}`}
          left={<Icon name="magnify" size={22} color={colors.muted} style={{ marginRight: 8 }} />} autoFocus />

        {field === "pickup" && loc.coords ? (
          <Pressable testID="use-current-location" onPress={() => choose({ id: "current", name: t("current_location"), kind: "current", ...loc.coords! })} style={{ flexDirection: "row", gap: spacing.sm, alignItems: "center", minHeight: 44 }}>
            <Icon name="crosshairs-gps" size={22} color={colors.brandPrimary} />
            <Text style={{ color: colors.brandPrimary, fontWeight: "700" }}>Use {t("current_location").toLowerCase()}</Text>
          </Pressable>
        ) : null}

        {areaErr ? (
          <Card tone="orange" testID="service-area-error">
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Icon name="map-marker-off" size={24} color={colors.brandSecondary} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "800", color: colors.onSurface }}>{t("not_serviceable")}</Text>
                <Text style={styles.muted}>{areaErr}</Text>
              </View>
            </View>
          </Card>
        ) : null}

        <View>
          <SectionTitle title={q.trim().length >= 2 ? "Results" : t("nearby_places")} />
          {busy || checking ? <ActivityIndicator color={colors.brandPrimary} /> : null}
          {q.trim().length < 2 && nearby.length === 0 ? (
            <Text style={styles.muted} testID="search-nearby-empty">
              {loc.coords ? "No saved places near you yet. Search above or choose on the map." : "Turn on location to see places near you, or search above / choose on the map."}
            </Text>
          ) : null}
          {!busy && q.trim().length >= 2 && results.length === 0 ? <Text style={styles.muted}>No places found. Try a nearby landmark.</Text> : null}
          {list.map((p) => (
            <Pressable key={p.id} testID={`place-option-${p.id}`} onPress={() => choose(p)} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: 10, minHeight: 56, opacity: pressed ? 0.6 : 1 })}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" }}>
                <Icon name={placeIcon[p.kind ?? "landmark"]} size={20} color={colors.brandSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "700", color: colors.onSurface }}>{p.name}</Text>
                {p.address ? <Text style={styles.muted}>{p.address}</Text> : null}
              </View>
            </Pressable>
          ))}
        </View>
      </KeyboardAwareScrollView>
      <View style={{ position: "absolute", left: spacing.md, right: spacing.md, bottom: insets.bottom + spacing.md }}>
        <Button testID="search-continue-button" label={t("continue")} icon="arrow-right" disabled={!ready} onPress={() => router.push(`/ride/vehicle${schedule ? "?schedule=1" : ""}`)} />
      </View>
    </View>
  );
}
