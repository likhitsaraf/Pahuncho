// Mobile number entry → backend sends OTP.
import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";
import { BackHeader, Button, Field, Icon, Logo, styles } from "@/src/ui";
import { api } from "@/src/services";
import { useLang } from "@/src/lang";
import { config } from "@/src/config";
import type { Role } from "@/src/types";

export default function Login() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { role = "passenger" } = useLocalSearchParams<{ role?: Role }>();
  const [phone, setPhone] = useState("");
  const [agree, setAgree] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const valid = /^[6-9]\d{9}$/.test(phone);

  const send = async () => {
    if (!valid) return setErr("Enter a valid 10-digit Indian mobile number");
    setErr(null);
    setBusy(true);
    try {
      const full = `+91${phone}`;
      const r = await api.auth.requestOtp(full, role);
      router.push({ pathname: "/auth/otp", params: { phone: full, role, requestId: r.request_id, resend: String(r.resend_after_sec) } });
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen} testID="login-screen">
      <BackHeader title={role === "driver" ? "Driver login" : t("login")} />
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: insets.bottom + spacing.lg }}>
        <View style={{ alignItems: "center" }}>
          <Logo size={110} />
        </View>
        <View style={{ gap: 4 }}>
          <Text style={styles.h1}>{role === "driver" ? "Drive with Pahuncho" : "Welcome to Pahuncho"}</Text>
          <Text style={styles.muted}>We&apos;ll send a one-time code to verify your number.</Text>
        </View>
        <Field
          testID="phone-input"
          label={t("phone_number")}
          value={phone}
          onChangeText={(v) => setPhone(v.replace(/\D/g, "").slice(0, 10))}
          keyboardType="phone-pad"
          placeholder="98XXXXXXXX"
          maxLength={10}
          error={err}
          left={<Text style={{ fontSize: 16, fontWeight: "700", color: colors.onSurface, marginRight: 8 }}>🇮🇳 +91</Text>}
          returnKeyType="done"
          onSubmitEditing={send}
        />
        <Pressable testID="terms-checkbox" onPress={() => setAgree(!agree)} style={{ flexDirection: "row", gap: 10, alignItems: "center", minHeight: 44 }}>
          <Icon name={agree ? "checkbox-marked" : "checkbox-blank-outline"} size={24} color={colors.brandPrimary} />
          <Text style={[styles.muted, { flex: 1 }]}>
            I agree to the{" "}
            <Text style={{ color: colors.brandPrimary, fontWeight: "700" }} onPress={() => router.push("/account/legal?type=terms")}>Terms</Text> and{" "}
            <Text style={{ color: colors.brandPrimary, fontWeight: "700" }} onPress={() => router.push("/account/legal?type=privacy")}>Privacy Policy</Text>
          </Text>
        </Pressable>
        <Button testID="send-otp-button" label={t("send_otp")} onPress={send} loading={busy} disabled={!valid || !agree} />
        {config.demoMode ? <Text style={[styles.muted, { textAlign: "center" }]} testID="demo-otp-hint">Demo mode: no SMS is sent. Use code 123456.</Text> : null}
      </KeyboardAwareScrollView>
    </View>
  );
}
