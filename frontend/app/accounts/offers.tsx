// Offers & coupons (discounts are validated by the backend).
import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/src/theme";
import { BackHeader, Button, Card, EmptyState, Field, SectionTitle, fmtDate, styles, toast } from "@/src/ui";
import { api } from "@/src/services";
import type { CouponResult, Offer } from "@/src/types";

export default function Offers() {
  const insets = useSafeAreaInsets();
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [res, setRes] = useState<CouponResult | null>(null);
  useEffect(() => {
    api.promos.offers().then(setOffers).catch((e) => setErr(e.message));
  }, []);
  const check = async () => {
    try {
      setRes(await api.promos.validateCoupon(code.trim()));
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  return (
    <View style={styles.screen} testID="offers-screen">
      <BackHeader title="Offers" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
        <Card style={{ gap: spacing.sm }}>
          <Field testID="offers-coupon-input" label="Have a coupon?" value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="Enter code" autoCapitalize="characters" />
          <Button small testID="offers-check-button" label="Check coupon" variant="outline" disabled={!code.trim()} onPress={check} />
          {res ? <Text testID="offers-coupon-result" style={{ color: res.valid ? colors.success : colors.error, fontWeight: "700" }}>{res.message}</Text> : null}
        </Card>
        <SectionTitle title="Available offers" />
        {err ? <EmptyState icon="wifi-off" title="Couldn't load offers" body={err} /> : !offers ? <ActivityIndicator color={colors.brandPrimary} /> : offers.length === 0 ? (
          <EmptyState icon="ticket-percent-outline" title="No offers right now" />
        ) : offers.map((o) => (
          <Card key={o.id} testID={`offer-${o.id}`} style={{ flexDirection: "row", gap: spacing.md, alignItems: "center" }}>
            <View style={{ backgroundColor: colors.brandSecondary, borderRadius: radius.sm, padding: spacing.sm, minWidth: 76, alignItems: "center" }}>
              <Text style={{ color: colors.onBrandSecondary, fontWeight: "900" }}>{o.discount_text}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontWeight: "800", color: colors.onSurface }}>{o.title}</Text>
              <Text style={styles.muted}>{o.description}</Text>
              <Text style={styles.muted}>Valid till {fmtDate(o.valid_until)}</Text>
            </View>
            <Button small variant="ghost" label={o.code} testID={`copy-offer-${o.id}`} onPress={async () => { await Clipboard.setStringAsync(o.code); toast("Code copied", "success"); }} />
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}
