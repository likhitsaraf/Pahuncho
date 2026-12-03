// Driver details card with call + WhatsApp chat.
import React from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { colors, spacing } from "../theme";
import { Card, Icon, IconName, toast } from "../ui";
import { useLang } from "../lang";

export function ContactButtons({ phone, whatsapp, testPrefix = "driver" }: { phone?: string; whatsapp?: string; testPrefix?: string }) {
  const open = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      toast("Couldn't open this on your device", "error");
    }
  };
  const wa = (whatsapp ?? phone ?? "").replace(/\D/g, "");
  return (
    <View style={{ flexDirection: "row", gap: spacing.sm }}>
      <Round testID={`${testPrefix}-call-button`} icon="phone" bg={colors.accentMint} onPress={() => phone && open(`tel:${phone}`)} />
      <Round testID={`${testPrefix}-whatsapp-button`} icon="whatsapp" bg="#25D366" onPress={() => wa && open(`https://wa.me/${wa}`)} />
    </View>
  );
}

function Round({ icon, bg, onPress, testID }: { icon: IconName; bg: string; onPress: () => void; testID: string }) {
  return (
    <Pressable testID={testID} onPress={onPress} style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, backgroundColor: bg, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 })}>
      <Icon name={icon} size={22} color="#FFFFFF" />
    </Pressable>
  );
}

export function DriverCard({ name, vehicle, eta, rating, phone, whatsapp }: {
  name: string; vehicle: string; eta?: number; rating?: number; phone?: string; whatsapp?: string;
}) {
  const { t } = useLang();
  return (
    <Card testID="driver-card">
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" }}>
          <Icon name="account" size={30} color={colors.brandSecondary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text testID="driver-name" style={{ fontSize: 17, fontWeight: "800", color: colors.onSurface }}>{name}</Text>
          <Text testID="driver-vehicle-number" style={{ fontSize: 15, fontWeight: "700", color: colors.brandPrimary, letterSpacing: 1 }}>{vehicle}</Text>
          {eta !== undefined ? (
            <Text testID="driver-eta" style={{ color: colors.accentMint, fontWeight: "700" }}>{t("arriving_in")} {eta} {t("min")}{rating ? `  ·  ★ ${rating}` : ""}</Text>
          ) : null}
        </View>
        <ContactButtons phone={phone} whatsapp={whatsapp} />
      </View>
    </Card>
  );
}
