import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";
import { Button, Card, Icon, LangToggle, ListItem, Sheet, styles } from "@/src/ui";
import { useAuth } from "@/src/auth";
import { useLang } from "@/src/lang";
import { usesNativeTabs } from "@/src/navigation";
import { BRAND } from "@/src/config";

export default function Account() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
  const { user, signOut } = useAuth();
  const { t } = useLang();
  const [confirm, setConfirm] = useState(false);
  return (
    <View style={styles.screen} testID="account-screen">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + spacing.md, padding: spacing.md, gap: spacing.md, paddingBottom: bottomChrome + spacing.lg }}>
        <Text style={styles.h1}>{t("account")}</Text>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }} testID="account-profile-card">
          <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: colors.surfaceTertiary, alignItems: "center", justifyContent: "center" }}>
            <Icon name="account" size={34} color={colors.brandPrimary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.h2}>{user?.name}</Text>
            <Text style={styles.muted}>{user?.phone}</Text>
          </View>
          <Button small variant="outline" label={t("edit_profile")} testID="edit-profile-button" onPress={() => router.push("/account/profile")} />
        </Card>
        <Card>
          <ListItem testID="account-language" icon="translate" label="Language" right={<LangToggle />} />
          <ListItem testID="account-offers" icon="ticket-percent-outline" label={t("offers")} onPress={() => router.push("/account/offers")} />
          <ListItem testID="account-referral" icon="gift-outline" label={t("refer_earn")} onPress={() => router.push("/account/referral")} />
          <ListItem testID="account-scheduled" icon="calendar-clock" label="Scheduled rides" onPress={() => router.push("/(tabs)/rides")} />
          <ListItem testID="account-rentals" icon="car-key" label={t("rentals")} onPress={() => router.push("/rentals")} />
        </Card>
        <Card>
          <ListItem testID="account-help" icon="lifebuoy" label={t("help")} onPress={() => router.push("/account/help")} />
          <ListItem testID="account-privacy" icon="shield-lock-outline" label={t("privacy")} onPress={() => router.push("/account/legal?type=privacy")} />
          <ListItem testID="account-terms" icon="file-document-outline" label={t("terms")} onPress={() => router.push("/account/legal?type=terms")} />
          <ListItem testID="account-become-driver" icon="steering" label={t("become_driver")} onPress={() => router.push("/driver/welcome")} />
          <ListItem testID="account-logout" icon="logout" label={t("logout")} danger onPress={() => setConfirm(true)} />
        </Card>
        <Text style={[styles.muted, { textAlign: "center" }]}>{BRAND.name} · {BRAND.tagline}</Text>
      </ScrollView>
      <Sheet visible={confirm} onClose={() => setConfirm(false)} title="Log out of Pahuncho?" testID="logout-sheet">
        <Button testID="confirm-logout-button" label={t("logout")} variant="danger" onPress={async () => { setConfirm(false); await signOut(); router.replace("/welcome"); }} />
        <Button label="Stay logged in" variant="ghost" onPress={() => setConfirm(false)} />
      </Sheet>
    </View>
  );
}
