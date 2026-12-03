// Rentals: car / truck / bike — separate from Toto rides. Availability from backend config.
import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { ZoomIn } from "react-native-reanimated";
import { colors, spacing } from "@/src/theme";
import { BackHeader, Badge, Button, Card, Chip, EmptyState, Field, Icon, styles } from "@/src/ui";
import { BouncyIcon, vehicleIcon } from "@/src/components/vehicles";
import { api } from "@/src/services";
import type { RentalService, RentalType } from "@/src/types";

const icon = { car: vehicleIcon.car, truck: vehicleIcon.truck, bike: vehicleIcon.bike };

export default function Rentals() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ type?: RentalType }>();
  const [services, setServices] = useState<RentalService[] | null>(null);
  const [type, setType] = useState<RentalType>(params.type ?? "car");
  const [pickup, setPickup] = useState("");
  const [start, setStart] = useState("");
  const [duration, setDuration] = useState("4 hours");
  const [notes, setNotes] = useState("");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  useEffect(() => {
    api.catalog.rentalServices().then(setServices).catch((e) => setLoadErr(e.message));
  }, []);
  const svc = services?.find((s) => s.type === type);

  const submit = async () => {
    const e: Record<string, string> = {};
    if (pickup.trim().length < 3) e.pickup = "Enter a pickup location";
    if (start.trim().length < 3) e.start = "Enter date & time, e.g. 25 Dec, 10 AM";
    setErrs(e);
    if (Object.keys(e).length || !svc) return;
    setBusy(true);
    try {
      const r = await api.catalog.rentalInquiry({ service_id: svc.id, pickup, start_at: start, duration, notes: notes || undefined });
      setDone(r.message);
    } catch (err: any) {
      setErrs({ form: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen} testID="rentals-screen">
      <BackHeader title="Rentals" />
      <View style={{ height: 56, justifyContent: "center" }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.md, alignItems: "center" }}>
          {(["car", "truck", "bike"] as RentalType[]).map((t) => (
            <Chip key={t} testID={`rental-type-${t}`} icon={icon[t]} label={t[0].toUpperCase() + t.slice(1)} active={type === t} onPress={() => { setType(t); setDone(null); }} />
          ))}
        </ScrollView>
      </View>
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
        {loadErr ? <EmptyState icon="wifi-off" title="Couldn't load rentals" body={loadErr} /> : !services ? <ActivityIndicator color={colors.brandPrimary} /> : !svc ? (
          <EmptyState title="Not offered yet" />
        ) : (
          <>
            <Card tone="lavender" style={{ flexDirection: "row", gap: spacing.md, alignItems: "center" }}>
              <BouncyIcon name={icon[type]} size={44} color={colors.brandPrimary} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.h2}>{svc.title}</Text>
                <Text style={styles.muted}>{svc.description}</Text>
                {!svc.enabled ? <Badge label="Coming soon" tone="grey" testID="rental-coming-soon" /> : null}
              </View>
            </Card>
            {done ? (
              <Animated.View entering={ZoomIn}>
                <Card testID="rental-success" style={{ alignItems: "center", gap: spacing.sm }}>
                  <Icon name="check-circle" size={56} color={colors.success} />
                  <Text style={styles.h2}>Inquiry sent</Text>
                  <Text style={[styles.muted, { textAlign: "center" }]}>{done}</Text>
                </Card>
              </Animated.View>
            ) : svc.enabled ? (
              <Card style={{ gap: spacing.md }}>
                <Field testID="rental-pickup-input" label="Pickup location" value={pickup} onChangeText={setPickup} placeholder="Area, landmark" error={errs.pickup} />
                <Field testID="rental-start-input" label="Start date & time" value={start} onChangeText={setStart} placeholder="25 Dec, 10 AM" error={errs.start} />
                <Text style={styles.label}>Duration</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
                  {["4 hours", "8 hours", "1 day", "2+ days"].map((d) => <Chip key={d} testID={`rental-duration-${d.replace(/\W/g, "")}`} label={d} active={duration === d} onPress={() => setDuration(d)} />)}
                </ScrollView>
                <Field testID="rental-notes-input" label="Notes (optional)" value={notes} onChangeText={setNotes} placeholder="Goods type, passengers…" multiline />
                {errs.form ? <Text style={{ color: colors.error }}>{errs.form}</Text> : null}
                <Button testID="rental-submit-button" label="Send inquiry" loading={busy} onPress={submit} />
              </Card>
            ) : null}
          </>
        )}
      </KeyboardAwareScrollView>
    </View>
  );
}
