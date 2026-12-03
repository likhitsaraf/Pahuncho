// Earnings, commission and payout history (all values from backend).
import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";
import { BackHeader, Badge, Card, EmptyState, SectionTitle, fmtDate, money, styles } from "@/src/ui";
import { api } from "@/src/services";
import type { Earnings } from "@/src/types";

export default function EarningsScreen() {
  const insets = useSafeAreaInsets();
  const [e, setE] = useState<Earnings | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    api.driver.earnings().then(setE).catch((x) => setErr(x.message));
  }, []);
  return (
    <View style={styles.screen} testID="driver-earnings-screen">
      <BackHeader title="Earnings" />
      {err ? <EmptyState icon="wifi-off" title="Couldn't load earnings" body={err} /> : !e ? <ActivityIndicator color={colors.brandPrimary} /> : (
        <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
          <Card style={{ backgroundColor: colors.brandPrimary }}>
            <Text style={{ color: colors.onBrandPrimary, opacity: 0.8 }}>This month</Text>
            <Text testID="earnings-month" style={{ color: colors.onBrandPrimary, fontSize: 36, fontWeight: "900" }}>{money(e.month)}</Text>
            <View style={{ flexDirection: "row", gap: spacing.lg, marginTop: spacing.sm }}>
              <Text style={{ color: colors.onBrandPrimary }}>Today {money(e.today)}</Text>
              <Text style={{ color: colors.onBrandPrimary }}>Week {money(e.week)}</Text>
            </View>
          </Card>
          <Card testID="commission-card">
            <SectionTitle title="Commission" />
            {[["Pahuncho commission rate", `${Math.round(e.commission_rate * 100)}%`], ["Commission this month", money(e.commission_amount)], ["Net payable to you", money(e.net_payable)]].map(([k, v]) => (
              <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 }}>
                <Text style={styles.muted}>{k}</Text>
                <Text style={{ fontWeight: "800", color: colors.onSurface }}>{v}</Text>
              </View>
            ))}
          </Card>
          <SectionTitle title="Payout history" />
          {e.payouts.length === 0 ? <EmptyState icon="bank-outline" title="No payouts yet" testID="payouts-empty" /> : e.payouts.map((p) => (
            <Card key={p.id} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "800", color: colors.onSurface }}>{money(p.amount)}</Text>
                <Text style={styles.muted}>{fmtDate(p.date)}{p.reference ? ` · ${p.reference}` : ""}</Text>
              </View>
              <Badge label={p.status} tone={p.status === "paid" ? "green" : p.status === "failed" ? "red" : "orange"} />
            </Card>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
