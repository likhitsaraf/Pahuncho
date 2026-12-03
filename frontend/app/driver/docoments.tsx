// KYC document upload (photo library / camera) with permission handling.
import React, { useCallback, useState } from "react";
import { ActivityIndicator, Linking, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/src/theme";
import { BackHeader, Badge, Button, Card, Sheet, styles, toast } from "@/src/ui";
import { api } from "@/src/services";
import type { DriverDocType, DriverProfile } from "@/src/types";

export const docLabels: Record<DriverDocType, string> = {
  driving_license: "Driving licence", aadhaar: "Aadhaar card", vehicle_rc: "Vehicle RC", insurance: "Vehicle insurance", permit: "Permit / Toto licence", profile_photo: "Your photo",
};

export default function Documents() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<DriverProfile | null>(null);
  const [uploading, setUploading] = useState<DriverDocType | null>(null);
  const [picking, setPicking] = useState<DriverDocType | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  useFocusEffect(useCallback(() => { api.driver.profile().then(setP).catch((e) => toast(e.message, "error")); }, []));

  const pick = async (type: DriverDocType, source: "camera" | "library") => {
    setPicking(null);
    const perm = source === "camera" ? await ImagePicker.getCameraPermissionsAsync() : await ImagePicker.getMediaLibraryPermissionsAsync();
    let granted = perm.granted;
    if (!granted && perm.canAskAgain) {
      const r = source === "camera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      granted = r.granted;
      if (!granted && !r.canAskAgain) setBlocked(true);
    } else if (!granted) setBlocked(true);
    if (!granted) return;
    const res = source === "camera"
      ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });
    if (res.canceled) return;
    const a = res.assets[0];
    setUploading(type);
    try {
      const doc = await api.driver.uploadDocument(type, { uri: a.uri, name: a.fileName ?? `${type}.jpg`, type: a.mimeType ?? "image/jpeg" });
      setP((x) => (x ? { ...x, documents: x.documents.map((d) => (d.type === type ? doc : d)) } : x));
      toast(`${docLabels[type]} uploaded`, "success");
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setUploading(null);
    }
  };

  const allUp = !!p && p.documents.every((d) => d.status !== "missing" && d.status !== "rejected");
  const submit = async () => {
    setBusy(true);
    try {
      await api.driver.submitKyc();
      router.replace("/driver/status");
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen} testID="driver-documents-screen">
      <BackHeader title="Upload documents" />
      {!p ? <ActivityIndicator color={colors.brandPrimary} /> : (
        <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}>
          <Text style={styles.muted}>Upload clear photos. Documents are reviewed by the Pahuncho team.</Text>
          {blocked ? (
            <Card tone="orange" testID="photo-permission-blocked">
              <Text style={styles.body}>Photo access is turned off for Pahuncho. Enable it in Settings to upload documents.</Text>
              <Button small style={{ marginTop: spacing.sm }} label="Open Settings" testID="open-settings-button" onPress={() => Linking.openSettings()} />
            </Card>
          ) : null}
          {p.documents.map((d) => (
            <Card key={d.type} testID={`doc-${d.type}`} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
              {d.url ? <Image source={{ uri: d.url }} style={{ width: 52, height: 52, borderRadius: radius.sm }} /> : (
                <View style={{ width: 52, height: 52, borderRadius: radius.sm, backgroundColor: colors.surfaceTertiary }} />
              )}
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ fontWeight: "800", color: colors.onSurface }}>{docLabels[d.type]}</Text>
                <Badge label={d.status} tone={d.status === "approved" ? "green" : d.status === "rejected" ? "red" : d.status === "uploaded" ? "purple" : "grey"} />
                {d.reason ? <Text style={{ color: colors.error, fontSize: 12 }}>{d.reason}</Text> : null}
              </View>
              {uploading === d.type ? <ActivityIndicator color={colors.brandPrimary} /> : (
                <Button small variant="outline" label={d.status === "missing" ? "Upload" : "Replace"} testID={`upload-${d.type}`} onPress={() => setPicking(d.type)} />
              )}
            </Card>
          ))}
          <Button testID="submit-kyc-button" label="Submit for verification" disabled={!allUp} loading={busy} onPress={submit} />
        </ScrollView>
      )}
      <Sheet visible={!!picking} onClose={() => setPicking(null)} title={picking ? docLabels[picking] : ""} testID="doc-source-sheet">
        <Text style={styles.muted}>Take a photo of the document or choose one from your gallery.</Text>
        <Button testID="doc-source-camera" icon="camera" label="Take photo" onPress={() => picking && pick(picking, "camera")} />
        <Button testID="doc-source-library" icon="image-multiple" variant="outline" label="Choose from gallery" onPress={() => picking && pick(picking, "library")} />
      </Sheet>
    </View>
  );
}
