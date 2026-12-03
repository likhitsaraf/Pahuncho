import React, { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";
import { BackHeader, EmptyState, styles } from "@/src/ui";
import { RideCard } from "../(tabs)/rides";
import { api } from "@/src/services";
import type { DriverRide } from "@/src/types";

export default function DriverHistory() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [rides, setRides] = useState<DriverRide[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    api.driver.rides().then(setRides).catch((e) => setErr(e.message));
  }, []);
  return (
    <View style={styles.screen} testID="driver-history-screen">
      <BackHeader title="Ride history" />
      {err ? <EmptyState icon="wifi-off" title="Couldn't load rides" body={err} /> : !rides ? <ActivityIndicator color={colors.brandPrimary} /> : (
        <FlatList data={rides} keyExtractor={(r) => r.id} contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}
          ListEmptyComponent={<EmptyState icon="rickshaw-electric" title="No trips yet" body="Completed trips will show here." action="Dashboard" onAction={() => router.replace("/driver/dashboard")} />}
          renderItem={({ item }) => <RideCard r={item} onPress={() => {}} />} />
      )}
    </View>
  );
}
