// Animated vehicle tiles + Toto illustration.
import React, { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle, Path, Rect, Ellipse } from "react-native-svg";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming, ZoomIn } from "react-native-reanimated";
import { Image } from "expo-image";
import { colors, radius, spacing } from "../theme";
import { Icon, IconName, shadow } from "../ui";
import type { VehicleCode } from "../types";

export const vehicleIcon: Record<VehicleCode | "truck" | "schedule", IconName> = {
  toto: "rickshaw-electric",
  shared_auto: "rickshaw",
  car: "car-hatchback",
  bike: "motorbike",
  bus: "bus-side",
  truck: "truck-outline",
  schedule: "calendar-clock",
};

// Supplied 3D vehicle artwork (black studio background, shown inside dark rounded tiles — never stretched).
export const vehicleImages: Partial<Record<VehicleCode | "hero", number>> = {
  toto: require("../../assets/images/vehicles/toto.jpg"),
  shared_auto: require("../../assets/images/vehicles/toto.jpg"),
  car: require("../../assets/images/vehicles/car.jpg"),
  bike: require("../../assets/images/vehicles/bike.jpg"),
  bus: require("../../assets/images/vehicles/bus.jpg"),
  hero: require("../../assets/images/vehicles/hero-toto.jpg"),
};
// Flat purple/orange tile illustrations (transparent PNG) used on Home "Choose your ride" and Services.
export const vehicleIcons: Partial<Record<VehicleCode, number>> = {
  toto: require("../../assets/images/vehicles/art-toto.png"),
  shared_auto: require("../../assets/images/vehicles/art-toto.png"),
  car: require("../../assets/images/vehicles/art-car.png"),
  bike: require("../../assets/images/vehicles/art-bike.png"),
  bus: require("../../assets/images/vehicles/art-bus.png"),
};
const HERO = require("../../assets/images/vehicles/hero-erickshaw.png");

// Animated vehicle illustration with fade/scale entrance + gentle float (respects reduced motion).
export function FloatingArt({ source, width, height, enabled = true, delay = 0, testID, amp = 3 }: {
  source: number; width: number | string; height: number | string; enabled?: boolean; delay?: number; testID?: string; amp?: number;
}) {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (reduce || !enabled) return;
    y.value = withDelay(delay, withRepeat(withSequence(withTiming(-amp, { duration: 1500, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.quad) })), -1));
  }, [y, delay, reduce, enabled, amp]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View entering={reduce ? undefined : ZoomIn.delay(delay).duration(450)} testID={testID} style={{ width: width as any, height: height as any, opacity: enabled ? 1 : 0.45 }}>
      <Animated.View style={[{ flex: 1 }, st]}>
        <Image source={source} style={{ width: "100%", height: "100%" }} contentFit="contain" transition={200} />
      </Animated.View>
    </Animated.View>
  );
}

export function HeroVehicle({ size, testID }: { size: number; testID?: string }) {
  return <FloatingArt source={HERO} width={size} height={size} amp={6} testID={testID} />;
}

export const VEHICLE_BG = "#000000"; // matches the artwork background in every theme

export function VehicleImage({ code, width, height, enabled = true, delay = 0, float = true, testID, radiusPx }: {
  code: VehicleCode | "hero"; width: number; height: number; enabled?: boolean; delay?: number; float?: boolean; testID?: string; radiusPx?: number;
}) {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (reduce || !float || !enabled) return;
    y.value = withDelay(delay, withRepeat(withSequence(withTiming(-3, { duration: 1400, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.quad) })), -1));
  }, [y, delay, reduce, float, enabled]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View entering={reduce ? undefined : ZoomIn.delay(delay).duration(450)} testID={testID}
      style={{ width, height, borderRadius: radiusPx ?? radius.md, backgroundColor: VEHICLE_BG, overflow: "hidden", opacity: enabled ? 1 : 0.45 }}>
      <Animated.View style={[{ flex: 1 }, st]}>
        <Image source={vehicleImages[code]} style={{ width: "100%", height: "100%" }} contentFit="contain" transition={250} />
      </Animated.View>
    </Animated.View>
  );
}

export function BouncyIcon({ name, size = 30, color, delay = 0 }: { name: IconName; size?: number; color: string; delay?: number }) {
  const y = useSharedValue(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    y.value = withDelay(delay, withRepeat(withSequence(withTiming(-4, { duration: 420, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 420 }), withTiming(0, { duration: 1400 })), -1));
  }, [y, delay, reduce]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View style={st}>
      <Icon name={name} size={size} color={color} />
    </Animated.View>
  );
}

