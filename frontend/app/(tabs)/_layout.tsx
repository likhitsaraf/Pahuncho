import React from "react";
import { Platform } from "react-native";
import { Redirect, Tabs } from "expo-router";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import Icon from "@react-native-vector-icons/material-design-icons";
import { usesNativeTabs } from "@/src/navigation";
import { colors } from "@/src/theme";
import { useAuth } from "@/src/auth";
import { useLang } from "@/src/lang";

export default function TabsLayout() {
  const { user, loading } = useAuth();
  const { t } = useLang();
  if (!loading && (!user || user.role !== "passenger")) return <Redirect href="/welcome" />;

  if (usesNativeTabs) {
    return (
      <NativeTabs tintColor={colors.brandPrimary}>
        <NativeTabs.Trigger name="home">
          <NativeTabs.Trigger.Icon sf="house.fill" />
          <NativeTabs.Trigger.Label>{t("home")}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="services">
          <NativeTabs.Trigger.Icon sf="square.grid.2x2.fill" />
          <NativeTabs.Trigger.Label>{t("services")}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="rides">
          <NativeTabs.Trigger.Icon sf="clock.arrow.circlepath" />
          <NativeTabs.Trigger.Label>{t("recent_ride")}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="account">
          <NativeTabs.Trigger.Icon sf="person.crop.circle.fill" />
          <NativeTabs.Trigger.Label>{t("account")}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    );
  }

  const icon = (n: React.ComponentProps<typeof Icon>["name"]) => {
    const TabIcon = ({ color, size }: { color: any; size: number }) => <Icon name={n} color={color} size={size} />;
    return TabIcon;
  };
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brandPrimary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surfaceSecondary, borderTopColor: colors.border, ...(Platform.OS === "web" ? { height: 64 } : {}) },
        tabBarItemStyle: { alignSelf: "center" },
        tabBarLabelStyle: { fontWeight: "700", fontSize: 11 },
      }}
    >
      <Tabs.Screen name="home" options={{ title: t("home"), tabBarIcon: icon("home-variant"), tabBarButtonTestID: "tab-home" }} />
      <Tabs.Screen name="services" options={{ title: t("services"), tabBarIcon: icon("view-grid"), tabBarButtonTestID: "tab-services" }} />
      <Tabs.Screen name="rides" options={{ title: t("recent_ride"), tabBarIcon: icon("history"), tabBarButtonTestID: "tab-rides" }} />
      <Tabs.Screen name="account" options={{ title: t("account"), tabBarIcon: icon("account-circle"), tabBarButtonTestID: "tab-account" }} />
    </Tabs>
  );
}
