// Header with hamburger menu, logo and language switch + slide-in side menu.
import React, { useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { SlideInLeft } from "react-native-reanimated";
import { colors, radius, spacing } from "../theme";
import { Icon, IconName, LangToggle, ListItem, Logo, styles } from "../ui";
import { useAuth } from "../auth";
import { useLang } from "../lang";
import { BRAND } from "../config";

export function AppHeader() {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ paddingTop: insets.top + 10, paddingHorizontal: spacing.md, paddingBottom: spacing.sm, flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.surface }}>
      <Pressable testID="menu-button" onPress={() => setOpen(true)} style={styles.iconBtn}>
        <Icon name="menu" size={24} color={colors.onSurface} />
      </Pressable>
      <Logo size={50} />
      <LangToggle />
      <SideMenu open={open} onClose={() => setOpen(false)} />
    </View>
  );
}

function SideMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const { t } = useLang();
  const go = (href: string) => {
    onClose();
    router.push(href as any);
  };
  const items: { icon: IconName; label: string; href: string; id: string }[] = [
    { id: "profile", icon: "account-circle-outline", label: t("profile"), href: "/account/profile" },
    { id: "rides", icon: "history", label: t("recent_ride"), href: "/(tabs)/rides" },
    { id: "schedule", icon: "calendar-clock", label: t("schedule_later"), href: "/ride/search?schedule=1" },
    { id: "rentals", icon: "car-key", label: t("rentals"), href: "/rentals" },
    { id: "offers", icon: "ticket-percent-outline", label: t("offers"), href: "/account/offers" },
    { id: "refer", icon: "gift-outline", label: t("refer_earn"), href: "/account/referral" },
    { id: "help", icon: "lifebuoy", label: t("help"), href: "/account/help" },
    { id: "privacy", icon: "shield-lock-outline", label: t("privacy"), href: "/account/legal?type=privacy" },
    { id: "terms", icon: "file-document-outline", label: t("terms"), href: "/account/legal?type=terms" },
    { id: "driver", icon: "steering", label: "Drive & Earn with Pahuncho", href: "/driver/welcome" },
  ];
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <Animated.View entering={SlideInLeft.duration(250)} testID="side-menu"
          style={{ width: "82%", maxWidth: 340, backgroundColor: colors.surface, paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md, borderTopRightRadius: radius.lg, borderBottomRightRadius: radius.lg }}>
          <View style={{ paddingHorizontal: spacing.lg, gap: 4 }}>
            <Logo size={70} />
            <Text style={{ fontSize: 18, fontWeight: "800", color: colors.onSurface, marginTop: spacing.sm }}>{user?.name ?? "Pahuncho rider"}</Text>
            <Text style={styles.muted}>{user?.phone}</Text>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
            {items.map((i) => (
              <ListItem key={i.id} testID={`menu-${i.id}`} icon={i.icon} label={i.label} onPress={() => go(i.href)} />
            ))}
            <ListItem testID="menu-logout" icon="logout" label={t("logout")} danger onPress={async () => { onClose(); await signOut(); router.replace("/welcome"); }} />
            <Text style={[styles.muted, { marginTop: spacing.md }]}>{BRAND.tagline}</Text>
          </ScrollView>
        </Animated.View>
        <Pressable testID="side-menu-backdrop" style={{ flex: 1, backgroundColor: "rgba(31,22,48,0.45)" }} onPress={onClose} />
      </View>
    </Modal>
  );
}
