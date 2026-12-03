// Ride completion: final fare (from backend), payment status, rating & feedback.
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { ZoomIn } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { colors, spacing } from "@/src/theme";
import { Badge, Button, Card, Chip, Field, Icon, money, styles, toast } from "@/src/ui";
import { api } from "@/src/services";
import { useBooking } from "@/src/booking";
import { useLang } from "@/src/lang";
import type { Ride } from "@/src/types";

export const payTone = { pending: "orange", paid: "green", failed: "red", refunded: "grey" } as const;

export default function Complete() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { reset } = useBooking();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ride, setRide] = useState<Ride | null>(null);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [tip, setTip] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.rides.get(id).then(setRide).catch((e) => toast(e.message, "error"));
  }, [id]);

  const submit = async () => {
    setBusy(true);
    try {
      if (stars) await api.rides.rate(id, { stars, comment: comment || undefined, tip: tip || undefined });
      toast("Thanks for riding with Pahuncho!", "success");
      reset();
      router.replace("/(tabs)/home");
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  if (!ride) return <View style={[styles.screen, { justifyContent: "center" }]}><ActivityIndicator color={colors.brandPrimary} /></View>;
  return (
    <View style={styles.screen} testID="complete-screen">
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={{ paddingTop: insets.top + spacing.lg, padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
        <Animated.View entering={ZoomIn.springify()} style={{ alignItems: "center", gap: spacing.sm }}>
          <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.success, alignItems: "center", justifyContent: "center" }}>
            <Icon name="check-bold" size={56} color="#FFFFFF" />
          </View>
          <Text style={styles.h1}>{t("ride_completed")}</Text>
          <Text style={styles.muted}>{ride.booking_code}</Text>
        </Animated.View>
        <Card testID="final-fare-card">
          <Text style={styles.label}>{t("final_fare").toUpperCase()}</Text>
          <Text testID="final-fare-amount" style={{ fontSize: 40, fontWeight: "900", color: colors.brandPrimary }}>{money(ride.final_fare ?? ride.estimated_fare)}</Text>
          {(ride.fare_breakdown ?? []).map((l) => (
            <View key={l.label} style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4 }}>
              <Text style={styles.muted}>{l.label}</Text>
              <Text style={styles.body}>{money(l.amount)}</Text>
            </View>
          ))}
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.sm }}>
            <Text style={styles.muted}>{t("payment_status")} · Cash</Text>
            <Badge testID="payment-status-badge" label={ride.payment_status.toUpperCase()} tone={payTone[ride.payment_status]} />
          </View>
          {ride.payment_status === "pending" ? <Text style={[styles.muted, { marginTop: 6 }]}>{t("pay_cash")}.</Text> : null}
        </Card>
        <Card style={{ gap: spacing.sm }}>
          <Text style={[styles.h2, { textAlign: "center" }]}>{t("rate_driver")}</Text>
          <View style={{ flexDirection: "row", justifyContent: "center", gap: 4 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable key={n} testID={`rating-star-${n}`} hitSlop={6} onPress={() => { setStars(n); Haptics.selectionAsync(); }} style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center" }}>
                <Icon name={n <= stars ? "star" : "star-outline"} size={40} color={n <= stars ? colors.brandSecondary : colors.borderStrong} />
              </Pressable>
            ))}
          </View>
          <Field testID="feedback-input" value={comment} onChangeText={setComment} placeholder="Tell us more (optional)" multiline />
          <Text style={styles.label}>Add a tip (optional)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
            {[0, 10, 20, 30].map((v) => <Chip key={v} testID={`tip-${v}`} label={v ? `₹${v}` : "No tip"} active={tip === v} onPress={() => setTip(v)} />)}
          </ScrollView>
        </Card>
        <Button testID="submit-rating-button" label={stars ? t("submit") : t("done")} loading={busy} onPress={submit} />
      </KeyboardAwareScrollView>
    </View>
  );
}
