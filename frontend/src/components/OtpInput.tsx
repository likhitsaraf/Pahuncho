// OTP boxes backed by a single hidden TextInput (works with SMS autofill).
import React, { useRef } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { colors, radius } from "../theme";

export function OtpInput({ length, value, onChange, error, testID, autoFocus = true }: {
  length: number; value: string; onChange: (v: string) => void; error?: boolean; testID?: string; autoFocus?: boolean;
}) {
  const ref = useRef<any>(null);
  return (
    <Pressable onPress={() => ref.current?.focus()} style={{ flexDirection: "row", gap: 10, justifyContent: "center" }}>
      {Array.from({ length }).map((_, i) => {
        const filled = !!value[i];
        const focus = i === Math.min(value.length, length - 1);
        return (
          <View key={i} style={{ width: length > 4 ? 46 : 58, height: 58, borderRadius: radius.sm, backgroundColor: colors.surfaceSecondary, borderWidth: 2,
            borderColor: error ? colors.error : focus ? colors.brandPrimary : filled ? colors.borderStrong : colors.border, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 24, fontWeight: "800", color: colors.onSurface }}>{value[i] ?? ""}</Text>
          </View>
        );
      })}
      <TextInput
        ref={ref}
        testID={testID}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, "").slice(0, length))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={length}
        autoFocus={autoFocus}
        style={{ position: "absolute", width: "100%", height: "100%", opacity: 0.02 }}
      />
    </Pressable>
  );
}
