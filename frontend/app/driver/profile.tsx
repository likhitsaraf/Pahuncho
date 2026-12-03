import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";
import { BackHeader, Badge, Button, Card, Icon, ListItem, styles } from "@/src/ui";
import { docLabels } from "./documents";
import { api } from "@/src/services";
import { useAuth } from "@/src/auth";
import type { DriverProfile } from "@/src/types";

export default function DriverProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  const [p, setP] = useState<DriverProfile | null>(null);
  useEffect(() => {
    api.driver.profile().then(setP).catch(() => {});
  }, []);
  return (
    <View style={styles.screen} testID="driver-profile-screen">
      <BackHeader title="Driver profile" />
      {!p ? <ActivityIndicator color={colors.brandPrimary} /> : (
        <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
          <Card style={{ alignItems: "center", gap: 4 }}>
            <Icon name="account-circle" size={72} color={colors.brandPrimary} />
            <Text style={styles.h2}>{p.name}</Text>
            <Text style={styles.muted}>{p.phone} · {p.city}</Text>
            <Badge label={p.status.replace("_", " ")} tone={p.status === "approved" ? "green" : "orange"} />
          </Card>
          {p.vehicle ? (
            <Card>
              <Text style={styles.label}>VEHICLE</Text>
              <Text style={{ fontSize: 18, fontWeight: "900", color: colors.brandPrimary, letterSpacing: 1 }}>{p.vehicle.number}</Text>
              <Text style={styles.muted}>{[p.vehicle.type, p.vehicle.model, p.vehicle.color].filter(Boolean).join(" · ")}</Text>
            </Card>
          ) : null}
          <Card>
            <Text style={[styles.label, { marginBottom: spacing.sm }]}>DOCUMENTS</Text>
            {p.documents.map((d) => (
              <View key={d.type} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 }}>
                <Text style={styles.body}>{docLabels[d.type]}</Text>
                <Badge label={d.status} tone={d.status === "approved" ? "green" : d.status === "rejected" ? "red" : "purple"} />
              </View>
            ))}
          </Card>
          <Card>
            <ListItem testID="driver-help" icon="lifebuoy" label="Help & Support" onPress={() => router.push("/account/help")} />
            <ListItem testID="driver-terms" icon="file-document-outline" label="Terms & Conditions" onPress={() => router.push("/account/legal?type=terms")} />
          </Card>
          <Button testID="driver-logout-button" variant="danger" label="Log out" onPress={async () => { await signOut(); router.replace("/welcome"); }} />
        </ScrollView>
      )}
    </View>
  );
}
