// Ride details: booking ID, driver, vehicle, places, fares, payment, receipt, track / cancel.
import React, { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";
import { BackHeader, Badge, Button, Card, EmptyState, Sheet, fmtDate, money, styles, toast } from "@/src/ui";
import { DriverCard } from "@/src/components/DriverCard";
import { CancelSheet } from "@/src/components/CancelSheet";
import { api } from "@/src/services";
import { useLang } from "@/src/lang";
import { statusLabel } from "../(tabs)/rides";
import { payTone } from "./complete";
import type { Ride } from "@/src/types";

function Row({ k, v, testID }: { k: string; v: string; testID?: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, gap: spacing.md }}>
      <Text style={styles.muted}>{k}</Text>
      <Text testID={testID} style={{ fontWeight: "700", color: colors.onSurface, flexShrink: 1, textAlign: "right" }}>{v}</Text>
    </View>
  );
}

export default function RideDetails() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ride, setRide] = useState<Ride | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [cancel, setCancel] = useState(false);
  const [receipt, setReceipt] = useState<Awaited<ReturnType<typeof api.rides.receipt>> | null>(null);

  useFocusEffect(useCallback(() => {
    api.rides.get(id).then(setRide).catch((e) => setErr(e.message));
  }, [id]));

  if (err) return <View style={styles.screen}><BackHeader title={t("ride_details")} /><EmptyState icon="alert-circle-outline" title="Couldn't load ride" body={err} /></View>;
  if (!ride) return <View style={styles.screen}><BackHeader title={t("ride_details")} /><ActivityIndicator color={colors.brandPrimary} /></View>;
  const active = ["searching", "driver_assigned", "driver_arriving", "driver_arrived", "in_progress"].includes(ride.status);
  const cancellable = ["scheduled", "searching", "driver_assigned", "driver_arriving", "driver_arrived"].includes(ride.status);

  return (
    <View style={styles.screen} testID="ride-details-screen">
      <BackHeader title={t("ride_details")} right={<Badge label={statusLabel[ride.status].text} tone={statusLabel[ride.status].tone} testID="details-status" />} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
        <Card>
          <Row k="Booking ID" v={ride.booking_code} testID="details-booking-code" />
          <Row k={ride.scheduled_for ? "Scheduled for" : "Booked on"} v={fmtDate(ride.scheduled_for ?? ride.created_at)} />
          <Row k="Vehicle" v={`${ride.category_name ?? ride.category_id} · ${t(ride.mode)}`} />
          {ride.distance_km ? <Row k={t("distance")} v={`${ride.distance_km} km`} /> : null}
        </Card>
        <Card>
          <Text style={styles.label}>{t("pickup").toUpperCase()}</Text>
          <Text style={[styles.body, { fontWeight: "700", marginBottom: spacing.sm }]}>{ride.pickup.name}</Text>
          <Text style={styles.label}>{t("destination").toUpperCase()}</Text>
          <Text style={[styles.body, { fontWeight: "700" }]}>{ride.drop.name}</Text>
        </Card>
        {ride.driver ? <DriverCard name={ride.driver.name} vehicle={ride.driver.vehicle_number} rating={ride.driver.rating} phone={ride.driver.phone} whatsapp={ride.driver.whatsapp} /> : null}
        <Card>
          <Row k={t("estimated_fare")} v={money(ride.estimated_fare)} />
          <Row k={t("final_fare")} v={money(ride.final_fare)} testID="details-final-fare" />
          {ride.cancellation_charge ? <Row k="Cancellation charge" v={money(ride.cancellation_charge)} /> : null}
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 6 }}>
            <Text style={styles.muted}>{t("payment_status")}</Text>
            <Badge label={ride.payment_status.toUpperCase()} tone={payTone[ride.payment_status]} testID="details-payment-status" />
          </View>
          {ride.cancel_reason ? <Row k="Cancel reason" v={ride.cancel_reason} /> : null}
        </Card>
        {active ? <Button testID="details-track-button" icon="map-marker-path" label="Track ride" onPress={() => router.push(`/ride/live?id=${ride.id}`)} /> : null}
        {ride.status === "completed" ? (
          <Button testID="details-receipt-button" variant="outline" icon="receipt" label="View receipt"
            onPress={() => api.rides.receipt(ride.id).then(setReceipt).catch((e) => toast(e.message, "error"))} />
        ) : null}
        {cancellable ? <Button testID="details-cancel-button" variant="danger" label={t("cancel_ride")} onPress={() => setCancel(true)} /> : null}
      </ScrollView>
      <CancelSheet ride={ride} visible={cancel} onClose={() => setCancel(false)} onCancelled={setRide} />
      <Sheet visible={!!receipt} onClose={() => setReceipt(null)} title="Receipt" testID="receipt-sheet">
        {receipt ? (
          <View>
            <Row k="Booking ID" v={receipt.booking_code} />
            <Row k="Issued" v={fmtDate(receipt.issued_at)} />
            {receipt.lines.map((l) => <Row key={l.label} k={l.label} v={money(l.amount)} />)}
            <View style={{ height: 1, backgroundColor: colors.divider, marginVertical: spacing.sm }} />
            <Row k="Total" v={money(receipt.total)} testID="receipt-total" />
            <Row k={t("payment_status")} v={receipt.payment_status.toUpperCase()} />
          </View>
        ) : null}
        <Button label={t("done")} onPress={() => setReceipt(null)} />
      </Sheet>
    </View>
  );
}
