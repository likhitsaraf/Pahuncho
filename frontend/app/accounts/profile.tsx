import React, { useState } from "react";
import { Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";
import { BackHeader, Button, Card, Field, Icon, styles, toast } from "@/src/ui";
import { api } from "@/src/services";
import { useAuth } from "@/src/auth";
import { useLang } from "@/src/lang";

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { user, setUser } = useAuth();
  const { t } = useLang();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [err, setErr] = useState<{ name?: string; email?: string }>({});
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const e: typeof err = {};
    if (name.trim().length < 2) e.name = "Please enter your name";
    if (email && !/^\S+@\S+\.\S+$/.test(email)) e.email = "Enter a valid email";
    setErr(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      setUser(await api.auth.updateProfile({ name: name.trim(), email: email || undefined }));
      toast("Profile updated", "success");
    } catch (x: any) {
      toast(x.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={styles.screen} testID="profile-screen">
      <BackHeader title={t("profile")} />
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
        <Card style={{ alignItems: "center", gap: spacing.sm }}>
          <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: colors.surfaceTertiary, alignItems: "center", justifyContent: "center" }}>
            <Icon name="account" size={48} color={colors.brandPrimary} />
          </View>
          <Text style={styles.h2}>{user?.name}</Text>
          <Text style={styles.muted}>{user?.phone}</Text>
        </Card>
        <Field testID="profile-name-input" label={t("full_name")} value={name} onChangeText={setName} error={err.name} />
        <Field testID="profile-email-input" label={t("email_optional")} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" error={err.email} />
        <Field label={t("phone_number")} value={user?.phone} editable={false} />
        <Text style={styles.muted}>To change your mobile number, contact support.</Text>
        <Button testID="profile-save-button" label={t("save")} loading={busy} onPress={save} />
      </KeyboardAwareScrollView>
    </View>
  );
}
