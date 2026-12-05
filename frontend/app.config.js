// Dynamic Expo config: native Maps SDK keys are injected only during builds.
module.exports = ({ config }) => {
  const plugins = [...(config.plugins ?? [])];
  plugins.push([
    "react-native-maps",
    {
      androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY,
      iosGoogleMapsApiKey: process.env.GOOGLE_MAPS_IOS_API_KEY,
    },
  ]);

  return { ...config, plugins };
};