export function VehicleTile({ code, label, enabled, active, onPress, delay, testID, badge }: {
  code: keyof typeof vehicleIcon; label: string; enabled: boolean; active?: boolean; onPress?: () => void; delay?: number; testID?: string; badge?: string;
}) {
  const bg = !enabled ? colors.disabled : active ? colors.brandSecondary : colors.surfaceTertiary;
  const fg = !enabled ? colors.onDisabled : active ? colors.onBrandSecondary : colors.brandPrimary;
  const img = code !== "truck" && code !== "schedule" ? vehicleIcons[code] : undefined;
  return (
    <Pressable testID={testID} onPress={onPress} style={({ pressed }) => ({ width: 92, alignItems: "center", gap: 6, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
      {img ? (
        <View style={{ borderRadius: radius.md + 2, borderWidth: 2, borderColor: active ? colors.brandSecondary : "transparent" }}>
          <FloatingArt source={img} width={80} height={80} enabled={enabled} delay={delay} testID={`${testID}-image`} />
        </View>
      ) : (
        <View style={[{ width: 80, height: 80, borderRadius: radius.md, backgroundColor: bg, alignItems: "center", justifyContent: "center" }, active ? shadow : null]}>
          {enabled ? <BouncyIcon name={vehicleIcon[code]} color={fg} delay={delay} /> : <Icon name={vehicleIcon[code]} size={30} color={fg} />}
        </View>
      )}
      <Text style={{ fontSize: 13, fontWeight: "700", color: enabled ? colors.onSurface : colors.muted, textAlign: "center", lineHeight: 16 }} numberOfLines={2}>{label}</Text>
      {badge ? <Text style={{ fontSize: 10, color: colors.muted, fontWeight: "700", marginTop: -4 }}>{badge}</Text> : null}
    </Pressable>
  );
}

// Stylised e-rickshaw / Toto in logo colours (orange + black).
export function TotoArt({ size = 220 }: { size?: number }) {
  const bob = useSharedValue(0);
  useEffect(() => {
    bob.value = withRepeat(withSequence(withTiming(-6, { duration: 600 }), withTiming(0, { duration: 600 })), -1);
  }, [bob]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));
  return (
    <View style={{ alignItems: "center" }}>
      <Animated.View style={st}>
        <Svg width={size} height={size * 0.75} viewBox="0 0 220 165">
          <Path d="M40 40 Q40 18 64 18 L150 18 Q176 18 180 44 L190 110 L30 110 Z" fill="#1F1630" />
          <Rect x={50} y={28} width={44} height={46} rx={8} fill="#FFF8EC" />
          <Rect x={102} y={28} width={36} height={46} rx={8} fill="#FFF8EC" />
          <Path d="M146 28 L170 28 Q176 30 178 44 L182 74 L146 74 Z" fill="#CFE7FF" />
          <Path d="M30 84 L190 84 L192 112 Q192 122 182 122 L38 122 Q28 122 28 112 Z" fill="#F26B0F" />
          <Rect x={60} y={92} width={60} height={8} rx={4} fill="#FFFFFF" opacity={0.7} />
          <Circle cx={184} cy={96} r={7} fill="#FFE08A" />
          <Circle cx={58} cy={128} r={20} fill="#1F1630" />
          <Circle cx={58} cy={128} r={8} fill="#FFFFFF" />
          <Circle cx={166} cy={128} r={20} fill="#1F1630" />
          <Circle cx={166} cy={128} r={8} fill="#FFFFFF" />
          <Path d="M2 70 L22 70 M8 84 L24 84 M0 98 L20 98" stroke="#F26B0F" strokeWidth={6} strokeLinecap="round" />
        </Svg>
      </Animated.View>
      <Svg width={size * 0.7} height={14} style={{ marginTop: -4 }}>
        <Ellipse cx={size * 0.35} cy={7} rx={size * 0.33} ry={6} fill="#1F1630" opacity={0.12} />
      </Svg>
    </View>
  );
}

export function PulseRings({ size = 200, children }: { size?: number; children?: React.ReactNode }) {
  const a = useSharedValue(0);
  useEffect(() => {
    a.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1);
  }, [a]);
  const r1 = useAnimatedStyle(() => ({ opacity: 1 - a.value, transform: [{ scale: 0.5 + a.value * 0.6 }] }));
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={[{ position: "absolute", width: size, height: size, borderRadius: size / 2, backgroundColor: colors.brandSecondary, opacity: 0.3 }, r1]} />
      <View style={{ width: size * 0.5, height: size * 0.5, borderRadius: size, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center", ...shadow }}>
        {children}
      </View>
    </View>
  );
}

export const gap = spacing.sm;
