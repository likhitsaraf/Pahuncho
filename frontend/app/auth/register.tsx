// Account setup after first OTP login.
import React, { useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { spacing } from "@/src/theme";
import { BackHeader, Button, Chip, Field, styles } from "@/src/ui";
import { api } from "@/src/services";
import { useAuth } from "@/src/auth";
import { useLang } from "@/src/lang";

export default function Register() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { user, setUser } = useAuth();
  const { role = "passenger" } = useLocalSearchParams<{ role?: string }>();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState((user?.phone ?? "").replace(/^\+91/, ""));
  const [gender, setGender] = useState<"male" | "female" | null>(null);
  const [errs, setErrs] = useState<{ name?: string; phone?: string; email?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const e: typeof errs = {};
    if (name.trim().length < 2) e.name = "Please enter your full name";
    if (!/^[6-9]\d{9}$/.test(phone)) e.phone = "Enter your 10-digit mobile number";
    if (email && !/^\S+@\S+\.\S+$/.test(email)) e.email = "Enter a valid email";
    setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const u = await api.auth.register({ name: name.trim(), email: email || undefined, gender: gender ?? undefined });
      setUser(u);
      router.replace(role === "driver" ? "/driver" : "/auth/location");
    } catch (err: any) {
      setErrs({ form: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen} testID="register-screen">
      <BackHeader title={t("register")} onBack={() => router.replace("/welcome")} />
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
        <Text style={styles.h2}>{role === "driver" ? "Tell us about you" : "Set up your account"}</Text>
        <Field testID="name-input" label={`${t("full_name")} *`} value={name} onChangeText={setName} placeholder="e.g. Ananya Das" error={errs.name} autoCapitalize="words" />
        <Field testID="email-input" label={t("email_optional")} value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" error={errs.email} />
        <Field testID="register-phone-input" label={`${t("phone_number")} *`} value={phone} editable={!user?.phone} onChangeText={(v) => setPhone(v.replace(/\D/g, "").slice(0, 10))} keyboardType="phone-pad" error={errs.phone}
          left={<Text style={{ fontSize: 16, fontWeight: "700", marginRight: 8 }}>+91</Text>} />
        <Text style={styles.label}>Gender (optional)</Text>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          {(["male", "female"] as const).map((g) => (
            <Chip key={g} testID={`gender-${g}`} icon={g === "male" ? "gender-male" : "gender-female"} label={g === "male" ? "Male" : "Female"} active={gender === g} onPress={() => setGender(gender === g ? null : g)} />
          ))}
        </View>
        {errs.form ? <Text style={{ color: "#D93636" }}>{errs.form}</Text> : null}
        <Button testID="register-submit-button" label={t("continue")} onPress={submit} loading={busy} />
      </KeyboardAwareScrollView>
    </View>
  );
}
