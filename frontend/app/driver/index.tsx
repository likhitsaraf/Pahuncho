// Driver gate: routes by backend-provided onboarding status. Only approved drivers reach the dashboard.
import React, { useCallback, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { Redirect, useFocusEffect } from "expo-router";
import { colors } from "@/src/theme";
import { BackHeader, EmptyState, styles } from "@/src/ui";
import { useAuth } from "@/src/auth";
import { api } from "@/src/services";
import type { DriverProfile } from "@/src/types";

export default function DriverGate() {
  const { user, loading } = useAuth();
  const [p, setP] = useState<DriverProfile | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useFocusEffect(useCallback(() => {
    if (user?.role === "driver") api.driver.profile().then(setP).catch((e) => setErr(e.message));
  }, [user]));
  if (loading) return null;
  if (!user || user.role !== "driver") return <Redirect href="/driver/welcome" />;
  if (err) return <View style={styles.screen}><BackHeader title="Driver" /><EmptyState icon="wifi-off" title="Couldn't load your driver account" body={err} /></View>;
  if (!p) return <View style={[styles.screen, { justifyContent: "center" }]}><ActivityIndicator color={colors.brandPrimary} /></View>;
  if (p.status === "not_registered") return <Redirect href="/driver/register" />;
  if (p.status === "pending_documents") return <Redirect href="/driver/documents" />;
  if (p.status === "approved") return <Redirect href="/driver/dashboard" />;
  return <Redirect href="/driver/status" />;
}
