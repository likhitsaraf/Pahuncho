// Foreground location with the full permission contract (check → explain → request → settings).
import { useCallback, useEffect, useState } from "react";
import { Linking } from "react-native";
import * as Location from "expo-location";
import type { LatLng } from "../types";

export type LocState = "unknown" | "undetermined" | "granted" | "denied" | "blocked";

export function useCurrentLocation() {
  const [state, setState] = useState<LocState>("unknown");
  const [coords, setCoords] = useState<LatLng | null>(null);
  const [loading, setLoading] = useState(false);

  const read = useCallback(async () => {
    setLoading(true);
    try {
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
    } catch {
      // location services off — keep coords null
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Location.getForegroundPermissionsAsync()
      .then((p) => {
        if (p.granted) {
          setState("granted");
          read();
        } else setState(p.status === "undetermined" ? "undetermined" : p.canAskAgain ? "denied" : "blocked");
      })
      .catch(() => setState("undetermined"));
  }, [read]);

  const request = useCallback(async () => {
    const p = await Location.requestForegroundPermissionsAsync();
    if (p.granted) {
      setState("granted");
      await read();
    } else setState(p.canAskAgain ? "denied" : "blocked");
  }, [read]);

  return { state, coords, loading, request, refresh: read, openSettings: () => Linking.openSettings() };
}
