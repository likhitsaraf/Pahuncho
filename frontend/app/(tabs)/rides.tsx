// Recent rides: Current / Upcoming / Completed / Cancelled.
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/src/theme";
import { Badge, Chip, EmptyState, Icon, fmtDate, money, shadow, styles } from "@/src/ui";
import { api } from "@/src/services";
import { useLang } from "@/src/lang";
import { usesNativeTabs } from "@/src/navigation";
import type { Ride, RideBucket, RideStatus } from "@/src/types";

export const statusLabel: Record<RideStatus, { text: string; tone: "purple" | "orange" | "green" | "grey" | "red" }> = {
  scheduled: { text: "Scheduled", tone: "purple" },
  searching: { text: "Finding driver", tone: "orange" },
  driver_assigned: { text: "Driver assigned", tone: "orange" },
  driver_arriving: { text: "Driver arriving", tone: "orange" },
  driver_arrived: { text: "Driver arrived", tone: "orange" },
  in_progress: { text: "On trip", tone: "purple" },
  completed: { text: "Completed", tone: "green" },
  cancelled: { text: "Cancelled", tone: "red" },
  no_driver_found: { text: "No driver found", tone: "grey" },
};

export function RideCard({ r, onPress }: { r: Ride; onPress: () => void }) {
  const s = statusLabel[r.status];
  return (
    <Pressable testID={`ride-card-${r.id}`} onPress={onPress} style={({ pressed }) => ({ backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm, opacity: pressed ? 0.8 : 1, ...shadow })}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ fontWeight: "800", color: colors.onSurface }}>{r.booking_code}</Text>
        <Badge label={s.text} tone={s.tone} />
      </View>
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <View style={{ alignItems: "center", paddingTop: 4 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accentMint }} />
          <View style={{ width: 2, height: 18, backgroundColor: colors.border }} />
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brandSecondary }} />
        </View>
        <View style={{ flex: 1, gap: 8 }}>
          <Text numberOfLines={1} style={styles.body}>{r.pickup.name}</Text>
          <Text numberOfLines={1} style={styles.body}>{r.drop.name}</Text>
        </View>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={styles.muted}><Icon name="calendar" size={13} /> {fmtDate(r.scheduled_for ?? r.created_at)}</Text>
        <Text style={{ fontWeight: "800", color: colors.brandPrimary }}>{money(r.final_fare ?? r.estimated_fare)}</Text>
      </View>
    </Pressable>
  );
}

export default function Rides() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
  const { t } = useLang();
  const [bucket, setBucket] = useState<RideBucket>("current");
  const [data, setData] = useState<Ride[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (b: RideBucket) => {
    setErr(null);
    try {
      setData(await api.rides.list(b));
    } catch (e: any) {
      setErr(e.message);
    }
  }, []);
  useEffect(() => {
    setData(null);
    load(bucket);
  }, [bucket, load]);
  useFocusEffect(useCallback(() => { load(bucket); }, [bucket, load]));

  const tabs: RideBucket[] = ["current", "upcoming", "completed", "cancelled"];
  return (
    <View style={styles.screen} testID="rides-screen">
      <View style={{ paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.md }}>
        <Text style={styles.h1}>{t("recent_ride")}</Text>
      </View>
      <View style={{ height: 56, justifyContent: "center" }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.md, alignItems: "center" }}>
          {tabs.map((b) => <Chip key={b} testID={`rides-filter-${b}`} label={t(b)} active={bucket === b} onPress={() => setBucket(b)} />)}
        </ScrollView>
      </View>
      {!data && !err ? (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.brandPrimary} />
      ) : err ? (
        <EmptyState icon="wifi-off" title="Couldn't load rides" body={err} action={t("retry")} onAction={() => load(bucket)} testID="rides-error" />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: bottomChrome + spacing.lg }}
          refreshing={refreshing}
          onRefresh={async () => { setRefreshing(true); await load(bucket); setRefreshing(false); }}
          ListEmptyComponent={<EmptyState icon="rickshaw-electric" title={t("no_rides")} body="Your trips will appear here." action={t("book_now")} onAction={() => router.push("/ride/search")} testID="rides-empty" />}
          renderItem={({ item }) => <RideCard r={item} onPress={() => router.push(`/ride/${item.id}`)} />}
        />
      )}
    </View>
  );
}
