// Cancel-ride bottom sheet: backend decides eligibility + charges; user picks a reason.
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { api } from "../services";
import { colors, spacing } from "../theme";
import { Button, Chip, Sheet, money, styles, toast } from "../ui";
import type { CancelPreview, CancelReason, Ride } from "../types";

export function CancelSheet({ ride, visible, onClose, onCancelled }: {
  ride: Ride; visible: boolean; onClose: () => void; onCancelled: (r: Ride) => void;
}) {
  const [reasons, setReasons] = useState<CancelReason[]>([]);
  const [preview, setPreview] = useState<CancelPreview | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!visible) return;
    setPreview(null);
    Promise.all([api.rides.cancelReasons(), api.rides.cancelPreview(ride.id)])
      .then(([r, p]) => { setReasons(r); setPreview(p); })
      .catch((e) => toast(e.message, "error"));
  }, [visible, ride.id]);
  const confirm = async () => {
    if (!sel) return;
    setBusy(true);
    try {
      const r = await api.rides.cancel(ride.id, sel);
      toast("Ride cancelled", "success");
      onCancelled(r);
      onClose();
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Cancel ride?" testID="cancel-sheet">
      {!preview ? (
        <ActivityIndicator color={colors.brandPrimary} />
      ) : !preview.eligible ? (
        <Text style={styles.body}>{preview.message ?? "This ride can't be cancelled now."}</Text>
      ) : (
        <>
          <Text style={styles.muted}>{preview.charge > 0 ? `A cancellation charge of ${money(preview.charge)} applies.` : preview.message ?? "No cancellation charge."}</Text>
          <Text style={styles.label}>Why are you cancelling?</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
            {reasons.map((r) => (
              <Chip key={r.id} testID={`cancel-reason-${r.id}`} label={r.label} active={sel === r.id} onPress={() => setSel(r.id)} />
            ))}
          </View>
          <Button testID="confirm-cancel-button" label="Cancel ride" variant="danger" disabled={!sel} loading={busy} onPress={confirm} />
        </>
      )}
      <Button testID="keep-ride-button" label="Keep my ride" variant="ghost" onPress={onClose} />
    </Sheet>
  );
}
