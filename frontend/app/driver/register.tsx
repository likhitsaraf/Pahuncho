// Driver registration: personal details + vehicle information (2 steps).
import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";
import { BackHeader, Button, Chip, Field, styles, toast } from "@/src/ui";
import { vehicleIcon } from "@/src/components/vehicles";
import { api } from "@/src/services";
import { useAuth } from "@/src/auth";
import type { VehicleCode } from "@/src/types";

export default function DriverRegister() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ name: user?.name ?? "", city: "", address: "", emergency: "", number: "", model: "", color: "" });
  const [vtype, setVtype] = useState<VehicleCode>("toto");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const next = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = "Enter your full name";
    if (f.city.trim().length < 2) e.city = "Enter your town / city";
    else if (/kolkata/i.test(f.city)) e.city = "Pahuncho doesn't operate in Kolkata yet";
    if (f.address.trim().length < 5) e.address = "Enter your address";
    if (!/^[6-9]\d{9}$/.test(f.emergency)) e.emergency = "Enter a valid 10-digit number";
    setErrs(e);
    if (!Object.keys(e).length) setStep(2);
  };
  const submit = async () => {
    const e: Record<string, string> = {};
    if (!/^[A-Z]{2}[ -]?\d{1,2}[ -]?[A-Z]{0,3}[ -]?\d{1,4}$/.test(f.number.trim().toUpperCase())) e.number = "Enter a valid number, e.g. WB 67 A 1234";
    setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await api.driver.register({ name: f.name.trim(), city: f.city.trim(), address: f.address.trim(), emergency_contact: `+91${f.emergency}`,
        vehicle: { type: vtype, number: f.number.trim().toUpperCase(), model: f.model || undefined, color: f.color || undefined } });
      router.replace("/driver/documents");
    } catch (x: any) {
      toast(x.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={styles.screen} testID="driver-register-screen">
      <BackHeader title={`Driver registration · ${step}/2`} onBack={step === 2 ? () => setStep(1) : undefined} />
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.border }}>
          <View style={{ width: step === 1 ? "50%" : "100%", height: 6, borderRadius: 3, backgroundColor: colors.brandSecondary }} />
        </View>
        {step === 1 ? (
          <>
            <Text style={styles.h2}>Personal details</Text>
            <Field testID="driver-name-input" label="Full name (as on licence)" value={f.name} onChangeText={set("name")} error={errs.name} />
            <Field testID="driver-city-input" label="Town / city" value={f.city} onChangeText={set("city")} placeholder="e.g. Bankura" error={errs.city} />
            <Field testID="driver-address-input" label="Address" value={f.address} onChangeText={set("address")} multiline error={errs.address} />
            <Field testID="driver-emergency-input" label="Emergency contact" value={f.emergency} onChangeText={(v) => set("emergency")(v.replace(/\D/g, "").slice(0, 10))} keyboardType="phone-pad" error={errs.emergency}
              left={<Text style={{ fontWeight: "700", marginRight: 8, color: colors.onSurface }}>+91</Text>} />
            <Button testID="driver-next-button" label="Next: vehicle" onPress={next} />
          </>
        ) : (
          <>
            <Text style={styles.h2}>Vehicle information</Text>
            <Text style={styles.label}>Vehicle type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
              {(["toto", "shared_auto", "car", "bike"] as VehicleCode[]).map((v) => (
                <Chip key={v} testID={`driver-vehicle-${v}`} icon={vehicleIcon[v]} label={v === "toto" ? "E-Rickshaw / Toto" : v === "shared_auto" ? "Shared Toto" : v} active={vtype === v} onPress={() => setVtype(v)} />
              ))}
            </ScrollView>
            <Field testID="driver-vehicle-number-input" label="Vehicle number" value={f.number} onChangeText={(v) => set("number")(v.toUpperCase())} autoCapitalize="characters" placeholder="WB 67 A 1234" error={errs.number} />
            <Field testID="driver-vehicle-model-input" label="Model (optional)" value={f.model} onChangeText={set("model")} />
            <Field testID="driver-vehicle-color-input" label="Colour (optional)" value={f.color} onChangeText={set("color")} />
            <Button testID="driver-register-submit" label="Continue to documents" loading={busy} onPress={submit} />
          </>
        )}
      </KeyboardAwareScrollView>
    </View>
  );
}
