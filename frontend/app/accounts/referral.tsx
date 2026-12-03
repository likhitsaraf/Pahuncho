// Refer & earn: code, share, history & rewards (calculated by backend).
import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Share, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/src/theme";
import { BackHeader, Badge, Button, Card, EmptyState, Icon, SectionTitle, fmtDate, money, styles, toast } from "@/src/ui";
import { api } from "@/src/services";
import type { Referral } from "@/src/types";

export default function ReferralScreen() {
  const insets = useSafeAreaInsets();
  const [r, setR] = useState<Referral | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    api.promos.referral().then(setR).catch((e) => setErr(e.message));
  }, []);
  return (
    <View style={styles.screen} testID="referral-screen">
      <BackHeader title="Refer & Earn" />
      {err ? <EmptyState icon="wifi-off" title="Couldn't load referrals" body={err} /> : !r ? <ActivityIndicator color={colors.brandPrimary} /> : (
        <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
          <Card style={{ backgroundColor: colors.brandPrimary, alignItems: "center", gap: spacing.sm }}>
            <Icon name="gift" size={44} color={colors.brandSecondary} />
            <Text style={{ color: colors.onBrandPrimary, fontSize: 18, fontWeight: "800", textAlign: "center" }}>Invite friends to Pahuncho</Text>
            <View style={{ borderWidth: 2, borderStyle: "dashed", borderColor: colors.brandSecondary, borderRadius: radius.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }}>
              <Text testID="referral-code" style={{ color: colors.onBrandPrimary, fontSize: 24, fontWeight: "900", letterSpacing: 2 }}>{r.code}</Text>
            </View>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Button small variant="outline" icon="content-copy" label="Copy" testID="referral-copy-button" onPress={async () => { await Clipboard.setStringAsync(r.code); toast("Code copied", "success"); }} />
              <Button small variant="orange" icon="share-variant" label="Share" testID="referral-share-button" onPress={() => Share.share({ message: r.share_message })} />
            </View>
          </Card>
          <Card style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={styles.body}>Total rewards earned</Text>
            <Text testID="referral-total" style={{ fontSize: 22, fontWeight: "900", color: colors.success }}>{money(r.total_rewards)}</Text>
          </Card>
          <SectionTitle title="Referral history" />
          {r.history.length === 0 ? <EmptyState icon="account-multiple-plus-outline" title="No referrals yet" body="Share your code to get started." /> : r.history.map((h) => (
            <Card key={h.id} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "700", color: colors.onSurface }}>{h.name}</Text>
                <Text style={styles.muted}>{fmtDate(h.date)}</Text>
              </View>
              <Badge label={h.status.replace(/_/g, " ")} tone={h.status === "rewarded" ? "green" : "purple"} />
              <Text style={{ fontWeight: "800" }}>{money(h.reward)}</Text>
            </Card>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
