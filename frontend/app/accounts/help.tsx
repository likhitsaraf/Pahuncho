import React, { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme";
import { BackHeader, Card, EmptyState, Icon, ListItem, SectionTitle, styles } from "@/src/ui";
import { api } from "@/src/services";
import type { SupportInfo } from "@/src/types";

export default function Help() {
  const insets = useSafeAreaInsets();
  const [info, setInfo] = useState<SupportInfo | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(0);
  useEffect(() => {
    api.catalog.support().then(setInfo).catch((e) => setErr(e.message));
  }, []);
  return (
    <View style={styles.screen} testID="help-screen">
      <BackHeader title="Help & Support" />
      {err ? <EmptyState icon="wifi-off" title="Couldn't load help" body={err} /> : !info ? <ActivityIndicator color={colors.brandPrimary} /> : (
        <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
          <Card>
            <SectionTitle title="Contact us" />
            {info.phone || info.whatsapp || info.email ? (
              <>
                {info.phone ? <ListItem testID="support-call" icon="phone" label="Call support" sub={info.phone} onPress={() => Linking.openURL(`tel:${info.phone}`)} /> : null}
                {info.whatsapp ? <ListItem testID="support-whatsapp" icon="whatsapp" label="Chat on WhatsApp" onPress={() => Linking.openURL(`https://wa.me/${info.whatsapp!.replace(/\D/g, "")}`)} /> : null}
                {info.email ? <ListItem testID="support-email" icon="email-outline" label="Email us" sub={info.email} onPress={() => Linking.openURL(`mailto:${info.email}`)} /> : null}
              </>
            ) : (
              <Text style={styles.muted} testID="support-not-configured">Support contact details will appear here once configured by Pahuncho.</Text>
            )}
          </Card>
          <SectionTitle title="FAQs" />
          {info.faqs.map((f, i) => (
            <Pressable key={i} testID={`faq-${i}`} onPress={() => setOpen(open === i ? null : i)}>
              <Card>
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                  <Text style={{ flex: 1, fontWeight: "800", color: colors.onSurface }}>{f.q}</Text>
                  <Icon name={open === i ? "chevron-up" : "chevron-down"} size={22} color={colors.muted} />
                </View>
                {open === i ? <Text style={[styles.body, { marginTop: spacing.sm, color: colors.muted }]}>{f.a}</Text> : null}
              </Card>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
