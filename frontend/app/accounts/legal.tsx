// Privacy Policy / Terms — content served by the backend.
import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";
import { BackHeader, EmptyState, fmtDate, styles } from "@/src/ui";
import { api } from "@/src/services";

export default function Legal() {
  const insets = useSafeAreaInsets();
  const { type = "terms" } = useLocalSearchParams<{ type?: "privacy" | "terms" }>();
  const [doc, setDoc] = useState<{ title: string; updated_at: string; body: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    api.catalog.legal(type).then(setDoc).catch((e) => setErr(e.message));
  }, [type]);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: insets.bottom + spacing.lg }} testID="legal-screen">
      <BackHeader title={type === "privacy" ? "Privacy Policy" : "Terms & Conditions"} />
      {err ? <EmptyState icon="wifi-off" title="Couldn't load document" body={err} /> : !doc ? <ActivityIndicator color={colors.brandPrimary} /> : (
        <>
          <Text style={[styles.muted, { paddingHorizontal: spacing.md }]}>Last updated {fmtDate(doc.updated_at)}</Text>
          <Text testID="legal-body" style={[styles.body, { padding: spacing.md, lineHeight: 22 }]}>{doc.body}</Text>
        </>
      )}
    </ScrollView>
  );
}
