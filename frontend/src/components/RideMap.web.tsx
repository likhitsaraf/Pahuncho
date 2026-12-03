// Web preview fallback: react-native-maps is native-only. Draws a simple schematic of the points.
import React from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Rect } from "react-native-svg";
import { colors, radius } from "../theme";
import { config } from "../config";
import type { RideMapProps } from "./RideMap";
import type { LatLng } from "../types";

export default function RideMap({ height = 200, pickup, drop, driver, user, testID, rounded = true }: RideMapProps) {
  const pts = [pickup, drop, driver, user].filter(Boolean) as LatLng[];
  const lats = pts.map((p) => p.lat), lngs = pts.map((p) => p.lng);
  const [minLa, maxLa, minLn, maxLn] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  const xy = (p: LatLng) => ({
    x: 15 + ((p.lng - minLn) / (maxLn - minLn || 1)) * 70,
    y: 85 - ((p.lat - minLa) / (maxLa - minLa || 1)) * 70,
  });
  return (
    <View testID={testID} style={{ height, borderRadius: rounded ? radius.md : 0, overflow: "hidden", backgroundColor: "#EFE6F8" }}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Rect x={0} y={0} width={100} height={100} fill="#F1E9FA" />
        {[20, 40, 60, 80].map((v) => (
          <React.Fragment key={v}>
            <Line x1={v} y1={0} x2={v} y2={100} stroke="#FFFFFF" strokeWidth={1.2} />
            <Line x1={0} y1={v} x2={100} y2={v} stroke="#FFFFFF" strokeWidth={1.2} />
          </React.Fragment>
        ))}
        {pickup && drop ? <Line x1={xy(pickup).x} y1={xy(pickup).y} x2={xy(drop).x} y2={xy(drop).y} stroke={colors.brandPrimary} strokeWidth={1} strokeDasharray="2,2" /> : null}
        {pickup ? <Circle cx={xy(pickup).x} cy={xy(pickup).y} r={2.6} fill={colors.accentMint} /> : null}
        {drop ? <Circle cx={xy(drop).x} cy={xy(drop).y} r={2.6} fill={colors.brandSecondary} /> : null}
        {user && !pickup ? <Circle cx={xy(user).x} cy={xy(user).y} r={2.6} fill={colors.brandPrimary} /> : null}
        {driver ? <Circle cx={xy(driver).x} cy={xy(driver).y} r={3.2} fill={colors.brandPrimary} stroke="#FFFFFF" strokeWidth={0.8} /> : null}
      </Svg>
      <View style={{ position: "absolute", right: 10, top: 10, backgroundColor: "rgba(255,255,255,0.9)", borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }}>
        <Text style={{ fontSize: 11, fontWeight: "700", color: colors.muted }}>Map preview · live map in the mobile app</Text>
      </View>
      {config.demoMode && driver ? (
        <View style={{ position: "absolute", left: 10, bottom: 10, backgroundColor: colors.warning, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }}>
          <Text style={{ fontSize: 11, fontWeight: "800", color: colors.onWarning }}>DEMO · simulated location</Text>
        </View>
      ) : null}
    </View>
  );
}
