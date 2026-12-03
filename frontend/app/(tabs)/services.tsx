import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/src/theme";
import { Card, Icon, IconName, SectionTitle, shadow, styles } from "@/src/ui";
import { BouncyIcon, FloatingArt, vehicleIcons } from "@/src/components/vehicles";
import type { VehicleCode } from "@/src/types";
import { useLang } from "@/src/lang";
import { usesNativeTabs } from "@/src/navigation";

function Tile({ icon, image, title, sub, onPress, testID, tone, disabled }: {
  icon?: IconName; image?: VehicleCode; title: string; sub: string; onPress?: () => void; testID: string; tone: string; disabled?: boolean;
}) {
  return (
    <Pressable testID={testID} onPress={onPress} disabled={disabled} style={({ pressed }) => ({ width: "48%", flexGrow: 1, padding: spacing.md, borderRadius: radius.md, backgroundColor: disabled ? colors.disabled : colors.surfaceSecondary, gap: 6, opacity: pressed ? 0.75 : 1, ...(disabled ? {} : shadow) })}>
      {image ? (
        <View style={{ width: "100%", aspectRatio: 1.25, alignItems: "center" }}><FloatingArt source={vehicleIcons[image]!} width={"100%"} height={"100%"} testID={`${testID}-image`} /></View>
      ) : (
        <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: disabled ? colors.surfaceSecondary : tone, alignItems: "center", justifyContent: "center" }}>
          {disabled ? <Icon name={icon!} size={28} color={colors.onDisabled} /> : <BouncyIcon name={icon!} size={28} color={colors.brandPrimary} />}
        </View>
      )}
      <Text style={{ fontWeight: "800", fontSize: 15, color: disabled ? colors.onDisabled : colors.onSurface }}>{title}</Text>
      <Text style={styles.muted}>{sub}</Text>
    </Pressable>
  );
}

export default function Services() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
  const { t } = useLang();
  return (
    <View style={styles.screen} testID="services-screen">
      <View style={{ paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.md, paddingBottom: spacing.sm }}>
        <Text style={styles.h1}>{t("services")}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.lg, paddingBottom: bottomChrome + spacing.lg }}>
        <View>
          <SectionTitle title="Rides" />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
            <Tile testID="service-toto" image="toto" title="E-Rickshaw / Toto" sub="Private ride, book now" tone={colors.brandTertiary} onPress={() => router.push("/ride/search?category=toto")} />
            <Tile testID="service-shared-toto" image="shared_auto" title="Shared Toto" sub="Share & save" tone={colors.brandTertiary} onPress={() => router.push("/ride/search?category=shared_auto")} />
            <Tile testID="service-schedule" icon="calendar-clock" title={t("schedule_later")} sub="Pick a date & time" tone={colors.surfaceTertiary} onPress={() => router.push("/ride/search?schedule=1")} />
          </View>
        </View>
        <View>
          <SectionTitle title="Rentals – Coming Soon" />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }} testID="rentals-coming-soon">
            <Tile disabled testID="service-rent-car" icon="car-side" title="Car Rental" sub="Coming soon" tone={colors.surfaceTertiary} />
            <Tile disabled testID="service-rent-truck" icon="truck-outline" title="Truck Rental" sub="Coming soon" tone={colors.brandTertiary} />
            <Tile disabled testID="service-rent-bike" icon="motorbike" title="Bike Rental" sub="Coming soon" tone={colors.brandTertiary} />
          </View>
        </View>
        <View>
          <SectionTitle title={t("offers")} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
            <Tile testID="service-offers" icon="ticket-percent-outline" title={t("offers")} sub="Coupons & rewards" tone={colors.surfaceTertiary} onPress={() => router.push("/account/offers")} />
          </View>
        </View>
        <Pressable testID="service-become-driver" onPress={() => router.push("/driver/welcome")}>
          <Card style={{ backgroundColor: colors.brandPrimary, flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <Icon name="steering" size={36} color={colors.brandSecondary} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.onBrandPrimary, fontSize: 17, fontWeight: "800" }}>Drive & Earn with Pahuncho</Text>
              <Text style={{ color: colors.onBrandPrimary, opacity: 0.85, marginTop: 4, lineHeight: 20 }}>Become a part of Pahuncho & earn with your Toto rides.</Text>

            </View>
            <Icon name="chevron-right" size={26} color={colors.onBrandPrimary} />
          </Card>
        </Pressable>
        <Pressable testID="service-refer" onPress={() => router.push("/account/referral")}>
          <Card tone="orange" style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <Icon name="gift-outline" size={32} color={colors.brandSecondary} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "800", fontSize: 16, color: colors.onSurface }}>{t("refer_earn")}</Text>
              <Text style={styles.muted}>Invite friends to Pahuncho</Text>
            </View>
          </Card>
        </Pressable>
      </ScrollView>
    </View>
  );
}
