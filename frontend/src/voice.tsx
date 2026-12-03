// Voice button: hold-to-record, uploads to the Pahuncho backend (/v1/voice/transcribe).
// Hidden unless EXPO_PUBLIC_VOICE_ENABLED=true.
import React, { useEffect, useRef, useState } from "react";
import { Pressable, Platform } from "react-native";
import Icon from "@react-native-vector-icons/material-design-icons";
import * as Haptics from "expo-haptics";
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from "expo-audio";
import { useTheme, clayShadow } from "./theme";
import { liveApi } from "./services/live";
import { uploadForm } from "./utils/upload";
import { toast } from "./ui";
import type { Lang } from "./lang";

const api = {
  transcribe: async (uri: string, field: string, language: string) => {
    const r = await uploadForm(liveApi.voice.transcribeUrl(), { uri, name: "voice.m4a", type: "audio/m4a" }, { field, language });
    if (!r.ok) throw new Error(`Voice service error (${r.status})`);
    return (await r.json()) as { transcript: string };
  },
};

export default function VoiceButton({
  field,
  language,
  onText,
}: {
  field: "pickup" | "dropoff";
  language: Lang;
  onText: (s: string) => void;
}) {
  const { colors } = useTheme();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder);
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    (async () => {
      if (Platform.OS === "web") return;
      try {
        const p = await AudioModule.requestRecordingPermissionsAsync();
        if (p.granted) await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
      } catch {}
    })();
  }, []);

  const begin = async () => {
    if (busy || started.current) return;
    try {
      Haptics.selectionAsync();
      started.current = true;
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (e: any) {
      started.current = false;
      toast("Microphone permission needed", "error");
    }
  };

  const end = async () => {
    if (!started.current) return;
    started.current = false;
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (!uri) return;
      setBusy(true);
      const res = await api.transcribe(uri, field, language);
      onText(res.transcript);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      toast(String(e?.message ?? e), "error");
    } finally {
      setBusy(false);
    }
  };

  const recording = state.isRecording;
  return (
    <Pressable
      testID={`voice-${field}`}
      onPressIn={begin}
      onPressOut={end}
      disabled={busy}
      style={{
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: recording ? colors.brandSecondary : colors.brandPrimary,
        alignItems: "center",
        justifyContent: "center",
        marginLeft: 8,
        borderTopWidth: 1,
        borderTopColor: "rgba(255,255,255,0.4)",
        ...clayShadow.press,
      }}
    >
      <Icon name={busy ? "dots-horizontal" : recording ? "record-circle" : "microphone"} color="#fff" size={22} />
    </Pressable>
  );
}
