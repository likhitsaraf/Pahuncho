// KYC / admin approval status.
import React, { useCallback, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";
import { BackHeader, Button, Card, Icon, IconName, styles, toast } from "@/src/ui";
import { api } from "@/src/services";
import { useAuth } from "@/src/auth";
import { config } from "@/src/config";
import type { DriverProfile } from "@/src/types";

export default function DriverStatus() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  const [p, setP] = useState<DriverProfile | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    try {
      const d = await api.driver.profile();
      setP(d);
      if (d.status === "approved") router.replace("/driver/dashboard");
    } catch (e: any) {
      toast(e.message, "error");
    }
  }, [router]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  if (!p) return <View style={styles.screen}><BackHeader title="Verification" /><ActivityIndicator color={colors.brandPrimary} /></View>;
  const rejected = p.status === "rejected" || p.status === "suspended";
  const steps: { icon: IconName; label: string; done: boolean; active?: boolean }[] = [
    { icon: "account-check", label: "Registration", done: true },
    { icon: "file-upload", label: "Documents submitted", done: true },
    { icon: "account-search", label: "Under review by Pahuncho", done: false, active: p.status === "under_review" },
    { icon: rejected ? "close-circle" : "check-decagram", label: rejected ? (p.status === "suspended" ? "Account suspended" : "Not approved") : "Approved", done: false, active: rejected },
  ];
  return (
    <View style={styles.screen} testID="driver-status-screen">
      <BackHeader title="Verification status" onBack={() => router.replace("/welcome")} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
        <Card style={{ gap: spacing.md }}>
          {steps.map((s, i) => (
            <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
              <Icon name={s.icon} size={28} color={s.done ? colors.success : s.active ? (rejected ? colors.error : colors.brandSecondary) : colors.borderStrong} />
              <Text style={{ fontWeight: s.active ? "800" : "600", color: s.done || s.active ? colors.onSurface : colors.muted }}>{s.label}</Text>
            </View>
          ))}
        </Card>
        <Text testID="driver-status-text" style={styles.body}>
          {rejected ? p.rejection_reason ?? "Please update your documents and resubmit." : "We're checking your documents. You'll be able to go online once your account is approved. Pull down to refresh."}
        </Text>
        {p.status === "rejected" ? <Button testID="fix-documents-button" label="Update documents" onPress={() => router.push("/driver/documents")} /> : null}
        {config.demoMode && p.status === "under_review" ? (
          <Button testID="demo-approve-button" variant="outline" icon="test-tube" label="DEMO ONLY · simulate admin approval"
            onPress={async () => { await api.driver.simulateApproval(); load(); }} />
        ) : null}
        <Button variant="ghost" label="Log out" testID="driver-status-logout" onPress={async () => { await signOut(); router.replace("/welcome"); }} />
      </ScrollView>
    </View>
  );
}
