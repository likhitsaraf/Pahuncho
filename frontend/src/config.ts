// Central runtime configuration. EXPO_PUBLIC_* values are bundled into the client and must never contain server secrets.
export const config = {
  apiUrl: process.env.EXPO_PUBLIC_PAHUNCHO_API_URL ?? "",
  wsUrl: process.env.EXPO_PUBLIC_PAHUNCHO_WS_URL ?? "",
  demoMode: process.env.EXPO_PUBLIC_DEMO_MODE === "true",
  voiceEnabled: process.env.EXPO_PUBLIC_VOICE_ENABLED === "true",
  // Indicates that a Google Maps iOS SDK key was supplied at build time.
  googleMapsIosEnabled: Boolean(process.env.EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY),
};

export const BRAND = {
  name: "Pahuncho",
  tagline: "Safar Aapka, Pahunch Humari",
  logo: require("../assets/images/logo.png"),
};
