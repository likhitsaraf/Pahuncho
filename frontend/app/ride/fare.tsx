// Step 3 (Stitch screen 1): backend fare estimate, Now/Schedule, coupon, payment, press & hold to book.
import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";
import { BackHeader, Button, Card, Chip, EmptyState, Field, Icon, money, styles, toast } from "@/src/ui";
import RideMap from "@/src/components/RideMap";
import { SchedulePicker, MIN_LEAD_MIN } from "@/src/components/SchedulePicker";
import { api } from "@/src/services";
import { useBooking } from "@/src/booking";
import { useLang } from "@/src/lang";
import { config } from "@/src/config";

export default function Fare() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { schedule } = useLocalSearchParams<{ schedule?: string }>();
  const b = useBooking();
  const [later, setLater] = useState(!!schedule);
  const [when, setWhen] = useState<Date>(() => new Date(Date.now() + 2 * 3600000));
  const [avail, setAvail] = useState<{ status: string; message: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState<{ amount: number; msg: string } | null>(null);
  const [booking, setBooking] = useState(false);
  const est = b.estimate;

  useEffect(() => {
    if (!later || !b.category) return;
    setAvail(null);
    const t = setTimeout(() => {
      api.rides.scheduleAvailability({ when: when.toISOString(), category_id: b.category!.id, pickup: b.pickup ?? undefined })
        .then(setAvail).catch(() => setAvail({ status: "unknown", message: "Availability will be confirmed by Pahuncho after you schedule." }));
    }, 300);
    return () => clearTimeout(t);
  }, [later, when, b.category, b.pickup]);

  const load = async () => {
    if (!b.pickup || !b.drop || !b.category) return;
    setErr(null);
    b.update({ estimate: null });
    try {
      const e = await api.rides.estimate({ pickup: b.pickup, drop: b.drop, category_id: b.category.id, mode: b.mode, scheduled_for: later ? when.toISOString() : null });
      b.update({ estimate: e });
    } catch (e: any) {
      setErr(e.message);
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [later]);

  const applyCoupon = async () => {
    if (!coupon.trim()) return;
    try {
      const r = await api.promos.validateCoupon(coupon.trim(), est?.estimate_id);
      setDiscount(r.valid ? { amount: r.discount, msg: r.message } : null);
      toast(r.message, r.valid ? "success" : "error");
    } catch (e: any) {
      toast(e.message, "error");
    }
  };

  const book = async () => {
    if (!est || !b.pickup || !b.drop || !b.category) return;
    if (later && when.getTime() < Date.now() + MIN_LEAD_MIN * 60000) return toast(`Pick a time at least ${MIN_LEAD_MIN} minutes from now`, "error");
    setBooking(true);
    try {
      const ride = await api.rides.create({
        estimate_id: est.estimate_id, pickup: b.pickup, drop: b.drop, category_id: b.category.id, mode: b.mode,
        scheduled_for: later ? when.toISOString() : null, coupon_code: discount ? coupon.trim() : undefined, payment_method: "cash", selected_fare: est.fare,
      });
      if (ride.status === "scheduled") {
        toast("Ride scheduled", "success");
        router.replace(`/ride/${ride.id}`);
      } else router.replace(`/ride/live?id=${ride.id}`);
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBooking(false);
    }
  };

  return (
    <View style={styles.screen} testID="fare-screen">
      <BackHeader title={t("choose_fare")} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + 120 }}>
        <Card tone="lavender" testID="booking-summary">
          <Text style={[styles.label, { letterSpacing: 1 }]}>BOOKING SUMMARY</Text>
          <RideMap height={130} pickup={b.pickup} drop={b.drop} />
          <Text style={{ fontWeight: "800", color: colors.onSurface, marginTop: spacing.sm }} numberOfLines={1}>{b.pickup?.name}</Text>
          <Text style={{ fontWeight: "800", color: colors.brandSecondary }} numberOfLines={1}>→ {b.drop?.name}</Text>
          <Text style={styles.muted}>{b.category?.name} · {t(b.mode)}</Text>
        </Card>

        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <Chip testID="when-now" label={t("now")} icon="flash" active={!later} onPress={() => setLater(false)} />
          <Chip testID="when-later" label={t("schedule_later")} icon="calendar-clock" active={later} onPress={() => setLater(true)} />
        </View>
        {later ? (
          <Card testID="schedule-card" style={{ gap: spacing.sm }}>
            <SchedulePicker value={when} onChange={setWhen} />
            <View testID="schedule-availability" style={{ flexDirection: "row", gap: spacing.sm, alignItems: "center" }}>
              <Icon name="rickshaw-electric" size={22} color={avail?.status === "limited" ? colors.warning : colors.success} />
              <Text style={[styles.muted, { flex: 1 }]}>{avail ? avail.message : "Checking E-Rickshaw availability…"}</Text>
            </View>
          </Card>
        ) : null}

        {err ? (
          <EmptyState icon="alert-circle-outline" title="Couldn't get a fare" body={err} action={t("retry")} onAction={load} testID="fare-error" />
        ) : !est ? (
          <Card style={{ alignItems: "center", gap: spacing.sm }}><ActivityIndicator color={colors.brandPrimary} /><Text style={styles.muted}>Getting fare from Pahuncho…</Text></Card>
        ) : (
          <Card testID="fare-card">
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <View>
                <Text style={styles.label}>{t("estimated_fare").toUpperCase()}</Text>
                <Text testID="fare-amount" style={{ fontSize: 40, fontWeight: "900", color: colors.brandPrimary }}>{money(est.fare - (discount?.amount ?? 0))}</Text>
                {discount ? <Text style={{ color: colors.success, fontWeight: "700" }}>−{money(discount.amount)} coupon</Text> : null}
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.label}>{t("pickup_in").toUpperCase()}</Text>
                <Text style={{ fontSize: 22, fontWeight: "800", color: colors.brandSecondary }}>{later ? "Scheduled" : `${est.pickup_eta_min} ${t("min")}`}</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: spacing.lg, marginTop: spacing.sm }}>
              <Text style={styles.muted}><Icon name="map-marker-distance" size={14} /> {est.distance_km} km</Text>
              <Text style={styles.muted}><Icon name="clock-outline" size={14} /> {est.duration_min} {t("min")} trip</Text>
            </View>
            <Text style={[styles.muted, { marginTop: spacing.sm }]}>Final fare is confirmed by Pahuncho at the end of the trip.{config.demoMode ? " (Demo fare — sample only)" : ""}</Text>
          </Card>
        )}

        <Card style={{ gap: spacing.sm }} testID="coupon-card">
          <View style={{ flexDirection: "row", gap: spacing.sm, alignItems: "flex-end" }}>
            <View style={{ flex: 1 }}>
              <Field testID="coupon-input" label={t("coupon")} value={coupon} onChangeText={(v) => setCoupon(v.toUpperCase())} placeholder="PAHUNCHO10" autoCapitalize="characters" />
            </View>
            <Button small testID="apply-coupon-button" label={t("apply")} variant="outline" onPress={applyCoupon} style={{ marginBottom: 5 }} />
          </View>
        </Card>
      </ScrollView>
      <View style={{ position: "absolute", left: spacing.md, right: spacing.md, bottom: insets.bottom + spacing.md }}>
        <Button testID="confirm-booking-button" icon="check-circle-outline" label={later ? "Confirm Schedule" : "Confirm Booking"} disabled={!est} loading={booking} onPress={book} />
      </View>
    </View>
  );
}
