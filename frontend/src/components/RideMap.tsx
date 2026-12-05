// Native map (Google Maps on Android; Google Maps on iOS when its platform key is configured).
import React, { useEffect, useRef } from "react";
import { Platform, Text, View } from "react-native";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import { colors, radius } from "../theme";
import { Icon } from "../ui";
import type { LatLng } from "../types";
import { config } from "../config";

export type RideMapProps = {
  height?: number | "100%";
  pickup?: LatLng | null;
  drop?: LatLng | null;
  driver?: LatLng | null;
  user?: LatLng | null;
  route?: LatLng[];
  testID?: string;
  rounded?: boolean;
  onPickPoint?: (p: LatLng) => void;
};

const BANKURA = { latitude: 23.2324, longitude: 87.0716 };
const ll = (p: LatLng) => ({ latitude: p.lat, longitude: p.lng });
const googleProvider = Platform.OS === "android" || (Platform.OS === "ios" && config.googleMapsIosEnabled);

export default function RideMap({ height = 200, pickup, drop, driver, user, route, testID, rounded = true, onPickPoint }: RideMapProps) {
  const ref = useRef<MapView>(null);
  const pts = [pickup, drop, driver, user].filter(Boolean) as LatLng[];
  useEffect(() => {
    if (pts.length > 1) ref.current?.fitToCoordinates(pts.map(ll), { edgePadding: { top: 60, bottom: 60, left: 60, right: 60 }, animated: true });
    else if (pts.length === 1) ref.current?.animateToRegion({ ...ll(pts[0]), latitudeDelta: 0.02, longitudeDelta: 0.02 }, 400);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup?.lat, drop?.lat, driver?.lat, driver?.lng, user?.lat]);
  return (
    <View testID={testID} style={{ height, borderRadius: rounded ? radius.md : 0, overflow: "hidden", backgroundColor: colors.surfaceTertiary }}>
      <MapView ref={ref} style={{ flex: 1 }} provider={googleProvider ? PROVIDER_GOOGLE : undefined}
        initialRegion={{ ...(pts[0] ? ll(pts[0]) : BANKURA), latitudeDelta: 0.03, longitudeDelta: 0.03 }} showsUserLocation={!!user}
        onPress={onPickPoint ? (e) => onPickPoint({ lat: e.nativeEvent.coordinate.latitude, lng: e.nativeEvent.coordinate.longitude }) : undefined}>
        {pickup ? <Marker coordinate={ll(pickup)} pinColor={colors.accentMint} title="Pickup" /> : null}
        {drop ? <Marker coordinate={ll(drop)} pinColor={colors.brandSecondary} title="Destination" /> : null}
        {driver ? (
          <Marker coordinate={ll(driver)} title="Driver">
            <View style={{ backgroundColor: colors.brandPrimary, padding: 6, borderRadius: 18, borderWidth: 2, borderColor: "#FFFFFF" }}>
              <Icon name="rickshaw-electric" size={18} color="#FFFFFF" />
            </View>
          </Marker>
        ) : null}
        {route && route.length > 1 ? <Polyline coordinates={route.map(ll)} strokeColor={colors.brandPrimary} strokeWidth={4} /> : pickup && drop ? (
          <Polyline coordinates={[ll(pickup), ll(drop)]} strokeColor={colors.brandPrimary} strokeWidth={4} lineDashPattern={[8, 8]} />
        ) : null}
      </MapView>
      {config.demoMode && driver ? (
        <View style={{ position: "absolute", left: 10, bottom: 10, backgroundColor: colors.warning, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }}>
          <Text style={{ fontSize: 11, fontWeight: "800", color: colors.onWarning }}>DEMO · simulated location</Text>
        </View>
      ) : null}
    </View>
  );
}
