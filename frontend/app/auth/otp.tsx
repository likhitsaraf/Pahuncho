// OTP verification with resend timer, error, loading and success states.
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import Animated, { ZoomIn } from "react-native-reanimated";
import { colors, spacing } from "@/src/theme";
import { BackHeader, Button, Icon, styles, toast } from "@/src/ui";
import { OtpInput } from "@/src/components/OtpInput";
import { api } from "@/src/services";
import { useAuth } from "@/src/auth";
import { useLang } from "@/src/lang";
import type { Role } from "@/src/types";

export default function Otp() {
  const router = useRouter();
  const { t } = useLang();
  const { signIn } = useAuth();
  const p = useLocalSearchParams<{ phone: string; role: Role; requestId: string; resend?: string }>();
  const [code, setCode] = useState("");
  const [reqId, setReqId] = useState(p.requestId);
  const [left, setLeft] = useState(Number(p.resend ?? 30));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (left <= 0) return;
    const i = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(i);
  }, [left]);

  const verify = async (c = code) => {
    if (c.length !== 6 || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const { user, isNewUser } = await signIn(p.phone, c, reqId, p.role);
      setOk(true);
      setTimeout(() => {
        if (isNewUser || !user.name) router.replace(`/auth/register?role=${p.role}`);
        else router.replace(user.role === "driver" ? "/driver" : "/(tabs)/home");
      }, 700);
    } catch (e: any) {
      setErr(e.message);
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    try {
      const r = await api.auth.requestOtp(p.phone, p.role);
      setReqId(r.request_id);
      setLeft(r.resend_after_sec);
      toast("A new code has been sent", "success");
    } catch (e: any) {
      toast(e.message, "error");
    }
  };

  return (
    <View style={styles.screen} testID="otp-screen">
      <BackHeader title={t("enter_otp")} />
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
        <View style={{ gap: 4 }}>
          <Text style={styles.h2}>Verify your number</Text>
          <Text style={styles.muted}>Enter the 6-digit code sent to {p.phone}</Text>
        </View>
        {ok ? (
          <Animated.View entering={ZoomIn} style={{ alignItems: "center", gap: spacing.sm }} testID="otp-success">
            <Icon name="check-decagram" size={72} color={colors.success} />
            <Text style={styles.h2}>Verified</Text>
          </Animated.View>
        ) : (
          <OtpInput testID="otp-input" length={6} value={code} error={!!err} onChange={(v) => { setCode(v); setErr(null); if (v.length === 6) verify(v); }} />
        )}
        {err ? <Text testID="otp-error" style={{ color: colors.error, textAlign: "center" }}>{err}</Text> : null}
        <Button testID="verify-otp-button" label={t("verify")} loading={busy} disabled={code.length !== 6 || ok} onPress={() => verify()} />
        {left > 0 ? (
          <Text testID="resend-timer" style={[styles.muted, { textAlign: "center" }]}>{t("resend_in")} 0:{String(left).padStart(2, "0")}</Text>
        ) : (
          <Button testID="resend-otp-button" label={t("resend")} variant="ghost" onPress={resend} />
        )}
      </KeyboardAwareScrollView>
    </View>
  );
}
