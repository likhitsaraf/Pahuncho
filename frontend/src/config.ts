// Central runtime configuration. All values come from EXPO_PUBLIC_* env vars (public, non-secret).
export const config = {
  apiUrl: process.env.EXPO_PUBLIC_PAHUNCHO_API_URL ?? "",
  wsUrl: process.env.EXPO_PUBLIC_PAHUNCHO_WS_URL ?? "",
  // DEMO mode: screens use clearly-labelled sample data from src/mocks. Set to "false" to use the real backend.
  demoMode: process.env.EXPO_PUBLIC_DEMO_MODE === "true",
  // Voice booking stays hidden until the Pahuncho backend exposes /v1/voice/transcribe.
  voiceEnabled: process.env.EXPO_PUBLIC_VOICE_ENABLED === "true",
  googleMapsKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? "",
};

export const BRAND = {
  name: "Pahuncho",
  tagline: "Safar Aapka, Pahunch Humari",
  logo: require("../assets/images/logo.png"),
};
